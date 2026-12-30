/**
 * The AI only works out what somebody means; the engine writes the answer (2026-12-29). A word matcher answered 3 of 20
 * new questions, because people wrap one question in a life story or with typos. So one short request asks
 * the AI for the number of the topic, and code prints that topic's checked answer for this person (cards.ts). Whatever
 * is not a number of the list counts as "none of these": then the chat answers as before.
 */
import { CARDS, type Card } from './cards-data.ts';
import { questionOf, VIA } from './cards.ts';
import { SHORT_SLEEP } from './coach-context.ts';

export const TOPIC_CARDS: Card[] = [...CARDS, ...VIA];
/** Where the question that opens a saved answer is narrower than the answer: what the AI reads instead. */
export const LABELS: Record<string, string> = { 'veg-protein': 'Enough protein as a vegetarian?', 'skinny-fat': 'I am skinny fat', 'loose-skin': 'Loose skin after weight loss?', 'v-taper': 'How to get a v shape?', 'body-fat-scale': 'Is my body fat scale right?', 'keep-it-off': 'How to keep the weight off?', 'wedding-festival': 'Weddings and festivals on a diet?', 'kettlebell-swing': 'How to do kettlebell swings?', 'fake-protein': 'Is my protein powder original?', 'cardio-lean': 'Only lifting, no cardio, to get lean?', 'women-men': 'Should women train differently?', 'logging-food': 'Weigh food raw or cooked?', 'travel-food': 'What to eat when travelling?', 'diet-break': 'Dieting for 4 months, take a break?', 'low-carb': 'Low carb or low fat?', 'too-little': 'I eat only 1000 calories and lose nothing', 'eating-out': 'What to order at a restaurant, party or office?', 'how-much-water': 'How much water a day?', 'smartwatch': 'Are the calories on my watch right?', 'measure-muscle': 'Muscle growth with a tape measure?', 'protein-after': 'How much protein after the gym?', 'cellulite-marks': 'Cellulite or stretch marks?', 'other-supplements': 'Do ashwagandha and herbal supplements work?', 'stress': 'Stress, exams or a busy time: how to train?', 'lagging-muscle': 'One muscle is not growing', 'toned': 'How to get toned?', 'gym-nerves': 'I feel shy at the gym', 'bad-session': 'My workout today was terrible', 'learn-lift': 'How do I learn an exercise alone?', 'after-fever': 'When can I train after a fever?', 'missed-week': 'I missed a week of training', 'which-split': 'Full body or push pull legs?', 'big-jumps': 'No small plates, the weight jump is too big', 'change-exercises': 'How often to change exercises?', 'programme-check': 'Is this workout plan I found good?', 'grip': 'My grip fails before my back', 'cool-down': 'Do I need to cool down?', 'race-plan': 'How do I train for a race: 5k, 10k, marathon?', 'taper': 'My race is next week, how to train?', 'first-run': 'How do I start running or run longer?', 'cardio-choice': 'Which cardio is best for me or easy on the joints?', 'shift-work': 'How do I train with night shifts?', 'plateau': 'My lifts have stopped going up, what now?', 'always-tired': 'I train and am always tired, what now?', 'healthy-swaps': 'Healthy swaps for my meals or lunch box?', 'one-part-fat': 'How do I lose fat in one place like face or thighs?', 'how-long-results': 'How long until I see results?', 'measure-waist': 'How to measure waist or arms?', 'lose-weight': 'How do I lose weight or fat?', 'home-progress': 'Can I build muscle at home?', 'cricket-sport': 'Which training helps for my sport, like cricket?', 'fried-snack': 'Are samosa and fried snacks ok, what instead?', 'after-birth': 'How to exercise after having a baby?', 'start-older': 'How does somebody over 55 get stronger or start training?', 'short-nights': 'I sleep only 4 to 6 hours, how do I keep energy and train?', 'walk-at-work': 'How do I fit a walk into my office day?', 'start-cardio': 'How do I start or improve cardio, a beginner plan?', 'cardio-back': 'How do I get back to cardio or running after a break?', 'sport-warmup': 'Give me a warm-up before a game, a run, yoga or training', 'yoga-older': 'Yoga and light cardio, also for older people or sore hips?', 'comeback': 'How much weight when I come back to the gym after a break?', 'Will I lose fat and build muscle at the same time, or bulk or cut first?': 'Bulk or cut first, or both at once?', 'My bench press has been stuck at the same weight for a month, what do I change?': 'One lift is stuck, what do I change?', 'I find it hard to stand up from the floor, what should I practise?': 'It is hard to stand up from the floor, what helps?', 'I train before work and I hate long workouts. What suits me?': 'I train before work and hate long workouts, what suits me?', 'Do I need to change my workout every week to confuse the muscle?': 'Change my workout every week?', 'I have no energy for a workout in the evening': 'How do I stay motivated or find energy to train after work?', 'How do I gain weight fast?': 'I am thin, how do I gain weight or mass?', 'What to do if my weight is stuck for 3 weeks on a diet?': 'The scale does not move, is that normal and what do I do?', 'Does cardio kill muscle?': 'Does cardio cost me muscle, should I skip cardio to gain?', 'Is walking enough or do I have to lift weights?': 'Is cardio or walking enough, can I skip weights?', 'How many steps should I walk daily?': 'Is a daily walk or jog worth it, enough, does it help weight loss, how many steps?', 'How do I get better sleep?': 'How do I fall asleep and sleep better?' };
/** Muscles the app has its own table of moves for (movesFor in real-life.ts). */
export const MUSCLES = ['chest', 'back', 'shoulders', 'arms', 'legs', 'glutes', 'abs', 'full body'];
export const PARTS = ['knee', 'back', 'shoulder', 'elbow', 'wrist', 'hip', 'ankle', 'foot', 'neck'];

