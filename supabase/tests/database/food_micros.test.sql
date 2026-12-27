-- Micronutrient columns on foods (IFCT 2017): readable by app roles, never writable, no negative values,
-- and a source 0 is stored as null (no value), not as zero.
begin;
select plan(9);

select is((select calcium_mg from public.foods where code = 'A013'), 10.93::numeric, 'brown rice calcium per 100 g as in IFCT 2017');
select is((select count(*) from public.foods where source = 'ifct2017' and (folate_ug = 0 or vitamin_c_mg = 0 or iron_mg = 0))::int, 0, 'no stored IFCT zeros: an IFCT 0 means no value and is null (a USDA 0 is a measured value and stays)');
select throws_ok($$update public.foods set iron_mg = -1 where code = 'A013'$$, '23514', null, 'negative values rejected');

-- Vitamin A, B12 and the foods of the wider meal planner (20261227100000).
select is((select calcium_mg from public.foods where code = 'FDC172223'), 566::numeric, 'fresh white cheese (paneer) calcium per 100 g');
select is((select vitamin_b12_ug from public.foods where code = 'FDC171284'), 0.37::numeric, 'curd carries its vitamin B12');
select is((select count(*) from public.foods where tags && array['beef', 'pork'])::int, 0, 'the new foods hold no beef or pork');
select throws_ok($$update public.foods set vitamin_b12_ug = -1 where code = 'FDC171284'$$, '23514', null, 'negative vitamins rejected');

set local role authenticated;
select lives_ok($$select iron_mg, folate_ug from public.foods limit 1$$, 'authenticated can read micronutrients');
select throws_ok($$update public.foods set iron_mg = 1 where code = 'A013'$$, '42501', null, 'authenticated cannot change food values');

select * from finish();
rollback;
