-- pgTAP tests for 20261222300000_coach_intake.sql.
-- Run locally: supabase test db (throwaway stack).
begin;
create extension if not exists pgtap with schema extensions;
select plan(17);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000e1', 'ci1@test.local'),
  ('00000000-0000-0000-0000-0000000000e2', 'ci2@test.local');

-- Health screen: the new PAR-Q+ and India answers are accepted, an unknown one is refused.
select lives_ok($$ update public.profiles set health_flags = array['diabetes', 'bone_joint', 'recent_birth'] where id = '00000000-0000-0000-0000-0000000000e1' $$,
  'the new health answers are accepted');
select throws_ok($$ update public.profiles set health_flags = array['flu'] where id = '00000000-0000-0000-0000-0000000000e1' $$,
  '23514', null, 'an unknown health answer is refused');

-- Rows the server writes (service role in coach-chat; here as the table owner).
insert into public.coach_checkins (user_id, kind, reason) values ('00000000-0000-0000-0000-0000000000e1', 'week_one', '3 workouts logged');
select throws_ok($$ insert into public.coach_checkins (user_id, kind, reason) values ('00000000-0000-0000-0000-0000000000e1', 'week_one', 'again') $$,
  '23505', null, 'only one open check-in of a kind');
select throws_ok($$ insert into public.coach_checkins (user_id, kind, reason) values ('00000000-0000-0000-0000-0000000000e1', 'birthday', 'x') $$,
  '23514', null, 'an unknown kind is refused');
select lives_ok($$ insert into public.coach_checkins (user_id, kind, reason) values ('00000000-0000-0000-0000-0000000000e1', 'about_you', 'first session logged') $$,
  'about_you is a kind (20261222800000)');
delete from public.coach_checkins where kind = 'about_you'; -- keeps the counts below as they were
select throws_ok($$ insert into public.coach_checkins (user_id, kind, reason, answered_at, dismissed_at) values ('00000000-0000-0000-0000-0000000000e1', 'pain', 'x', now(), now()) $$,
  '23514', null, 'a check-in is answered or dismissed, not both');
insert into public.fitness_tests (user_id, test, value, variant) values ('00000000-0000-0000-0000-0000000000e1', 'pushup_max', 12, 'full');
select throws_ok($$ insert into public.fitness_tests (user_id, test, value) values ('00000000-0000-0000-0000-0000000000e1', 'pushup_max', -1) $$,
  '23514', null, 'a negative result is refused');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000e1","role":"authenticated"}', true);
select is((select count(*)::int from public.coach_checkins), 1, 'the person reads their own check-ins');
select is((select count(*)::int from public.fitness_tests), 1, 'the person reads their own test results');
select throws_ok($$ insert into public.coach_checkins (user_id, kind, reason) values ('00000000-0000-0000-0000-0000000000e1', 'pain', 'x') $$,
  '42501', null, 'the app cannot write check-ins (coach-chat checks the answers)');
select throws_ok($$ update public.fitness_tests set value = 99 $$, '42501', null, 'the app cannot change a test result');
select ok(public.check_rate('web_search_day', 5, interval '1 day'), 'the web search bucket exists');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000e2","role":"authenticated"}', true);
select is((select count(*)::int from public.coach_checkins), 0, 'another person cannot read the check-ins');
select is((select count(*)::int from public.fitness_tests), 0, 'another person cannot read the test results');
delete from public.coach_checkins;
reset role;
select is((select count(*)::int from public.coach_checkins where user_id = '00000000-0000-0000-0000-0000000000e1'), 1, 'another person''s delete removes nothing');
select is((select per_day from public.ai_daily_caps where bucket = 'web_search_day'), 30, 'web search is capped at 30 a day across the app');

set local role anon;
select throws_ok($$ select * from public.fitness_tests $$, '42501', null, 'anon has no access');
reset role;

select * from finish();
rollback;
