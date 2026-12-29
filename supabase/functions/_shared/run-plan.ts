// The running plan: small steps from "run 1 minute, walk 2" to 30 minutes without stopping, then one longer run a week.
// Levlofit rules (docs/content/HYBRID_TRAINING_RESEARCH.md, H5 and H6): while walking is part of the run no step adds more than
// about a third of running time; later the longest run grows by 10% at most (Schuster Frandsen 2025, an association, so nothing
// is called safe or proven). The step is worked out from the logged runs.
// The app draws the same plan (app/lib/run_plan.dart); run-plan.cases.json is tested on both sides, change them together.

/** Run and walk seconds and how often; walk 0 is one run without stopping. [easy]: a run with fast parts, 30 minutes in all: that many
 *  seconds easy, then [run] seconds fast with [walk] seconds of easy running between, then easy to the end. */
export type RunStep = { run: number; walk: number; times: number; easy?: number };
export type LoggedRun = { day: string; rpe: number | null; stopped: boolean; short?: boolean; fast?: boolean }; // short: a lighter or shortened day, or the run not finished

export const RUN_STEPS: RunStep[] = [
  { run: 60, walk: 120, times: 7 }, { run: 90, walk: 120, times: 6 }, { run: 120, walk: 120, times: 6 }, { run: 180, walk: 120, times: 5 },
  { run: 240, walk: 120, times: 5 }, { run: 300, walk: 120, times: 4 }, { run: 480, walk: 120, times: 3 }, { run: 720, walk: 60, times: 2 },
  { run: 1200, walk: 0, times: 1 }, { run: 1500, walk: 0, times: 1 }, { run: 1800, walk: 0, times: 1 },
];
/** The step with 30 minutes without stopping. From here each step makes the week's longest run a little longer. */
export const NONSTOP = RUN_STEPS.length - 1;
/** Minutes of the week's longest run, from that step on. */
export const LONGEST = [30, 33, 36, 39, 42, 46, 50, 55, 60, 66, 72, 79, 86, 90];
/**
 * One run a week gets fast parts once 30 minutes go without stopping: short relaxed bursts first, then a brisk pace, then hard
 * minutes. It never lasts longer than the easy run it replaces. That most running stays easy, the order and the numbers are Levlofit
 * coaching rules: the reviews found no best mix for recreational runners (Rosenblat 2025, Silva Oliveira 2024). Longer fast parts raise fitness more than short ones (Milanović 2015). After the last, the last two take turns.
 */
export const FAST_RUNS: Required<RunStep>[] = [
  { run: 20, walk: 100, times: 4, easy: 1200 }, { run: 20, walk: 100, times: 6, easy: 1080 }, { run: 240, walk: 120, times: 3, easy: 600 },
  { run: 480, walk: 120, times: 2, easy: 600 }, { run: 120, walk: 120, times: 5, easy: 600 }, { run: 960, walk: 0, times: 1, easy: 600 },
  { run: 180, walk: 120, times: 4, easy: 600 }, { run: 1080, walk: 0, times: 1, easy: 600 },
];
export const fastRun = (n: number) => FAST_RUNS[n < FAST_RUNS.length ? n : FAST_RUNS.length - 2 + (n % 2)];
/** Plans from before this plan: their runs followed the old fixed text, so only runs from this day on count. */
export const RUN_PLAN_FROM = '2026-12-27';
const HARD_RPE = 8;

const days = (a: string, b: string) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 864e5);
const startStep = (level: number) => (level <= 0 ? 0 : level === 1 ? 3 : NONSTOP);
/** Runs a step takes: the week's planned runs, but never fewer than 2 (one run a week moves up every second week) or more than 3. */
export const runsPerStep = (perWeek: number) => Math.min(3, Math.max(2, perWeek));
/** The timed 5 km waits until they can run without stopping, and then it is asked for; from 65 the plan's own tests stand. */
export function testsForRunner(tests: string[], step: number, o: { hurt: boolean; age: number | null }): string[] {
  const out = step < startStep(1) ? tests.filter((t) => t !== 'run_5k')
    : step >= NONSTOP && !o.hurt && (o.age ?? 0) < 65 && !tests.includes('run_5k') ? [...tests, 'run_5k'] : tests;
  return out.every((t) => t === 'plank_hold' || t === 'sit_to_stand_30s') ? [] : out; // those say nothing about running, so they promise no level
}

