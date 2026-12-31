-- Run once in the Supabase SQL Editor to enable accounts, friends, scores and private play invites.
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique,
  display_name text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.friend_requests (
  id bigint generated always as identity primary key,
  requester_id uuid not null references public.profiles(id) on delete cascade,
  receiver_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'declined')),
  created_at timestamptz not null default now(),
  check (requester_id <> receiver_id),
  unique (requester_id, receiver_id)
);

create table if not exists public.leaderboard_scores (
  id bigint generated always as identity primary key,
  user_id uuid not null constraint leaderboard_scores_user_id_fkey references public.profiles(id) on delete cascade,
  score integer not null check (score >= 0),
  stage integer not null check (stage between 1 and 50),
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
alter table public.friend_requests enable row level security;
alter table public.leaderboard_scores enable row level security;

grant usage on schema public to authenticated;
grant select, insert, update on public.profiles to authenticated;
grant select, insert, update on public.friend_requests to authenticated;
grant select, insert on public.leaderboard_scores to authenticated;
grant usage, select on sequence public.friend_requests_id_seq to authenticated;
grant usage, select on sequence public.leaderboard_scores_id_seq to authenticated;

drop policy if exists "Signed-in players can read profiles" on public.profiles;
create policy "Signed-in players can read profiles" on public.profiles
  for select to authenticated using (true);
drop policy if exists "Players can create their profile" on public.profiles;
create policy "Players can create their profile" on public.profiles
  for insert to authenticated with check (id = (select auth.uid()));
drop policy if exists "Players can update their profile" on public.profiles;
create policy "Players can update their profile" on public.profiles
  for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

drop policy if exists "Players can read their friend requests" on public.friend_requests;
create policy "Players can read their friend requests" on public.friend_requests
  for select to authenticated using (requester_id = (select auth.uid()) or receiver_id = (select auth.uid()));
drop policy if exists "Players can send friend requests" on public.friend_requests;
create policy "Players can send friend requests" on public.friend_requests
  for insert to authenticated with check (requester_id = (select auth.uid()) and receiver_id <> (select auth.uid()));
drop policy if exists "Recipients can answer friend requests" on public.friend_requests;
create policy "Recipients can answer friend requests" on public.friend_requests
  for update to authenticated using (receiver_id = (select auth.uid()) and status = 'pending')
  with check (receiver_id = (select auth.uid()) and status in ('accepted', 'declined'));

drop policy if exists "Signed-in players can read leaderboard" on public.leaderboard_scores;
create policy "Signed-in players can read leaderboard" on public.leaderboard_scores
  for select to authenticated using (true);
drop policy if exists "Players can save their scores" on public.leaderboard_scores;
create policy "Players can save their scores" on public.leaderboard_scores
  for insert to authenticated with check (user_id = (select auth.uid()));

create or replace function public.create_sky_profile()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
declare
  base_name text;
  candidate text;
begin
  base_name := left(regexp_replace(lower(coalesce(new.raw_user_meta_data ->> 'username', split_part(coalesce(new.email, ''), '@', 1))), '[^a-z0-9_]', '', 'g'), 24);
  if base_name = '' then base_name := 'flyer'; end if;
  candidate := base_name;
  while exists (select 1 from public.profiles where username = candidate) loop
    candidate := left(base_name, 18) || '_' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 5);
  end loop;
  insert into public.profiles (id, username, display_name)
  values (new.id, candidate, left(coalesce(new.raw_user_meta_data ->> 'display_name', base_name), 32))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists create_sky_profile_after_signup on auth.users;
create trigger create_sky_profile_after_signup
  after insert on auth.users
  for each row execute function public.create_sky_profile();

drop policy if exists "Signed-in players can see online presence and own invites" on realtime.messages;
create policy "Signed-in players can see online presence and own invites"
  on realtime.messages for select to authenticated
  using (
    (select realtime.topic()) = 'sky-online'
    or (select realtime.topic()) = 'sky-invite:' || (select auth.uid())::text
    or (
      (select realtime.topic()) like 'sky-invite:%'
      and exists (
        select 1 from public.friend_requests fr
        where fr.status = 'accepted'
          and (
            (fr.requester_id = (select auth.uid()) and fr.receiver_id::text = split_part((select realtime.topic()), ':', 2))
            or (fr.receiver_id = (select auth.uid()) and fr.requester_id::text = split_part((select realtime.topic()), ':', 2))
          )
      )
    )
  );

drop policy if exists "Players publish presence and invite accepted friends" on realtime.messages;
create policy "Players publish presence and invite accepted friends"
  on realtime.messages for insert to authenticated
  with check (
    ((select realtime.topic()) = 'sky-online' and extension = 'presence')
    or (
      extension = 'broadcast'
      and (select realtime.topic()) like 'sky-invite:%'
      and exists (
        select 1 from public.friend_requests fr
        where fr.status = 'accepted'
          and (
            (fr.requester_id = (select auth.uid()) and fr.receiver_id::text = split_part((select realtime.topic()), ':', 2))
            or (fr.receiver_id = (select auth.uid()) and fr.requester_id::text = split_part((select realtime.topic()), ':', 2))
          )
      )
    )
  );
