begin;
select plan(1);
select is((select count(*) from public.foods where tags && array['beef','pork']::text[])::int, 0, 'no beef or pork food rows (owner rule)');
select * from finish();
rollback;
