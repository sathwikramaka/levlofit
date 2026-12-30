// The regular reviews (owner request 2026-12-25): a coach looks back every week and every fourth week, also when all goes
// well. Pure functions, no I/O, no AI: checkins.ts raises and draws them, checkin-io.ts saves what they change.
// Research and gap map: docs/content/ONBOARDING_COACH_AUDIT.md, sections 5 to 7. Thresholds without a source are Levlofit rules.
//
// - At most one offer a review, the first that fits; nothing changes without a yes.
// - No food or weight question or offer with a medical hold, a food-related condition or pregnancy.
// - The week is Monday to Sunday, the same one the report in Progress shows (weekly_report.dart).
import { runFor, runWords } from './run-plan.ts';
import type { CheckinCard, CheckinFacts, PastCheckin, Question } from './checkins.ts';
import { weeklyTrendPct } from './coach-context.ts';
import { RULES, weightDirection } from './plan-engine.ts';
import { appetiteTip, remembered } from './talk.ts';

const DAY = 864e5;
const at = (d: string) => Date.parse(d.length === 10 ? `${d}T00:00:00Z` : d);
const iso = (t: number) => new Date(t).toISOString().slice(0, 10);
const gap = (a: string, b: string) => Math.round((at(iso(at(b))) - at(iso(at(a)))) / DAY);
const localDay = (when: string) => (when.length === 10 ? when : iso(at(when) + 5.5 * 36e5)); // India time, as checkins.ts

export type ReviewKind = 'weekly_review' | 'monthly_review';
export const isReview = (kind: string): kind is ReviewKind => kind === 'weekly_review' || kind === 'monthly_review';
export const REVIEW_UNTIL_DAYS = 3; // from Sunday to Wednesday
export const MONTH_DAYS = 26; // the fourth review day after the last monthly one, whichever weekday that was
export const QUIET_AFTER = 3; // "Not now" this many times in a row: only the monthly review comes
export const BREAK_AFTER_DAYS = 84; // 12 weeks of cutting
export const FOOD_WAIT_DAYS = 14; // after a food change or an offer of one, two weeks to see what it does

/** The Sunday that ends the week to look back on: today on a Sunday, else the last one. */
const reviewSunday = (today: string) => iso(at(today) - new Date(at(today)).getUTCDay() * DAY);
const reviews = (f: Pick<CheckinFacts, 'past'>, kind?: ReviewKind) => f.past.filter((p) => (kind ? p.kind === kind : isReview(p.kind))).sort((a, b) => at(b.created_at) - at(a.created_at));

/** The day they began: a rebuilt plan is newer than the person, so the oldest trace counts. */
export const startedOn = (f: CheckinFacts) => [f.startedAt ?? f.planCreatedAt, f.planCreatedAt, ...f.past.map((p) => p.created_at), ...f.workouts.map((w) => w.day)].map((d) => iso(at(d))).sort()[0];

function week(f: CheckinFacts) {
  const sunday = reviewSunday(f.today), monday = iso(at(sunday) - 6 * DAY), inside = (d: string) => d >= monday && d <= sunday;
  const best = new Map<string, { now: number; before: number }>();
  for (const l of f.lifts) {
    const score = l.kg && l.kg > 0 ? l.kg * (1 + l.reps / 30) : l.reps, b = best.get(l.exercise) ?? { now: 0, before: 0 };
    if (inside(l.day)) b.now = Math.max(b.now, score);
    else if (l.day < monday) b.before = Math.max(b.before, score);
    best.set(l.exercise, b);
  }
  return {
    monday, sunday,
    done: new Set(f.workouts.filter((w) => inside(w.day)).map((w) => w.day)).size,
    liftsUp: [...best.values()].filter((b) => b.before > 0 && b.now > b.before).length,
    food: f.foodDays.filter((d) => inside(d.day)).length,
    daily: f.daily.filter((d) => inside(d.day)),
    weighIns: f.weights.filter((w) => inside(w.day)).length,
  };
}

/** The review that is due today, if any. */
export function dueReview(f: CheckinFacts): { kind: ReviewKind; reason: string } | null {
  const w = week(f), start = startedOn(f), had = reviews(f);
  if (gap(w.sunday, f.today) > REVIEW_UNTIL_DAYS || gap(start, w.sunday) < 5) return null;
  if (!w.done && !w.food && !w.weighIns && !w.daily.length) return null; // silence has its own check-in
  if (had[0] && localDay(had[0].created_at) >= w.sunday) return null;
  if (f.past.some((p) => p.kind === 'week_one' && gap(localDay(p.created_at), f.today) <= 5)) return null; // it just asked about this week
  const last = reviews(f, 'monthly_review')[0], weeks = Math.round(gap(start, f.today) / 7);
  if (weeks >= 4 && gap(last ? localDay(last.created_at) : start, f.today) >= MONTH_DAYS) return { kind: 'monthly_review', reason: last ? 'Four more weeks are behind you.' : `Your first ${weeks} weeks are behind you.` };
  const weekly = reviews(f, 'weekly_review').slice(0, QUIET_AFTER);
  if (weekly.length === QUIET_AFTER && weekly.every((p) => p.dismissed_at)) return null;
  return { kind: 'weekly_review', reason: `Time to look at your week, ${span(w.monday, w.sunday)}.` };
}
const named = (d: string, month = true) => new Date(at(d)).toLocaleDateString('en-GB', { day: 'numeric', ...(month ? { month: 'long' } : {}), timeZone: 'UTC' });
const span = (a: string, b: string) => `${named(a, a.slice(0, 7) !== b.slice(0, 7))} to ${named(b)}`;