const lastStep = (sessionMinutes: number | null) => NONSTOP + LONGEST.filter((m) => m <= Math.max(30, sessionMinutes ?? 45)).length - 1;

/** Where someone is on the ladder. Kept in the plan's running goal when a plan is built, so a new level never counts old runs twice. */
export interface RunState { step: number; done: number; first: string | null; last: string | null; hard: number; at: string; fast?: number; returned?: string | null } // fast: runs with fast parts done; returned: the first run after two weeks away, '' while away
export const runStart = (level: number, at: string): RunState => ({ step: startStep(level), done: 0, first: null, last: null, hard: 0, at, fast: 0 });

/**
 * The state on [today], from [from] and the runs logged since. A step up needs its runs done and a week since its first one. A
 * hard run (effort 8 or more) or a short one does not count, two hard ones in a row go one step back, and so does a run that pain stopped. After two
 * weeks or more without a run, one step back per week away, and shorter runs in the first two weeks back (runEase). A run with fast parts is meant to feel hard, so its effort is not held
 * against it. [held]: a doctor's hold or a pregnancy, no steps up.
 */
export function runState(from: RunState, runs: LoggedRun[], today: string, o: { perWeek: number; sessionMinutes: number | null; held?: boolean }): RunState {
  const need = runsPerStep(o.perWeek), top = lastStep(o.sessionMinutes), s = { ...from, step: Math.min(from.step, top), fast: from.fast ?? 0 };
  const back = (n: number) => { s.step = Math.max(0, s.step - n); s.done = 0; s.first = null; s.hard = 0; s.fast = Math.max(0, s.fast - n); };
  let rested = false; // one break sets back once, also when the plan is rebuilt during it
  const until = (day: string) => {
    rested = false;
    if (s.last && days(s.last, day) >= 14) { back(Math.floor(days(s.last, day) / 7)); rested = true; s.returned = ''; }
    else if (!o.held && s.done >= need && s.first && days(s.first, day) >= 6) { if (s.step < top) s.step++; s.done = 0; s.first = null; }
  };
  for (const r of runs.filter((x) => x.day <= today && (from.last ? x.day > from.last : x.day >= from.at)).sort((a, b) => (a.day < b.day ? -1 : 1))) {
    until(r.day);
    if (s.returned === '') s.returned = r.day;
    s.last = r.day;
    if (r.stopped) back(1);
    else if (r.short) continue;
    else if (r.fast) { if (!o.held) { s.done++; s.fast++; s.first ??= r.day; } }
    else if ((r.rpe ?? 0) >= HARD_RPE) { if (++s.hard >= 2) back(1); }
    else if (!o.held) { s.hard = 0; s.done++; s.first ??= r.day; }
  }
  until(today);
  if (s.returned && days(s.returned, today) >= 14) s.returned = null;
  return { ...s, last: rested ? null : s.last, at: today };
}

type Goal = { goal?: string; kind?: string; status?: string; startLevel?: number; sessionsPerWeek?: number; run?: RunState };
/** The plan's running goal, when it has a run of its own in the week. */
export const runGoal = (plan: Record<string, unknown>): Goal | null =>
  ((plan.goals as Goal[] | undefined) ?? []).find((g) => (g.kind ?? (g.goal === 'running' ? 'endurance' : '')) === 'endurance' && g.status !== 'queued' && (g.sessionsPerWeek ?? 0) > 0) ?? null;
/** The runner's state on [today] for a stored plan; null when the plan has no run. [easyOnly] (recent pain, 65 and over): no fast parts;
 *  [quick]: which run with fast parts is next, null for easy running only. */
