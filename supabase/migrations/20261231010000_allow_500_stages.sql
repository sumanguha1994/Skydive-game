-- Keep the online leaderboard aligned with the game's 500-stage progression.
alter table public.leaderboard_scores
  drop constraint if exists leaderboard_scores_stage_check;

alter table public.leaderboard_scores
  add constraint leaderboard_scores_stage_check
  check (stage between 1 and 500);