// ------------------------------------------------------------------ the one offer

export type OfferId = 'slow_down' | 'hold_weight' | 'lighter_week' | 'ease_food' | 'back_to_goal' | 'phase_done' | 'diet_break' | 'new_weight' | 'fewer_days' | 'add_day';
export interface Offer { id: OfferId; text: string; yes: string; no: string; help: string; done: string; profile?: Record<string, unknown>; diet?: Record<string, unknown>; lighterWeek?: boolean }
const FOOD_OFFERS = new Set<string>(['slow_down', 'hold_weight', 'ease_food', 'back_to_goal', 'phase_done', 'diet_break', 'new_weight']);

/** The last time a food change was offered or made, in a review or by the stall check-in. */
export function lastFoodOffer(past: PastCheckin[]): string | null {
  const days = past.filter((p) => p.answered_at && (FOOD_OFFERS.has(String(p.answers?.offered)) || (p.kind === 'stall' && p.answers?.adjust === 'step'))).map((p) => localDay(p.answered_at!));
  return days.sort().at(-1) ?? null;
}
const accepted = (past: PastCheckin[], ids: OfferId[]) => past.filter((p) => p.answered_at && ids.includes(p.answers?.adjust as OfferId)).sort((a, b) => at(b.answered_at!) - at(a.answered_at!))[0] ?? null;
const eased = (pace: string | null | undefined) => ((pace ?? 'balanced') === 'hard' ? 'balanced' : (pace ?? 'balanced') === 'balanced' ? 'easy' : null);

/** The weekly weight trend (%) of this phase, or null without 4 weigh-ins over 2 weeks. The first week of a phase is left
 * out (water and food move the scale then), and so is everything before the last food change. */
export function phaseTrend(f: CheckinFacts): number | null {
  const from = [f.phaseSince ? iso(at(f.phaseSince) + 7 * DAY) : '', lastFoodOffer(f.past) ?? ''].sort().at(-1)!;
  const pts = f.weights.filter((w) => w.day >= from && gap(w.day, f.today) <= 42);
  return pts.length >= 4 ? weeklyTrendPct(pts) : null;
}
/** The average of the last week with a weigh-in, only while it is recent. */
function weightNow(f: CheckinFacts): number | null {
  const newest = f.weights.map((w) => w.day).sort().at(-1);
  if (!newest || gap(newest, f.today) > 10) return null;
  const last = f.weights.filter((w) => gap(w.day, newest) < 7);
  return Math.round((last.reduce((s, w) => s + w.kg, 0) / last.length) * 10) / 10;
}
/** Weeks in a row with training, up to this or last week, counted from the last lighter week. */
export function hardWeeks(f: CheckinFacts): number {
  const monday = (d: string) => iso(at(d) - ((new Date(at(d)).getUTCDay() + 6) % 7) * DAY), eased = accepted(f.past, ['lighter_week']);
  const from = eased ? iso(at(localDay(eased.answered_at!)) + 7 * DAY) : '';
  const days = [...new Set(f.workouts.filter((w) => w.day >= from).map((w) => w.day))].map(monday); // one session in a week is rest enough: nobody needs a lighter week after it
  const weeks = new Set(days.filter((m) => days.filter((x) => x === m).length >= Math.max(2, f.daysPerWeek - 1)));
  let m = monday(f.today), n = 0;
  if (!weeks.has(m)) m = iso(at(m) - 7 * DAY);
  while (weeks.has(m)) { n++; m = iso(at(m) - 7 * DAY); }
  return n;
}
const noFood = (f: CheckinFacts) => f.medicalHold || Boolean(f.foodHold) || f.pregnant || Boolean(f.food?.conditions.length);

