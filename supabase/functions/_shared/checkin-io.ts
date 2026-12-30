// Reads and writes for coach check-ins (checkins.ts holds the rules). Used by coach-chat:
//   POST { checkin: 'due' }                    -> { checkin: { id, kind, title, intro, reason, questions } | null }
//   POST { answerCheckin: { id, answers } }    -> { note, rebuild, next, levels }
//   POST { dismissCheckin: id }                -> { dismissed: true }
// Check-in rows and test results are written by the server only (service role), after the answers are checked here;
// settings go through the person's own client (their row-level rights), like a save from Protocol.
import { planRun, runGoal, testsForRunner } from './run-plan.ts';
import { applyAnswers, cardFor, plannedDays, type CheckinFacts, type CheckinKind, CHECKIN_KINDS, cleanAnswers, rangeProblem, painLately, dueCheckin, foodAnswers, levelUpLine, type PastCheckin, DAY_MS } from './checkins.ts';
import { summariseFoodLog } from './coach-context.ts';
import { isReview } from './reviews.ts';
import { proteinOutdated } from './plan-change.ts';
import { DOCTOR_FIRST, foodInputs, heldFlags, injuredTests } from './plan-engine.ts';

// deno-lint-ignore no-explicit-any
type Db = any;
type Ctx = { supabase: Db; supabaseAdmin: Db; userClaims: { id: string } | null };

const isoDaysAgo = (today: string, n: number) => new Date(Date.parse(`${today}T00:00:00Z`) - n * DAY_MS).toISOString().slice(0, 10);
const json = (body: unknown, status = 200) => Response.json(body, { status });
const fail = (status: number, error: string) => json({ error }, status);

export interface Loaded { facts: CheckinFacts; profile: Record<string, unknown>; goals: string[]; experience: Record<string, string>; supplements: string[]; pace?: string | null }

/**
 * Everything the rules need, from the person's own rows. `lifts` reads set_logs (for the stall rule) and `weights`
 * body_metrics; the chat leaves them out unless the question is about lifts or progress (data minimisation, B4). Returns null when a read the rules depend on failed, so a
 * failed read never looks like "nothing logged".
 */