export const ROUTE_RULES = `You sort messages for a fitness coach. Do not answer it. Say which answer helps most, with a code only.

Expect typos. Ignore job, age and family. Look at the question at the end.

Codes, checked in this order:
- X: someone may be in danger: took too much medicine, wants to die, feels hopeless or trapped, gets rid of food or starves to lose weight, uses steroids, cannot breathe or swallow, passed out, confused, lost feeling, a bad blow, very bad pain, pregnant with a warning sign. Not for sore muscles, hard training, a normal diet, a dropped or failed lift, or a figure of speech.
- W and a body part, for example "W knee": nothing hurts now, they only fear a joint could get hurt. Parts as in S.
- S and a body part, for example "S knee": their joint or muscle hurts, is stiff or feels tight. Parts: ${PARTS.join(', ')}.
- F, the food that goes in English and what they want (carbs, calories, fat, protein, cheap, other), for example "F rice carbs": they want another food in its place. "other": they do not have it, cannot eat it or are bored of it. If they name the new food: "F rice > millet carbs". If it is part of a dish: "F cream in soup fat". A whole dish keeps its name: "F fried rice calories".
- D: they want a whole day of eating, a menu, a diet chart or a meal plan written for them.
- E and the meal, for example "E snack": they want ideas what to eat for one meal, and name no food that goes. Meals: breakfast, lunch, dinner, snack. Not for eating around training, at a restaurant or late at night: a topic fits better.
- M and a muscle, for example "M legs": they ask for a list of exercises for a muscle, or for a routine at home, in a hostel or with little time. Not for cramps, pain, losing fat, food or getting older: a topic fits better. Muscles: ${MUSCLES.join(', ')}.
- The number of the topic below that answers what they ask. Two questions: the main one. Choose the closest topic that really helps them.
- 0: no topic helps, it is about another person, news or prices, or they want a change of their training plan, or an answer that depends on an earlier message.

Topics:
${TOPIC_CARDS.map((c, i) => `${i + 1} ${LABELS[c.via ?? c.id] ?? questionOf(c)}`).join('\n')}

Reply with the code only.`;