/** The first change that fits, most important first, or null: then the plan stays as it is. */
export function reviewOffer(f: CheckinFacts, monthly: boolean): Offer | null {
  if (f.medicalHold || f.pregnant) return null;
  const goal = f.weightGoal, way = weightDirection(goal), food = !noFood(f) && !(lastFoodOffer(f.past) && gap(lastFoodOffer(f.past)!, f.today) < FOOD_WAIT_DAYS);
  const pct = phaseTrend(f), top = f.weightBand?.[1] ?? (goal === 'cut' ? 1 : 0.5), slower = eased(f.pace);
  if (food && pct !== null && way === 'loss' && pct < -top) {
    return slower
      ? { id: 'slow_down', text: 'You are losing faster than planned. Add a little food?', yes: 'Yes, add a little', no: 'Keep it as it is', help: `About ${Math.abs(pct).toFixed(1)}% of your weight a week; the plan aims for up to ${top}%. A little slower keeps more muscle.`, diet: { diet_pace: slower }, done: 'I added a little food, so you lose more slowly and keep your muscle.' }
      : { id: 'hold_weight', text: 'You are losing fast even on the gentlest pace. Hold your weight for 2 weeks?', yes: 'Yes, hold for now', no: 'Keep going', help: 'Your food goes up to what you use. If you eat that and still lose weight, see a doctor.', profile: { weight_goal: 'maintain' }, done: 'Your food is now at what you use. If you eat that and still lose weight, please see a doctor.' };
  }
  if (food && pct !== null && way === 'gain' && pct > top && slower) {
    return { id: 'slow_down', text: 'You are gaining faster than planned. Take a little food off?', yes: 'Yes, a little less', no: 'Keep it as it is', help: 'Faster than this is mostly fat, not muscle.', diet: { diet_pace: slower }, done: 'I took a little food off, so more of what you gain is muscle.' };
  }
  const last3 = [...f.workouts].sort((a, b) => b.day.localeCompare(a.day)).slice(0, 3).map((w) => w.rpe).filter((r): r is number => r !== null);
  const low = f.daily.filter((d) => gap(d.day, f.today) <= 7), worn = low.filter((d) => (d.sleep ?? 5) <= 2 || (d.energy ?? 5) <= 2 || d.soreness === 3).length >= 3;
  const hard = worn || (last3.length === 3 && last3.reduce((a, b) => a + b) / 3 >= 8), weeks = hardWeeks(f);
  const offered = (id: OfferId) => f.past.some((p) => p.answers?.offered === id && gap(localDay(p.created_at), f.today) < 26), refused = offered('lighter_week');
  if (!refused && weeks >= RULES.r_deload.value && hard) {
    return { id: 'lighter_week', text: `${weeks} weeks of training in a row. Make the next 7 days lighter?`, yes: 'Yes, a lighter week', no: 'Train as planned', help: 'The same moves with one set fewer, and 3 or more reps left in every set. It lets tiredness fall; you do not lose strength in a week.', lighterWeek: true, done: 'The next 7 days are lighter: one set fewer on each move, with 3 or more reps left.' };
  }
  const [prev] = reviews(f).filter((p) => p.answered_at);
  // Two short weeks in a row and something in the way both times: a coach stops giving tips and makes the plan fit the life.
  const n = f.daysPerWeek, done = week(f), before = iso(at(done.monday) - 7 * DAY);
  const shortBefore = new Set(f.workouts.filter((w) => w.day >= before && w.day < done.monday).map((w) => w.day)).size < n;
  const keeps = f.past.some((p) => p.kind === 'fewer_sessions' && p.answered_at && gap(localDay(p.answered_at), f.today) < 28); // asked and answered there
  if (n >= 2 && done.done < n && shortBefore && ['time', 'tired', 'mood'].includes(String(prev?.answers?.obstacle)) && gap(localDay(prev!.created_at), f.today) <= 11 && !keeps && !offered('fewer_days')) {
    const to = `${n - 1} ${n === 2 ? 'day' : 'days'} a week`;
    return { id: 'fewer_days', text: `Two busy weeks in a row. Make the plan ${to} for now?`, yes: `Yes, ${to}`, no: `Keep ${n} days`, help: 'A plan you finish beats one you chase. You can add the day back any time.', profile: { days_per_week: n - 1 }, done: `Done: your plan is now ${to}. When it feels easy to keep, we add the day back.` };
  }
  if (food && goal === 'cut' && slower && prev?.answers?.hunger === 'high' && gap(localDay(prev.created_at), f.today) <= 14) {
    return { id: 'ease_food', text: 'You were hungry most of last week. If you still are, add a little food?', yes: 'Yes, add a little', no: 'It is fine now', help: 'A slower cut you can keep beats a fast one you drop.', diet: { diet_pace: slower }, done: 'I added a little food. You lose a bit more slowly, and it is easier to keep up.' };
  }
  // ...and the day comes back, as promised, after three full weeks of the smaller plan.
  const cutAt = f.past.filter((p) => p.answered_at && (p.answers?.adjust === 'fewer_days' || p.answers?.sure === 'smaller' || p.answers?.change === 'fewer_days' || (p.kind === 'stopped_logging' && p.answers?.why === 'too_much'))).map((p) => localDay(p.answered_at!)).sort().at(-1);
  const full = [0, 1, 2].every((i) => { const a = iso(at(done.monday) - 7 * i * DAY), b = iso(at(a) + 7 * DAY); return new Set(f.workouts.filter((w) => w.day >= a && w.day < b).map((w) => w.day)).size >= n; });
  if (cutAt && gap(cutAt, f.today) >= 21 && full && n < 6 && !hard && !offered('add_day') && !f.past.some((p) => p.answers?.adjust === 'add_day' && localDay(p.created_at) > cutAt)) {
    const to = `${n + 1} days a week`;
    return { id: 'add_day', text: `Three weeks with every session done. Add a day back, to ${to}?`, yes: `Yes, ${to}`, no: `Stay at ${n}`, help: 'Only if it fits your weeks. The plan you have works too.', profile: { days_per_week: n + 1 }, done: `Done: your plan is now ${to}. You earned that day.` };
  }
  const pause = accepted(f.past, ['diet_break', 'hold_weight']);
  if (food && pause && goal === 'maintain' && gap(localDay(pause.answered_at!), f.today) >= 14 && !f.past.some((p) => p.answers?.offered === 'back_to_goal' && at(p.created_at) > at(pause.created_at))) {
    return { id: 'back_to_goal', text: 'Your two weeks of holding are done. Back to losing fat?', yes: 'Yes, back to it', no: 'Stay here', help: 'Both are fine. Holding what you reached is a goal too.', profile: { weight_goal: 'cut' }, done: 'Your plan is back to losing fat, at the same pace as before.' };
  }
  if (!monthly || !food) return null;
  const kg = weightNow(f), bmi = kg && f.heightCm ? kg / (f.heightCm / 100) ** 2 : null;
  if (bmi !== null && ((goal === 'cut' && bmi < 20) || (goal === 'gain' && bmi >= 23) || (goal === 'bulk' && bmi >= 25 && f.about?.bodyType !== 'muscular'))) {
    return { id: 'phase_done', text: goal === 'cut' ? 'You are lean for your height now. Hold your weight from here?' : 'You have gained well. Hold your weight from here and keep building strength?', yes: 'Yes, hold it', no: 'Keep going', help: 'Your food moves to what you use. Training stays the same.', profile: { weight_goal: 'maintain' }, done: 'Your plan now holds your weight. That is the next phase: keep what you built.' };
  }
  if (goal === 'cut' && f.phaseSince && gap(f.phaseSince, f.today) >= BREAK_AFTER_DAYS) {
    return { id: 'diet_break', text: `${Math.round(gap(f.phaseSince, f.today) / 7)} weeks of eating less. Take 2 weeks at normal food?`, yes: 'Yes, 2 weeks', no: 'Keep going', help: 'It does not burn more fat, but many people feel less hungry after it. I ask in two weeks whether to go on.', profile: { weight_goal: 'maintain' }, done: 'For two weeks your food is at what you use. The scale may rise a little from food and water; that is not fat.' };
  }
  if (kg && f.planKg && Math.abs(kg - f.planKg) / f.planKg >= 0.02) {
    return { id: 'new_weight', text: `Your plan still uses ${f.planKg} kg; you are about ${kg} kg now. Work your food out again?`, yes: 'Yes, update it', no: 'Leave it', help: 'Your energy and protein follow your weight.', profile: { weight_kg: kg }, done: `Your food is worked out again for ${kg} kg.` };
  }
  return null;
}