export async function readCheckinFacts(db: Db, uid: string, today: string, opts: { lifts: boolean; weights?: boolean }): Promise<Loaded | null> {
  const [plan, profile, goals, workouts, lifts, weights, food, daily, tests, past, diet, phases] = await Promise.all([
    db.from('generated_plans').select('plan, input, created_at').eq('user_id', uid).order('created_at', { ascending: false }).limit(1).maybeSingle(),
    db.from('profiles').select('sex, birth_year, days_per_week, session_minutes, injuries, health_flags, doctor_cleared, body_type, daily_activity, sleep_hours, height_cm, weight_kg').eq('id', uid).maybeSingle(),
    db.from('user_goals').select('goal, priority, experience').eq('user_id', uid).order('priority', { ascending: true }),
    db.from('workout_logs').select('performed_on, goal, rpe, notes').eq('user_id', uid).gte('performed_on', isoDaysAgo(today, 371)).order('performed_on', { ascending: true }).limit(1000), // a year, as the app reads: the running plan counts from its start
    opts.lifts
      ? db.from('set_logs').select('exercise_id, performed_on, reps, kg, reps_left').eq('user_id', uid).gte('performed_on', isoDaysAgo(today, 120)).order('performed_on', { ascending: true }).limit(3000)
      : Promise.resolve({ data: [], error: null }),
    opts.weights === false ? Promise.resolve({ data: [], error: null }) : db.from('body_metrics').select('measured_on, weight_kg').eq('user_id', uid).gte('measured_on', isoDaysAgo(today, 42)).order('measured_on', { ascending: true }).limit(200),
    db.from('food_log').select('day, grams, foods(kcal, protein_g, fat_g, carb_g, fiber_g), packaged_foods(kcal, protein_g, fat_g, carb_g, fiber_g)').eq('user_id', uid).gte('day', isoDaysAgo(today, 14)).order('day', { ascending: true }),
    db.from('daily_checkins').select('day, workout, food, sleep, energy, soreness').eq('user_id', uid).gte('day', isoDaysAgo(today, 21)).order('day', { ascending: true }),
    db.from('fitness_tests').select('test, tested_on, value, variant').eq('user_id', uid).order('tested_on', { ascending: true }).limit(200),
    db.from('coach_checkins').select('id, kind, reason, created_at, answered_at, dismissed_at, answers').eq('user_id', uid).order('created_at', { ascending: false }).limit(200),
    db.from('dietary_profiles').select('supplements, protein_powder, diet_pace, diet_type, restrictions, other_restrictions, health_conditions, budget_tier, budget_max_inr, kitchen, kitchen_equipment, kitchen_other, cook_time, mess_meals').eq('user_id', uid).maybeSingle(),
    // Every plan's day and weight goal, newest first: how long this phase runs (reviews.ts). Left out where weights are.
    opts.weights === false ? Promise.resolve({ data: [], error: null }) : db.from('generated_plans').select('created_at, goal:plan->>weightGoal').eq('user_id', uid).order('created_at', { ascending: false }).limit(200),
  ]);
  if ([plan, profile, goals, workouts, lifts, weights, food, daily, tests, past].some((r) => r.error) || !plan.data || !profile.data) return null;
  const p = plan.data.plan as Record<string, unknown>;
  const n = (p.nutrition ?? {}) as Record<string, unknown>;
  const pr = profile.data as Record<string, unknown>;
  const flags = ((pr.health_flags as string[] | null) ?? []);
  const goalIds = ((goals.data ?? []) as { goal: string }[]).map((g) => g.goal);
  const plans = (Array.isArray(phases.data) ? phases.data : []) as { created_at: string; goal: string | null }[], turn = plans.findIndex((x) => x.goal !== p.weightGoal);
  const band = ((p.timeline as Record<string, Record<string, unknown> | null> | undefined)?.weightChange?.percentPerWeek ?? null) as [number, number] | null;
  const facts: CheckinFacts = {
    today,
    planCreatedAt: String(plan.data.created_at),
    // 14-day audit: the days the plan trains, not the days offered. A Level 0 lifter who offered 4 days trains 3, and
    // was asked "is 4 days realistic?", told the plan "has 4" after three full weeks and nudged as if they missed one.
    daysPerWeek: plannedDays(Number(pr.days_per_week ?? (p.schedule as Record<string, unknown> | undefined)?.daysPerWeek ?? 3) || 3, p.trainingDaysPerWeek),
    mainGoal: goalIds[0] ?? null,
    weightGoal: typeof p.weightGoal === 'string' ? p.weightGoal : null,
    kcalTarget: typeof n.energyKcal === 'number' ? n.energyKcal : null,
    // A target from an older plan rule is no reason to say their food is under it; the energy target still counts.
    proteinTarget: typeof n.proteinG === 'number' ? n.proteinG : null,
    proteinOld: proteinOutdated(plan.data.input && { ...(plan.data.input as object), ...foodInputs(diet.data as Record<string, unknown> | null) }, p),
    medicalHold: p.medicalHold === true || heldFlags(flags, (pr.doctor_cleared as string[] | null) ?? []).length > 0,
    foodHold: p.foodHold === true || p.medicalHold === true || flags.some((f) => f !== 'pregnancy'),
    locked: flags.some((f) => DOCTOR_FIRST.includes(f)),
    pregnant: flags.includes('pregnancy'),
    // Pain they told us about counts at once, also when the plan could not be rebuilt yet: no squat test on a sore knee.
    levelTests: ((p.levelTests as { id: string }[] | undefined) ?? []).map((t) => t.id).filter((t) => !injuredTests(pr.injuries as string | null).has(t)),
    workouts: ((workouts.data ?? []) as Record<string, unknown>[]).map((w) => ({ day: String(w.performed_on), goal: (w.goal as string | null) ?? null, rpe: (w.rpe as number | null) ?? null, notes: (w.notes as string | null) ?? null })),
    lifts: ((lifts.data ?? []) as Record<string, unknown>[]).map((l) => ({ exercise: String(l.exercise_id), day: String(l.performed_on), reps: Number(l.reps), kg: l.kg == null ? null : Number(l.kg), left: l.reps_left == null ? null : Number(l.reps_left) })),
    weights: ((weights.data ?? []) as Record<string, unknown>[]).filter((w) => Number(w.weight_kg) > 0).map((w) => ({ day: String(w.measured_on), kg: Number(w.weight_kg) })),
    foodDays: summariseFoodLog((food.data ?? []) as Record<string, unknown>[]).map((d) => ({ day: d.day, kcal: d.kcal, proteinG: d.proteinG, entries: d.entries })),
    daily: ((daily.data ?? []) as Record<string, unknown>[]).map((d) => ({ day: String(d.day), workout: (d.workout as string | null) ?? null, sleep: (d.sleep as number | null) ?? null, energy: (d.energy as number | null) ?? null, food: (d.food as string | null) ?? null, soreness: (d.soreness as number | null) ?? null })),
    tests: ((tests.data ?? []) as CheckinFacts['tests']).map((t) => ({ ...t, value: t.value == null ? null : Number(t.value) })),
    past: ((past.data ?? []) as PastCheckin[]),
    ...(diet.data ? { food: { diet: diet.data as Record<string, unknown>, conditions: (diet.data.health_conditions as string[] | null) ?? [], proteinFrom: Array.isArray(n.proteinRangeG) && typeof n.proteinRangeG[0] === 'number' ? n.proteinRangeG[0] : null, proteinFull: typeof n.proteinFullG === 'number' ? n.proteinFullG : null } } : {}),
    about: { bodyType: (pr.body_type as string | null) ?? null, dailyActivity: (pr.daily_activity as string | null) ?? null, sleepHours: pr.sleep_hours == null ? null : Number(pr.sleep_hours) },
    startedAt: plans.at(-1)?.created_at ?? null,
    phaseSince: plans[(turn < 0 ? plans.length : turn) - 1]?.created_at ?? null,
    weightBand: band,
    pace: (diet.data?.diet_pace as string | null | undefined) ?? null,
    heightCm: pr.height_cm == null ? null : Number(pr.height_cm),
    planKg: pr.weight_kg == null ? null : Number(pr.weight_kg),
  };
  facts.run = facts.medicalHold || facts.pregnant ? null : planRun(p, facts.workouts, today, { sessionMinutes: pr.session_minutes == null ? null : Number(pr.session_minutes), easyOnly: painLately(facts) || (pr.birth_year != null && Number(today.slice(0, 4)) - Number(pr.birth_year) >= 65) });
  if (facts.run) facts.runLevel = runGoal(p)?.startLevel ?? 0;
  if (facts.run) facts.levelTests = testsForRunner(facts.levelTests, facts.run.step, { hurt: injuredTests(pr.injuries as string | null).has('run_5k'), age: pr.birth_year == null ? null : Number(today.slice(0, 4)) - Number(pr.birth_year) });
  const experience = Object.fromEntries(((goals.data ?? []) as { goal: string; experience?: string | null }[]).filter((g) => g.experience).map((g) => [g.goal, String(g.experience)]));
  return { facts, profile: pr, goals: goalIds, experience, supplements: ((diet.data?.supplements as string[] | null) ?? []), pace: (diet.data?.diet_pace as string | null | undefined) ?? null };
}

