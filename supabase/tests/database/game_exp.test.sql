-- pgTAP tests for 20261129100000_game_exp.sql: EXP from logs (idempotent, capped, taken back), the plan rules (rest
-- days, food within 10%), streaks with freezes, the streak bonus, levels and ranks, badges, and the opt-in friends board.
-- Run locally: supabase test db (throwaway stack). Offset 0, so "today" is the UTC date.
begin;
create extension if not exists pgtap with schema extensions;
select plan(46);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a1', 'g1@test.local'),
  ('00000000-0000-0000-0000-0000000000a2', 'g2@test.local'),
  ('00000000-0000-0000-0000-0000000000a3', 'g3@test.local');
insert into public.exercises (id, name, gif_url) values ('test_squat', 'Test squat', 'https://example.test/x.gif') on conflict do nothing;
update public.profiles set sex = 'male', weight_kg = 70 where id = '00000000-0000-0000-0000-0000000000a1';
insert into public.generated_plans (user_id, engine_version, input, plan) values
  ('00000000-0000-0000-0000-0000000000a1', 'test', '{}', '{"trainingDaysPerWeek": 5, "nutrition": {"energyKcal": 2000}}'),
  ('00000000-0000-0000-0000-0000000000a2', 'test', '{}', '{"trainingDaysPerWeek": 6, "nutrition": {"energyKcal": 2000}}');

-- Level curve and ranks.
select results_eq($$ select * from public.game_level(0) $$, $$ values (1, 0, 200) $$, 'a new account is level 1 with 200 to go');
select results_eq($$ select * from public.game_level(449) $$, $$ values (2, 249, 250) $$, 'level 2 needs 250 more');
select results_eq($$ select * from public.game_level(450) $$, $$ values (3, 0, 300) $$, '450 EXP is level 3');
select is(public.game_rank(19) || ',' || public.game_rank(20) || ',' || public.game_rank(100), 'silver,gold,legend', 'ranks follow the level bands');
select is(public.game_season_rank(499) || ',' || public.game_season_rank(3000), 'iron,gold', 'season ranks follow the month bands');

-- Person 1 logs a full day today.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);
insert into public.workout_logs (user_id, performed_on, goal) values ('00000000-0000-0000-0000-0000000000a1', (now() at time zone 'UTC')::date, 'strength');
insert into public.water_intake (taken_at, ml) values (now(), 1200), (now(), 1200); -- 2.4 L: 2.0 L + 400 ml on a training day
insert into public.food_log (day, meal, food_code, grams)
select (now() at time zone 'UTC')::date, 'lunch', f.code, round(200000.0 / f.kcal, 1) from public.foods f where f.kcal >= 100 order by f.code limit 1;
insert into public.daily_checkins (day, energy) values ((now() at time zone 'UTC')::date, 4);
insert into public.habit_logs (day, habit) values ((now() at time zone 'UTC')::date, 'steps'), ((now() at time zone 'UTC')::date, 'sleep');
insert into public.set_logs (performed_on, exercise_id, set_no, reps, kg)
select d, 'test_squat', 1, 5, kg
  from (values ((now() at time zone 'UTC')::date - 5, 40), ((now() at time zone 'UTC')::date, 50)) v (d, kg);
insert into public.goal_levels (goal, level) select g.id, 2 from public.goal_catalog g order by g.id limit 1;
select lives_ok($$ select public.game_read_chapter((select min(id) from public.handbook_chapters), 0) $$, 'a finished chapter is recorded');
select lives_ok($$ select public.game_read_chapter((select min(id) from public.handbook_chapters), 0) $$, 'reading it again is fine');
select is((select count(*)::int from public.handbook_reads), 1, 'a chapter is recorded once');

select lives_ok($$ select public.game_sync(0) $$, 'sync runs');
select results_eq($$ select action, ref = '', exp::int from public.exp_ledger where action not in ('level', 'badge', 'pb', 'handbook', 'habit') order by action $$,
  $$ values ('checkin', true, 10), ('diet', true, 40), ('water', true, 15), ('workout', true, 50) $$, 'session, food, water and check-in each earn once');