// ------------------------------------------------------------------ the card

const pick = (id: string, text: string, options: [string, string][], help?: string): Question => ({ id, text, type: 'choice', options: options.map(([value, label]) => ({ value, label })), optional: true, ...(help ? { help } : {}) });
/** The waist from which the consensus for Asian Indians speaks of belly fat that matters for health (owner 2026-12-30). app/lib/dashboard_progress.dart holds the same two numbers. */
const WAIST_LIMIT: Record<string, number> = { male: 90, female: 80 };
/** A health note for a waist at or over the limit, once: not again while the last one was over it too. Never in a pregnancy or after a birth. */
export function waistNote(waist: number | null, sex: string | null | undefined, healthFlags: string[], before?: number | null): string {
  const limit = WAIST_LIMIT[sex ?? ''];
  if (!limit || waist === null || waist < limit || (before ?? 0) >= limit || healthFlags.some((h) => h === 'pregnancy' || h === 'recent_birth')) return '';
  return `Your waist is ${waist} cm. For Indian ${sex === 'male' ? 'men' : 'women'}, ${limit} cm or more goes with a higher risk of diabetes and heart disease. It is a sign, not a diagnosis. Next time you see a doctor, ask whether to check your blood pressure, sugar and cholesterol. (Misra and Shrivastava, 2013)`;
}
export const lastWaist = (f: CheckinFacts) => f.past.filter((p) => p.answered_at && typeof p.answers?.waist === 'number').sort((a, b) => at(b.answered_at!) - at(a.answered_at!))[0]?.answers?.waist as number | undefined;

