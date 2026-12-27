// POST /generate-plan
// Reads the user's saved answers, protocol settings and assessed goal levels (RLS as the user), runs the plan
// engine, adds the coach's level-by-level roadmap built from the curriculum checks (rules, no language model),
// stores an immutable plan snapshot and opens the dashboard gate. Every number comes from the engine.
import { withSupabase } from 'npm:@supabase/server@1.9.1';
import { ageFromBirthYear, buildRoadmap, generatePlan, type LevelRow, validateInput } from '../_shared/plan-engine.ts';
import { FOOD_PICKS, foodAnswers, type PastCheckin } from '../_shared/checkins.ts';
import { keepRun, planRun, runGoal } from '../_shared/run-plan.ts';
import { checkLimits, LIMITS, outdatedApp, rateRefusal } from '../_shared/rate.ts';

// Levels 4 and 5 need a tested pass, which has no server path yet; a client-written level is never trusted above 3.
export const MAX_SELF_ASSESSED_LEVEL = 3;

/** Lunch and dinner made with no stove, or in under 10 minutes: the app's menu then has fewer protein foods (diet_plan.dart
 * equipmentOf and canMake). A hostel mess that gives both cooks for them. */
function noStove(d: Record<string, unknown>): boolean {
  const list = (d.kitchen_equipment as string[] | null) ?? [], mess = (d.mess_meals as string[] | null) ?? [];
  if (mess.includes('lunch') && mess.includes('dinner')) return false;
  if (d.cook_time === 'minimal') return true;
  if (/stove|\bgas\b|induction|hot ?plate|cook ?top|burner/i.test(String(d.kitchen_other ?? ''))) return false;
  if (list.length) return !list.includes('stove') && !list.includes('induction');
  return d.kitchen === 'no_stove' || (!d.kitchen && mess.length > 0);
}