select results_eq($$ select ref, exp::int from public.exp_ledger where action = 'habit' order by ref $$,
  $$ values ('sleep', 5), ('steps', 15) $$, 'habits earn, steps more');
select is((select count(*)::int from public.exp_ledger where action = 'pb'), 1, 'a heavier top set than before is a personal best');
select is((select count(*)::int from public.exp_ledger where action = 'handbook'), 1, 'the chapter earns');
select is((select exp::int from public.exp_ledger where action = 'level'), 100, 'a level check earns 100');
select results_eq($$ select ref from public.exp_ledger where action = 'badge' order by ref $$,
  $$ values ('first_level'), ('first_workout') $$, 'first session and first level check unlock badges');
select is((public.game_sync(0) ->> 'total')::int, 355, 'syncing again adds nothing: 155 for the day, 100 for the level, 100 in badges');
select is((public.game_sync(0) ->> 'level')::int, 2, '355 EXP is level 2');
select is(public.game_sync(0) -> 'streak' ->> 'days', '1', 'today starts a streak');
select ok((public.game_sync(0) -> 'challenge' ->> 'target')::int > 0, 'a weekly challenge is set');
select is((public.game_sync(0) -> 'season' ->> 'exp')::int, 355, 'this month''s season counts the EXP');

-- A deleted session takes its EXP back; badges and the level check stay.
delete from public.workout_logs;
select is((public.game_sync(0) ->> 'total')::int, 305, 'a deleted session takes back its 50');
select is((select count(*)::int from public.exp_ledger where action = 'badge'), 2, 'badges stay');

select throws_ok($$ insert into public.exp_ledger (user_id, day, action, exp) values ('00000000-0000-0000-0000-0000000000a1', current_date, 'workout', 1000) $$,
  '42501', null, 'nobody can write EXP directly');
select throws_ok($$ select public.game_award_day('00000000-0000-0000-0000-0000000000a1', current_date, 0) $$, '42501', null, 'the day calculator is not callable');
select throws_ok($$ select * from public.game_streak('00000000-0000-0000-0000-0000000000a2', current_date) $$, '42501', null, 'nobody can read another person''s streak');
select throws_ok($$ select public.game_sync(2000) $$, '22023', null, 'an impossible time zone is refused');
select throws_ok($$ select * from public.game_boards $$, '42501', null, 'the board table is not readable directly');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a2","role":"authenticated"}', true);
select is((select count(*)::int from public.exp_ledger), 0, 'another person cannot read the EXP');

-- Friends board: opt-in on both sides.
select is(public.board_add('ABCDEF12'), 'join_first', 'adding needs joining first');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);
select throws_ok($$ select public.board_join('x') $$, '22023', null, 'a one-letter board name is refused');
select is(public.board_join('Arjun') ->> 'name', 'Arjun', 'joining sets the board name');
select is(public.board_add(public.game_sync(0) -> 'board' ->> 'code'), 'self', 'your own code is not a friend');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a2","role":"authenticated"}', true);
select lives_ok($$ select public.board_join('Meera') $$, 'a second person joins');
select is(public.board_add('00000000'), 'not_found', 'an unknown code finds nobody');
reset role;
select set_config('test.code', (select code from public.game_boards where user_id = '00000000-0000-0000-0000-0000000000a1'), true);
set local role authenticated;
select is(public.board_add(current_setting('test.code')), 'added', 'a friend code adds the friend');
select results_eq($$ select x ->> 'name', (x ->> 'me')::boolean, x ? 'season_exp' from jsonb_array_elements(public.board_list(0)) x order by 1 $$,
  $$ values ('Arjun', false, true), ('Meera', true, true) $$, 'the board shows both, with month EXP');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);
