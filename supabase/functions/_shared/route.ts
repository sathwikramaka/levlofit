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

export const ROUTE_RULES = `You sort messages for a fitness coach. Do not answer the message. Find the ONE topic below whose answer is what this person wants to know, and reply with its number only.

Rules:
- Ignore their life story (age, job, family, typos). Look at what they ask. The message can be in English, Hindi or Hinglish.
- The topic must answer their question itself. The same word in both is not enough: "forearm cramps in badminton" is not "gym training for badminton".
- Two questions in one message: take the main one.
- Reply 0 when no topic answers it, when they want a meal, a day of food or a change of their plan, when they ask about their own numbers, or when it depends on an earlier message.
- Reply M and the muscle, for example "M legs", when they want exercises for a muscle or a routine for a home, a hostel or little time. Muscles: ${MUSCLES.join(', ')}.
- Reply S and the body part, for example "S knee", when a joint or muscle of theirs hurts, is stiff or feels tight. Parts: ${PARTS.join(', ')}.

Topics:
${TOPIC_CARDS.map((c, i) => `${i + 1} ${questionOf(c)}`).join('\n')}

Reply with one number, or M and a muscle, or S and a part. Nothing else.`;

/** The topic or the sore part in the AI's reply, or null. */
export function readRoute(text: string): { card: Card } | { sore: string } | { moves: string } | null {
  const t = text.trim().replace(/[*"'`.]/g, ''), sore = /^S[: ]+([a-z]+)$/i.exec(t)?.[1].toLowerCase();
  const muscle = /^M[: ]+([a-z ]+)$/i.exec(t)?.[1].trim().toLowerCase();
  if (muscle) return MUSCLES.includes(muscle) ? { moves: muscle } : null;
  if (sore) return PARTS.includes(sore) ? { sore } : null;
  const n = /^\d{1,3}$/.test(t) ? Number(t) : 0;
  return n > 0 && n <= TOPIC_CARDS.length ? { card: TOPIC_CARDS[n - 1] } : null;
}