export default {
  fetch: withSupabase({ auth: 'user' }, async (req, ctx) => {
    if (req.method !== 'POST') return Response.json({ error: 'Method not allowed' }, { status: 405 });
    const outdated = outdatedApp(req);
    if (outdated) return outdated;
    const userId = ctx.userClaims!.id;
    const rate = await checkLimits(ctx.supabase, [LIMITS.planDay]);
    if (rate !== 'ok') return rateRefusal(rate, 'You have rebuilt your plan many times today. Try again tomorrow.');

    const [profile, goals, diet, levels, talks] = await Promise.all([
      ctx.supabase.from('profiles').select('display_name, birth_year, sex, height_cm, weight_kg, weight_goal, body_type, days_per_week, session_minutes, daily_activity, sleep_hours, health_flags, injuries, equipment, equipment_items, training_days, training_time').eq('id', userId).single(),
      ctx.supabase
        .from('user_goals')
        .select('goal, experience, goal_catalog(name, kind, coach_led_from_level)')
        .eq('user_id', userId)
        .order('priority', { ascending: true }),
      ctx.supabase.from('dietary_profiles').select('diet_type, restrictions, other_restrictions, supplements, diet_pace, health_conditions, budget_tier, budget_max_inr, kitchen, kitchen_equipment, kitchen_other, cook_time, mess_meals').eq('user_id', userId).maybeSingle(),
      ctx.supabase.from('goal_levels').select('goal, level').eq('user_id', userId),
      // What they said in the coach's food check-ins: foods they will not eat, and whether the protein target is too much.
      ctx.supabase.from('coach_checkins').select('kind, created_at, answered_at, dismissed_at, answers').eq('user_id', userId).in('kind', ['food_setup', 'food_off']).order('created_at', { ascending: false }).limit(50),
    ]);
    // A failed levels read would silently plan from the self-rating instead of the assessed level: fail, save nothing.
    if (profile.error || goals.error || diet.error || levels.error || talks.error) return Response.json({ error: 'Could not read your answers' }, { status: 500 });
    if (!profile.data.birth_year || !diet.data) return Response.json({ error: 'Finish onboarding first' }, { status: 409 });
    // A goal without its catalogue row (removed from the catalogue, or not readable) cannot be planned.
    if (goals.data.some((g) => !g.goal_catalog)) {
      console.error(JSON.stringify({ event: 'goal_catalog_missing' }));
      return Response.json({ error: 'One of your goals is no longer available. Edit your goals and try again.' }, { status: 409 });
    }

    const assessed = new Map((levels.data ?? []).map((l) => [l.goal as string, Math.min(l.level as number, MAX_SELF_ASSESSED_LEVEL)]));
    const p = profile.data, food = foodAnswers((talks.data ?? []) as PastCheckin[]);
    let input;
    try {
      input = validateInput({
        ageYears: ageFromBirthYear(p.birth_year),
        sex: p.sex,
        heightCm: Number(p.height_cm),
        weightKg: Number(p.weight_kg),
        weightGoal: p.weight_goal,
        goals: goals.data.map((g) => {
          const c = g.goal_catalog as unknown as { name: string; kind: string; coach_led_from_level: number | null };
          return {
            goal: g.goal,
            experience: g.experience,
            name: c.name,
            kind: c.kind,
            coachLedFromLevel: c.coach_led_from_level,
            ...(assessed.has(g.goal) ? { currentLevel: assessed.get(g.goal) } : {}),
          };
        }),
        diet: diet.data.diet_type,
        restrictions: diet.data.restrictions,
        otherRestrictions: diet.data.other_restrictions,
        // 2.0 intake (null when the user answered before these questions existed)
        bodyType: p.body_type ?? undefined,
        daysPerWeek: p.days_per_week ?? undefined,
        sessionMinutes: p.session_minutes ?? undefined,
        dailyActivity: p.daily_activity ?? undefined,
        sleepHours: p.sleep_hours == null ? undefined : Number(p.sleep_hours),
        healthFlags: p.health_flags,
        injuries: p.injuries ?? undefined,
        equipment: p.equipment ?? undefined,
        equipmentItems: p.equipment_items,
        supplements: diet.data.supplements,
        // The food budget sets how much protein food can bring (3.14); an own amount under Rs 150 a day is the lowest band, as in
        // the app's menu (diet_plan.dart budgetTier).
        budget: diet.data.budget_tier === 'custom' ? (diet.data.budget_max_inr != null && diet.data.budget_max_inr < 150 ? 'low' : 'medium') : diet.data.budget_tier ?? undefined,
        noStove: noStove(diet.data),
        pace: diet.data.diet_pace ?? undefined,
        // Build my plate health conditions (migration 20261029100000); absent before it, so older rows plan as before.
        conditions: diet.data.health_conditions ?? undefined,
        // Training weekdays and time (migration 20261029300000); absent before it, so older rows plan as before.
        trainingDays: p.training_days ?? undefined,
        trainingTime: p.training_time ?? undefined,
        dislikes: food.avoid.length ? food.avoid.flatMap((x) => FOOD_PICKS[x].keepOut) : undefined,
        proteinStep: food.lowTarget ? 'low' : undefined,
      });
    } catch (e) {
      // The plan engine's own checks throw a plain Error with a readable reason; anything else (a TypeError from an
      // unexpected shape) is logged and answered generically, so internals never reach the app.
      if (e instanceof Error && e.constructor === Error) return Response.json({ error: e.message }, { status: 400 });
      console.error(JSON.stringify({ event: 'plan_input_unexpected', kind: e instanceof Error ? e.name : typeof e }));
      return Response.json({ error: 'Could not read your answers' }, { status: 400 });
    }

    const plan = generatePlan(input);
    // The coach's path: curriculum level checks for each goal, assembled by rules.
    const checks = await ctx.supabase.from('curriculum_levels').select('goal, level, title, practice, advance_when').in('goal', plan.goals.map((g) => g.goal));
    // A failed read would silently store a plan without its level checks; fail before saving instead.
    if (checks.error) return Response.json({ error: 'Could not build your plan' }, { status: 500 });
    // The running plan goes on from where the runner is (run-plan.ts); a failed read must not send them back to the start.
    const today = new Date().toISOString().slice(0, 10), runner = runGoal(plan as unknown as Record<string, unknown>);
    if (runner) {
      const [old, runs] = await Promise.all([
        ctx.supabase.from('generated_plans').select('plan').eq('user_id', userId).order('created_at', { ascending: false }).limit(1).maybeSingle(),
        ctx.supabase.from('workout_logs').select('performed_on, goal, rpe, notes').eq('user_id', userId).gte('performed_on', new Date(Date.now() - 371 * 864e5).toISOString().slice(0, 10)).limit(1000),
      ]);
      if (old.error || runs.error) return Response.json({ error: 'Could not build your plan' }, { status: 500 });
      const held = plan.medicalHold === true || (p.health_flags ?? []).includes('pregnancy');
      const was = old.data ? planRun(old.data.plan as Record<string, unknown>, (runs.data ?? []).map((w) => ({ day: w.performed_on as string, goal: w.goal as string | null, rpe: w.rpe as number | null, notes: w.notes as string | null })), today, { sessionMinutes: p.session_minutes ?? null, held }) : null;
      const before = (old.data?.plan ?? {}) as Record<string, unknown>;
      runner.run = keepRun(was, runner.startLevel ?? 0, runGoal(before)?.startLevel ?? 0, today, held || before.medicalHold === true);
    }
    const stored = { ...plan, roadmap: buildRoadmap(plan, (checks.data ?? []) as LevelRow[], new Set(assessed.keys())) };

    // One transaction: the plan and the dashboard gate are saved together; a retry with the same answers within two
    // minutes gets the plan already stored instead of a duplicate (migration 20261103200000_save_generated_plan).
    const saved = await ctx.supabaseAdmin.rpc('save_generated_plan', { p_user: userId, p_engine: plan.engineVersion, p_input: input, p_plan: stored });
    const row = (saved.data as { id: string }[] | null)?.[0];
    if (saved.error || !row) {
      console.error(JSON.stringify({ event: 'plan_save_failed', code: saved.error?.code ?? 'no_row' }));
      return Response.json({ error: 'Could not save plan' }, { status: 500 });
    }

    return Response.json({ id: row.id, plan: stored }, { status: 201 });
  }),
};