select lives_ok($$ select public.board_leave() $$, 'leaving the board works');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a2","role":"authenticated"}', true);
select is(jsonb_array_length(public.board_list(0)), 1, 'someone who left disappears from friends'' boards');
select is((select count(*) from generate_series(1, 25) g, lateral (select public.board_add(case when g > 0 then '00000000' end) r) x where x.r = 'limit')::int, 7,
  'adding is limited to 20 tries a day (2 used already)');

reset role;
set local role anon;
select throws_ok($$ select public.game_sync(0) $$, '42501', null, 'anon cannot sync');
reset role;

-- Plan rules, on fixed days (a Wednesday and Thursday): a 6-day plan has room for one rest day a week, and eating
-- under the target earns nothing.
insert into public.daily_checkins (user_id, day, workout) values
  ('00000000-0000-0000-0000-0000000000a2', '2026-11-25', 'rest'), ('00000000-0000-0000-0000-0000000000a2', '2026-11-26', 'rest');
insert into public.food_log (user_id, day, meal, food_code, grams)
select '00000000-0000-0000-0000-0000000000a2', '2026-11-25', 'lunch', f.code, round(100000.0 / f.kcal, 1) from public.foods f where f.kcal >= 100 order by f.code limit 1;
select public.game_award_day('00000000-0000-0000-0000-0000000000a2', '2026-11-25', 0);
select public.game_award_day('00000000-0000-0000-0000-0000000000a2', '2026-11-26', 0);
select is((select count(*)::int from public.exp_ledger where user_id = '00000000-0000-0000-0000-0000000000a2' and action = 'rest'), 1,
  'rest days earn only as many as the plan leaves');
select is((select count(*)::int from public.exp_ledger where user_id = '00000000-0000-0000-0000-0000000000a2' and action = 'diet'), 0,
  'eating half the target earns nothing');

-- Streaks: 7 days earn a freeze, a missed day spends it, a second missed day resets.
insert into public.exp_ledger (user_id, day, action, exp)
select '00000000-0000-0000-0000-0000000000a3', d::date, 'checkin', 10 from generate_series(date '2026-06-01', date '2026-06-07', interval '1 day') d;
insert into public.exp_ledger (user_id, day, action, exp) values ('00000000-0000-0000-0000-0000000000a3', '2026-06-09', 'checkin', 10);
select results_eq($$ select * from public.game_streak('00000000-0000-0000-0000-0000000000a3', '2026-06-09') $$,
  $$ values (8, 0, 8) $$, 'a freeze covers one missed day');
insert into public.exp_ledger (user_id, day, action, exp) values ('00000000-0000-0000-0000-0000000000a3', '2026-06-12', 'checkin', 10);
select results_eq($$ select * from public.game_streak('00000000-0000-0000-0000-0000000000a3', '2026-06-12') $$,
  $$ values (1, 0, 8) $$, 'two missed days without a freeze start again');
select results_eq($$ select days from public.game_streak('00000000-0000-0000-0000-0000000000a3', '2026-06-13') $$,
  $$ values (1) $$, 'a day not over yet does not break it');

-- Streak bonus: 14 days in a row before today gives +20%.
insert into public.exp_ledger (user_id, day, action, exp)
select '00000000-0000-0000-0000-0000000000a3', d::date, 'checkin', 10 from generate_series(date '2026-08-01', date '2026-08-14', interval '1 day') d;
insert into public.daily_checkins (user_id, day, energy) values ('00000000-0000-0000-0000-0000000000a3', '2026-08-15', 3);
select public.game_award_day('00000000-0000-0000-0000-0000000000a3', '2026-08-15', 0);
select results_eq($$ select action, exp::int from public.exp_ledger where user_id = '00000000-0000-0000-0000-0000000000a3' and day = '2026-08-15' order by action $$,
  $$ values ('checkin', 10), ('streak', 2) $$, 'two full streak weeks add 20%');

select * from finish();
rollback;
