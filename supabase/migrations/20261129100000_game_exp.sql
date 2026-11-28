-- Owner request 2026-11-29: a game layer so people come back daily and climb. EXP, levels and ranks, a daily streak
-- with freezes, daily quests, a weekly challenge, badges, a monthly season and an opt-in friends board.
--
-- EXP is worked out here from what is already logged, never sent by the phone. game_sync() recomputes today and
-- yesterday (by the person's own clock) from workout_logs, daily_checkins, food_log, water_intake, habit_logs, set_logs,
-- goal_levels and handbook_reads: at most one ledger row per action per day, so running it again, or ticking and
-- unticking, adds nothing, and a deleted log takes its EXP back. Days before yesterday are frozen, so old days typed in
-- later earn nothing. Handbook chapters, level checks, badges and weekly challenges pay once ever.
--
-- Levlofit rule kept from rewards.dart: nothing rewards training more than the plan asks, or eating less. A rest day
-- (check-in "rest") earns what a session earns, up to 7 minus the plan's training days each week, and food earns only
-- when the day's calories are within 10% of the plan's target, never under it.
--
-- Rollback: drop function public.board_list(int), public.board_remove(text), public.board_add(text), public.board_leave(),
--   public.board_join(text), public.game_read_chapter(int, int), public.game_sync(int), public.game_award_day(uuid, date, int),
--   public.game_streak(uuid, date, boolean), public.game_season_rank(int), public.game_rank(int), public.game_level(int);
--   drop table public.friendships, public.game_boards, public.handbook_reads, public.exp_ledger;
--   (loses all EXP, badges and friends; the logs they came from stay).

-- 1. The ledger. Written only by game_sync (security definer); people read their own rows.
create table public.exp_ledger (
  user_id uuid not null references auth.users (id) on delete cascade,
  day date not null,
  action text not null check (action in ('workout', 'rest', 'diet', 'water', 'checkin', 'habit', 'pb', 'handbook', 'level', 'streak', 'challenge', 'badge')),
  ref text not null default '' check (char_length(ref) <= 60), -- the habit, move, chapter, goal:level, week or badge
  exp smallint not null check (exp between 1 and 1000),
  created_at timestamptz not null default now(),
  primary key (user_id, day, action, ref)
);
-- Once ever, whatever the day.
create unique index exp_ledger_once on public.exp_ledger (user_id, action, ref) where action in ('handbook', 'level', 'challenge', 'badge');
alter table public.exp_ledger enable row level security;
revoke all on public.exp_ledger from anon, authenticated;
grant select on public.exp_ledger to authenticated;
create policy "read own exp" on public.exp_ledger for select to authenticated using ((select auth.uid()) = user_id);

-- 2. Handbook chapters read to the end. The day is set by game_read_chapter, never by the phone.
create table public.handbook_reads (
  user_id uuid not null references auth.users (id) on delete cascade,
  chapter_id smallint not null references public.handbook_chapters (id) on delete cascade,
  read_on date not null,
  primary key (user_id, chapter_id)
);
alter table public.handbook_reads enable row level security;
revoke all on public.handbook_reads from anon, authenticated;
grant select on public.handbook_reads to authenticated;
create policy "read own reads" on public.handbook_reads for select to authenticated using ((select auth.uid()) = user_id);

-- 3. Friends board, opt-in. Only the name the person types here is shown, never their profile name or email. Leaving
--    the board removes every friendship. Both tables are reached only through the board_* functions.
create table public.game_boards (
  user_id uuid primary key references auth.users (id) on delete cascade,
  name text not null check (name ~ '^[^[:cntrl:]]{2,24}$'),
  code text not null unique check (code ~ '^[0-9A-F]{8}$'),
  opted_in boolean not null default true,
  updated_at timestamptz not null default now()
);
create table public.friendships (
  user_id uuid not null references auth.users (id) on delete cascade,
  friend_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, friend_id),
  check (user_id <> friend_id)
);
create index friendships_friend on public.friendships (friend_id);
alter table public.game_boards enable row level security;
alter table public.friendships enable row level security;
revoke all on public.game_boards, public.friendships from anon, authenticated;

