import { supabase } from './supabaseClient.js';

const cleanRoomCode = code => code.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);

export function createMultiplayer({ onStatus, onRoster, onPacket }) {
  let channel = null;
  let roomCode = '';
  let self = null;

  function roster() {
    if (!channel) return;
    const players = Object.entries(channel.presenceState()).flatMap(([key, entries]) =>
      entries.map(entry => ({ ...entry, id: entry.id || key }))
    );
    onRoster(players);
  }

  async function connect(code, profile) {
    if (!supabase) throw new Error('Supabase keys are missing. Check .env.local and restart Vite.');
    await disconnect();
    roomCode = cleanRoomCode(code);
    self = { ...profile, id: profile.id, room: roomCode };
    if (roomCode.length < 4) throw new Error('Enter a valid room code.');

    const next = supabase.channel(`sky-dive:${roomCode}`, {
      config: { presence: { key: profile.id }, broadcast: { ack: false, self: false } }
    });
    channel = next
      .on('presence', { event: 'sync' }, roster)
      .on('presence', { event: 'join' }, roster)
      .on('presence', { event: 'leave' }, roster)
      .on('broadcast', { event: 'player-state' }, ({ payload }) => onPacket('player-state', payload))
      .on('broadcast', { event: 'group-start' }, ({ payload }) => onPacket('group-start', payload))
      .on('broadcast', { event: 'group-choice' }, ({ payload }) => onPacket('group-choice', payload))
      .on('broadcast', { event: 'group-choice-request' }, ({ payload }) => onPacket('group-choice-request', payload))
      .on('broadcast', { event: 'group-finished' }, ({ payload }) => onPacket('group-finished', payload));

    next.subscribe(async status => {
      onStatus(status);
      if (status === 'SUBSCRIBED') {
        await next.track({ ...self, onlineAt: new Date().toISOString() });
        roster();
      }
    });
  }

  async function send(event, payload) {
    if (!channel) return;
    await channel.send({ type: 'broadcast', event, payload });
  }

  async function disconnect() {
    const old = channel;
    channel = null;
    self = null;
    roomCode = '';
    if (old) await supabase.removeChannel(old);
    onRoster([]);
    onStatus('CLOSED');
  }

  return {
    connect,
    send,
    disconnect,
    isHost: () => !!self?.host,
    getRoomCode: () => roomCode,
    isConnected: () => !!channel
  };
}
