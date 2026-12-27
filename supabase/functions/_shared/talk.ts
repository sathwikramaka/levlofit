// The first real talk, and what the coach does with it later (owner request 2026-12-26: "look and feel like a real coach").
// A coach asks why it matters now, what worked before and what gets in the way, agrees the least that still counts on a bad
// day, and comes back to it: Today after a missed session, the quiet spell, the month (docs/content/ONBOARDING_COACH_AUDIT.md).
// Pure functions, no I/O, no AI. The sentences are written here once and stored with the answers, so the app only shows them.
// None of these answers reach the AI (UNSENT in checkins.ts): the privacy page does not name them.
import type { CheckinCard, CheckinFacts, PastCheckin, Question } from './checkins.ts';
import { restrictedMentions, restrictedTerms } from './coach-context.ts';

/** The stored reason tells this talk from the body questions of the same kind, as the food talks do. */
export const TALK_START = 'I know your goal. Now I want to know what is behind it.';
export const TALK_AGAIN = 'You said my advice does not fit you yet. Let us start from you again.';
export const isTalk = (p: Pick<PastCheckin, 'reason'>) => p.reason === TALK_START || p.reason === TALK_AGAIN;

type Row = [value: string, label: string, said: string];
const WHY: Row[] = [
  ['confident', 'Feel good in my body', 'you want to feel good in your body'], ['strong', 'Get strong', 'you want to be strong'], ['energy', 'More energy in the day', 'you want more energy in your day'],
  ['health', 'My health', 'you are doing this for your health'], ['date', 'A date or an event', 'you have a date to be ready for'], ['family', 'The people around me', 'you are doing this for the people around you'],
];
const WORKED: Row[] = [
  ['fixed_time', 'A fixed time', 'A fixed time worked for you before, so pick yours for this week now.'], ['friend', 'Training with someone', 'Training with someone worked for you before. Ask them to join you once this week.'],
  ['short', 'Short sessions', 'Short sessions worked for you before, and they count here too.'], ['numbers', 'Seeing numbers go up', 'Seeing your numbers go up worked for you before, so log your sets and we watch them together.'],
  ['simple_food', 'Simple food rules', 'Simple food rules worked for you before, so we change one meal at a time.'], ['nothing', 'Nothing yet', 'Nothing has worked yet, so we start small and find out what does.'],
];
const BLOCKS: Row[] = [
  ['time', 'No time', 'When time runs out'], ['tired', 'Too tired', 'When you are too tired'], ['mood', 'I do not feel like it', 'When you do not feel like it'],
  ['away', 'Travel, exams, festivals', 'When travel, exams or festivals come'], ['food', 'The food', 'When the food gets hard'], ['results', 'I see no results', 'When you see no results'],
];
const LEAST: Row[] = [
  ['first_move', 'Only the first move', 'do only the first move'], ['short', 'A short session', 'do a short session'], ['walk', 'A 20 minute walk', 'walk for 20 minutes'], ['rest', 'Rest, then go on', 'rest, and go on with the next session'],
];
const TABLES = { reason_now: WHY, worked: WORKED, gets_in_way: BLOCKS, bad_day: LEAST };
type TalkId = keyof typeof TABLES;
const ask = (id: TalkId, text: string): Question => ({ id, text, type: 'choice', options: TABLES[id].map(([value, label]) => ({ value, label })), optional: true });
const said = (id: TalkId, v: unknown) => TABLES[id].find(([value]) => value === v)?.[2] ?? null;

/** A bad-day plan is about training: not under a medical hold or in pregnancy, where rest is always right. */
export function talkCard(f: Partial<Pick<CheckinFacts, 'medicalHold' | 'pregnant'>>): CheckinCard {
  return {
    kind: 'about_you', title: 'What is this really about?', intro: 'Your plan knows your numbers. I want to know you. One tap each, and skip any you like.',
    questions: [
      ask('reason_now', 'Why does this matter to you now?'), ask('worked', 'What has worked for you before, even a little?'), ask('gets_in_way', 'What usually gets in the way?'),
      ...(f.medicalHold || f.pregnant ? [] : [ask('bad_day', 'On a bad day, what is the least you can still do?')]),
    ],
  };
}

