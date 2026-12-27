-- Remove the 33 IFCT 2017 beef and pork foods (codes O025 to O057, tagged beef or pork; added by
-- 20260929170000). Owner rule: Levlofit never offers beef or pork. They were already hidden from the food search;
-- no food_log or recipe_items row used them when this was written (checked live, 2026-12-22). The guard below
-- stops the migration instead of deleting anything a person has logged.
do $$
begin
  if exists (select 1 from public.food_log l join public.foods f on f.code = l.food_code where f.tags && array['beef','pork']::text[])
     or exists (select 1 from public.recipe_items r join public.foods f on f.code = r.food_code where f.tags && array['beef','pork']::text[]) then
    raise exception 'beef or pork foods are still referenced; nothing removed';
  end if;
end $$;

delete from public.foods where tags && array['beef','pork']::text[];