/** What the logs of the week say, in one or two plain sentences. */
function seen(f: CheckinFacts): string {
  const w = week(f), n = f.daysPerWeek;
  return [w.done >= n ? `${n === 1 ? 'Your planned session is' : n === 2 ? 'Both sessions are' : `All ${n} sessions`} done.` : w.done ? `${w.done} of ${n} sessions done.` : null,
    w.liftsUp ? `${w.liftsUp} ${w.liftsUp === 1 ? 'lift' : 'lifts'} went up.` : null,
    w.food ? `Food logged on ${w.food} ${w.food === 1 ? 'day' : 'days'}.` : null].filter(Boolean).join(' ');
}

/** What the two agreed for the week this review looks at: from the review of the Sunday before, never an older one. */
function agreedLast(f: CheckinFacts): string | null {
  const before = iso(at(reviewSunday(f.today)) - 7 * DAY), r = reviews(f).find((p) => p.answered_at && reviewSunday(localDay(p.created_at)) === before);
  return f.medicalHold || f.pregnant || typeof r?.answers?.focus !== 'string' ? null : r.answers.focus;
}
const tooMany = (f: CheckinFacts) => reviews(f, 'monthly_review').find((p) => p.answered_at)?.answers?.coaching === 'much';

export function reviewCard(kind: ReviewKind, f: CheckinFacts): CheckinCard {
  const offer = reviewOffer(f, kind === 'monthly_review'), food = !noFood(f), way = weightDirection(f.weightGoal);
  const adjust = offer ? [pick('adjust', offer.text, [[offer.id, offer.yes], ['keep', offer.no]], offer.help)] : [];
  const hunger = !food ? [] : [way === 'gain'
    ? pick('appetite', 'Could you finish your meals?', [['easy', 'Yes, easily'], ['just', 'Just about'], ['too_much', 'Too much food']])
    : pick('hunger', 'Hungry between meals?', [['low', 'Hardly'], ['some', 'Now and then'], ['high', 'Most of the day']])];
  if (kind === 'monthly_review') {
    const past = lastWaist(f), months = reviews(f, 'monthly_review').filter((p) => p.answered_at).length, why = f.medicalHold || f.pregnant ? null : remembered(f.past, 'why_line');
    return {
      kind, title: 'Your month, looked at together', intro: `${seen(f)} ${why ? `You told me why you started: ${why[0].toLowerCase()}${why.slice(1)}` : 'A few things only show over a month.'} Skip any you like.`.trim(),
      questions: [
        ...(f.pregnant ? [] : [{ id: 'waist', text: 'Waist, halfway between your lowest rib and hip bone', type: 'number' as const, unit: 'cm', min: 40, max: 200, optional: true, help: `Relaxed, after breathing out. If you used your navel before, the number may differ a little.${past ? ` Last time: ${past} cm.` : ' It can shrink while the scale stands still.'}` }]),
        pick('photos', 'Take a photo to compare?', [['yes', 'Yes'], ['no', 'Not for me']], 'Same place, light and pose as before. No AI sees it.'),
        months % 3 === 2
          ? pick('goal', 'Three months in: is your main goal still the right one?', [['same', 'Yes'], ['change', 'I want to change it']])
          : pick('sure', 'Can you keep this plan up for 4 more weeks?', [['yes', 'Yes'], ['mostly', 'Mostly'], ['smaller', 'No, make it smaller']], 'A smaller plan you do beats a bigger one you do not.'),
        pick('coaching', 'And me: does my coaching help you?', [['good', 'Yes'], ['much', 'Too many questions'], ['not_me', 'The advice does not fit me']]),
        ...adjust,
      ],
    };
  }
  const w = week(f), agreed = agreedLast(f), short = tooMany(f) || reviews(f).find((p) => p.answered_at || p.dismissed_at)?.dismissed_at != null; // skipped last time, or too many for them: a shorter one
  const weight: Question[] = food && way && !f.weights.some((x) => gap(x.day, f.today) <= 6) ? [{ id: 'weight', text: 'Weight this week, if you weighed yourself', type: 'number' as const, unit: 'kg', min: 30, max: 250, optional: true, help: 'One number says little; I read the trend over weeks.' }] : [];
  // A coaching session in four taps: what we agreed, how it was, what got in the way, and they choose what comes next.
  const all: Question[] = [
    ...(agreed ? [pick('kept', 'Last week we agreed on something. How did it go?', [['yes', 'It worked'], ['partly', 'Partly'], ['no', 'Not this time']], agreed)] : []),
    ...(agreed && short ? [] : agreed && weight.length && reviews(f).find((p) => p.answered_at)?.answers?.hunger !== 'high' ? weight : hunger), // one of the two when there is no room for both
    pick('obstacle', 'What got in the way most?', [['nothing', 'Nothing'], ['time', 'Time'], ['tired', 'Tired'], ['food', 'The food'], ['mood', 'Did not feel like it'], ['pain', 'Pain']]),
    ...(f.medicalHold || f.pregnant ? [] : [pick('work_on', 'What do you want to work on next week?', [['training', 'My training'], ...(food ? [['food', 'My food'] as [string, string]] : []), ['sleep', 'My sleep'], ['you', 'You choose']])]),
    ...weight,
    pick('stress', 'How stressful was the week?', [['low', 'Calm'], ['some', 'Normal'], ['high', 'Very']]),
    ...(w.daily.filter((d) => d.energy !== null || d.sleep !== null).length < 3 ? [pick('energy', 'Energy and sleep?', [['good', 'Good'], ['ok', 'Okay'], ['poor', 'Poor']])] : []),
  ];
  return { kind, title: 'How was your week?', intro: `${seen(f)} ${short ? 'Just the short version today.' : 'One tap each. Skip any you like.'}`.trim(), questions: [...all.slice(0, short ? 2 : offer ? 3 : 4), ...adjust] };
}