export const isTalkAnswer = (a: Record<string, unknown>) => Object.keys(TABLES).some((k) => k in a);

/** What they said, in the coach's words: [why_line] and [bad_day_line] are shown again later, by the app as they are. */
export function talkReply(a: Record<string, unknown>): { note: string; keep: Record<string, string> } {
  const why = said('reason_now', a.reason_now), worked = said('worked', a.worked), least = said('bad_day', a.bad_day), block = said('gets_in_way', a.gets_in_way);
  const whyLine = why ? `${why[0].toUpperCase()}${why.slice(1)}.` : null;
  // Food trouble and missing results are not solved by a smaller session: those keep their own sentence.
  const session = ['time', 'tired', 'mood', 'away'].includes(String(a.gets_in_way));
  const badDay = least ? `${session ? block : 'On a bad day'}: ${least}.${a.bad_day === 'rest' ? '' : a.bad_day === 'walk' ? ' That keeps the habit.' : ' That counts.'}` : null; // a walk is not logged as a session
  const own = a.gets_in_way === 'food' ? 'When the food gets hard, tell me which meal, and we change that one.' : a.gets_in_way === 'results' ? 'I look at your logs every week, and we change one thing at a time when progress stops.'
    : session && !least ? 'Now I know what gets in the way. When it happens, tell me, and we make that day smaller.' : null; // no answer goes unheard
  const note = [whyLine && `So ${why}. I will remember that.`, [worked, own].filter(Boolean).join(' '), badDay && `And our plan for bad days. ${badDay}`].filter(Boolean).join('\n'); // a line each
  return { note: note || 'That is fine. You can tell me any time.', keep: { ...(whyLine ? { why_line: whyLine } : {}), ...(badDay ? { bad_day_line: badDay } : {}) } };
}

/** The newest sentence of this kind the coach wrote down, or null. */
export function remembered(past: PastCheckin[] | undefined, line: 'why_line' | 'bad_day_line'): string | null {
  const row = (past ?? []).filter((p) => p.answered_at && typeof p.answers?.[line] === 'string').sort((a, b) => Date.parse(b.answered_at!) - Date.parse(a.answered_at!))[0];
  return (row?.answers?.[line] as string | undefined) ?? null;
}

// ------------------------------------------------------------------ a small appetite while the plan adds food

const SNACKS = ['roasted chana', 'peanuts', 'curd', 'a boiled egg', 'a banana'], RICHER = ['milk instead of water in oats', 'peanut butter on a roti', 'a spoon of ghee in the dal', 'a spoon of oil in the sabzi'];
/** One thing at a time, foods they may eat, and another idea when it was the same before. Never for a health condition: the callers check. */
export function appetiteTip(diet: Record<string, unknown> | null, past: PastCheckin[]): string {
  const told = past.filter((p) => p.answered_at && Array.isArray(p.answers?.avoid)).sort((a, b) => Date.parse(b.answered_at!) - Date.parse(a.answered_at!))[0]?.answers?.avoid as string[] | undefined;
  const refused = (told ?? []).map((x) => (x === 'eggs' ? 'egg' : x === 'chana_rajma' ? 'chana' : x)); // "will not eat", from the food talk
  const terms = restrictedTerms(diet), ok = (v: string[]) => v.filter((x) => !restrictedMentions(x, terms, false).length && !refused.some((r) => x.includes(r))).slice(0, 2).join(' or ');
  const before = past.filter((p) => p.answered_at && (p.answers?.appetite === 'too_much' || (p.kind === 'food_off' && p.answers?.why === 'appetite'))).length;
  return before % 2
    ? `Make what you already eat count for more: ${ok(RICHER)}. Same plate, more food in it.`
    : `Make the meals smaller and add one snack between them: ${ok(SNACKS)}. Drink after you eat, not just before.`;
}
