begin;
select plan(4);
select is((select count(*) from public.foods where tags && array['beef','pork']::text[])::int, 0, 'no beef or pork food rows (owner rule)');
select is((select count(*) from public.foods where kcal is null and protein_g is null and fat_g is null and carb_g is null)::int, 0, 'no food row without any nutrient values (they break the diary search)');
select is((select count(*) from public.foods where source = 'usda_fdc' and not suggestible and source_ref >= '2700000' and kcal > 0 and protein_g > 0 and fat_g > 0 and carb_g > 0)::int, 16, 'the 16 USDA Indian dishes have energy, protein, fat and carbohydrate, and stay out of meal plans');
select is((select count(*) from public.foods where code in ('FDC2707427', 'FDC2708730', 'FDC2707431', 'FDC2710067', 'FDC2706460') and 'dairy' = any(tags))::int, 5, 'dal, samosa and the curries carry the dairy tag their USDA recipes need');
select * from finish();
rollback;
