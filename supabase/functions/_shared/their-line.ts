// The person's own log, said first in a coaching answer: the engine reads what they did and decides, with the same rules as the app
// (progression.dart, reviews.ts). Pure functions, no I/O; the line is shown to them and never needs the AI.
import { type CheckinFacts, painLately, setScore, stalledLifts } from './checkins.ts';
import { hardWeeks, phaseTrend, reviewOffer } from './reviews.ts';
import { listName, parseWeek } from './session-table.ts';
import { MOVES } from './swap.ts';

const DAY = 864e5;
const gap = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / DAY);
const num = (n: number) => String(Math.round(n * 100) / 100);
/** progression.dart comeback(): about 10% less up to 4 weeks away, 30% less up to 6 months, half after that. */
export const restartShare = (days: number): [number, string] => (days <= 28 ? [0.9, '10% less'] : days <= 182 ? [0.7, '30% less'] : [0.5, 'half']);
/** The weight the app opens the lift with after a break (progression.dart comeback, session.dart stepDown). */
const restartKg = (kg: number, days: number) => { const to = kg * restartShare(days)[0]; return days <= 28 && kg < 12.5 ? kg - 1 : to < 10 && days > 28 ? Math.max(1, Math.floor(to)) : Math.floor(to / 2.5) * 2.5; };

const LIFTS = new Set(['add-weight', 'big-jumps', 'comeback', 'after-fever', 'bad-session', 'track-what', 'am-i-strong', 'lagging-muscle']);
const WEIGHTS = new Set(['keep-it-off', 'diet-break', 'too-little', 'how-long-results', 'count-calories', 'skinny-fat', 'low-carb']);
export const wantsLifts = (id: string | undefined) => LIFTS.has(id ?? ''), wantsWeights = (id: string | undefined) => WEIGHTS.has(id ?? '');

type Last = { name: string; day: string; sets: { reps: number; kg: number | null; left?: number | null }[] };
/** The newest logged session of the move they name, or of the last move with a weight. */
function lastLift(message: string, f: CheckinFacts): Last | null {
  const t = message.toLowerCase(), rows = f.lifts.filter((l) => l.reps > 0 && MOVES[l.exercise]);
  const says = (id: string) => MOVES[id].label.toLowerCase().split(/[^a-z]+/).some((w) => w.length > 4 && !['dumbbell', 'barbell', 'kettlebell', 'press', 'standing', 'seated'].includes(w) && t.includes(w));
  const named = rows.filter((l) => says(l.exercise)), from = named.length ? named : rows.filter((l) => (l.kg ?? 0) > 0);
  const newest = [...from].sort((a, b) => b.day.localeCompare(a.day) || setScore(b) - setScore(a))[0];
  return newest ? { name: MOVES[newest.exercise].label, day: newest.day, sets: rows.filter((l) => l.exercise === newest.exercise && l.day === newest.day) } : null;
}
/** The reps their plan gives a move, else the usual 8 to 12. */
function repsOf(name: string, week: string | null): [number, number] {
  const dose = parseWeek(week).flatMap((d) => d.moves).find((m) => listName(m.name) === listName(name))?.dose ?? '', m = /(\d+)\s*[–-]\s*(\d+) reps/.exec(dose);
  return m ? [Number(m[1]), Number(m[2])] : [8, 12];
}