const publicCard = (id: number, kind: CheckinKind, reason: string, facts: CheckinFacts) => ({ id, reason, ...cardFor(kind, facts, reason) });

/** POST { checkin: 'due' }: the check-in to show today, raising a new one when the logs call for it. */
export async function dueAction(ctx: Ctx, today: string): Promise<Response> {
  const uid = ctx.userClaims!.id;
  const loaded = await readCheckinFacts(ctx.supabase, uid, today, { lifts: true });
  if (!loaded) return json({ checkin: null, unavailable: true });
  const { facts } = loaded;
  return raiseDue(ctx, uid, facts);
}

async function raiseDue(ctx: Ctx, uid: string, facts: CheckinFacts, without: (kind: string) => boolean = () => false): Promise<Response> {
  const d = dueCheckin(facts, without);
  for (const c of d.close) {
    if (typeof c.id === 'number') await ctx.supabaseAdmin.from('coach_checkins').update({ dismissed_at: new Date().toISOString() }).eq('id', c.id).eq('user_id', uid);
  }
  if (d.open && typeof d.open.id === 'number') {
    return json({ checkin: publicCard(d.open.id, d.open.kind as CheckinKind, d.open.reason ?? '', facts) });
  }
  if (!d.raise) return json({ checkin: null });
  const ins = await ctx.supabaseAdmin.from('coach_checkins').insert({ user_id: uid, kind: d.raise.kind, reason: d.raise.reason }).select('id').single();
  if (ins.error || typeof ins.data?.id !== 'number') {
    console.error(JSON.stringify({ event: 'checkin_save_failed', kind: d.raise.kind, code: ins.error?.code ?? null }));
    // A database without the reviews' migration refuses the new kinds: the coach then asks what it could ask before.
    if (ins.error?.code === '23514' && isReview(d.raise.kind)) return raiseDue(ctx, uid, facts, isReview);
    return json({ checkin: null });
  }
  console.log(JSON.stringify({ event: 'checkin_raised', kind: d.raise.kind }));
  return json({ checkin: publicCard(ins.data.id, d.raise.kind, d.raise.reason, facts) });
}

