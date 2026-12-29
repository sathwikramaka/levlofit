/**
 * The AI only works out what somebody means; the engine writes the answer (2026-12-29). A word matcher answered 3 of 20
 * new questions, because people wrap one question in a life story, in Hindi or with typos. So one short request asks
 * the AI for the number of the topic, and code prints that topic's checked answer for this person (cards.ts). Whatever
 * is not a number of the list counts as "none of these": then the chat answers as before.
 */
import { CARDS, type Card } from './cards-data.ts';
import { questionOf, VIA } from './cards.ts';

export const TOPIC_CARDS: Card[] = [...CARDS, ...VIA];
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
${TOPIC_CARDS.map((c, i) => `${i + 1} ${questionOf(c)}`).join('\n')}

Reply with the code only.`;

/** The topic or the sore part in the AI's reply, or null. */
export function readRoute(text: string): { card: Card } | { sore: string } | { moves: string } | null {
  const t = text.trim().replace(/[*"'`.]/g, ''), sore = /^S[: ]+([a-z]+)$/i.exec(t)?.[1].toLowerCase();
  const muscle = /^M[: ]+([a-z ]+)$/i.exec(t)?.[1].trim().toLowerCase();
  if (muscle) return MUSCLES.includes(muscle) ? { moves: muscle } : null;
  if (sore) return PARTS.includes(sore) ? { sore } : null;
  const n = /^\d{1,3}$/.test(t) ? Number(t) : 0;
  return n > 0 && n <= TOPIC_CARDS.length ? { card: TOPIC_CARDS[n - 1] } : null;
}
