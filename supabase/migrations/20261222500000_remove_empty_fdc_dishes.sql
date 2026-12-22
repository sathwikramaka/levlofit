-- Remove the 16 USDA FNDDS survey dishes that 20261129200000_foods_fdc_cooked loaded with every nutrient empty
-- (on-screen test 2026-12-22: any of them in a search result made the app's food search fail). No food_log or
-- recipe_items row used them when this was written (checked live, 2026-12-22). They come back, with values, when the
-- builder is re-run from the USDA download. The guard stops the migration instead of deleting anything a person logged.
do $$
begin
  if exists (select 1 from public.food_log l join public.foods f on f.code = l.food_code
             where f.source = 'usda_fdc' and f.kcal is null and f.protein_g is null and f.fat_g is null and f.carb_g is null)
     or exists (select 1 from public.recipe_items r join public.foods f on f.code = r.food_code
             where f.source = 'usda_fdc' and f.kcal is null and f.protein_g is null and f.fat_g is null and f.carb_g is null) then
    raise exception 'empty USDA dishes are still referenced; nothing removed';
  end if;
end $$;

delete from public.foods
where source = 'usda_fdc' and kcal is null and protein_g is null and fat_g is null and carb_g is null
  and code in ('FDC2706437', 'FDC2706460', 'FDC2706538', 'FDC2707427', 'FDC2707431', 'FDC2707613', 'FDC2707713', 'FDC2707715',
               'FDC2708346', 'FDC2708347', 'FDC2708730', 'FDC2708985', 'FDC2709128', 'FDC2709129', 'FDC2710066', 'FDC2710067');
