begin;
select plan(2);
select is((select count(*) from public.foods where tags && array['beef','pork']::text[])::int, 0, 'no beef or pork food rows (owner rule)');
select is((select count(*) from public.foods where kcal is null and protein_g is null and fat_g is null and carb_g is null)::int, 0, 'no food row without any nutrient values (they break the diary search)');
select * from finish();
rollback;
