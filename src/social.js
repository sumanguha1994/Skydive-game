import { supabase } from './supabaseClient.js';

const profileFields = 'id,username,display_name';

export function createSocial({ onChange, onPlayInvite }) {
  let user = null;
  let profile = null;
  let presenceChannel = null;
  let inviteChannel = null;
  let refreshTimer = 0;
  let refreshQueued = false;

  async function refresh() {
    if (!user || refreshQueued) return;
    refreshQueued = true;
    try {
      const { data: requests, error } = await supabase.from('friend_requests')
        .select('id,requester_id,receiver_id,status,created_at')
        .or(`requester_id.eq.${user.id},receiver_id.eq.${user.id}`);
      if (error) throw error;
      const accepted = (requests || []).filter(row => row.status === 'accepted');
      const friendIds = [...new Set(accepted.map(row => row.requester_id === user.id ? row.receiver_id : row.requester_id))];
      const incoming = (requests || []).filter(row => row.receiver_id === user.id && row.status === 'pending');
      let friends = [];
      if (friendIds.length) {
        const result = await supabase.from('profiles').select(profileFields).in('id', friendIds).order('username');
        if (result.error) throw result.error;
        friends = result.data || [];
      }
      let requestProfiles = {};
      if (incoming.length) {
        const ids = incoming.map(row => row.requester_id);
        const result = await supabase.from('profiles').select(profileFields).in('id', ids);
        if (result.error) throw result.error;
        requestProfiles = Object.fromEntries((result.data || []).map(row => [row.id, row]));
      }
      const online = new Set(Object.entries(presenceChannel?.presenceState() || {}).flatMap(([key, entries]) =>
        entries.map(entry => entry.userId || key)
      ));
      onChange({ user, profile, friends: friends.map(friend => ({ ...friend, online: online.has(friend.id) })), incoming: incoming.map(row => ({ ...row, profile: requestProfiles[row.requester_id] })) });
    } catch (error) {
      onChange({ user, profile, error: error.message || 'Could not load friends.' });
    } finally {
      refreshQueued = false;
    }
  }

  async function stopChannels() {
    clearInterval(refreshTimer);
    refreshTimer = 0;
    const old = [presenceChannel, inviteChannel].filter(Boolean);
    presenceChannel = inviteChannel = null;
    await Promise.all(old.map(channel => supabase.removeChannel(channel)));
  }

  async function setUser(nextUser) {
    if (user?.id === nextUser?.id && presenceChannel && inviteChannel) return;
    await stopChannels();
    user = nextUser || null;
    profile = null;
    if (!user) { onChange({ user: null, profile: null, friends: [], incoming: [] }); return }

    const profileResult = await supabase.from('profiles').select(profileFields).eq('id', user.id).maybeSingle();
    if (profileResult.error) throw profileResult.error;
    profile = profileResult.data;
    if (!profile) {
      const base = String(user.user_metadata?.username || user.email?.split('@')[0] || 'flyer').toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 18) || 'flyer';
      const suffix = globalThis.crypto?.randomUUID?.().slice(0, 5).replace(/-/g, '') || Math.random().toString(36).slice(2, 7);
      const candidate = `${base}_${suffix}`;
      const created = await supabase.from('profiles').insert({ id: user.id, username: candidate, display_name: user.user_metadata?.display_name || base }).select(profileFields).single();
      if (created.error) throw created.error;
      profile = created.data;
    }
    presenceChannel = supabase.channel('sky-online', { config: { private: true, presence: { key: user.id } } })
      .on('presence', { event: 'sync' }, () => refresh())
      .on('presence', { event: 'join' }, () => refresh())
      .on('presence', { event: 'leave' }, () => refresh());
    presenceChannel.subscribe(async status => {
      if (status === 'SUBSCRIBED') {
        await presenceChannel.track({ userId: user.id, username: profile?.username || 'flyer' });
        refresh();
      }
    });

    inviteChannel = supabase.channel(`sky-invite:${user.id}`, { config: { private: true, broadcast: { ack: false, self: false } } })
      .on('broadcast', { event: 'play-invite' }, ({ payload }) => onPlayInvite(payload));
    inviteChannel.subscribe();
    refreshTimer = setInterval(refresh, 15000);
    await refresh();
  }

  async function init() {
    if (!supabase) throw new Error('Supabase keys are missing.');
    const { data, error } = await supabase.auth.getSession();
    if (error) throw error;
    await setUser(data.session?.user || null);
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setTimeout(() => setUser(session?.user || null).catch(error => onChange({ user: session?.user || null, error: error.message })), 0);
    });
    return () => listener.subscription.unsubscribe();
  }

  async function signUp({ username, email, password }) {
    const { data, error } = await supabase.auth.signUp({
      email, password,
      options: { data: { username: username.toLowerCase(), display_name: username } }
    });
    if (error) throw error;
    return { confirmationRequired: !data.session };
  }

  async function signIn({ email, password }) {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
  }

  async function signOut() {
    await stopChannels();
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
    user = profile = null;
    onChange({ user: null, profile: null, friends: [], incoming: [] });
  }

  async function searchUsers(query) {
    const { data, error } = await supabase.from('profiles').select(profileFields)
      .ilike('username', `%${query.replace(/[%_,]/g, '')}%`).neq('id', user.id).limit(10);
    if (error) throw error;
    return data || [];
  }

  async function addFriend(friendId) {
    if (!user || friendId === user.id) throw new Error('Sign in to add friends.');
    const { data: prior, error: lookupError } = await supabase.from('friend_requests').select('id,status')
      .or(`and(requester_id.eq.${user.id},receiver_id.eq.${friendId}),and(requester_id.eq.${friendId},receiver_id.eq.${user.id})`).limit(1);
    if (lookupError) throw lookupError;
    if (prior?.length) throw new Error(prior[0].status === 'accepted' ? 'Already friends.' : 'A friend request already exists.');
    const { error } = await supabase.from('friend_requests').insert({ requester_id: user.id, receiver_id: friendId });
    if (error) throw error;
    await refresh();
  }

  async function answerRequest(id, accept) {
    const { error } = await supabase.from('friend_requests').update({ status: accept ? 'accepted' : 'declined' }).eq('id', id);
    if (error) throw error;
    await refresh();
  }

  async function saveScore(score, stage) {
    if (!user) return;
    const { error } = await supabase.from('leaderboard_scores').insert({ user_id: user.id, score: Math.max(0, Math.round(score)), stage });
    if (error) throw error;
  }

  async function leaderboard() {
    const { data, error } = await supabase.from('leaderboard_scores')
      .select('score,stage,created_at,profiles!leaderboard_scores_user_id_fkey(username,display_name)')
      .order('score', { ascending: false }).limit(100);
    if (error) throw error;
    const best = new Map();
    for (const row of data || []) {
      const key = row.profiles?.username || row.profiles?.display_name || 'Sky flyer';
      if (!best.has(key)) best.set(key, { ...row, player: row.profiles?.display_name || key, username: key });
    }
    return [...best.values()].slice(0, 10);
  }

  async function inviteFriend(friendId, roomCode, fromName) {
    if (!user) throw new Error('Sign in first.');
    const channel = supabase.channel(`sky-invite:${friendId}`, { config: { private: true, broadcast: { ack: true, self: false } } });
    await new Promise((resolve, reject) => channel.subscribe(status => {
      if (status === 'SUBSCRIBED') resolve();
      if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') reject(new Error('Could not contact this friend.'));
    }));
    try {
      const { error } = await channel.send({ type: 'broadcast', event: 'play-invite', payload: { fromName, roomCode, fromId: user.id } });
      if (error) throw error;
    } finally {
      await supabase.removeChannel(channel);
    }
  }

  return { init, signUp, signIn, signOut, searchUsers, addFriend, answerRequest, saveScore, leaderboard, inviteFriend };
}
