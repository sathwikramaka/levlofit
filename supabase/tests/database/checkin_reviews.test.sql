-- pgTAP tests for 20261225400000_checkin_reviews.sql.
-- Run locally: supabase test db (throwaway stack).
begin;
create extension if not exists pgtap with schema extensions;
select plan(6);

insert into auth.users (id, email) values ('00000000-0000-0000-0000-00000000fb01', 'review@test.local'), ('00000000-0000-0000-0000-00000000fb02', 'other@test.local');

select lives_ok($$ insert into public.coach_checkins (user_id, kind, reason) values ('00000000-0000-0000-0000-00000000fb01', 'weekly_review', 'x') $$, 'a weekly review can be raised');
select lives_ok($$ insert into public.coach_checkins (user_id, kind, reason) values ('00000000-0000-0000-0000-00000000fb01', 'monthly_review', 'x') $$, 'a monthly review can be raised');
select lives_ok($$ insert into public.coach_checkins (user_id, kind, reason) values ('00000000-0000-0000-0000-00000000fb01', 'week_one', 'x') $$, 'the older kinds still work');
select throws_ok($$ insert into public.coach_checkins (user_id, kind, reason) values ('00000000-0000-0000-0000-00000000fb01', 'daily_nag', 'x') $$, '23514', null, 'an unknown kind is still refused');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000fb02","role":"authenticated"}', true);
select is((select count(*) from public.coach_checkins where user_id = '00000000-0000-0000-0000-00000000fb01'), 0::bigint, 'nobody reads another person''s reviews');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000fb01","role":"authenticated"}', true);
select is((select count(*) from public.coach_checkins where kind like '%review'), 2::bigint, 'the person reads their own');
reset role;

select * from finish();
rollback;
