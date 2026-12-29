/**
 * The AI only works out what somebody means; the engine writes the answer (2026-12-29). A word matcher answered 3 of 20
 * new questions, because people wrap one question in a life story, in Hindi or with typos. So one short request asks
 * the AI for the number of the topic, and code prints that topic's checked answer for this person (cards.ts). Whatever
 * is not a number of the list counts as "none of these": then the chat answers as before.
 */
import { CARDS, type Card } from './cards-data.ts';
import { questionOf, VIA } from './cards.ts';

export const TOPIC_CARDS: Card[] = [...CARDS, ...VIA];
/** Where the question that opens a saved answer is narrower than the answer: what the AI reads instead. */
export const LABELS: Record<string, string> = { 'I have no energy for a workout in the evening': 'How do I stay motivated or find energy to train after work?', 'How do I gain weight fast?': 'I am thin, how do I gain weight or mass?', 'What to do if my weight is stuck for 3 weeks on a diet?': 'The scale does not move, is that normal and what do I do?', 'Does cardio kill muscle?': 'Does cardio cost me muscle, should I skip cardio to gain?', 'Is walking enough or do I have to lift weights?': 'Is cardio or walking enough, can I skip weights?', 'How many steps should I walk daily?': 'Is a daily walk or jog worth it, enough, does it help weight loss, how many steps?', 'How do I get better sleep?': 'How do I fall asleep and sleep better?' };
/** Muscles the app has its own table of moves for (movesFor in real-life.ts). */
export const MUSCLES = ['chest', 'back', 'shoulders', 'arms', 'legs', 'glutes', 'abs', 'full body'];
export const PARTS = ['knee', 'back', 'shoulder', 'elbow', 'wrist', 'hip', 'ankle', 'foot', 'neck'];

export const ROUTE_RULES = `You sort messages for a fitness coach. Do not answer the message. Say which answer of the coach helps this person most, with a code only.

The message can be in English, Hindi or Hinglish, with typos and a life story. Ignore job, age and family. Look at what they ask in the end.

Codes, checked in this order:
1. S and a body part, for example "S knee": a joint or muscle of theirs hurts, is stiff or feels tight. Parts: ${PARTS.join(', ')}.
2. M and a muscle, for example "M legs": they ask for a list of exercises for a muscle, or for a routine at home, in a hostel or with little time. Not when they ask about cramps, pain, losing fat, food or getting older: a topic fits better there. Muscles: ${MUSCLES.join(', ')}.
3. The number of the topic below that answers what they ask. Two questions in one message: the main one. Choose the closest topic whose answer would really help them. One word in common is not enough.
4. 0: no topic helps, the question is about another person, about news or prices, or they want a meal or a day of food made, a change of their plan, or an answer that depends on an earlier message.

Topics:
${TOPIC_CARDS.map((c, i) => `${i + 1} ${LABELS[c.via ?? ''] ?? questionOf(c)}`).join('\n')}

Reply with the code only.`;

// "Which exercises" and "a routine" are a table of moves; the small model answers them with the topic on weekdays (set 3, 2026-12-29).
const WEEK = ['week-plan', 'which-split', 'how-many-days'], TABLE = /\b(?:ex[ae]r[sc]?i[sc]\w*|routines?|(?:full|poora|whole)[- ]body|work-?out plan)\b|एक्सरसाइज|व्यायाम/i;
const ROUTINE = /\b(?:(?:workout|exercise|training|gym|easy|quick|home|full[- ]body|daily|mins?|minutes?)\b[^.?!\n]{0,12}\broutine|routine\b[^.?!\n]{0,12}\b(?:batao|bataye|bata|do))\b/i;
const OTHER_ROUTINE = /\b(?:sleep|skin|bed ?time|morning|food|meals?|yoga|stretch\w*|warm|cardio|running|my (?:current|usual|old))\b/i;
/** The topic or the sore part in the AI's reply, or null. */
export function readRoute(text: string, message = ''): { card: Card } | { sore: string } | { moves: string } | null {
  const t = text.trim().replace(/[*"'`.]/g, ''), sore = /^S[: ]+([a-z]+)$/i.exec(t)?.[1].toLowerCase();
  const muscle = /^M[: ]+([a-z ]+)$/i.exec(t)?.[1].trim().toLowerCase();
  if (muscle) return MUSCLES.includes(muscle) ? { moves: muscle } : null;
  // A sore muscle is not a joint: its answer says what helps, and when it is more than soreness.
  if (sore && /^(?:calf|calves|hamstrings?|thighs?|quads?|legs?|arms?|biceps|triceps|glutes?|muscles?)$/.test(sore)) return { card: TOPIC_CARDS.find((c) => c.id === 'soreness-relief')! };
  if (sore) return PARTS.includes(sore) ? { sore } : null;
  const n = /^\d{1,3}$/.test(t) ? Number(t) : 0;
  if (n > 0 && WEEK.includes(TOPIC_CARDS[n - 1]?.id) && TABLE.test(message.normalize('NFC'))) return { moves: 'full body' };
  // Abs or arms at home: the moves for it, not whether home training works.
  const named = MUSCLES.find((m) => new RegExp(`\\b${m}\\b(?! pain)`, 'i').test(message));
  if (TOPIC_CARDS[n - 1]?.id === 'home-progress' && (named || TABLE.test(message))) return { moves: named ?? 'full body' };
  // No topic, but they ask for a workout: the engine's table, not the AI's own (set 7, 2026-12-29).
  if (t === '0' && ROUTINE.test(message) && !OTHER_ROUTINE.test(message)) return { moves: named ?? 'full body' };
  return n > 0 && n <= TOPIC_CARDS.length ? { card: TOPIC_CARDS[n - 1] } : null;
}