-- 4. Level curve and ranks. Level n needs 200 + 50 x (n - 1) EXP to reach n + 1.
create function public.game_level(p_total int, out level int, out into_level int, out need int)
language plpgsql immutable set search_path = '' as $$
begin
  level := 1;
  into_level := greatest(coalesce(p_total, 0), 0);
  need := 200;
  while into_level >= need loop
    into_level := into_level - need;
    level := level + 1;
    need := 200 + 50 * (level - 1);
  end loop;
end $$;

create function public.game_rank(p_level int) returns text
language sql immutable set search_path = '' as $$
  select case when p_level >= 100 then 'legend' when p_level >= 75 then 'elite' when p_level >= 50 then 'diamond'
              when p_level >= 35 then 'platinum' when p_level >= 20 then 'gold' when p_level >= 10 then 'silver'
              when p_level >= 5 then 'bronze' else 'iron' end
$$;

-- A month's EXP; a full month of every quest is about 7,500.
create function public.game_season_rank(p_exp int) returns text
language sql immutable set search_path = '' as $$
  select case when p_exp >= 6000 then 'diamond' when p_exp >= 4500 then 'platinum' when p_exp >= 3000 then 'gold'
              when p_exp >= 1500 then 'silver' when p_exp >= 500 then 'bronze' else 'iron' end
$$;

-- 5. Daily streak: days in a row with any EXP from an action (bonuses do not count). Every 7th day in a row earns a
--    freeze (at most 2 held); a missed day spends one instead of breaking the streak. [p_open]: the last day is still
--    going, so not having done anything yet does not break it. Walks at most 400 days.
create function public.game_streak(p_uid uuid, p_through date, p_open boolean default true, out days int, out freezes int, out best int)
language plpgsql stable security definer set search_path = '' as $$
declare
  active date[];
  d date;
begin
  days := 0;
  freezes := 0;
  best := 0;
  select coalesce(array_agg(distinct l.day order by l.day), '{}') into active
    from public.exp_ledger l
   where l.user_id = p_uid and l.day between p_through - 400 and p_through and l.action not in ('streak', 'challenge', 'badge');
  if cardinality(active) = 0 then
    return;
  end if;
  for d in select generate_series(active[1], p_through, interval '1 day')::date loop
    if d = any (active) then
      days := days + 1;
      best := greatest(best, days);
      if days % 7 = 0 then
        freezes := least(2, freezes + 1);
      end if;
    elsif d = p_through and p_open then
      null;
    elsif days > 0 and freezes > 0 then
      freezes := freezes - 1;
    else
      days := 0;
    end if;
  end loop;
end $$;

-- 6. One day's EXP from its logs. Replaces that day's daily rows; once-ever rows are kept.
create function public.game_award_day(p_uid uuid, p_day date, p_off int) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_plan jsonb;
  v_days int;
  v_trained boolean;
  v_target numeric;
  v_kcal numeric;
  v_sex text;
  v_kg numeric;
  v_own int;
  v_water int;
  v_ml int;
  v_monday date := date_trunc('week', p_day)::date;
  v_start timestamptz := (p_day::timestamp - make_interval(mins => p_off)) at time zone 'UTC';
  v_base int;
  v_streak int;
  v_pct int;
