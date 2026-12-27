begin;
select plan(5);
select is((select count(*) from public.foods where tags && array['beef','pork']::text[])::int, 0, 'no beef or pork food rows (owner rule)');
select is((select count(*) from public.foods where kcal is null and protein_g is null and fat_g is null and carb_g is null)::int, 0, 'no food row without any nutrient values (they break the diary search)');
select is((select count(*) from public.foods where source = 'levlofit_recipe' and not suggestible and code >= 'FDC2700000' and kcal > 0 and protein_g > 0 and fat_g > 0 and carb_g > 0)::int, 16, 'the 16 Indian dishes have energy, protein, fat and carbohydrate, and stay out of meal plans');
select is((select count(*) from public.foods where source = 'levlofit_recipe' and ('dairy' = any(tags)) <> (source_note ~* 'yogurt|butter')::boolean)::int, 0, 'a home recipe carries the dairy tag exactly when curd or ghee is in it');
select is((select count(*) from public.foods where source = 'levlofit_recipe' and ('gluten' = any(tags)) <> (source_note ~* 'wheat flour|semolina')::boolean)::int, 0, 'and the gluten tag exactly when wheat is in it');
select * from finish();
rollback;
