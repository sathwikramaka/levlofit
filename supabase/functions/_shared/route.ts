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

export const ROUTE_RULES = `You sort messages for a fitness coach. Do not answer it. Say which answer helps most, with a code only.

English, Hindi or Hinglish, with typos. Ignore job, age and family. Look at the question at the end.

Codes, checked in this order:
1. W and a body part, for example "W knee": nothing hurts now, they only fear a joint could get hurt. Parts as in 2.
2. S and a body part, for example "S knee": their joint or muscle hurts, is stiff or feels tight. Parts: ${PARTS.join(', ')}.
3. F, the food that goes in English and what they want (carbs, calories, fat, protein, cheap), for example "F rice carbs": they want another food in its place. If they name the new food: "F rice > millet carbs". If it is part of a dish: "F cream in soup fat".
4. M and a muscle, for example "M legs": they ask for a list of exercises for a muscle, or for a routine at home, in a hostel or with little time. Not for cramps, pain, losing fat, food or getting older: a topic fits better. Muscles: ${MUSCLES.join(', ')}.
5. The number of the topic below that answers what they ask. Two questions: the main one. Choose the closest topic that really helps them.
6. 0: no topic helps, it is about another person, news or prices, or they want a meal or a day of food made, a change of their plan, or an answer that depends on an earlier message.

Topics:
${TOPIC_CARDS.map((c, i) => `${i + 1} ${LABELS[c.via ?? ''] ?? questionOf(c)}`).join('\n')}

Reply with the code only.`;

// "Which exercises" and "a routine" are a table of moves; the small model answers them with the topic on weekdays (set 3, 2026-12-29).
const WEEK = ['week-plan', 'which-split', 'how-many-days'], TABLE = /\b(?:ex[ae]r[sc]?i[sc]\w*|routines?|(?:full|poora|whole)[- ]body|work-?out plan)\b|एक्सरसाइज|व्यायाम/i;
const MUSCLE_SAID = /\b(?:quads?|hamstrings?|calf|calves|thighs?|glutes?|biceps|triceps|muscles?)\b/i;
const ROUTINE = /\b\d+ ?-?min\w* (?:strength|workout|exercise|session)\b|\b(?:gain|build) muscle\b[^?!\n]{0,60}\b(?:without|no|little|small) \w*\b[^?!\n]{0,20}\b(?:gym|equipment)\b|\b(?:(?:workout|exercise|training|gym|easy|quick|home|full[- ]body|daily|mins?|minutes?)\b[^.?!\n]{0,12}\broutine|routine\b[^.?!\n]{0,12}\b(?:batao|bataye|bata|do))\b/i;
const OTHER_ROUTINE = /\b(?:sleep|skin|bed ?time|morning|food|meals?|yoga|stretch\w*|warm|cardio|running|my (?:current|usual|old))\b/i;
/** The topic or the sore part in the AI's reply, or null. */
export function readRoute(text: string, message = ''): { card: Card } | { sore: string } | { fear: string } | { moves: string } | { swap: string } | null {
  const t = text.trim().replace(/[*"'`.]/g, ''), sore = /^S[: ]+([a-z]+)$/i.exec(t)?.[1].toLowerCase();
  const fear = /^W[: ]+([a-z]+)$/i.exec(t)?.[1].toLowerCase(), swap = /^F[: ]+([a-z ]{2,40}?)(?: ?> ?([a-z ]{2,30}?))?((?:[ ,]+(?:(?:fewer|lower|low|less|more|high) )?(?:carbs|calories|fat|protein|cheap)){0,2})$/i.exec(t);
  if (fear) return PARTS.includes(fear) ? { fear } : null;
  // Read by the same rules as their own words (swapNeed): the AI only names the food and what they want.
  // The food has to be one they wrote: the AI gave the example of its rules ("rice") back for a samosa (fresh questions 2026-12-29).
  if (swap && message && (/^[\x00-\x7f\u2010-\u201d]+$/.test(message) || message.toLowerCase().includes(swap[2]?.trim().toLowerCase() || '\0')) && !swap[1].trim().toLowerCase().split(/\s+/).some((w) => message.toLowerCase().includes(w.replace(/(?:es|s)$/, '')))) return null;
  if (swap && !swap[3] && !swap[2]) return null;
  if (swap && !swap[3]) return { swap: `Can I swap ${swap[1].trim().toLowerCase()} for ${swap[2].trim().toLowerCase()}?` };
  if (swap) return { swap: `Swap ${swap[1].trim().toLowerCase()} for ${swap[2] ? `${swap[2].trim().toLowerCase()}` : 'something'} with ${(swap[3].toLowerCase().match(/carbs|calories|fat|protein|cheap/g) ?? []).map((w) => ({ carbs: 'fewer carbs', calories: 'fewer calories', fat: 'less fat', protein: 'more protein', cheap: 'a cheaper price' })[w]).join(' and ')}${((m) => (m ? `. ${m[0]}?` : ''))(/\blow[- ]carb (?:\w+ )?(?:naan|rotis?|bread|wraps?|rice|pasta|noodles|oats)\b/i.exec(message))}` };
  const muscle = /^M[: ]+([a-z ]+)$/i.exec(t)?.[1].trim().toLowerCase();
  if (muscle) return MUSCLES.includes(muscle) ? { moves: muscle } : null;
  // A sore muscle is not a joint: its answer says what helps, and when it is more than soreness.
  if (sore && /^(?:calf|calves|hamstrings?|thighs?|quads?|legs?|arms?|biceps|triceps|glutes?|muscles?)$/.test(sore)) return { card: TOPIC_CARDS.find((c) => c.id === 'soreness-relief')! };
  // "My quads feel stiff after squats" came back as a knee (live test 2026-12-29).
  if (sore && MUSCLE_SAID.test(message) && !new RegExp(`\\b${sore}s?\\b`, 'i').test(message)) return { card: TOPIC_CARDS.find((c) => c.id === 'soreness-relief')! };
  if (sore) return PARTS.includes(sore) ? { sore } : null;
  const n = /^\d{1,3}$/.test(t) ? Number(t) : 0;
  if (n > 0 && WEEK.includes(TOPIC_CARDS[n - 1]?.id) && TABLE.test(message.normalize('NFC'))) return { moves: 'full body' };
  // A beginner who asks which exercises gets them, not only how the first day goes (new questions 2026-12-29).
  if (TOPIC_CARDS[n - 1]?.id === 'first-gym-day' && TABLE.test(message)) return { moves: 'full body' };
  // Abs or arms at home: the moves for it, not whether home training works.
  const named = MUSCLES.find((m) => new RegExp(`\\b${m}\\b(?! pain)`, 'i').test(message));
  if (TOPIC_CARDS[n - 1]?.id === 'home-progress' && (named || TABLE.test(message) || /\b(?:hiit|circuit)\b/i.test(message))) return { moves: named ?? 'full body' };
  // No topic, but they ask for a workout: the engine's table, not the AI's own (set 7, 2026-12-29).
  if (t === '0' && ROUTINE.test(message) && !OTHER_ROUTINE.test(message)) return { moves: named ?? 'full body' };
  return n > 0 && n <= TOPIC_CARDS.length ? { card: TOPIC_CARDS[n - 1] } : null;
}