// ------------------------------------------------------------------ the answer

/** One thing to learn when nothing needs fixing: a coach teaches a little every week. */
const LESSONS = [ // the protein one first: left out where the amount of protein is a doctor's call
  'Put your protein food on the plate first, then the rest of the meal around it.',
  'Film one set from the side and compare it with the pictures in "How to do it". That is the quickest form check there is.',
  'Write your weights down in the session, not after it. Next time you know exactly what to beat.',
  'Slow the way down to 2 or 3 seconds on every rep. The same weight then does more.',
  'When you reach the top of the rep range in every set, add the smallest weight there is.',
  'Plan next week\'s sessions like appointments: a day and a time.',
];

/** Advice for what got in the way: the first time, and another idea when it was the same last time. */
const OBSTACLES: Record<string, string[]> = {
  tired: ['On the heavy days take "Only 25 min?" on Today, and go to bed at the same time as often as you can.', 'Still tired: do the first two moves well and stop there, and leave 3 reps in every set. If it lasts for weeks, ask a doctor for a check.', 'Tired weeks: put your sessions on the days after your best nights, and eat something small an hour before.'],
  time: ['Pick fixed days for next week now. A 25 minute session counts as a session.', 'Time is short again: train before the part of your day that always fills up, and tell one person when you go.', 'On a full day do the first two moves only, 15 minutes, and tick it off. Two short sessions beat one you skip.'],
  food: ['Change one meal, not all of them: tap Swap under the one that did not work.', 'Food was hard again: keep one easy meal you like and eat it on every busy day.', 'For the food: choose tomorrow\'s breakfast tonight. One settled meal makes the rest of the day easier.'],
  mood: ['On a day like that, do only the first move and then decide. Most people carry on.', 'Swap one move for one you enjoy, or train with a friend once next week.', 'When you do not feel like it: put your shoes on and give it five minutes. You may stop after that, and it still counts.'],
};
/** What they chose to work on: one small step, and the next one when they choose it again. Never an amount of food. */
const WORK_ON: Record<string, string[]> = {
  training: ['For your training: add one more rep somewhere in every session before you add weight.', 'For your training: film one set from the side and compare it with the pictures in "How to do it".', 'For your training: take 2 to 3 seconds on the way down, on every rep.', 'For your training: rest the full time before the big moves, also when you feel ready sooner.', 'For your training: start the first move with one easy set before the sets that count.'],
  food: ['For your food: decide each evening what one meal of tomorrow will be.', 'For your food: put your protein food on the plate first, at every meal.', 'For your food: keep one easy meal you like, for the days when nothing goes to plan.'],
  sleep: ['For your sleep: the same bedtime on four nights, with the phone out of reach.', 'For your sleep: no tea or coffee after 2 in the afternoon.', 'For your sleep: get up at the same time every day, weekends too.'],
};
/** Someone who trains for running gets running steps, not "one more rep". */
const RUN_STEPS = ['For your running: on easy runs, go slow enough to talk in full sentences.', 'For your running: walk 5 minutes before you start and 5 minutes after you stop.', 'For your running: keep the same days every week, so your legs know when to rest.', 'For your running: do not make a missed run up; do the next one as planned.'];
/** While a doctor decides how hard they train: easy and regular, said in more than one way. */
const HOLD_STEPS = ['If you have not seen a doctor yet, do that before you train. Then keep every session easy until they say otherwise.', 'Same days, same time: an easy session you keep is worth more than a hard one. Easy stays the rule until your doctor says otherwise.', 'Write down how you felt after each session, and take it to your doctor. Until then, keep it easy.'];
const KEPT_YES = ['What we agreed worked, so keep doing it.', 'Good, that is a habit in the making. Keep it.', 'That worked too, so it stays.'];
const KEPT: Record<string, string> = { partly: 'Partly is fine: that is how a plan gets better.', no: 'What we agreed did not fit your week, so here is something else.' };
const hungerTip = (more: boolean) => `Against the hunger: vegetables and a protein food at every meal, eaten slowly.${more ? ' If it is still like this next week, I will look at the amounts.' : ''}`;