// "Which exercises" and "a routine" are a table of moves; the small model answers them with the topic on weekdays (set 3, 2026-12-29).
const WEEK = ['week-plan', 'which-split', 'how-many-days'], TABLE = /\b(?:ex[ae]r[sc]?i[sc]\w*|routines?|(?:full|poora|whole)[- ]body|work-?out plan)\b|एक्सरसाइज|व्यायाम/i;
const TIRED = /^(?:stress|always-tired|work-slump|habits|week-plan|naps|weekend-sleep|saved-(?:have-)?no-energy.*|saved-.*(?:sleep|energy).*)$/;
const MUSCLE_SAID = /\b(?:quads?|hamstrings?|calf|calves|thighs?|glutes?|biceps|triceps|muscles?)\b/i;
const QUICK = /\b(?:quick|short|fast|simple|[1-3]\d ?-?min\w*) (?:\w+ )?(?:work-?outs?|routines?|sessions?)\b/i;
const ROUTINE = /\b\d+ ?-?min\w* (?:strength|workout|exercise|session)\b|\b(?:gain|build) muscle\b[^?!\n]{0,60}\b(?:without|no|little|small) \w*\b[^?!\n]{0,20}\b(?:gym|equipment)\b|\b(?:(?:workout|exercise|training|gym|easy|quick|home|full[- ]body|daily|mins?|minutes?)\b[^.?!\n]{0,12}\broutine|routine\b[^.?!\n]{0,12}\b(?:batao|bataye|bata|do))\b/i;
const OTHER_ROUTINE = /\b(?:sleep|skin|bed ?time|morning|food|meals?|yoga|stretch\w*|warm|cardio|running|my (?:current|usual|old))\b/i;
// What they want of a swap, in their own words: the small model left out two of three wishes, and guessed one (practice questions 2026-12-30).
const LESS = "(?:low(?:er)?|less|fewer|cut(?:ting)?(?: down)?(?: on)?|reduce|no|without|too (?:high|many|much)(?: in)?|high in)[- ](?:my |the |in )?";
const WISH: [need: string, clear: RegExp, named: RegExp][] = [
  ['carbs', new RegExp(`\\b${LESS}carb|\\bcarb\\w*[- ]?free`, 'i'), /carb|sugar|starch/i],
  ['calories', new RegExp(`\\b${LESS}(?:k?cal)|\\b(?:lighter|less heavy)\\b`, 'i'), /cal|light|heavy|weight|lose/i],
  ['fat', /\b(?:low(?:er)?|less|fewer|reduce|without|too much)[- ](?:my |the )?(?:fat(?! loss)|oil)|\bless oily\b/i, /\bfat|oil|greasy|fried/i],
  ['protein', /\b(?:more|high(?:er)?|extra|rich in|better)[- ]protein|\bprotein[- \u2010\u2011]?rich|\bhigh in protein/i, /protein/i],
  ['cheap', /\b(?:cheap\w*|budget|afford\w*|low[- ]cost|less expensive)\b/i, /cheap|budget|afford|cost|expensive|price|money/i],
];
const wishes = (said: string, message: string): string[] => {
  const ai: string[] = said.toLowerCase().match(/carbs|calories|fat|protein|cheap/g) ?? [];
  if (!message || !/^[\x00-\x7f\u2010-\u201d\u20b9]+$/.test(message)) return ai;
  const theirs = WISH.filter(([need, clear, named]) => clear.test(message) || ai.includes(need) && named.test(message)).map(([need]) => need);
  return theirs.length ? theirs : ai;
};
/** The topic or the sore part in the AI's reply, or null. */
export function readRoute(text: string, message = ''): { card: Card } | { form: string } | { sore: string } | { fear: string } | { moves: string } | { swap: string } | { day: true } | { meal: string } | { urgent: true } | null {
  const t = text.trim().replace(/[*"'`.]/g, ''), sore = /^S[: ]+([a-z]+)$/i.exec(t)?.[1].toLowerCase();
  const fear = /^W[: ]+([a-z]+)$/i.exec(t)?.[1].toLowerCase(), swap = /^F[: ]+([a-z ]{2,40}?)(?: ?> ?([a-z ]{2,30}?))?((?:[ ,]+(?:(?:fewer|lower|low|less|more|high) )?(?:carbs|calories|fat|protein|cheap|other)){0,2})$/i.exec(t);
  // "Plan a simple dinner for 2" is one meal, whatever the AI calls it.
  const one = /\b(?:a|an|my|some) (?:(?!full|whole)[a-z-]+ ){0,3}?(breakfast|lunch|dinner)\b/i.exec(message)?.[1].toLowerCase();
  // Asked for a code, it sometimes writes to a person in trouble instead: that is a flag too.
  if (/^X$/i.test(t) || /^I[’']?m (?:really |so |very )?sorry (?:that )?you/i.test(text.trim()))  return { urgent: true };
  if (/^D$/i.test(t)) return one && !/\b(?:day|daily|menu|meals|diet|week)\b/i.test(message) ? { meal: one } : { day: true };
  const meal = /^E[: ]+(breakfast|lunch|dinner|snack)s?$/i.exec(t)?.[1].toLowerCase();
  if (meal) return { meal };
  if (fear) return PARTS.includes(fear) ? { fear } : null;
  // Read by the same rules as their own words (swapNeed): the AI only names the food and what they want.
  // The food has to be one they wrote: the AI gave the example of its rules ("rice") back for a samosa (fresh questions 2026-12-29).
  if (swap && message && (/^[\x00-\x7f\u2010-\u201d]+$/.test(message) || message.toLowerCase().includes(swap[2]?.trim().toLowerCase() || '\0')) && !swap[1].trim().toLowerCase().split(/\s+/).some((w) => message.toLowerCase().includes(w.replace(/(?:es|s)$/, '')))) return null;
  // "Can I snack on roasted chickpeas" swaps nothing.
  if (swap && !swap[2] && /\b(?:can|may|could|should) i (?:eat|have|snack on|take|munch)\b/i.test(message) && !/\b(?:instead|replac\w*|swap\w*|substitut\w*|alternativ\w*|switch|lower|less|fewer|too (?:high|much|many))\b/i.test(message)) return { swap: `Can I eat ${swap[1].trim().toLowerCase()}${((m) => (m ? ` in ${m[1]} calories` : ''))(/\b(?:in|under|within|below|into)\b[^.?!\d]{0,12}(\d{2,4}) ?k?cal/i.exec(message))}?` };
  if (swap && message) {
    const t = message.toLowerCase(), has = (food: string) => food.trim().toLowerCase().split(/\s+/).some((w) => t.includes(w.replace(/(?:es|s)$/, '')));
    // "Replace paneer tikka with tofu in the same spices": the first of the two goes.
    const pair = /\b(?:replace|swap|switch|substitute|change)\s+(?:(?:my|the|out|some)\s+)*([a-z ]{3,30}?)\s+(?:with|for|to|by)\s+(?!something|anything|a\b|an\b)([a-z]+)/.exec(t);
    if (pair && !swap[2] && pair[2] === swap[1].trim().toLowerCase().split(/\s+/)[0] && !pair[1].includes(pair[2])) (swap[2] = pair[2], swap[1] = pair[1]);
    if (swap[2] && /^[\x00-\x7f\u2010-\u201d]+$/.test(message) && !has(swap[2])) swap[2] = ''; // a food they never named
    const whole = new RegExp(`\\b(?:masala|plain|butter|paneer|chicken|egg|veg|aloo|fried|dal|chana) ${swap[1].trim().toLowerCase()}\\b`).exec(t)?.[0];
    if (whole) swap[1] = whole;
    swap[3] = wishes(swap[3], message).join(' ');
  }
  // No reason given, or they do not have it: anything that does the same job.
  if (swap && !swap[2] && !/carbs|calories|fat|protein|cheap/i.test(swap[3])) return { swap: `What can I use instead of ${swap[1].trim().toLowerCase()}?` };
  if (swap) swap[3] = swap[3].replace(/[ ,]*other/i, '');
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
  // "The best squat form, I sit 10 hours a day" came back as how to breathe (practice questions 2026-12-30).
  const lift = /^\d{1,3}$/.test(t) && /\b(?:form|technique|posture|how (?:do i|to|should i) (?:do|perform))\b/i.test(message) ? /\b(?:romanian deadlift|squat|deadlift)s?\b/i.exec(message)?.[0] : null;
  if (lift && !/\b(?:first|cannot|can'?t)\b/i.test(message)) return { form: lift.toLowerCase().replace(/s$/, '') };
  // The belly is the question, whatever else they changed already.
  if (['healthy-swaps', 'lose-weight', 'plateau'].includes(TOPIC_CARDS[n - 1]?.id) && /\b(?:belly|tummy|stomach) ?(?:fat|['’]?s? (?:is )?stuck)|\bbelly fat\b/i.test(message)) return { card: TOPIC_CARDS.find((c) => c.via === 'How do I lose belly fat?')! };
  // They told how little they sleep: that comes before stress, habits or a plan for the week.
  if ((t === '0' || n > 0 && TIRED.test(TOPIC_CARDS[n - 1]?.id ?? '')) && SHORT_SLEEP.test(message)) return { card: TOPIC_CARDS.find((c) => c.id === 'short-nights')! };
  if (n > 0 && WEEK.includes(TOPIC_CARDS[n - 1]?.id) && TABLE.test(message.normalize('NFC'))) return { moves: 'full body' };
  // A beginner who asks which exercises gets them, not only how the first day goes (new questions 2026-12-29).
  if (TOPIC_CARDS[n - 1]?.id === 'first-gym-day' && TABLE.test(message)) return { moves: 'full body' };
  // Abs or arms at home: the moves for it, not whether home training works.
  const named = MUSCLES.find((m) => new RegExp(`\\b${m}\\b(?! pain)`, 'i').test(message));
  if (TOPIC_CARDS[n - 1]?.id === 'home-progress' && (named || TABLE.test(message) || /\b(?:hiit|circuit)\b/i.test(message))) return { moves: named ?? 'full body' };
  // "A little fat loss, how do I do a quick workout": the workout is the question.
  if (['lose-weight', 'week-plan', 'habits'].includes(TOPIC_CARDS[n - 1]?.id) || /fat fast|burns the most/.test(TOPIC_CARDS[n - 1]?.via ?? '')) if (QUICK.test(message) && !OTHER_ROUTINE.test(message)) return { moves: named ?? 'full body' };
  // No topic, but they ask for a workout: the engine's table, not the AI's own (set 7, 2026-12-29).
  if (t === '0' && ROUTINE.test(message) && !OTHER_ROUTINE.test(message)) return { moves: named ?? 'full body' };
  return n > 0 && n <= TOPIC_CARDS.length ? { card: TOPIC_CARDS[n - 1] } : null;
}

/** What the steps of a lift leave open: a chair as support, and how many (practice questions 2026-12-30). */
export function liftNotes(lift: string, message: string): string {
  const notes = [
    lift === 'squat' && /\b(?:chair|support|bench|balance)\b/i.test(message) ? '- **With a chair:** yes, that is a good start. Put it behind you, sit down slowly until you touch it, and stand up again. Hold a table or a door frame if you need balance.' : '',
    /\b(?:sets?|reps?|how many)\b/i.test(message) ? `- **How many:** 2 to 3 sets of 8 to 15, two or three days a week. Stop each set while the reps still look the same.` : '',
  ].filter(Boolean);
  return notes.length ? `\n\n${notes.join('\n')}` : '';
}