/** What their log says about this topic, as the first line of the answer. Null when it says nothing. [food]: whether weight and food may be named. */
export function theirLine(id: string, message: string, f: CheckinFacts | null | undefined, week: string | null, food: boolean): string | null {
  if (!f || f.locked || f.medicalHold || f.pregnant) return null;
  const days = [...new Set(f.workouts.map((w) => w.day))].sort(), last = days.at(-1), away = last ? gap(last, f.today) : null, n = f.daysPerWeek;
  const lift = () => lastLift(message, f);
  if (['comeback', 'missed-week', 'after-fever'].includes(id) && last && away !== null) {
    if (away <= 14) return id === 'comeback' ? null : `**Your log:** your last session was ${away === 0 ? 'today' : away === 1 ? 'yesterday' : `${away} days ago`}. That is short enough to carry on with your next session at your usual weights.`;
    const [, word] = restartShare(away), l = lift(), kg = Math.max(0, ...(l?.sets.map((s) => s.kg ?? 0) ?? []));
    return `**Your log:** your last session was ${away} days ago, so start each lift ${word === 'half' ? 'at about half the weight' : `with about ${word}`} and do one set fewer in the first two weeks.${l && kg > 1 ? ` ${l.name}: ${num(kg)} kg then, ${num(restartKg(kg, away))} kg now.` : ''}`;
  }
  if (id === 'add-weight' || id === 'big-jumps') {
    // The numbers they write come before the log: "3 sets of 15 at 40 kg, keep it or 45?" (live test 2026-12-29).
    const kgSaid = Number(/\b(\d{1,3}(?:\.\d+)?) ?kgs?\b/i.exec(message)?.[1] ?? 0), repsSaid = Number(/\b\d{1,2} ?(?:x|\*|sets? (?:of|x)) ?(\d{1,2})\b/i.exec(message)?.[1] ?? /\b(\d{1,2}) ?reps?\b/i.exec(message)?.[1] ?? 0);
    if (kgSaid >= 2 && repsSaid && !painLately(f)) {
      const up = num(kgSaid < 10 ? kgSaid + 1 : kgSaid + 2.5);
      return repsSaid >= 12 ? `**Your numbers:** ${repsSaid} reps at ${num(kgSaid)} kg is the top of the usual 8 to 12. If you did that in every set with clean form, go up to ${up} kg and start again at about 8. If 4 or more reps are still left there, take the next step the time after.` : `**Your numbers:** ${repsSaid} reps at ${num(kgSaid)} kg. Stay there until every set reaches 12, then take ${up} kg.`;
    }
    const l = lift(); if (!l) return null;
    const [lo, hi] = repsOf(l.name, week), kg = Math.max(0, ...l.sets.map((s) => s.kg ?? 0)), sets = l.sets.map((s) => s.reps).join(', '), at = `${l.name} ${kg > 0 ? `at ${num(kg)} kg` : 'with your body weight'}: ${sets} reps`;
    const hard = f.workouts.find((w) => w.day === l.day)?.rpe ?? 0;
    if (gap(l.day, f.today) > 14) return `**Your log:** ${at}, but that was ${gap(l.day, f.today)} days ago. Start lighter this time, not heavier.`;
    if (painLately(f)) return `**Your log:** ${at}. You noted pain in your last sessions, so nothing goes up now.`;
    const left = l.sets.find((s) => s.left != null)?.left ?? null;
    if (left !== null && left >= 4 && hard < 9 && l.sets.every((s) => s.reps >= lo) && l.sets.some((s) => s.reps < hi)) return `**Your log:** ${at}, and you said 4 or more were left. That is too light to build much: ${kg > 0 ? `take ${num(kg < 10 ? kg + 1 : kg + 2.5)} kg next time, and aim for ${lo} or more` : 'do 2 or 3 more in each set next time'}.`;
    if (!l.sets.every((s) => s.reps >= hi)) return `**Your log:** ${at}. Stay there until every set reaches ${hi}, then go up.`;
    if (hard >= 9) return `**Your log:** ${at}. Every set reached ${hi}, but the session felt very hard. Do the same once more, then go up.`;
    return `**Your log:** ${at}. Every set reached ${hi}, so go up next time by the smallest step${kg > 0 ? '' : ' (a harder version)'}, and start again at ${lo}.`;
  }
  if (id === 'overtraining') {
    const weeks = hardWeeks(f), offer = reviewOffer(f, false);
    if (offer?.id === 'lighter_week') return `**Your log:** ${weeks} weeks of training in a row, and your last days felt hard. Take the lighter week now.`;
    if (f.daily.some((d) => gap(d.day, f.today) <= 3 && (d.soreness === 3 || (d.sleep ?? 5) <= 2 || (d.energy ?? 5) <= 2))) return null; // the check-in line under the answer speaks for that day
    return days.length ? `**Your log:** ${weeks ? `${weeks} ${weeks === 1 ? 'week' : 'weeks'} of regular training in a row` : 'no long run of full weeks'}, and no sign in it yet that you need a lighter week. If you feel worn out all the same, take it.` : null;
  }
  if (['how-many-days', 'habits', 'rest-days', 'stress'].includes(id) && n > 0) {
    if (Date.parse(f.today) - Date.parse((f.startedAt ?? f.planCreatedAt).slice(0, 10)) < 14 * DAY) return null;
    const done = days.filter((d) => gap(d, f.today) < 14).length, plan = 2 * n;
    return done >= plan ? `**Your log:** ${done} sessions in the last two weeks, and your plan has ${plan}. You are doing all of it.` : `**Your log:** ${done} of ${plan} planned sessions in the last two weeks.${done < n ? ' Fewer days that you really do beat more days on paper.' : ''}`;
  }
  if (id === 'track-what' || id === 'lagging-muscle') {
    const stuck = stalledLifts(f.lifts, f.today).map((x) => MOVES[x]?.label).filter(Boolean);
    return stuck.length ? `**Your log:** ${stuck.slice(0, 2).join(' and ')} ${stuck.length > 1 ? 'have' : 'has'} had no new best in the last 6 sessions.` : null;
  }
  if (WEIGHTS.has(id) && food && !f.foodHold && !f.food?.conditions.length) {
    const pct = phaseTrend(f), weeks = f.phaseSince ? Math.floor(gap(f.phaseSince.slice(0, 10), f.today) / 7) : 0;
    if (id === 'diet-break' && f.weightGoal === 'cut' && weeks >= 1) return `**Your log:** you have been eating less for ${weeks} ${weeks === 1 ? 'week' : 'weeks'}. ${weeks >= 12 ? 'Two weeks at normal food fit now, if you want them.' : 'I would offer a break after 12.'}`;
    if (pct === null || !f.weightBand) return null;
    const [, top] = f.weightBand, rate = `${Math.abs(pct).toFixed(1)}% of your weight a week`;
    if (f.weightGoal === 'cut') return pct < -top ? `**Your log:** you are losing ${rate}, faster than the ${top}% your plan aims for. Eat a little more, not less.` : pct <= -0.25 ? `**Your log:** you are losing ${rate}. That is on plan, so change nothing.` : '**Your log:** your weight has hardly moved in the last weeks. Check first that oil, drinks and snacks are in your food diary.';
  }
  return null;
}
