-- pgTAP tests for 20261225300000_gain_weight_goal.sql.
-- Run locally: supabase test db (throwaway stack).
begin;
create extension if not exists pgtap with schema extensions;
select plan(8);

insert into auth.users (id, email) values ('00000000-0000-0000-0000-00000000fa01', 'gain@test.local');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000fa01","role":"authenticated"}', true);
select lives_ok($$ update public.profiles set weight_goal = 'gain' where id = '00000000-0000-0000-0000-00000000fa01' $$, 'the person may choose Gain weight');
select is((select weight_goal from public.profiles where id = '00000000-0000-0000-0000-00000000fa01'), 'gain', 'and it is saved');
select lives_ok($$ update public.profiles set weight_goal = 'bulk' where id = '00000000-0000-0000-0000-00000000fa01' $$, 'the older goals still work');
select throws_ok($$ update public.profiles set weight_goal = 'crash' where id = '00000000-0000-0000-0000-00000000fa01' $$, '23514', null, 'an unknown goal is still refused');
select lives_ok($$ update public.profiles set health_flags = array['unplanned_loss'] where id = '00000000-0000-0000-0000-00000000fa01' $$, 'weight lost without trying can be saved');
select throws_ok($$ update public.profiles set health_flags = array['flu'] where id = '00000000-0000-0000-0000-00000000fa01' $$, '23514', null, 'an unknown flag is still refused');
reset role;

select lives_ok($$ insert into public.plan_changes (user_id, field, value, from_value) values ('00000000-0000-0000-0000-00000000fa01', 'weight_goal', 'gain', 'bulk') $$, 'the coach may propose Gain weight');
select throws_ok($$ insert into public.plan_changes (user_id, field, value) values ('00000000-0000-0000-0000-00000000fa01', 'weight_goal', 'crash') $$, '23514', null, 'an unknown body goal is still refused');

select * from finish();
rollback;