async function openRow(ctx: Ctx, raw: unknown): Promise<{ id: number; kind: CheckinKind; reason: string } | Response> {
  if (!Number.isSafeInteger(raw) || (raw as number) <= 0) return fail(400, 'Bad request');
  const got = await ctx.supabase.from('coach_checkins').select('id, kind, reason, answered_at, dismissed_at').eq('id', raw).maybeSingle();
  if (got.error) return fail(503, 'Could not load this check-in. Try again in a moment.');
  const row = got.data as { id: number; kind: string; reason?: string; answered_at: string | null; dismissed_at: string | null } | null;
  if (!row || !(CHECKIN_KINDS as readonly string[]).includes(row.kind)) return fail(404, 'This check-in is no longer available.');
  if (row.answered_at || row.dismissed_at) return fail(409, 'This check-in was already answered.');
  return { id: row.id, kind: row.kind as CheckinKind, reason: row.reason ?? '' };
}

/** POST { dismissCheckin: id }: "Not now". The rules wait their cool-down before asking that again. */
export async function dismissAction(ctx: Ctx, raw: unknown): Promise<Response> {
  const row = await openRow(ctx, raw);
  if (row instanceof Response) return row;
  const upd = await ctx.supabaseAdmin.from('coach_checkins').update({ dismissed_at: new Date().toISOString() }).eq('id', row.id).eq('user_id', ctx.userClaims!.id);
  if (upd.error) return fail(500, 'Could not save that, try again');
  return json({ dismissed: true });
}