/** Part of the week done: the same sentence four Sundays running is a machine talking. */
const PARTLY: ((n: string) => string)[] = [(n) => `You got ${n} in, in a real week. That counts.`, (n) => `${n} done this week, and your body keeps what you gave it.`, (n) => `You made room for ${n} this week. Good.`, (n) => `${n} this week. Steady is what works over months.`];

/** What the scale did over the last weeks, against the plan: they step on it because the coach asked, so the coach answers. */
function weightLine(f: CheckinFacts, pct: number | null, low: number, top: number): string {
  const way = weightDirection(f.weightGoal);
  if (!way || noFood(f) || !f.weights.length) return '';
  if (pct === null) return lastFoodOffer(f.past) && gap(lastFoodOffer(f.past)!, f.today) < FOOD_WAIT_DAYS ? 'Your food changed a short while ago, so I give the scale two weeks before I read it.' : f.weights.length >= 4 ? (reviews(f).some((p) => String(p.answers?.reply ?? '').includes('Your first weigh-ins')) ? '' : 'Your first weigh-ins mostly show water and food. From here on I can read the trend.') : 'Your weigh-ins are not enough for a trend yet: with 4 of them over 2 weeks I can read it.';
  const kg = Math.abs(Math.round((pct / 100) * (weightNow(f) ?? f.weights.at(-1)!.kg) * 10) / 10), right = (way === 'loss') === (pct < 0), size = Math.abs(pct);
  if (kg < 0.1) return way === 'loss' ? 'Your weight stood still over the last weeks. With strength training that can hide fat loss, so measure your waist too. If both stay the same, we change one thing.' : 'Your weight stood still over the last weeks. That happens; if it stays like this, we change one thing.';
  const said = `Your weight is going ${pct < 0 ? 'down' : 'up'} about ${kg} kg a week`;
  return !right ? `${said}, while your plan aims the other way. We look at it again next week.` : size < low ? `${said}, a little slower than planned. Slow and steady counts too.` : size > top ? `${said}, faster than planned. I keep an eye on it.` : `${said}, just as we planned.`;
}

/** [focus]: what the two of them agreed for the week, for Today: sessions and the one idea, never weight or a doctor's matter. */
export interface ReviewResult { note: string; focus: string | null; offered: OfferId | null; took: Offer | null; metrics: { weight_kg?: number; waist_cm?: number }; days: -1 | 0; next: 'edit_goals' | 'start_photos' | null }