export function planRun(plan: Record<string, unknown>, workouts: { day: string; goal: string | null; rpe: number | null; notes: string | null }[], today: string, o: { sessionMinutes: number | null; held?: boolean; easyOnly?: boolean }): (RunState & { perWeek: number; quick: number | null }) | null {
  const g = runGoal(plan);
  if (!g) return null;
  const perWeek = g.sessionsPerWeek!, runs = workouts.filter((w) => w.goal === g.goal).map((w) => ({ day: w.day, rpe: w.rpe, stopped: /pain: stopped/.test(w.notes ?? ''), short: /run: short/.test(w.notes ?? ''), fast: /run: fast/.test(w.notes ?? '') }));
  const s = runState(g.run ?? runStart(g.startLevel ?? 0, RUN_PLAN_FROM), runs, today, { perWeek, ...o });
  return { ...s, perWeek, quick: o.held || o.easyOnly ? null : s.fast ?? 0 };
}

/**
 * After two weeks or more away: at least 50% less in the first week and 30% less in the second, then as before (CSCCa and NSCA
 * consensus 2019, written by experts for college athletes, for all conditioning). The steps back on top are Levlofit's own.
 */
export const runEase = (s: { returned?: string | null; at?: string }): number => (s.returned == null ? 1 : s.returned === '' || !s.at || days(s.returned, s.at) < 7 ? 0.5 : days(s.returned, s.at) < 14 ? 0.7 : 1);
/** A run with that share of its running time. */
export function eased(s: RunStep, share: number): RunStep {
  if (share >= 1) return s;
  const times = Math.floor(s.times * share + 1e-9);
  if (s.walk > 0 && times < 2) return { run: s.run, walk: 0, times: 1 }; // never longer without a walk than before
  return s.walk === 0 ? { run: Math.max(5, Math.floor(s.run * s.times * share / 60 + 1e-9)) * 60, walk: 0, times: 1 } : { run: s.run, walk: s.walk, times };
}

/** The run a place asks for: past 30 minutes, the last run of a step is the longer one and the others stay at 30. From two runs a week
 *  the first one has fast parts when [quick] says which. */
export function runFor(p: { step: number; done: number; returned?: string | null; at?: string }, perWeek: number, quick: number | null = null): RunStep {
  const share = runEase(p);
  if (share < 1) return eased(runFor({ step: p.step, done: p.done }, perWeek), share);
  if (p.step >= NONSTOP && p.done === 0 && perWeek >= 2 && quick !== null) return fastRun(quick);
  if (p.step <= NONSTOP) return RUN_STEPS[p.step];
  const long = p.done === runsPerStep(perWeek) - 1;
  return { run: (long ? LONGEST[p.step - NONSTOP] : 30) * 60, walk: 0, times: 1 };
}

const time = (s: number) => (s === 60 ? '1 minute' : s < 120 ? `${s} seconds` : `${s / 60} minutes`);
const pace = (s: RunStep) => (s.run < 60 ? 'fast but relaxed, never a sprint' : s.run >= 240 ? 'brisk, a few words at a time' : 'hard, a word or two at a time');
/** The run in words. The easy pace is the one rule that never changes. */
export const runWords = (s: RunStep) =>
  s.easy ? `Run ${time(s.easy)} easy, then ${s.times === 1 ? '' : `${s.times} times `}${time(s.run)} ${pace(s)}${s.times === 1 ? '' : `, with ${time(s.walk)} easy between`}, then easy until 30 minutes`
  : s.walk === 0 ? `Run ${time(s.run)} without stopping, at an easy pace you can talk at` : `Run ${time(s.run)}, walk ${time(s.walk)}, ${s.times} times, at an easy pace you can talk at`;

/**
 * What a rebuilt plan stores: the runner's own place. A level that was checked anew moves it: up to the new level's first step
 * when that is further on, down to it when the level fell. Not around a doctor's hold ([held]: the old or the new plan), where
 * the plan lowers the level by itself: clearing a hold never jumps anyone to a longer run.
 */
export function keepRun(was: (RunState & { perWeek: number; quick?: number | null }) | null, level: number, before: number, today: string, held: boolean): RunState {
  const start = runStart(level, today);
  if (!was) return start;
  const { perWeek: _, quick: __, ...now } = was;
  const moved = !held && (level > before ? start.step > now.step : level < before && start.step < now.step);
  return moved ? { ...start, last: now.last, returned: now.returned } : now;
}
