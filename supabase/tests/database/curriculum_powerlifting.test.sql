-- Powerlifting level ladder (20261222200000) and the Handbook review fixes (20261222100000).
begin;
select plan(8);

select is((select count(*)::int from public.curriculum_levels where goal = 'powerlifting'), 5, 'five powerlifting levels');
select is((select min(level)::int from public.curriculum_levels where goal = 'powerlifting'), 0, 'starts at Level 0');
select is((select max(level)::int from public.curriculum_levels where goal = 'powerlifting'), 4, 'ends at Level 4');
select is((select curriculum from public.goal_catalog where id = 'powerlifting'), true, 'powerlifting is marked as having a curriculum');
select is(
  (select count(*)::int from public.curriculum_levels where goal = 'powerlifting' and (cardinality(practice) = 0 or advance_when = '')),
  0, 'every level has practice and a pass rule');

select ok(
  (select body_md like '%explosive strength grew less, mainly when both were in the same session%' from public.handbook_chapters where slug = 'heart-rate-calories'),
  'the cardio and gains line matches Schumann 2022');
select ok(
  (select body_md like '%(who actually lost about 1%' from public.handbook_chapters where slug = 'weight-change-answers'),
  'the weight-loss rate line matches Garthe 2011');

set local role anon;
select is((select count(*)::int from public.curriculum_levels where goal = 'powerlifting'), 5, 'an anonymous reader sees the ladder');
reset role;

select * from finish();
rollback;