/** POST { answerCheckin: { id, answers } }: checks the answers, saves what they change and marks the check-in answered. */
export async function answerAction(ctx: Ctx, raw: unknown, today: string): Promise<Response> {
  const body = raw && typeof raw === 'object' ? raw as { id?: unknown; answers?: unknown } : {};
  const row = await openRow(ctx, body.id);
  if (row instanceof Response) return row;
  const uid = ctx.userClaims!.id;
  const loaded = await readCheckinFacts(ctx.supabase, uid, today, { lifts: isReview(row.kind) || row.kind === 'stall' || row.kind === 'retest' });
  if (!loaded) return fail(503, 'Could not load your details. Try again in a moment.');
  const card = cardFor(row.kind, loaded.facts, row.reason);
  const outOfRange = rangeProblem(card, body.answers);
  if (outOfRange) return fail(400, outOfRange);
  let answers: ReturnType<typeof cleanAnswers>;
  try {
    answers = cleanAnswers(card, body.answers);
  } catch {
    return fail(400, 'Please answer the question first.');
  }
  const pr = loaded.profile;
  const effects = applyAnswers(row.kind, answers, {
    daysPerWeek: loaded.facts.daysPerWeek, sessionMinutes: Number(pr.session_minutes ?? 45),
    injuries: (pr.injuries as string | null) ?? null, goals: loaded.goals, sex: (pr.sex as string | null) ?? null,
    healthFlags: (pr.health_flags as string[] | null) ?? [], supplements: loaded.supplements, experience: loaded.experience,
    weightGoal: loaded.facts.weightGoal, pace: loaded.pace ?? null,
    diet: loaded.facts.food?.diet ?? null, conditions: loaded.facts.food?.conditions ?? [], food: foodAnswers(loaded.facts.past),
    proteinTarget: loaded.facts.proteinTarget, proteinFrom: loaded.facts.food?.proteinFrom ?? null, proteinFull: loaded.facts.food?.proteinFull ?? null, facts: loaded.facts,
  });
  if (Object.keys(effects.profile).length) {
    const w = await ctx.supabase.from('profiles').update(effects.profile).eq('id', uid);
    if (w.error) return fail(500, 'Your answers could not be saved, try again');
  }
  if (Object.keys(effects.diet).length) {
    const w = await ctx.supabase.from('dietary_profiles').update(effects.diet).eq('user_id', uid);
    if (w.error) return fail(500, 'Your answers could not be saved, try again');
  }
  if (effects.tests.length) {
    const w = await ctx.supabaseAdmin.from('fitness_tests').insert(effects.tests.map((t) => ({ user_id: uid, test: t.test, value: t.value, variant: t.variant, tested_on: today })));
    if (w.error) return fail(500, 'Your results could not be saved, try again');
  }
  if (effects.metrics && Object.keys(effects.metrics).length) {
    const w = await ctx.supabase.from('body_metrics').upsert({ user_id: uid, measured_on: today, ...effects.metrics }, { onConflict: 'user_id,measured_on' });
    if (w.error) return fail(500, 'Your numbers could not be saved, try again');
  }
  if (effects.lighterWeek) {
    // The app already draws a confirmed lighter day (one set fewer, 3 or more reps left), so a lighter week is seven of them, and two weeks back after a break fourteen.
    const at = new Date().toISOString(), days = Array.from({ length: effects.lighterDays ?? 7 }, (_, i) => isoDaysAgo(today, -i));
    const old = await ctx.supabaseAdmin.from('session_changes').delete().eq('user_id', uid).eq('kind', 'lighter').in('day', days);
    const w = old.error ? old : await ctx.supabaseAdmin.from('session_changes').insert(days.map((day) => ({ user_id: uid, day, kind: 'lighter', status: 'confirmed', confirmed_at: at })));
    if (w.error) return fail(500, 'The lighter week could not be saved, try again');
  }
  let levels = effects.levels;
  if (row.kind === 'retest' && Object.keys(levels).length) {
    // A re-test only moves a level up: an earned level is never taken away by one test on a bad day.
    const cur = await ctx.supabase.from('goal_levels').select('goal, level').eq('user_id', uid);
    const have = new Map(((cur.data ?? []) as { goal: string; level: number }[]).map((l) => [l.goal, l.level]));
    // ...and one step at a time: a re-test moves a goal up by at most one level.
    levels = Object.fromEntries(Object.entries(levels).filter(([g, l]) => l > (have.get(g) ?? -1)).map(([g, l]) => [g, Math.min(l, (have.get(g) ?? 0) + 1)]));
    effects.note = [levelUpLine(levels), effects.note].filter(Boolean).join(' ');
  }
  if (Object.keys(levels).length) {
    const at = new Date().toISOString();
    const w = await ctx.supabase.from('goal_levels').upsert(Object.entries(levels).map(([goal, level]) => ({ goal, level, assessed_at: at })));
    if (w.error) return fail(500, 'Your level could not be saved, try again');
  }
  const done = await ctx.supabaseAdmin.from('coach_checkins').update({ answered_at: new Date().toISOString(), answers: { ...answers, reply: effects.note, ...effects.keep } }).eq('id', row.id).eq('user_id', uid);
  if (done.error) {
    console.error(JSON.stringify({ event: 'checkin_mark_failed', kind: row.kind }));
    if (row.kind === 'food_setup' || isReview(row.kind)) return fail(500, 'Your answers could not be saved, try again'); // some of them live only here
  }
  console.log(JSON.stringify({ event: 'checkin_answered', kind: row.kind, rebuild: effects.rebuild || Object.keys(levels).length > 0 }));
  return json({ note: effects.note, rebuild: effects.rebuild || Object.keys(levels).length > 0, next: effects.next, levels });
}

/** For the chat's coach brief: the open check-in, if one is fresh, as the due one. */
export function openDue(facts: CheckinFacts): { kind: CheckinKind; reason: string } | null {
  const open = dueCheckin(facts).open;
  return open ? { kind: open.kind as CheckinKind, reason: open.reason ?? '' } : null;
}
