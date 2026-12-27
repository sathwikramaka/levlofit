-- pgTAP tests for 20261227300000_sport_sessions.sql.
-- Run locally: supabase test db (throwaway stack).
begin;
create extension if not exists pgtap with schema extensions;
select plan(4);

select is((select count(*)::int from public.exercises where id in ('ZA8b5hc','rg59QCH','g9AsZ8P','yCvYdi7','LHWF7us','uTBt1HV','rmEukuS','HMzLjXx','i5cEhka','A9qxk2F','nqs5HGV','UpWmA5E','K1vlode','zG0zs85','J6Dx1Mu','eZyBC3j')), 16, 'every new move can be logged');
select is((select array_agg(level::int order by level) from public.curriculum_levels where goal = 'kettlebell'), array[0,1,2,3,4], 'kettlebell has levels 0 to 4');
select ok((select curriculum from public.goal_catalog where id = 'kettlebell'), 'and is marked as having them');
select is((select count(*)::int from public.goal_catalog where id in ('yoga','mobility','hyrox','functional_fitness')), 4, 'goals no longer offered stay, for people who already have one');

select * from finish();
rollback;
