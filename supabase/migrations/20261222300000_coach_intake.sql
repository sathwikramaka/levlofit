-- Coach-like intake (owner decision 2026-12-22, design "Levlofit: a coach that asks little, then learns from your
-- logs"): a short first-day intake, then check-ins that the coach asks only when the person's logs give a reason.
-- 1. profiles.health_flags takes the seven PAR-Q+ 2024 general questions plus the India items of Encyclopedia doc 01.
--    Every flag but pregnancy keeps today's behaviour: a medical hold (light training only) until a doctor clears it.
-- 2. coach_checkins: one row per check-in the coach raised (kind, the log fact that triggered it, the answers). Rows
--    are written only by coach-chat with the service role after it has checked the answers; the person reads and
--    deletes their own. At most one open row per kind.
-- 3. fitness_tests: the quick test results (push-ups, plank, chair stands...), written by coach-chat when a level-test
--    check-in is answered; own-row read and delete. The baseline for the re-tests every 12 logged sessions.
-- 4. check_rate: a new bucket web_search_day (5 a day per person) for Levlofit AI's live web search, and an app-wide
--    cap row of 30 searches a day, which keeps the month under the search provider's free 1,000 credits.
-- Deleting an account removes all of it (cascade). Nothing here sends data anywhere.

-- 1. Health screen
alter table public.profiles drop constraint if exists profiles_health_flags_check;
alter table public.profiles add constraint profiles_health_flags_check check (health_flags <@ array[
  'heart_condition', 'chest_pain', 'dizziness', 'other_medical', 'chronic_medicine', 'bone_joint', 'supervised_only',
  'diabetes', 'thyroid', 'breathless', 'pregnancy', 'recent_birth'
]::text[]);

-- 2. Check-ins
create table public.coach_checkins (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in (
    'level_test', 'week_one', 'food_setup', 'extras_body', 'retest', 'stall', 'too_hard', 'pain', 'low_recovery',
    'food_off', 'fewer_sessions', 'stopped_logging', 'back_after_break', 'health_refresh'
  )),
  reason text not null check (char_length(reason) between 1 and 200), -- the logged fact that raised it, in plain words
  created_at timestamptz not null default now(),
  answered_at timestamptz,
  dismissed_at timestamptz,
  answers jsonb check (answers is null or (jsonb_typeof(answers) = 'object' and pg_column_size(answers) <= 4000)),
  check (answered_at is null or dismissed_at is null)
);
create index coach_checkins_user on public.coach_checkins (user_id, created_at desc);
create unique index coach_checkins_one_open on public.coach_checkins (user_id, kind) where answered_at is null and dismissed_at is null;

alter table public.coach_checkins enable row level security;
revoke all on public.coach_checkins from anon, authenticated;
grant select, delete on public.coach_checkins to authenticated;
create policy "own check-ins: read" on public.coach_checkins for select to authenticated using ((select auth.uid()) = user_id);
create policy "own check-ins: delete" on public.coach_checkins for delete to authenticated using ((select auth.uid()) = user_id);

-- 3. Quick test results
create table public.fitness_tests (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  test text not null check (test in ('pushup_max', 'pullup_max', 'squat_bw_ctrl', 'sit_to_stand_30s', 'plank_hold', 'run_5k')),
  value numeric not null check (value >= 0 and value <= 100000), -- reps, seconds, or minutes for run_5k
  variant text check (variant in ('full', 'knee', 'incline', 'rows', 'walk_breaks')),
  tested_on date not null default current_date,
  created_at timestamptz not null default now()
);
create index fitness_tests_user on public.fitness_tests (user_id, test, tested_on desc);

alter table public.fitness_tests enable row level security;
revoke all on public.fitness_tests from anon, authenticated;
grant select, delete on public.fitness_tests to authenticated;
create policy "own tests: read" on public.fitness_tests for select to authenticated using ((select auth.uid()) = user_id);
create policy "own tests: delete" on public.fitness_tests for delete to authenticated using ((select auth.uid()) = user_id);

-- 4. Web search limits: the 20261102100000 check_rate with one new bucket; everything else unchanged.
alter table public.ai_daily_caps drop constraint if exists ai_daily_caps_bucket_check;
alter table public.ai_daily_caps add constraint ai_daily_caps_bucket_check
  check (bucket in ('coach_chat_hour', 'coach_chat_day', 'generate_plan_day', 'body_check_day', 'web_search_day'));
insert into public.ai_daily_caps (bucket, per_day) values ('web_search_day', 30) on conflict (bucket) do nothing;

create or replace function public.check_rate(p_bucket text, p_limit int, p_window interval) returns boolean
language plpgsql security definer set search_path = ''
as $$
declare
  uid uuid := (select auth.uid());
  lim int;
  win interval;
  n int;
  cap int;
begin
  if uid is null then
    return false;
  end if;
  select v.lim, v.win into lim, win
    from (values ('coach_chat_hour', 30, interval '1 hour'),
                 ('coach_chat_day', 150, interval '1 day'),
                 ('generate_plan_day', 20, interval '1 day'),
                 ('body_check_day', 3, interval '1 day'),
                 ('web_search_day', 5, interval '1 day')) as v (bucket, lim, win)
   where v.bucket = p_bucket;
  if lim is null then
    raise exception 'unknown rate bucket' using errcode = '22023';
  end if;
  -- One check at a time per user and bucket, so parallel requests cannot all pass the same count.
  perform pg_advisory_xact_lock(hashtextextended(uid::text || '|' || p_bucket, 0));
  delete from public.rate_events where user_id = uid and bucket = p_bucket and at < now() - win;
  select count(*) into n from public.rate_events where user_id = uid and bucket = p_bucket and at >= now() - win;
  if n >= lim then
    return false;
  end if;
  select c.per_day into cap from public.ai_daily_caps c where c.bucket = p_bucket;
  if cap is not null then
    -- One app-wide check at a time per capped bucket, so parallel users cannot all pass the same total.
    perform pg_advisory_xact_lock(hashtextextended('all|' || p_bucket, 0));
    if (select count(*) from public.rate_events where bucket = p_bucket and at >= now() - interval '1 day') >= cap then
      raise exception 'ai_daily_cap' using errcode = 'P0001';
    end if;
  end if;
  insert into public.rate_events (user_id, bucket) values (uid, p_bucket);
  return true;
end;
$$;
revoke execute on function public.check_rate(text, int, interval) from public, anon;
grant execute on function public.check_rate(text, int, interval) to authenticated;

-- Rollback: drop table public.coach_checkins; drop table public.fitness_tests; delete from public.ai_daily_caps where
-- bucket = 'web_search_day'; restore check_rate and both check constraints from 20261102100000 and 20260929180000
-- (first clear any new health flag values: update public.profiles set health_flags = array(select unnest(health_flags)
-- intersect select unnest(array['heart_condition','chest_pain','dizziness','pregnancy','other_medical'])) ).