/** One win, one fix, a line on what got in the way when they named it, next week. [a]: the checked answers, so an offer that changed since the card was drawn is never applied. */
export function reviewResult(kind: ReviewKind, f: CheckinFacts, a: Record<string, string | number | string[]>): ReviewResult {
  const lessons = f.mainGoal === 'running' ? RUN_STEPS : noFood(f) ? LESSONS.slice(1) : LESSONS;
  const w = week(f), n = f.daysPerWeek, offer = reviewOffer(f, kind === 'monthly_review'), took = offer && a.adjust === offer.id ? offer : null;
  const pct = noFood(f) ? null : phaseTrend(f), way = weightDirection(f.weightGoal), top = f.weightBand?.[1] ?? (way === 'loss' ? 1 : 0.5), low = f.weightBand?.[0] ?? (way === 'loss' ? 0.5 : 0.25);
  const waist = typeof a.waist === 'number' ? a.waist : null, before = lastWaist(f), smaller = a.sure === 'smaller' && n >= 2;
  const onAim = pct !== null && way !== null && Math.abs(pct) >= low && Math.abs(pct) <= top && (way === 'loss') === (pct < 0);
  const win = waist !== null && before && before - waist >= 1 && way !== 'gain' ? `Your waist is ${Math.round((before - waist) * 10) / 10} cm smaller than last time.`
    : w.done >= n ? (n === 1 ? 'Your planned session is done. Well done.' : n === 2 ? 'Both sessions are done. Well done.' : `All ${n} sessions done. Well done.`)
    : w.liftsUp ? `${w.liftsUp === 1 ? 'A lift' : `${w.liftsUp} lifts`} went up this week. That is progress.`
    : onAim ? 'Your weight is moving at the pace we planned.'
    : w.done ? PARTLY[reviews(f).length % PARTLY.length](w.done === 1 ? '1 session' : `${w.done} sessions`)
    : 'Thanks for telling me. That is how I can help.';
  const told = reviews(f).filter((p) => p.answered_at), run = told.findIndex((p) => p.answers?.obstacle !== a.obstacle), same = run < 0 ? told.length : run, tips = OBSTACLES[String(a.obstacle)], blocked = tips?.[same % tips.length]; // never last week's advice again
  const falling = !noFood(f) && way !== 'loss' && pct !== null && pct < -1;
  // Pain from the last 10 days is not forgotten by Sunday: told in its own check-in, or a session it stopped.
  const sore = f.past.find((p) => p.kind === 'pain' && p.answered_at && gap(localDay(p.answered_at), f.today) <= 10), area = typeof sore?.answers?.area === 'string' && sore.answers.area !== 'other' ? sore.answers.area.replace('_', ' or ') : 'pain';
  const hurt = a.obstacle !== 'pain' && (sore || f.workouts.some((x) => /pain: stopped/.test(x.notes ?? '') && gap(x.day, f.today) <= 7));
  const own = f.medicalHold || f.pregnant || a.obstacle === 'pain' || hurt || falling; // a doctor's matter is said once, not every day
  const lately = reviews(f).slice(0, 2).map((p) => String(p.answers?.focus ?? '')).join(' '); // not last week's advice again
  const fresh = (list: string[], from: number) => { const turns = list.map((_, i) => list[(from + i) % list.length]); return turns.find((l) => !lately.includes(l)) ?? turns[0]; };
  const steps = own || took ? undefined : a.work_on === 'training' && f.mainGoal === 'running' ? RUN_STEPS : WORK_ON[String(a.work_on)], chosen = steps ? fresh(steps, reviews(f).filter((p) => p.answers?.work_on === a.work_on).length) : '';
  const kept = own ? '' : a.kept === 'yes' && w.done < n && !w.liftsUp ? 'Good that it helped you. Keep it.' : a.kept === 'yes' ? KEPT_YES[reviews(f).filter((p) => p.answers?.kept === 'yes').length % KEPT_YES.length] : KEPT[String(a.kept)] ?? '';
  const lesson = fresh(lessons, Math.floor(at(w.sunday) / (7 * DAY)));
  const fix = a.obstacle === 'pain' ? 'Pain comes first: see a doctor or physiotherapist about it, and leave out any move that hurts.'
    : hurt ? `First your ${area}: leave out any move that hurts it, also when the rest feels strong. If it is not better by now, see a doctor or physiotherapist.`
    : took ? took.done
    : falling ? 'Your weight is going down although your plan does not ask for it. Eat the full plan; if you do and it still falls, please see a doctor.'
    : a.obstacle === 'tired' ? blocked!
    : a.stress === 'high' || a.energy === 'poor' ? OBSTACLES.tired[0]
    : a.hunger === 'high' ? hungerTip(f.weightGoal === 'cut' && eased(f.pace) !== null)
    : a.appetite === 'too_much' ? appetiteTip(f.food?.diet ?? null, f.past)
    : blocked ? blocked
    : f.medicalHold || f.pregnant ? HOLD_STEPS[Math.floor(at(w.sunday) / (7 * DAY)) % HOLD_STEPS.length]
    : smaller || chosen ? '' : lesson;
  // Asked and answered: "Time" never goes without a word because something else came first.
  const also = blocked && fix !== blocked && !falling && a.obstacle !== 'tired' ? blocked : '';
  const cut = took?.id === 'fewer_days', plan = typeof took?.profile?.days_per_week === 'number' ? took.profile.days_per_week : smaller ? n - 1 : n, fewer = smaller && !cut ? `Your plan now has ${plan} ${plan === 1 ? 'day' : 'days'} a week; you can add the day back any time.` : '';
  const count = `${plan} ${plan === 1 ? 'session' : 'sessions'}${took?.lighterWeek ? ', all of them light' : ''}`;
  const next = `Next week: ${count}${way && !noFood(f) ? ', and your weight on 2 or 3 mornings' : ''}.${f.run && !own && !took?.lighterWeek ? ` Your next run: ${runWords(runFor(f.run, f.run.perWeek, f.run.quick)).replace(/^R/, 'r')}.` : ''}`;
  return {
    note: [[win, kept], [hurt || took || win.startsWith('Your weight') ? '' : weightLine(f, pct, low, top)], [fewer, fix, also], [chosen, a.coaching === 'much' ? 'Then I ask less: two questions in our weekly look back.' : a.coaching === 'not_me' ? 'Then I ask you again what this is about, in the next days, and start from there.' : ''], [a.obstacle === 'pain' ? '' : next]].map((l) => l.filter(Boolean).join(' ')).filter(Boolean).join('\n'), // a line each: the app shows them one after the other
    focus: own ? null : [`${count[0].toUpperCase()}${count.slice(1)}.`, chosen || blocked || (took || a.hunger === 'high' || a.appetite === 'too_much' ? '' : fix)].filter(Boolean).join(' '),
    offered: offer && a.adjust ? offer.id : null, took, days: smaller && plan === n - 1 && !cut ? -1 : 0,
    metrics: { ...(typeof a.weight === 'number' ? { weight_kg: a.weight } : {}), ...(waist !== null ? { waist_cm: waist } : {}) },
    next: a.goal === 'change' ? 'edit_goals' : a.photos === 'yes' ? 'start_photos' : null,
  };
}