begin
  delete from public.exp_ledger
   where user_id = p_uid and day = p_day and action in ('workout', 'rest', 'diet', 'water', 'checkin', 'habit', 'pb', 'streak');
  select g.plan into v_plan from public.generated_plans g where g.user_id = p_uid order by g.created_at desc limit 1;
  v_days := coalesce((v_plan ->> 'trainingDaysPerWeek')::numeric::int, 3);

  -- Training, or a rest day the plan has room for.
  v_trained := exists (select 1 from public.workout_logs w where w.user_id = p_uid and w.performed_on = p_day);
  if v_trained then
    insert into public.exp_ledger (user_id, day, action, exp) values (p_uid, p_day, 'workout', 50);
  elsif exists (select 1 from public.daily_checkins c where c.user_id = p_uid and c.day = p_day and c.workout = 'rest')
    and (select count(*) from public.exp_ledger l
          where l.user_id = p_uid and l.action = 'rest' and l.day between v_monday and v_monday + 6 and l.day <> p_day) < 7 - v_days then
    insert into public.exp_ledger (user_id, day, action, exp) values (p_uid, p_day, 'rest', 50);
  end if;

  -- Food within 10% of the plan's calories (IFCT foods and the person's own packaged foods, per 100 g).
  v_target := (v_plan #>> '{nutrition,energyKcal}')::numeric;
  select sum(coalesce(f.kcal, p.kcal) * fl.grams / 100) into v_kcal
    from public.food_log fl
    left join public.foods f on f.code = fl.food_code
    left join public.packaged_foods p on p.id = fl.packaged_food_id
   where fl.user_id = p_uid and fl.day = p_day;
  if v_target > 0 and v_kcal between v_target * 0.9 and v_target * 1.1 then
    insert into public.exp_ledger (user_id, day, action, exp) values (p_uid, p_day, 'diet', 40);
  end if;

  -- Water target, as the app works it out (dashboard_tabs.dart waterTarget): the person's own, else 2.0 L men /
  -- 1.6 L others, plus about 6 ml per kg on a training day (here: a day with a logged session).
  select pr.sex, pr.weight_kg, pr.water_target_ml into v_sex, v_kg, v_own from public.profiles pr where pr.id = p_uid;
  v_water := coalesce(v_own, case when v_sex = 'male' then 2000 else 1600 end
                             + case when v_trained and v_kg is not null then (round(v_kg * 6 / 50) * 50)::int else 0 end);
  select coalesce(sum(w.ml), 0) into v_ml from public.water_intake w
   where w.user_id = p_uid and w.taken_at >= v_start and w.taken_at < v_start + interval '1 day';
  if v_ml >= v_water then
    insert into public.exp_ledger (user_id, day, action, exp) values (p_uid, p_day, 'water', 15);
  end if;

  if exists (select 1 from public.daily_checkins c where c.user_id = p_uid and c.day = p_day) then
    insert into public.exp_ledger (user_id, day, action, exp) values (p_uid, p_day, 'checkin', 10);
  end if;

  -- Habits ticked (steps are also ticked by the phone when Health Connect shows the goal met).
  insert into public.exp_ledger (user_id, day, action, ref, exp)
  select p_uid, p_day, 'habit', h.habit, case when h.habit = 'steps' then 15 else 5 end
    from public.habit_logs h where h.user_id = p_uid and h.day = p_day;

  -- Personal bests: a heavier top set than ever before on a move with earlier sets. Three a day at most.
  insert into public.exp_ledger (user_id, day, action, ref, exp)
  select p_uid, p_day, 'pb', t.exercise_id, 10
    from (select s.exercise_id, max(s.kg) as top from public.set_logs s
           where s.user_id = p_uid and s.performed_on = p_day and s.kg > 0 group by s.exercise_id) t
   where t.top > (select max(e.kg) from public.set_logs e where e.user_id = p_uid and e.exercise_id = t.exercise_id and e.performed_on < p_day)
   order by t.exercise_id
   limit 3;

  -- Handbook chapters finished that day, once each ever, two a day at most.
  insert into public.exp_ledger (user_id, day, action, ref, exp)
  select p_uid, p_day, 'handbook', r.chapter_id::text, 10
    from public.handbook_reads r
   where r.user_id = p_uid and r.read_on = p_day
     and not exists (select 1 from public.exp_ledger l where l.user_id = p_uid and l.action = 'handbook' and l.ref = r.chapter_id::text)
   order by r.chapter_id
   limit greatest(0, 2 - (select count(*) from public.exp_ledger l where l.user_id = p_uid and l.day = p_day and l.action = 'handbook'))
  on conflict do nothing;

  -- Streak bonus: +10% for every full week of the streak up to yesterday, at most +50%.
  select coalesce(sum(l.exp), 0) into v_base from public.exp_ledger l
   where l.user_id = p_uid and l.day = p_day and l.action not in ('streak', 'challenge', 'badge');
  if v_base > 0 then
    select s.days into v_streak from public.game_streak(p_uid, p_day - 1, false) s;
    v_pct := least(50, 10 * (v_streak / 7));
    if v_pct > 0 then
      insert into public.exp_ledger (user_id, day, action, exp) values (p_uid, p_day, 'streak', greatest(1, round(v_base * v_pct / 100.0)::int));
    end if;
  end if;
end $$;

-- 7. The app's one call: brings EXP up to date, then returns everything the game screens show.
--    p_tz_offset_min: the phone's UTC offset in minutes (India 330), which decides what "today" is.
create function public.game_sync(p_tz_offset_min int default 330) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := (select auth.uid());
  v_today date;
  v_monday date;
  v_month date;
  v_kind text;
  v_target int;
  v_prog int;
  v_total int;
  v_level int;
  v_into int;
  v_need int;
  v_streak record;
  v_prev int;
  v_workouts int;
  v_checkins int;
  v_reads int;
  v_chapters int;
  v_friends int;
begin
  if uid is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  if p_tz_offset_min is null or p_tz_offset_min not between -720 and 840 then
    raise exception 'time zone offset out of range' using errcode = '22023';
  end if;
  -- One sync at a time per person, so two at once cannot both add the same rows.
  perform pg_advisory_xact_lock(hashtextextended('game_sync|' || uid::text, 0));
  v_today := (now() at time zone 'UTC' + make_interval(mins => p_tz_offset_min))::date;
  v_monday := date_trunc('week', v_today)::date;
  v_month := date_trunc('month', v_today)::date;

  perform public.game_award_day(uid, v_today - 1, p_tz_offset_min);
  perform public.game_award_day(uid, v_today, p_tz_offset_min);

  -- A level check passed: once per goal and level, ever.
  insert into public.exp_ledger (user_id, day, action, ref, exp)
  select uid, v_today, 'level', g.goal || ':' || g.level, 100 from public.goal_levels g where g.user_id = uid and g.level >= 1
  on conflict do nothing;

  -- Weekly challenge, the same for everyone in a week, in a fixed six-week rotation.
  v_kind := (array['train', 'water', 'diet', 'checkin', 'habit', 'read'])[1 + ((v_monday - date '2026-01-05') / 7) % 6];
  v_target := case v_kind when 'train' then 5 when 'water' then 5 when 'diet' then 4 when 'checkin' then 6 when 'habit' then 15 else 3 end;
  select count(*) into v_prog from public.exp_ledger l
   where l.user_id = uid and l.day between v_monday and v_monday + 6
     and l.action = any (case v_kind when 'train' then array['workout', 'rest'] when 'read' then array['handbook'] else array[v_kind] end);
  if v_prog >= v_target then
    insert into public.exp_ledger (user_id, day, action, ref, exp) values (uid, v_today, 'challenge', to_char(v_monday, 'IYYY-"W"IW'), 100)
    on conflict do nothing;
  end if;

  -- Badges, 50 EXP each, once ever.
  select count(distinct w.performed_on) into v_workouts from public.workout_logs w where w.user_id = uid;
  select count(*) into v_checkins from public.daily_checkins c where c.user_id = uid;
  select count(*) into v_reads from public.handbook_reads r where r.user_id = uid;
  select count(*) into v_chapters from public.handbook_chapters;
  select count(*) into v_friends from public.friendships f where f.user_id = uid;
  select * into v_streak from public.game_streak(uid, v_today);
  select coalesce(sum(l.exp), 0) into v_total from public.exp_ledger l where l.user_id = uid;
  select gl.level into v_level from public.game_level(v_total) gl;
  insert into public.exp_ledger (user_id, day, action, ref, exp)
  select uid, v_today, 'badge', b.code, 50
    from (values
      ('first_workout', v_workouts >= 1), ('workouts_10', v_workouts >= 10), ('workouts_50', v_workouts >= 50), ('workouts_100', v_workouts >= 100),
      ('streak_7', v_streak.best >= 7), ('streak_30', v_streak.best >= 30), ('streak_100', v_streak.best >= 100),
      ('checkins_30', v_checkins >= 30),
      ('water_30', (select count(*) from public.exp_ledger l where l.user_id = uid and l.action = 'water') >= 30),
      ('diet_30', (select count(*) from public.exp_ledger l where l.user_id = uid and l.action = 'diet') >= 30),
      ('pb_10', (select count(*) from public.exp_ledger l where l.user_id = uid and l.action = 'pb') >= 10),
      ('reader_10', v_reads >= 10), ('reader_all', v_chapters > 0 and v_reads >= v_chapters),
      ('first_level', exists (select 1 from public.exp_ledger l where l.user_id = uid and l.action = 'level')),
      ('challenges_4', (select count(*) from public.exp_ledger l where l.user_id = uid and l.action = 'challenge') >= 4),
      ('rank_gold', v_level >= 20), ('rank_diamond', v_level >= 50),
      ('first_friend', v_friends >= 1)
    ) as b (code, earned)
   where b.earned
  on conflict do nothing;

  select coalesce(sum(l.exp), 0) into v_total from public.exp_ledger l where l.user_id = uid;
  select gl.level, gl.into_level, gl.need into v_level, v_into, v_need from public.game_level(v_total) gl;
  select s.days into v_prev from public.game_streak(uid, v_today - 1, false) s;

  return jsonb_build_object(
    'today', v_today,
    'total', v_total,
    'level', v_level,
    'into', v_into,
    'need', v_need,
    'rank', public.game_rank(v_level),
    'today_exp', (select coalesce(sum(l.exp), 0) from public.exp_ledger l where l.user_id = uid and l.day = v_today),
    'earned', (select coalesce(jsonb_agg(jsonb_build_object('action', l.action, 'ref', l.ref, 'exp', l.exp) order by l.created_at, l.action, l.ref), '[]'::jsonb)
                 from public.exp_ledger l where l.user_id = uid and l.day = v_today),
    'streak', jsonb_build_object('days', v_streak.days, 'freezes', v_streak.freezes, 'best', v_streak.best,
                'done_today', exists (select 1 from public.exp_ledger l where l.user_id = uid and l.day = v_today and l.action not in ('streak', 'challenge', 'badge'))),
    'bonus_pct', least(50, 10 * (coalesce(v_prev, 0) / 7)),
    'challenge', jsonb_build_object('kind', v_kind, 'progress', least(v_prog, v_target), 'target', v_target, 'done', v_prog >= v_target, 'ends', v_monday + 6),
    'season', (select jsonb_build_object('month', v_month, 'exp', coalesce(sum(l.exp), 0), 'rank', public.game_season_rank(coalesce(sum(l.exp), 0)::int))
                 from public.exp_ledger l where l.user_id = uid and l.day >= v_month),
    'trophies', (select coalesce(jsonb_agg(jsonb_build_object('month', t.m, 'exp', t.e, 'rank', public.game_season_rank(t.e)) order by t.m desc), '[]'::jsonb)
                   from (select date_trunc('month', l.day)::date as m, sum(l.exp)::int as e from public.exp_ledger l
                          where l.user_id = uid and l.day < v_month group by 1 order by 1 desc limit 12) t),
    'badges', (select coalesce(jsonb_agg(jsonb_build_object('code', l.ref, 'day', l.day) order by l.day, l.ref), '[]'::jsonb)
                 from public.exp_ledger l where l.user_id = uid and l.action = 'badge'),
    'board', (select jsonb_build_object('on', b.opted_in, 'name', b.name, 'code', b.code) from public.game_boards b where b.user_id = uid)
  );
end $$;

-- 8. A chapter read to the end, dated by the person's clock (same offset rule as game_sync).
create function public.game_read_chapter(p_chapter int, p_tz_offset_min int default 330) returns void
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := (select auth.uid());
begin
  if uid is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  if p_tz_offset_min is null or p_tz_offset_min not between -720 and 840 then
    raise exception 'time zone offset out of range' using errcode = '22023';
  end if;
  insert into public.handbook_reads (user_id, chapter_id, read_on)
  select uid, h.id, (now() at time zone 'UTC' + make_interval(mins => p_tz_offset_min))::date from public.handbook_chapters h where h.id = p_chapter
  on conflict do nothing;
end $$;

-- 9. Friends board. Codes are 8 hex characters; adding is limited to 20 tries a day (rate_events, own bucket) and 50
--    friends, so codes cannot be guessed at scale. Only people who both joined see each other.
create function public.board_join(p_name text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := (select auth.uid());
  v_name text := btrim(coalesce(p_name, ''));
begin
  if uid is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  if v_name !~ '^[^[:cntrl:]]{2,24}$' then
    raise exception 'board name must be 2 to 24 characters' using errcode = '22023';
  end if;
  -- ponytail: a code clash (1 in 4 billion per pair) fails the join once; the next try draws a new code.
  insert into public.game_boards (user_id, name, code) values (uid, v_name, upper(substr(md5(gen_random_uuid()::text), 1, 8)))
  on conflict (user_id) do update set name = excluded.name, opted_in = true, updated_at = now();
  return (select jsonb_build_object('on', b.opted_in, 'name', b.name, 'code', b.code) from public.game_boards b where b.user_id = uid);
end $$;

create function public.board_leave() returns void
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := (select auth.uid());
begin
  if uid is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  update public.game_boards set opted_in = false, updated_at = now() where user_id = uid;
  delete from public.friendships where user_id = uid or friend_id = uid;
end $$;

-- Returns added, already, not_found, self, limit, full or join_first.
create function public.board_add(p_code text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := (select auth.uid());
  v_friend uuid;
begin
  if uid is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  if not exists (select 1 from public.game_boards b where b.user_id = uid and b.opted_in) then
    return 'join_first';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('board_add|' || uid::text, 0));
  delete from public.rate_events where user_id = uid and bucket = 'board_add' and at < now() - interval '1 day';
  if (select count(*) from public.rate_events r where r.user_id = uid and r.bucket = 'board_add') >= 20 then
    return 'limit';
  end if;
  insert into public.rate_events (user_id, bucket) values (uid, 'board_add');
  select b.user_id into v_friend from public.game_boards b where b.code = upper(btrim(coalesce(p_code, ''))) and b.opted_in;
  if v_friend is null then
    return 'not_found';
  elsif v_friend = uid then
    return 'self';
  elsif exists (select 1 from public.friendships f where f.user_id = uid and f.friend_id = v_friend) then
    return 'already';
  elsif (select count(*) from public.friendships f where f.user_id = uid) >= 50
     or (select count(*) from public.friendships f where f.user_id = v_friend) >= 50 then
    return 'full';
  end if;
  insert into public.friendships (user_id, friend_id) values (uid, v_friend), (v_friend, uid) on conflict do nothing;
  return 'added';
end $$;

create function public.board_remove(p_code text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := (select auth.uid());
  v_friend uuid;
begin
  if uid is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  select b.user_id into v_friend from public.game_boards b where b.code = upper(btrim(coalesce(p_code, '')));
  delete from public.friendships where (user_id = uid and friend_id = v_friend) or (user_id = v_friend and friend_id = uid);
end $$;

-- The person and their friends who are on the board, by this month's EXP. Name, level, rank, month EXP and streak
-- only; the friend code is what the list removes by.
create function public.board_list(p_tz_offset_min int default 330) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := (select auth.uid());
  v_today date;
begin
  if uid is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  if p_tz_offset_min is null or p_tz_offset_min not between -720 and 840 then
    raise exception 'time zone offset out of range' using errcode = '22023';
  end if;
  v_today := (now() at time zone 'UTC' + make_interval(mins => p_tz_offset_min))::date;
  return (
    select coalesce(jsonb_agg(jsonb_build_object('me', x.me, 'name', x.name, 'code', case when x.me then null else x.code end,
                                                  'level', x.level, 'rank', public.game_rank(x.level), 'season_exp', x.season, 'streak', x.streak)
                              order by x.season desc, x.level desc, x.name), '[]'::jsonb)
      from (select b.user_id = uid as me, b.name, b.code,
                   (select gl.level from public.game_level((select coalesce(sum(l.exp), 0)::int from public.exp_ledger l where l.user_id = b.user_id)) gl) as level,
                   (select coalesce(sum(l.exp), 0)::int from public.exp_ledger l where l.user_id = b.user_id and l.day >= date_trunc('month', v_today)::date) as season,
                   (select s.days from public.game_streak(b.user_id, v_today) s) as streak
              from public.game_boards b
             where b.opted_in
               and (b.user_id = uid or b.user_id in (select f.friend_id from public.friendships f where f.user_id = uid))
               and exists (select 1 from public.game_boards me where me.user_id = uid and me.opted_in)) x
  );
end $$;

-- Grants: the internals are for these functions only (they take any user id); the pure helpers and the person's own
-- calls are for signed-in users. Supabase grants new functions to anon by default, so revoke first.
revoke execute on function public.game_streak(uuid, date, boolean), public.game_award_day(uuid, date, int) from public, anon, authenticated;
revoke execute on function public.game_level(int), public.game_rank(int), public.game_season_rank(int), public.game_sync(int),
  public.game_read_chapter(int, int), public.board_join(text), public.board_leave(), public.board_add(text), public.board_remove(text),
  public.board_list(int) from public, anon;
grant execute on function public.game_level(int), public.game_rank(int), public.game_season_rank(int), public.game_sync(int),
  public.game_read_chapter(int, int), public.board_join(text), public.board_leave(), public.board_add(text), public.board_remove(text),
  public.board_list(int) to authenticated;
