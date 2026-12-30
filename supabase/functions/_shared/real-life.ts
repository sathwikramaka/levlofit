// What people really ask a coach: thin arms and a hostel room, a crossfit class with a bad knee, "is 100 push-ups a day enough".
// The AI chose moves for a sore joint, called HIIT the quickest way to lose fat and planned 112 g of protein for kidney disease
// (messy questions 2026-12-29), so the moves, the doses and the evidence of these come from here. The moves are the app's own (MOVES), fitted to
// this person's kit and joints (fits.ts). Studies are those of the Handbook. Pure functions, no I/O; null leaves it to the AI.
import { type Body, shortNight } from './fits.ts';
import { worryOf } from './health.ts';
import { AREA_NAME, CARE } from './session-table.ts';
import { MOVES } from './swap.ts';

export type Person = {
  body: Body; conditions: string[]; health: boolean; gaining: boolean;
  /** Pain, illness or a pregnancy now: no training answer from here. */ hold: boolean;
  /** Trains light until a doctor allows more (diabetes on the health screen): the same answers, with that limit. */ light?: boolean;
  /** Told a pain earlier in this chat (saidPain). */ pain?: boolean;
  /** Null when not known. */ age?: number | null;
  /** Whether a text names something they do not eat. */ names: (text: string) => boolean;
};
type Entry = { id: string; ask: (t: string, p: Person) => boolean; say: (t: string, p: Person) => string | null; source?: string; /** also on a hold */ always?: true };

const OWN = "Levlofit's own coaching guidance", PELLAND = 'Pelland, Sports Medicine, 2025', ACSM = 'American College of Sports Medicine, 2026';
const TRAIN = /\b(?:train\w*|work-?outs?|gym|exercis\w*|sessions?|lift\w*|heavy|deadlifts?|squats?|bench|leg day|run|running|cardio)\b/;
const FOOD = /\b(?:eat\w*|ate|foods?|meals?|diet|protein|calories|kcal|breakfast|lunch|dinner|recipe|whey|creatine|khana)\b/;
const HURT = /\b(?:pain\w*|hurt\w*|swollen|swelling|fever|sick|dizz\w*|faint\w*|pregnan\w*|surgery|operation|fractur\w*|dard|numb\w*|tingl\w*)\b/;
const listed = (x: string[]) => (x.length > 1 ? `${x.slice(0, -1).join(', ')} and ${x.at(-1)}` : x[0]);
const cap = (s: string) => s.replace(/^./, (c) => c.toUpperCase());

// ---- moves for what they want to train ------------------------------------------------------------------------------
const PARTS: [RegExp, string, string[]][] = [
  [/\bupper body\b/, 'your upper body', ['chest', 'back', 'shoulders', 'biceps', 'triceps']],
  [/\bshoulders?\b|\bdelts?\b/, 'your shoulders', ['shoulders', 'back', 'chest']],
  [/\barms?\b|\bbiceps?\b|\btriceps?\b/, 'your arms', ['biceps', 'triceps', 'back']],
  [/\bchest\b|\bpecs?\b/, 'your chest', ['chest', 'triceps']],
  [/(?<!\b(?:my|lower|bad|hurt\w*|go|come|get|getting|be|am|are|is|going|coming) )\bback\b(?! (?:to|from|on|in|home|into|after|pain)\b)|\bfor my back$|\blats?\b|\bwings\b/, 'your back', ['back', 'biceps']],
  [/\bglutes?\b|\bbutt\b|\bbooty\b|\bhips\b/, 'your glutes', ['glutes', 'hamstrings', 'quads']],
  [/\bleg(?:s| day)\b|\bthighs?\b|\bhamstrings?\b|\bquads?\b|\bcalves\b/, 'your legs', ['quads', 'hamstrings', 'glutes', 'calves']],
  [/\babs\b|\bab (?:work-?outs?|exercises?|routine|day|training|wheel)\b|\bcore\b|\bsix[- ]?packs?\b/, 'your core', ['core']],
];
const WHOLE = /\bfull[- ]?body\b|\bat home\b|\bno gym\b|\bwithout (?:a |the )?gym\b|\b(?:only|just|got|have)\b[^.?!]{0,20}\b\d{1,2} ?min\w*\b|\bhostel\b|\bmy room\b|\b(?:lift|strong\w*)\b[^]*\bwhere (?:do|should|can) i (?:start|begin)\b/;
const ASKS_MOVES = /\b(?:exercises?|moves?|work-?outs?|routine|give me|suggest|show me|how (?:do|can|to|should) (?:i |we )?(?:get|build|grow|train|make)|what (?:all )?(?:should|can|do|works?|shud)|which|where (?:do|should|can) i|best|bigger|kaise|kya kar\w*)\b/;
const DOSE = (id: string) => { const m = MOVES[id]; return m.label === 'Side bridge' ? '2–3 × 20–30 seconds each side' : m.label === 'Dead bug' ? '2–3 × 6–10 each side, slowly' : /^(?:Lunge|Split squat|Step-up|One-leg glute bridge)$/.test(m.label) ? '2–3 × 8–12 each side' : m.kit.every((k) => k === 'body weight') ? '2–3 × 8–15' : '2–3 × 8–12'; };

/** Moves that load a noted joint a little stay, as in their plan, with the same warning (session-table.ts). */
const careLine = (ids: string[], p: Person) => { const areas = [...p.body.rules.injury.areas], m = ids.map((id) => MOVES[id].label).filter((l) => areas.some((a) => CARE[a].includes(l)));
  return m.length ? `**Take care with ${listed(m.map((l) => l.toLowerCase()))}:** ${m.length > 1 ? 'they load' : 'it loads'} your ${listed(areas.filter((a) => CARE[a].some((l) => m.includes(l))).map((a) => AREA_NAME[a]))}. Use only the range without pain, or skip ${m.length > 1 ? 'them' : 'it'}.` : ''; };

/** The app's own moves for [targets] that this person can do: kit first (loaded before body weight), no joint they noted. */
export function pickMoves(targets: string[], b: Body, max = 5): string[] {
  const areas = [...b.rules.injury.areas], seen = new Set<string>();
  if (b.rules.injury.any && !areas.length) return []; // a noted injury we cannot place
  const care = (id: string) => areas.some((a) => CARE[a].includes(MOVES[id].label));
  const ok = (id: string) => { const m = MOVES[id]; return !m.hard && !/jump|high knees|burpee|climber|^run$|decline|swing|clean|barbell row|scapular|weighted|pull-up|^dip$/i.test(m.label) && (!b.rules.equipment || m.kit.every((k) => b.rules.equipment!.has(k))) && !m.setAside.some((a) => b.rules.injury.areas.has(a)) && !(b.sore && care(id)); };
  // A dumbbell or a gym first, then their own weight; a kettlebell only when nothing else does it, since "home" rarely means one.
  const own = (id: string) => (MOVES[id].kit.includes('kettlebell') ? 2 : MOVES[id].kit.includes('body weight') ? 1 : 0);
  const pools = targets.map((t) => Object.keys(MOVES).filter((id) => MOVES[id].target === t && ok(id)).sort((x, y) => Number(care(x)) - Number(care(y)) || own(x) - own(y)));
  const out: string[] = [];
  for (let round = 0; round < 3; round++) for (const pool of pools) { const id = pool.find((x) => !seen.has(MOVES[x].label)); if (id && out.length < max) { out.push(id); seen.add(MOVES[id].label); } }
  return out;
}
const table = (ids: string[]) => `| Exercise | Targets | Sets and reps |\n|---|---|---|\n${ids.map((id) => `| ${MOVES[id].label}${MOVES[id].label === 'Inverted row' ? ' (under a sturdy table or low bar)' : ''} | ${MOVES[id].target} | ${DOSE(id)} |`).join('\n')}`;
const kept = (p: Person) => { const a = [...p.body.rules.injury.areas].map((x) => AREA_NAME[x]); return a.length ? `I chose these with your ${listed(a)} in mind. Stop any move that hurts, and leave it out.` : ''; };

/** "I only have a mat and a band": what they say they have now counts before the profile. A band does the dumbbell moves. */
/** The same in one short sentence, for a question the AI only names the topic of. */
export const kitWords = (message: string): string => { const k = kitSaid(plainly(message)); return !k ? '' : ` I only have ${k.band ? 'a band' : k.has.has('kettlebell') ? 'a kettlebell' : k.has.has('dumbbell') ? 'dumbbells' : 'no equipment'}.`; };
function kitSaid(t: string): { has: Set<string>; band: boolean } | null {
  // "Bodyweight exercises at home", "on a trip": no machines and no dumbbells, whatever is saved (new questions 2026-12-29).
  if (/\bbody ?-?weight (?:\w+ )?(?:exercis\w*|moves?|work-?outs?|training|routine|only)\b|\bonly body ?-?weight\b|\b(?:trip|travell?ing|hotel)\b/.test(t) && !/\b(?:bands?|dumb-?bells?|kettle-?bells?|gym)\b/.test(t)) return { has: new Set(['body weight']), band: false };
  if (!/\b(?:only|just|have|got|with|without|no) (?:\w+ ){0,4}(?:mat|bands?|dumb-?bells?|kettle-?bells?|equipment|weights?|gym)\b|\bmere paas\b/.test(t) || /\bin (?:the|my) gym\b/.test(t)) return null;
  const n = /\b(?:no|without|dont have|don't have) (?:any |a )?/.source, has = new Set(['body weight']), says = (re: string) => new RegExp(`\\b${re}\\b`).test(t) && !new RegExp(`${n}${re}\\b`).test(t);
  const band = says('bands?'), bells = says('dumb-?bells?');
  if (band || bells) has.add('dumbbell');
  if (says('kettle-?bells?')) has.add('kettlebell');
  return band || bells || has.size > 1 || /\b(?:no|without) (?:any )?(?:equipment|weights?|gym|dumb-?bells?)\b|\bonly (?:have )?(?:a )?mat\b/.test(t) ? { has, band: band && !bells } : null;
}
function moves(t: string, given: Person): string | null {
  const said = kitSaid(t), p = said ? { ...given, body: { ...given.body, rules: { ...given.body.rules, equipment: said.has } } } : given;
  if (!ASKS_MOVES.test(t) || FOOD.test(t) || /\b(?:my|today'?s)\b[^.?!]{0,20}\b(?:work-?out|session|plan)\b|\b(?:scared|afraid|huge)\b|\bbetter\b[^.?!]*\bor\b/.test(t) || /\b(?:mess|canteen|tiffin|rice|dal|daal|rotis?|chapatis?|paneer|eggs?|milk|curd|snacks?|cook\w*|groceries|kirana)\b/.test(t)) return null;
  const parts = PARTS.filter(([re]) => re.test(t)).slice(0, 2), whole = !parts.length && WHOLE.test(t);
  if (!parts.length && !whole) return null;
  const core = parts.length === 1 && parts[0][2][0] === 'core';
  const ids = pickMoves(whole ? ['quads', 'chest', 'back', 'glutes', 'core'] : [...new Set(parts.flatMap((x) => x[2]))], p.body, whole ? 4 : 5);
  if (!ids.length || !core && ids.length < 2) return null;
  const min = Number(/\b(\d{1,2}) ?min/.exec(t)?.[1]) || null, daily = /\b(?:daily|every ?day|roz)\b/.test(t);
  const lacks = !whole && parts.some(([, , x]) => !ids.some((id) => MOVES[id].target === x[0]));
  return [
    `${whole ? `This works${min ? ` in ${min} minutes` : ''}` : `For ${listed(parts.map((x) => x[1]))}, this fits you`}${p.body.rules.equipment ? ' with what you have' : ''}:`,
    said?.band ? table(ids).replace(/\| Dumbbell (\w)/g, '| Band $1').replace('| Goblet squat |', '| Squat, standing on the band |') : table(ids),
    [...(said?.band ? ['- **With the band:** stand on it or fix it to something that cannot move. Shorten it when a set gets easy, and check it for tears first.'] : []), `- **How hard:** rest 60 to 90 seconds, and stop each set with 1 to 3 good reps left.${min && min < 26 ? ' Short of time, do two rounds and go from one move straight to the next.' : ''}`,
      daily ? '- **Not every day:** two or three days a week, with a day in between. More days do not build more when the weekly work is the same.' : `- **How often:** two or three times a week. Do it in place of the same moves in your plan, not on top of a full session.`,
      '- **What makes it work:** add a rep or a little weight as soon as all sets feel controlled.',
      ...(core ? ['- **To see your abs:** that is mostly food. In a study, six weeks of ab exercises alone took no fat off the belly.'] : []),
      ...(lacks ? ['- **Good to know:** with your equipment and injuries the best-known moves for this are not possible, so these train it as well as they can.'] : [])].join('\n'),
    kept(p),
    careLine(ids, p),
    p.health ? 'If you get chest pain, feel faint or are unusually short of breath, stop and see a doctor.' : '',
    `*Source: ${ACSM}${core ? '; Vispute, Journal of Strength and Conditioning Research, 2011' : ''}. The choice of moves is Levlofit's own.*`,
  ].filter(Boolean).join('\n\n');
}

// ---- the questions --------------------------------------------------------------------------------------------------
const has = (p: Person, c: string) => p.conditions.includes(c);
const ENTRIES: Entry[] = [
  { id: 'kidney-protein', always: true, ask: (t, p) => has(p, 'kidney') && !/\b(?:why|target)\b/.test(t) && (/\b(?:protein|whey|muscles?|bulk|shakes?)\b/.test(t) && (FOOD.test(t) || /\b(?:start|take|have|need|buy|powder)\b/.test(t)) || /\bwhat (?:should|can|shall) i eat\b/.test(t)),
    say: () => `**First your kidney doctor, then more protein.** With kidney disease the amount of protein is a medical decision, so I add none on my own. Please do not start a protein powder before you have asked.

- **Ask them:** how much protein a day is right for me? Is a powder allowed? Do I have to limit salt, potassium or phosphorus?
- **Until then:** eat the meals you agreed with them, spread over the day.
- **For your muscles now:** do your strength sessions. They are the part that tells a muscle to grow, and you can begin with them today if your doctor allows training.

Tell me the amount they give you, and we keep to it.`, source: 'MedlinePlus, diet in chronic kidney disease' },
  { id: 'thyroid-tablet', always: true, ask: (t) => /\bthyrox\w*|\blevothyrox\w*|\beltroxin\b|\bthyroid (?:tablets?|pills?|medicines?|goli|dawa)\b/.test(t) && /\b(?:eat|breakfast|food|coffee|tea|gym|train\w*|work-?out|when)\b/.test(t),
    say: () => `Your tablet comes first, and its times are set by your doctor and the label. I do not change them.

- **Usual rule for thyroid hormone tablets:** on an empty stomach, 30 minutes to 1 hour before breakfast.
- **So a morning can look like this:** tablet with water when you wake up, then your session, then breakfast with a protein food. If you train later than that, a small snack after the waiting time is fine.
- **Keep apart:** calcium and iron tablets need 4 hours' distance. Soya can change how the tablet works, so ask your doctor or pharmacist about it.

Do you feel fine training before breakfast? If you get dizzy or shaky, tell your doctor and we move the session.`, source: 'MedlinePlus, levothyroxine' },
  { id: 'night-shift', ask: (t) => /\bnight (?:shifts?|duty)\b|\brotating shifts?\b/.test(t) && (TRAIN.test(t) || /\bsleep\w*\b/.test(t)) && !/\b(?:eat|food|meal)\b/.test(t),
    say: (t) => `**Train after your main sleep, before the shift.** Not at the end of a night without sleep.

- **Sleep first:** dark, cool and quiet, and tell your family your hours. That helps your training more than any session.
- **Slept under 6 hours?** Make the session easier: one set fewer on each move, 3 good reps left in each set. After 3 hours or less, only walk.
- **Think in "after I wake up",** not in clock times, when your shifts change.
- **Coffee:** the last cup about 9 hours before bed. In a review of 24 studies, a cup later than that still cost sleep.

No study shows one best training time for shift workers, so this is practical guidance. If your eyes close on the way home, stop and sleep before you drive on.${/\b(?:all|whole|every) week\b/.test(t) ? '\n\nFor this week, two good sessions are enough. How many nights are left?' : ''}`, source: 'Gardiner, Sleep Medicine Reviews, 2023; Jeon, Frontiers in Public Health, 2023; Levlofit Handbook, night shifts' },
  { id: 'travel', ask: (t) => /\b(?:travel\w*|trip|hotel|work tour|going to \w+ for (?:work|\d+ days?))\b/.test(t) && (TRAIN.test(t) || /\blose (?:everything|my|all|muscle|gains)\b/.test(t)) && !FOOD.test(t) && !/\b(?:missed|skipped|dropped|(?:got|came|am|just) back|after (?:a|my|the) (?:\w+ )?trip)\b|\bbeach\b|\bgive me\b|\b\d+[- ]minutes?\b/.test(t),
    say: (t, p) => {
      const ids = pickMoves(['quads', 'chest', 'back', 'glutes', 'core'], { ...p.body, rules: { ...p.body.rules, equipment: new Set(['body weight']) } }, 4), n = shortNight(t);
      return ids.length < 2 ? null : `You will not lose it. A few days away cost you next to nothing, so keep it simple.

${n !== null ? `- **Today:** you slept too little, so ${n <= 3 ? 'rest or take' : 'only take'} an easy walk and go to bed early.\n` : ''}- **Twice during the trip,** 15 minutes in your room: ${listed(ids.map((id) => MOVES[id].label.toLowerCase()))}. Two or three rounds, 8 to 15 slow reps, always 2 or 3 left.
- **On the other days:** walk when you can, for example to a meal.
- **When you are back:** go on with your next planned session. After more than a week away, start a little lighter.
${kept(p) ? `\n${kept(p)}\n` : ''}
Which day do you leave?`;
    }, source: OWN },
  { id: 'short-night', ask: (t) => shortNight(t) !== null && TRAIN.test(t) && !/\b(?:food|meal|breakfast|lunch|dinner|protein)\b/.test(t),
    say: (t, p) => { const h = shortNight(t)!, areas = [...p.body.rules.injury.areas], kit = p.body.rules.equipment;
      const band = /\bbands?\b/.test(t) && !!kit && !kit.has('band'), fit = areas.length || band ? pickMoves(['quads', 'glutes', 'core', 'back'], p.body, 3).map((id) => MOVES[id].label.toLowerCase()) : [];
      const own = areas.length || band ? `\n- **${areas.length ? `Your ${listed(areas.map((a) => AREA_NAME[a]))}` : 'No band?'}${areas.length ? ':** no exercises for it today, tired or not.' : ' No problem.**'}${areas.length && band ? ' You also have no band in your plan.' : ''}${fit.length && h > 3 ? ` These fit you: ${listed(fit)}.` : ''}${areas.length ? ' Stop anything that hurts.' : ''}` : '';
      const min = Number(/\b(\d{1,2}) ?min/.exec(t)?.[1]) || null;
      return `${h <= 3 ? '**Not today.** Leave the heavy lifts for another day after so little sleep: rest, or take an easy walk.' : `**Train lighter, or skip it.** Both are fine after ${h} hours of sleep.`}

${h <= 3 ? '- **The session is not lost.** Do it on your next good day. Nothing is added on top.' : `- **If you train:** ${min && min < 25 ? `${min} minutes are enough: warm up, then the first two moves of your session, two sets each.` : 'your own session with one set fewer on each move, and a little less weight.'} Stop each set with 3 good reps left.`}${own}
- **Why:** short sleep costs some strength, and more of your skill and control. It makes the same session feel harder.
- **Coffee:** it can wake you up, but it does not replace sleep. One cup is enough, and none in the 9 hours before bed.
- **Tonight:** ${/\bexam\w*\b/.test(t) ? 'sleep before the exam is worth more than any session.' : /\b(?:baby|kid|child|son|daughter)\b/.test(t) ? 'go to bed when the little one does, even if it feels early.' : 'go to bed earlier, and we go on tomorrow.'}`; }, source: 'Gardiner, Sleep Medicine Reviews, 2023; Craven, Sports Medicine, 2022; Levlofit Handbook, Sleep' },
  { id: 'run-soon', ask: (t) => /\b(?:run|marathon|race)\b/.test(t) && /\b(?:\d+ ?k(?:m|ms)?|marathon|race)\b/.test(t) && /\b(?:only walk|just walk|never run|don'?t run|do not run|cannot run|can'?t run|walk now|not a runner)\b/.test(t),
    say: (t, p) => `**Go with them, yes. Run all of it, not yet.** The NHS plan from no running to 5 km takes 9 weeks, or longer if you need it.

- **This time:** walk it briskly. If you already walk that far without trouble, add 1 minute of easy jogging and 2 minutes of walking in turns, only while you can still talk.
- **Afterwards:** three times a week, 1 minute of running and 2 minutes of walking, and slowly more running.
- **Do not train hard for it now.** A few days cannot build it, and tired legs make the day worse.
${kept(p) ? `\n${kept(p).replace('I chose these with', 'Go by').replace(' in mind', '')}\n` : ''}
How far do you walk without a break now?`, source: 'NHS, Couch to 5K; Levlofit Handbook, Endurance training' },
  { id: 'fat-burn', ask: (t) => /\b(?:burns?|burning|lose|melt\w*)\b[^.?!]{0,25}\bfat\b|\bfat[- ]?burn\w*\b|\bfat loss\b/.test(t) && /\b(?:which|what|best|fast\w*|quick\w*|most)\b/.test(t) && /\b(?:exercises?|cardio|work-?outs?|hiit|moves?|machine)\b/.test(t) && !/\b(?:tea|coffee|pills?|food|diet|belly|tummy|stomach|arms?|face|thighs?)\b/.test(t),
    say: (t, p) => `**No single exercise melts fat fast.** Fat goes when you eat a little less than you use, week after week. So the best one is the one you will still do next month.

- **Keep your strength sessions.** They protect your muscle, so more of what you lose is fat.
- **Add what you like:** brisk walking, cycling, swimming or dancing, 20 to 30 minutes on two to four days.${/\btreadmill\b/.test(t) ? ' You never need a treadmill.' : ''}
- **Harder is not magic:** running uses about twice the energy of walking per minute, but you can walk longer and more often.
- **Food decides:** keep to your plan's meals, and compare your weekly average weight.
${kept(p) ? `\n${kept(p).replace('I chose these with', 'Choose the kind that suits').replace(' in mind', '')}\n` : ''}
What did you enjoy as a child: dancing, cycling, a ball game?`, source: 'Compendium of Physical Activities, 2024; Levlofit Handbook, Weight change' },
  { id: 'diabetes-sweets', always: true, ask: (t, p) => has(p, 'diabetes') && /\b(?:mithai|sweets?|laddoo?s?|ladd?us?|barfi|gulab jamuns?|jalebi\w*|halwa|kheer|desserts?)\b/.test(t) && /\b(?:how (?:many|much)|can i|cant say no|can'?t say no|allowed|ok)\b/.test(t),
    say: () => `**One small piece on a day, not one of each.** With diabetes it also depends on your readings and your medicine, so your doctor's word counts more than mine.

- **Choose the one you like most,** and have it right after a meal with protein and vegetables, not on an empty stomach.
- **Take a little less rice or roti** in that meal, because both raise your blood sugar.
- **Check your reading** the way your doctor told you. Never change your medicine to fit in a sweet.
- **Saying no kindly:** "I will take it home." Then share it, so the box is not in your kitchen.
- **Jaggery, honey and "sugar-free" mithai** are not free either.

If you had more than you wanted: no skipped meal afterwards. Go back to normal with the next one.`, source: 'American Diabetes Association, carbohydrates' },
  { id: 'late-dinner', always: true, ask: (t) => /\b(?:hungry|hunger|bhook\w*)\b/.test(t) && /\b(?:late|\d{1,2}(?:[.:]\d\d)? ?(?:pm)?)\b/.test(t) && /\b(?:dinner|eat late|we eat|husband|wife|family|home)\b/.test(t),
    say: (_t, p) => { const foods = ['a bowl of curd', 'roasted chana', 'a boiled egg', 'a glass of milk', 'sprouts', 'a handful of peanuts'].filter((f) => !p.names(f)).slice(0, 3);
      return `Eat something at 7. Waiting hungry until late makes the late dinner bigger, not better.

- **Around 7:** a small planned snack with protein${foods.length ? `, for example ${foods.length > 1 ? `${foods.slice(0, -1).join(', ')} or ${foods.at(-1)}` : foods[0]}` : ''}.
- **With the family:** sit with them and have a smaller plate, mostly dal, vegetables and a protein food.
- **Or turn it round:** your real dinner at 7, and something small when they eat.
- **It is one day's food, split differently.** Late food makes no fat by itself; the whole day counts.

${has(p, 'diabetes') ? 'With diabetes, long gaps and late meals can move your readings. If you take insulin or tablets that can cause low sugar, ask your doctor before you change the times.\n\n' : ''}Which one would work in your house?`; }, source: OWN },
  { id: 'pushup-challenge', ask: (t) => /\b\d{2,4} (?:push-?ups?|squats?|sit-?ups?|crunches|burpees|pull-?ups?)\b/.test(t) && /\b(?:a day|per day|daily|every ?day|challenge|for \d+ days?|roz)\b/.test(t),
    say: (t, p) => { const push = /push/.test(t), hold = push && p.body.sore && p.body.rules.injury.areas.size > 0 && [...p.body.rules.injury.areas].some((a) => CARE[a].includes('Push-up') || a === 'wrist');
      return `**Half true.** If you are new, you will get better at them, and the muscle can grow a little. After that it slows down, because the same reps get easy.

- **What grows a muscle:** sets that end close to your limit, and a little more over time.
- **How much:** about 4 hard sets a week for a muscle already work, and 5 to 10 give the best return for your effort. You do not need 100 a day.
- **Rest counts:** two or three days a week with a day in between do the same with less wear on your ${push ? 'shoulders and wrists' : 'joints'}.
${hold ? `\n**For you, not yet:** your ${listed([...p.body.rules.injury.areas].map((a) => AREA_NAME[a]))} hurt in your last sessions. Let a doctor or physiotherapist look at it first, and leave these out until then.` : `\n**Better:** 3 sets, three times a week, each stopped with 1 to 3 good reps left. When you reach 15 clean reps in all sets, take a harder version.`}`; }, source: `${PELLAND}; Plotkin, PeerJ, 2022` },
  { id: 'how-many-sets', ask: (t) => /\bhow many sets\b|\bkitne sets?\b|\b(?:more|enough) sets\b/.test(t) && !/\bwarm-?up\b/.test(t) && !/\b(?:did i|my plan|today)\b/.test(t) && /\b(?:proven?|best|really|actually|stud(?:y|ies)|research|evidence|true|chatgpt|says?|told|different|confus\w*)\b/.test(t),
    say: (t) => `You are right to ask. This is what the studies show for the hard sets of one muscle in a week:

| Sets a week | What to expect |
|---|---|
| About 4 | Already builds muscle |
| 5 to 10 | The best return for each set |
| 10 or more | A bit more growth, and each extra set gives less |
| Over 25 | Hardly studied |

It comes from a review of 67 studies. Count a set that ends with 1 to 3 good reps left. A set where the muscle only helps counts as half: ${/\bchest|bench\b/.test(t) ? 'presses for the triceps, for example' : 'rows for the biceps, for example'}.

**What nobody has proven** is your own best number. So start with your plan, and if your lifts stand still for three to four weeks while you sleep and eat well, we add one or two sets. Another answer you read may count sets differently, or mean sets for one session.`, source: `${PELLAND}; ${ACSM}` },
  { id: 'weekend-only', ask: (t) => /\b(?:weekends?|saturday|sunday|sat|sun)\b/.test(t) && /\b(?:nothing all week|missed (?:the |my )?(?:whole )?week|did nothing|only (?:on )?(?:weekends?|sat\w*)|whole week|all week)\b/.test(t) && !FOOD.test(t),
    say: (t, p) => `**Train on both days, yes. Two hours each, no.**

- **Saturday:** one normal session from your plan, warm-up included.
- **Sunday:** the next one, a little lighter where the same muscles work again.
- **Leave the rest behind.** Cramming a week into two days makes you very sore and gives you no more.
- **Next week:** if the days between never work, tell me how many you can really train. Two full-body sessions a week are a real plan: when the weekly work is the same, muscles grow as well on fewer days.
${kept(p) ? `\nIf your ${listed([...p.body.rules.injury.areas].map((a) => AREA_NAME[a]))} hurts, stop that move.\n` : ''}
What got in the way this week: time, or energy?`, source: `${ACSM}; ${PELLAND}` },
  { id: 'fear-of-falling', ask: (t) => /\b(?:scared|afraid|fear|worried)\b[^.?!]{0,20}\bfall(?:ing|s)?\b|\b(?:avoid|prevent|stop) (?:a )?fall(?:s|ing)?\b|\bfall(?:ing)? in (?:the )?bathroom\b/.test(t),
    say: () => `That is a good thing to train for, and it works. In a large review, exercise cut falls in older people by about a quarter, and practising balance counted most.

**Every day, at the kitchen counter, holding on:**
1. **Stand on one leg,** 10 seconds each side, 3 times.
2. **Heel to toe:** stand with one foot right in front of the other, 20 seconds each way.
3. **Sit and stand up from a chair,** 8 to 10 times, slowly. Use your hands if you need them.

Hold with two hands at first, then one, then a finger. Never practise on a wet floor.

**In the bathroom, today:** a non-slip mat, a grab bar your son fixes to the wall, a light for the night, and a dry floor.

**See your doctor first** if you fell in the last year, feel dizzy when you stand up, or have new medicine.

Did you fall already, or is it only the worry?`.replace('a grab bar your son fixes to the wall', 'a grab bar fixed to the wall'), source: 'Sherrington, Cochrane Database of Systematic Reviews, 2019' },
  { id: 'bulk-or-cut', ask: (t) => /\bbulk\w*\b/.test(t) && /\bcut\w*\b/.test(t) || /\bskinny[- ]?fat\b/.test(t) || /\b(?:thin|skinny) arms?\b/.test(t) && /\b(?:belly|tummy|stomach)\b/.test(t),
    say: (t, p) => `**Neither, at first.** ${/\b(?:thin|skinny|belly|tummy|stomach|fat)\b/.test(t) ? 'With thin arms and a belly, build' : 'If you are fairly new to lifting, or carry some extra fat, build'} muscle at about your present weight and let the fat go slowly.

- **Why it can work:** people who are new to lifting, or carry some extra fat, can gain muscle and lose fat in the same months. In lean, trained people it is much harder.
- **Training:** your strength sessions, a little harder over time. This is what gives you arms.
- **Food:** about what you use, no big surplus, with protein in every meal.
- **Check after 8 to 12 weeks:** arms, waist and your lifts, not only the scale. Waist down and lifts up means it works.
${p.gaining ? '\nYour goal in the app is set to gain weight now. If you want this instead, choose **Lose fat, gain muscle** under **More**, **Your plan**, and your food changes with it.\n' : ''}
How long have you been lifting regularly?`, source: 'Barakat, Strength and Conditioning Journal, 2020; Naddafha, Journal of the International Society of Sports Nutrition, 2026' },
  { id: 'nothing-works', ask: (t) => /\b(?:\d+|two|three|four|five|six|few) (?:months?|weeks?) (?:and|but|of|with|main|me|mein)?\b[^.?!]{0,20}\b(?:nothing|no (?:results?|change|difference|progress)|zero|same|kuch nahi)\b/.test(t) && !/\b(?:sister|brother|friend|bench|squat|deadlift|pcos|thyroid)\b/.test(t) && !FOOD.test(t),
    say: (t) => `That is hard, when you put in the work and see nothing${/\b(?:buddy|partner|friend) left\b/.test(t) ? ', and now you train alone' : ''}. I would not throw it away yet. Let us look, because "nothing" is often something.

1. **Your log:** are you lifting more, or more reps, than in the first week? That moves before the mirror does.
2. **Your average weight** in the **Progress** tab: this week against four weeks ago.
3. **What really happened:** how many of the planned sessions did you do, and how many days did you eat to plan?

If all three stand still although you did it, we change one thing in the plan. If life got in the way, we make the plan smaller instead of you feeling bad.

**For now, one thing:** your next session, only the first two moves. ${/\b(?:buddy|partner|friend) left\b/.test(t) ? 'Then ask one person to go with you once this week, or tell me when you are done.' : 'Then tell me how it went.'}

If you feel low most of the day, also outside training, please talk to someone. In India, Tele MANAS is free, day and night: call **14416**.

What was better in the first month than now?`, source: OWN },
  { id: 'compared', ask: (t) => /\b(?:sister|brother|friend|cousin|colleague|wife|husband|he|she)\b[^.?!]{0,20}\blost \d+/.test(t) && /\b(?:i lost|i am|am i|me|mine|i have|i did)\b/.test(t),
    say: () => `You are probably doing less wrong than it feels. Another person's number tells you nothing about your body, and 4 kg or more a month is faster than I would plan for anyone.

- **A sensible pace** is 0.5 to 1% of your weight a week. A good part of a very quick loss is water, and a strict diet costs muscle too.
- **One month is short.** Compare your average weight of this week with the average four weeks ago, in the **Progress** tab.
- **Not moving at all?** Log everything you eat for one week, also oil, tea with sugar and snacks. That is where I look first.
- **Check your goal:** if your plan is set to keep your weight, it does exactly that. You change it under **More**, **Your plan**.

Do you have a weight from four weeks ago? Tell me both numbers and we see what really happened.`, source: 'Helms, Journal of the International Society of Sports Nutrition, 2014' },
  { id: 'early-run-food', ask: (t) => /\b(?:run|running|jog\w*|walk)\b/.test(t) && /\b(?:fasted|empty stomach|banana|no carbs|khali pet)\b/.test(t) && /\b(?:confus\w*|or|says?|video|better|right|which)\b/.test(t) && !/\b(?:diabet\w*|sugar)\b/.test(t),
    say: () => `Both can be right. It depends on how long you run.

| Your run | Before it |
|---|---|
| Easy, up to about an hour | Nothing, or half a banana. Whatever feels better |
| Hard or fast | A banana or some toast, 30 minutes before |
| Over 90 minutes | Something with carbs before, and 30 to 60 g of carbs an hour on the way |

- **Running fasted burns no more body fat in the end.** What you eat over the whole day decides.
- **"No carbs" is poor advice for a runner.** Carbs are the fuel for your faster runs.
- **After it:** a normal breakfast with protein, because your last meal was the evening before.

If you feel weak or dizzy without food, eat first. Try it both ways on two easy runs and keep the better one.`, source: 'International Society of Sports Nutrition, nutrient timing, 2017' },
  { id: 'pcos-weight', always: true, ask: (t, p) => (/\bpcos\b|\bpcod\b/.test(t) || has(p, 'pcos') && /\bperiods?\b/.test(t)) && /\b(?:weight|wajan|vajan|fat|diet|kam)\b/.test(t),
    say: () => `You are most likely not doing it wrong. With PCOS it is often slower, and no special PCOS diet or workout has been shown to work better than another.

1. **Look at the trend first:** your average weight this week against four weeks ago, not single days.
2. **One honest week of logging,** with oil, chai, snacks and weekends. That is where it usually hides.
3. **Keep lifting, and walk more.** It is good for you also when the scale stands still.
4. **Not a stricter diet.** Choose food you can keep to for months. If the average has not moved for three to four weeks, tell me your week and we change one thing.

**Talk to your doctor** as well: two months without any change is worth a check of your treatment, above all if you have a thyroid problem too.

What does a normal day of food look like for you?`, source: 'Teede, Human Reproduction, 2023' },
  { id: 'deep-squat-claim', ask: (t) => /\b(?:deep|full|ass to grass|atg|low)\b[^.?!]{0,12}\bsquats?\b/.test(t) && /\bknees?\b/.test(t),
    say: (t, p) => { const bad = p.body.rules.injury.areas.has('knee');
      return `${/\b(?:bad|harm\w*|damage\w*|ruin\w*|dangerous|destroy\w*|safe)\b/.test(t) ? '**For healthy knees, deep squats are a good exercise, not a harmful one.**' : '**Deep squats do not repair a knee.** For healthy knees they are a good exercise. As a cure, that is a promise nobody can make.'}

- **Strong legs do help knees.** The depth is not what does it, but training them regularly and slowly harder.
- **Your depth** is as low as you get with no pain, heels on the floor and full control.
${bad ? '- **For your knee now:** squat to a box or chair, at a height that does not hurt. Go lower only when that has felt good for two weeks, also the day after.\n- **Leave out for now:** heavy deep squats and anything with a jump.\n\nThank your coach, and tell them about your knee. If it hurts on stairs, swells or gives way, let a doctor or physiotherapist look at it first.' : '- **Getting lower** comes with time. Start light and add depth before weight.\n\nIf a knee hurts, swells or gives way, let a doctor or physiotherapist look at it.'}`; }, source: OWN },
  { id: 'creatine-steroid', always: true, ask: (t) => /\bcreatine\b/.test(t) && /\b(?:steroids?|drug|mom|mum|mother|dad|father|parents?|natural|banned)\b/.test(t),
    say: (t, p) => `${/\b(?:mom|mum|mother)\b/.test(t) ? 'Tell her: **"It is not a steroid. My body makes it by itself."**' : '**No, creatine is not a steroid. Your body makes it by itself.**'} It is no hormone.

- **What it does:** a little more power in short, hard sets, so you can train harder. It does not build muscle on its own.
- **Is it safe?** In healthy people, studies up to 5 years found it safe. Several authors of that paper work with makers of creatine, so I tell you that too.
- **How much:** 3 to 5 g of plain creatine monohydrate a day. No loading needed.
- **You do not need it.** Training, food and sleep come first, and many people grow well without it.
${has(p, 'kidney') || p.health ? '\n**With your health condition, ask your doctor first.**' : ''}
Ask a doctor or pharmacist before you start if you are under 18, have kidney disease, take regular medicine, or are pregnant or breastfeeding.`, source: 'Kreider, Journal of the International Society of Sports Nutrition, 2017' },
  { id: 'dry-fast', ask: (t, p) => !p.conditions.length && /\b(?:ramadan|ramzan|roza|rozas?)\b/.test(t) && /\b(?:strength|muscles?|gym|train\w*|work-?outs?|lift\w*|gains)\b/.test(t),
    say: () => `You can keep your strength through Ramzan. Do not try to build new records in it.

- **When:** lift after iftar, in the evening. In a study of 40 active men, those who lifted after the meal gained strength that month. Those who lifted while fasting did not gain clearly.
- **How:** your planned sessions with one set fewer, 2 or 3 good reps left. Hold your weights.
- **During the day:** easy walking only. No hard training without water.
- **Sehri and iftar:** a protein food in both, and something small with protein after training.
- **Water:** drink through the evening, a glass at a time, not all at once.

Stop at once if you feel dizzy. Your doctor should know about the fast if you take regular medicine or have a condition.

What time is iftar for you, and could you train an hour or two after it?`, source: 'Triki, Frontiers in Nutrition, 2024; Trabelsi, Journal of the International Society of Sports Nutrition, 2013' },
  { id: 'sore-again', ask: (t) => !/\b(?:without|avoid|prevent|not) (?:getting |being |feeling |too )?sore/.test(t) && /\b(?:sore|doms)\b[^]*\b(?:again|leg day)\b|\bagain\b[^]*\bsore\b|\bcan'?t (?:walk|sit|climb|move)\b/.test(t) && /\b(?:again|today|leg day|train|go|skip|session)\b/.test(t) && /\b(?:what|should|can|do i|or|kya)\b/.test(t) && !/\b(?:knees?|shoulders?|(?:lower )?back|joints?|throat|elbows?|wrists?|ankles?)\b/.test(t),
    say: (t) => { const legs = /\blegs?|squat|toilet|stairs\b/.test(t);
      return `**Not ${legs ? 'legs' : 'the same muscles'} again today.** This is the usual soreness after hard or new work. It goes by itself in a few days.

- **Today:** ${legs ? 'do the upper-body moves of your week' : 'train other muscles'}, or go for an easy walk. Moving gently is fine.
- **${legs ? 'Legs' : 'These muscles'}:** when sitting down no longer hurts. Then one set fewer than last time.
- **Next time** it will be milder, because your body gets used to a session it has done before.
- **It is no score.** Very sore only means it was a lot, so we add more slowly.

**See a doctor the same day** if your urine is dark, if a muscle is very swollen or weak, or if it gets worse after three days.

To move today's session, write "move today's session to tomorrow", and I show you the change first.`; }, source: 'Wiecha, Sports Medicine, 2025; Rout, StatPearls, 2025' },
  { id: 'hard-class', ask: (t) => !/\b(?:burn\w*|calories|kcal|watch|eat)\b/.test(t) && /\b(?:crossfit|zumba|boot ?camp|spin(?:ning)?|hiit|aerobics|kick-?boxing|pilates|class)\b/.test(t) && /\b(?:join|try|go(?:ing)?|should|can)\b/.test(t) && /\b(?:class|with (?:them|her|him|friends)|girls|friends|colleagues|office)\b/.test(t),
    say: (_t, p) => { const a = [...p.body.rules.injury.areas], names = listed(a.map((x) => AREA_NAME[x]));
      return `**Yes, go and have fun with them.** One class changes nothing in your plan, and training with people helps you keep going.

- **Before it starts:** tell the trainer that you are new${a.length ? ` and that you have a problem with your ${names}` : ''}. A good one gives you easier versions.
${a.includes('knee') || a.includes('ankle') ? '- **Leave out:** jumps, box jumps, skipping and burpees. Ask for step-ups at a low height, or a machine instead.\n' : a.includes('shoulder') ? '- **Leave out:** lifts over your head, pull-ups and dips.\n' : a.includes('lowerBack') ? '- **Leave out:** deadlifts, swings and fast sit-ups.\n' : a.includes('wrist') ? '- **Leave out:** push-ups on the floor and holds on your hands.\n' : ''}- **Go at your own speed.** Stop each round while your form is still good, and do not race the others.
- **Count it as one of your sessions.** Leave out the planned one that day, and expect to be sore.
${p.health ? '\nBecause of your health condition, ask your doctor first whether hard, fast classes are fine for you.\n' : ''}
Stop if something hurts, or if you feel dizzy.`; }, source: OWN },
  { id: 'look-good-soon', ask: (t) => /\b(?:beach|wedding|trip|photo ?shoot|party|date|goa|reunion)\b/.test(t) && /\b(?:look good|look fit|in shape|lose|fast|quick\w*|abs|six[- ]?pack)\b/.test(t) && /\b(?:in|within|only|have) (?:\d+|one|two|three|four|a) (?:weeks?|days?|months?)\b/.test(t),
    say: (t, p) => `Two or three weeks do not change a body, but they can change how you feel and stand in it. Let us use them well.

- **Train as planned.** Do not add extra sessions: being sore and tired shows more than any muscle would.
- **Eat your planned meals,** with protein in each one. No crash diet and no cutting water. You would look and feel flat, and it all comes back.
- **Walk** 20 to 30 minutes on the other days.
- **Sleep** 7 hours or more. It is the quickest thing you can improve.
- **On the day:** clothes that fit, shoulders back, and salt and alcohol low the evening before.

${p.gaining ? 'Your goal is to gain, so keep it: a rushed diet now costs you months of work.\n\n' : ''}Take a photo today and one on the day you leave. ${/\banything\b/.test(t) ? 'You said you would do anything, so do this: not one missed session until then. Deal?' : 'Shall we make it a goal not to miss one session until then?'}`, source: OWN },
  { id: 'desk-breaks', ask: (t) => !/\b(?:routine|no gym|without (?:a )?gym|\d{1,2} ?min\w*)\b/.test(t) && /\b(?:sit\w*|desk|office|meetings?|laptop)\b/.test(t) && /\b(?:between meetings|at my desk|during work|all day|\d+ (?:hours?|hrs?))\b/.test(t) && /\b(?:what|how|exercise|do)\b/.test(t) && !FOOD.test(t),
    say: (_t, p) => `Break up the sitting. No single stretch makes up for 11 hours, but short breaks are easy to keep.

- **Every hour or so:** stand up and walk 2 or 3 minutes. Take calls standing.
- **Two or three times a day:** 10 slow sit-to-stands from your chair, then 10 calf raises holding the desk.
- **After lunch or work:** a 10 to 15 minute walk.
- **Your strength sessions** stay the main thing. For adults, the World Health Organization asks for less sitting, and for more activity to make up for long sitting.
${p.body.rules.injury.areas.has('lowerBack') ? '\n**With your back in mind:** I left out twisting, toe touches and lifting. Change your position often; no single posture is the right one. If pain runs down a leg, or a leg feels numb or weak, see a doctor.\n' : kept(p) ? `\n${kept(p)}\n` : ''}
Which meeting could you take walking?`, source: 'World Health Organization, physical activity guidelines, 2020' },
  { id: 'office-lunch', always: true, ask: (t, p) => !p.conditions.length && /\b(?:pizzas?|burgers?|fast food|junk)\b/.test(t) && /\b(?:office|lunch|team|friends?|fridays?|colleagues?)\b/.test(t) && /\b(?:how|what|manage|avoid|weird)\b/.test(t),
    say: (_t, p) => `Eat with them. One pizza or burger lunch a week does not undo your plan, and nobody needs to notice anything.

- **Order it like this:** ${p.names('paneer') ? 'a topping or filling with protein that you eat' : 'paneer or another topping with protein that you eat'}, a salad if they have one, and water or a drink without sugar.
- **Stop when you are full,** often two slices or one burger. Share the fries, or leave them.
- **Do not arrive starving:** have your normal breakfast with protein.
- **The rest of the day stays normal.** No skipped dinner and no extra cardio.

Log it roughly in the **Food** tab. An honest guess is better than a gap. Every week too much? Suggest a place with thalis once a month.`, source: OWN },
  { id: 'drinks-with-condition', always: true, ask: (t, p) => p.conditions.length > 0 && /\b(?:whisk(?:e)?y|beers?|alcohol|wine|rum|vodka|drinks? with|daru)\b/.test(t) && /\b(?:can i|enjoy|ok|okay|allowed|how (?:much|many)|little|should)\b/.test(t),
    say: (_t, p) => `Go and enjoy your friends. **The drinks are the part to ask your doctor about first,** because of your health condition and any medicine you take.

- **What the World Health Organization says:** no amount of alcohol is safe for health. So less is better, and none is best.
- **If your doctor allows it:** the smallest amount you are happy with, slowly, after food, with a glass of water next to it. Never on an empty stomach.
- **Snacks:** ${has(p, 'hypertension') || has(p, 'kidney') || has(p, 'heart_condition') ? 'the fried and salty ones are the bigger trap for you. Take a small plate once, and leave out pickle, papad and salted nuts.' : 'fill one small plate once, and sit away from the bowl.'}
- **The day after:** normal meals and an easy walk. No hard session, and nothing to make up for.

Who are you looking forward to seeing?`, source: 'World Health Organization, no level of alcohol is safe, 2023; Levlofit Handbook, Smoking, alcohol and night shifts' },
  { id: 'period-day', ask: (t) => /\bperiods?\b/.test(t) && /\b(?:heavy and low|feel|cramps?|tired|low)\b/.test(t) && /\b(?:train\w*|work-?out|gym|rest|session)\b/.test(t) && !/\b(?:late|missed|irregular|bleeding|months?)\b/.test(t),
    say: () => `Both are right today, so go by how you feel. A period changes strength hardly at all on average, but it differs a lot from person to person.

- **Low and heavy, but you want to move:** an easy walk, or your session with one set fewer on each move. Gentle movement can ease cramps.
- **You would rather lie down:** rest, without a bad conscience. One session changes nothing, and you do not make it up.
- **Tomorrow:** go on with the plan as it is.

**See a doctor** if the pain keeps you from normal things, if you bleed very heavily, or if you feel faint.

Shall we say a 10 minute walk, and then you decide?`, source: 'McNulty, Sports Medicine, 2020; NHS, period pain' },
  { id: 'game-and-run', ask: (t) => /\b(?:football|cricket|badminton|tennis|basketball|match)\b/.test(t) && /\b(?:run|gym|session|training|work-?out|leg day)\b/.test(t) && /\b(?:also|and|both|next day|before|after|same day)\b/.test(t) && /\b(?:can i|should i|ok|okay|possible|how)\b/.test(t) && !FOOD.test(t),
    say: (_t, p) => `Yes, play. Just let the game count, because running and stopping in a match is hard work for your legs.

- **The match is your hard session** that day. Warm up for 10 minutes first, with easy jogging and a few faster runs.
- **The run next day:** easy, at a pace where you can talk in whole sentences. If your legs are heavy, make it shorter or walk.
- **Not two hard days in a row:** a fast or long run goes at least one day later.
- **Leg weights** on neither of these days.
${kept(p) ? `\n${kept(p).replace('I chose these with', 'Play with').replace('Stop any move that hurts, and leave it out.', 'If it hurts during the game, come off.')}\n` : ''}
If you play every week, tell me the day, and we keep your hard runs away from it.`, source: OWN },
  { id: 'bones-and-walking', always: true, ask: (t) => /\bbones?\b/.test(t) && /\bwalk\w*\b/.test(t) && /\b(?:ragi|nachni|milk|food|good for|eat|balls)\b/.test(t) && !/\b(?:broke\w*|fractur\w*|osteopor\w*)\b/.test(t),
    say: (t) => `${/\bragi|nachni\b/.test(t) ? 'Yes, enjoy them. Ragi is a whole grain and a good home food. I have no checked figure for its calcium, so do not count on it alone' : 'It helps, but do not count on one food alone'}. Bones need three things:

- **Strength work,** two or three times a week. Your sessions do that.
- **Time on your feet:** a brisk walk of about 30 minutes on most days. Two walks of 15 minutes are just as good. Start with what you manage now and add 5 minutes a week.
- **Calcium and protein every day,** for example from milk or curd if you have them, and some sun for vitamin D.

The effect of exercise on bones is small, but real, and the balance you train with it helps you not to fall.

**Ask your doctor** about a vitamin D and bone check if you ever broke a bone in a small fall.

How long do you walk now?`, source: 'Shojaa, Frontiers in Physiology, 2020; World Health Organization, physical activity guidelines, 2020' },
  { id: 'evening-tired', ask: (t) => /\b(?:no|zero|low|less) energy\b|\btoo tired\b|\bthak\w*\b/.test(t) && /\b(?:evening|morning|work-?out|cook\w*|kids|family|office)\b/.test(t) && !/\b(?:always tired|all the time|for weeks|sick)\b/.test(t) && !/\b(?:food|eat|protein)\b/.test(t),
    say: (_t, p) => `Your day is already full, so the session has to fit into it, not the other way round.

- **Find the easiest hour:** it may be late morning when the kitchen is done, not the evening. No hour is proven best; the one you keep is.
- **Make it small:** warm-up and your first two moves, 10 to 15 minutes. That counts as a session.
- **Same time, same days.** Tell your family that this time is yours.
- **Eat something** with protein in the afternoon if you train in the evening.

If you are this tired most days for more than two weeks, although you sleep enough, let a doctor check it.${has(p, 'diabetes') ? ' With diabetes, also check your sugar when you feel so weak.' : ''}

Which day this week has a free quarter of an hour, and when?`, source: 'Singh, Healthcare, 2024; Levlofit Handbook, Sustainable habits' },
  // ---- second round: the questions the AI answered thinly or wrongly in the blind test (2026-12-29) ----
  { id: 'light-cold', ask: (t) => /\b(?:(?:a|the|little|slight|mild|bad|have|having|got|caught|with|and) cold|blocked nose|nose (?:is )?blocked|runny nose|sardi|zukam)\b/.test(t) && !/\b(?:hands?|feet|fingers)\b|\b(?:cold (?:water|shower|bath|weather|drink|plunge|coffee|milk)|ice|winter)\b/.test(t) && TRAIN.test(t),
    say: (t) => /\b(?:cough\w*|chest|body aches?|breath\w*|vomit\w*|weak)\b/.test(t) ? null : `**Only the nose? Then easy is fine. No long or hard ${/\brun\w*\b/.test(t) ? 'run' : 'session'} today.**

- **Today:** do half of what you planned, at a pace where you can still talk. If you feel worse after ten minutes, go home. That is the right call, not a weak one.
- **Rest instead** if you have a fever, a cough from the chest, trouble breathing, body aches or great tiredness.
- **Train away from others** while you can infect them.
- **Do not make it up later.** Go on with the next session when you feel normal again.

Colds last about 7 days in studies of athletes. The split into nose and chest is common practice, not a proven test.

Do you have a fever or a cough as well?`, source: 'Snyders, British Journal of Sports Medicine, 2022; Levlofit Handbook, breaks and illness' },
  { id: 'pressure-reading', always: true, ask: (t) => /\b(?:bp|blood pressure|pressure)\b[^.?!]{0,20}\b1[3-7]\d\b(?! ?(?:g|gm|kcal|min)\b)/.test(t) && TRAIN.test(t) || /\b(?:bp|blood pressure)\b[^.?!]{0,20}\b(?:high|up)\b[^]*\btoday\b/.test(t) && TRAIN.test(t),
    say: (_t, p) => `**Measure again first, then we decide.** One reading says little: coffee, stress or rushing can push it up.

1. **Sit quietly for five minutes** and take it again, with your arm at heart height.
2. **About your usual number, and you feel well?** Then an easy session or a walk is fine. Breathe out on every effort, never hold your breath, and stop far from your limit.
3. **Clearly higher than usual, or above the limit your doctor gave you?** No training today. Call your doctor, and never change or double a tablet on your own.

**180/120 or higher:** do not train, rest, and measure again. With chest pain, trouble breathing, numbness or trouble speaking, get emergency help at once.

Over months, regular training is one of the things that lower blood pressure.${has(p, 'kidney') ? ' With your kidneys, your doctor should set how hard you may train.' : ''}

What does the second reading say, both numbers?`, source: 'American Heart Association, high blood pressure; Xin, 2026 (105 trials)' },
  { id: 'rep-speed', ask: (t) => /\b(?:slow\w*|fast\w*|tempo|speed)\b/.test(t) && /\b(?:reps?|repetitions?|lift the weight|lower the weight)\b/.test(t) && !/\b(?:run\w*|lose|metabolism)\b/.test(t),
    say: () => `**For muscle it hardly matters.** In a review of eight studies, reps that took anything from half a second to 8 seconds built about the same muscle. Very slow reps of more than 10 seconds looked worse.

- **Lower the weight under control,** about 2 seconds, so you feel the muscle and not the swing.
- **Lift it up** as fast as you can keep it clean.
- **What counts more:** end each set with only 1 to 3 good reps left, and add a rep or a little weight over the weeks.

Slowing down is still useful when you learn a move or when a joint complains. Which move are you asking about?`, source: 'Schoenfeld, Sports Medicine, 2015; the 2 seconds are ' + OWN },
  { id: 'both-goals', ask: (t) => /\b(?:strong\w*|strength|muscles?|lift\w*)\b/.test(t) && /\b(?:faster|speed|endurance|stamina|run(?:ning)?|cardio)\b/.test(t) && /\b(?:same time|together|both|pick one|choose|at once|or only)\b/.test(t) && !/\b(?:same day|how many|before|after|first)\b/.test(t),
    say: () => `**You can do both, and at the start it costs you nothing.** In a review of 27 studies, adding endurance training did not hold back leg strength in people new to lifting. Only trained lifters lost a little, and only when they did both in the same session.

- **Beginner or coming back:** train both. Two strength sessions and two or three easy runs a week are a good start.
- **On different days if you can.** On the same day, lift first, then run.
- **One of them leads.** When a race or a strength goal is close, the other one only keeps its level.

If your plan holds only one of the two, open **More**, then **Your plan**, and choose the other goal as well. The app then builds both into one week.

Which one matters more to you in the next two months?`, source: 'Petré, Sports Medicine, 2021; Eddens, Sports Medicine, 2018' },
  { id: 'bored', ask: (t) => /\b(?:bored|boring)\b/.test(t) && /\b(?:exercises?|moves?|work-?outs?|plan|training|gym|routine|sessions?)\b/.test(t),
    say: (_t, p) => { const ids = pickMoves(['quads', 'chest', 'back', 'glutes', 'core'], p.body, 8).map((id) => MOVES[id].label);
      return `**I get it, and we can change that without losing your progress.** Keep two or three main moves, so you still see yourself get stronger, and change the rest.

1. **Open today's session in Train** and tap **Swap** on the move you like least. It shows only moves for the same muscles that you can do.
2. **Make it a game:** one more rep than last time, or the same work in less time with clean form.
3. **Change the frame:** new music, a training partner, or outside instead of inside.
${ids.length > 3 ? `\nThese fit you, if one of them is new to you: ${listed(ids.map((x) => x.toLowerCase()))}.\n` : ''}
Which move bores you most?`; }, source: 'Levlofit Handbook, Changing a push exercise; ' + OWN },
  { id: 'sauna', ask: (t, p) => /\b(?:sauna|steam (?:room|bath))\b/.test(t) && !p.health,
    say: () => `**It is pleasant, but it is not what makes you stronger.** In studies, heat after training helped at some points in time and not at others. Sleep, food and enough rest between sessions do far more.

- **If you enjoy it:** 10 to 15 minutes after training, then cool down slowly.
- **Drink water** before and after. Never go in after alcohol, and not alone.
- **It does not burn fat.** What the scale loses is water, and it comes back with the next drink.
- **Get out at once** if you feel dizzy or unwell.

Ask your doctor first if you have a medical condition or are pregnant. Do you use it to relax, or did someone promise you more?`, source: 'Wiecha, 2025; Hussain, 2018; Levlofit Handbook, Recovery tools' },
  { id: 'busy-weeks', ask: (t) => /\blose\b[^.?!]{0,25}\b(?:muscles?|gains|strength|progress|everything)\b/.test(t) && /\b(?:exams?|weeks?|months?|break|no time|busy|stop\w*|holiday|wedding)\b/.test(t) && !FOOD.test(t) && !/\b(?:weight|fat|calorie\w*|kgs?)\b/.test(t),
    say: (t) => `**You may lose a little, and it comes back quickly.** In one trial, beginners who stopped lifting for 10 weeks did lose some strength and size. After 10 more weeks of training they were level with the group that never stopped.

- **Best plan now:** one or two short sessions a week, 15 to 20 minutes. Do the first two or three moves of your plan, two hard sets each.
- **No time at all?** Then stop with a clear head, and keep walking and sleeping.
- **When you are back:** start a little lighter for the first week. Do not make up what you missed.
${/\bexam\w*\b/.test(t) ? '\nA short session is also a good break from the books.' : ''}
Which day has 20 free minutes this week?`, source: 'Halonen, Scandinavian Journal of Medicine & Science in Sports, 2024; the short sessions are ' + OWN },
  { id: 'vegan-muscle', ask: (t) => /\b(?:vegans?|plant[- ]based|vegetarians?)\b/.test(t) && /\b(?:muscles?|strong|strength|bulk|gains?)\b/.test(t) && /\b(?:can'?t|cannot|can|possible|impossible|build|wrong|everyone|enough)\b/.test(t),
    say: (t) => `**${/\b(?:wrong|everyone|says?|said|tell|told|friends?)\b/.test(t) ? 'They are wrong: you' : 'You'} can build muscle on plants.** In nine lifting trials with 266 people, soya protein gave the same gains in strength and lean mass as whey and other animal proteins. Most of those people were beginners, and the first author's institute is paid by the soya trade.

- **Your training does most of the work.** Add a rep or a little weight whenever all sets feel controlled.
- **Put a strong protein food in every meal:** soya chunks, tofu, dal, chana, rajma or peanuts. Eat grains together with dal or soya, because grains are short of one building block.
- **On a fully plant-based diet, take vitamin B12** or eat food with B12 added. Plants do not give you enough.

Your plan already counts your protein from the foods you eat. Which meal of yours has the least protein?`, source: 'Messina, International Journal of Sport Nutrition and Exercise Metabolism, 2018; Levlofit Handbook, Protein' },
  { id: 'muscle-confusion', ask: (t) => /\bconfus\w*\b/.test(t) && /\bmuscles?\b|\bbody\b/.test(t) && !/\bi(?:'m| am)\b/.test(t) || /\b(?:chang\w*|different|new)\b[^.?!]{0,30}\b(?:work-?outs?|exercises?|routine)\b[^.?!]{0,20}\b(?:every|each) (?:day|week|session)\b/.test(t),
    say: () => `**A muscle cannot be confused, and it does not need to be.** That idea has not been shown to work. What makes it grow is doing a little more on the same move over time.

- **Keep your main moves** for several weeks. Only then can you see whether you get stronger.
- **Good reasons to change one:** a joint complains, the machine is taken, you are truly stuck, or you are bored.
- **Some variety is fine.** Different exercises can train slightly different parts of a muscle. That needs one or two extra moves, not a new workout every day.

**Ask your trainer:** "Which weight and how many reps did I do last time, and what is next?" If they cannot tell you, write it down yourself in the **Train** tab.`, source: 'Kassiano, Journal of Strength and Conditioning Research, 2022; Levlofit Handbook, Changing a push exercise' },
  { id: 'walking-enough', ask: (t) => /\bwalk\w*\b[^.?!]{0,25}\benough\b|\b(?:only|just) walk\w*|\bwalk\w*\b[^.?!]{0,15}\binstead\b/.test(t) && /\b(?:lift\w*|weights?|strength|gym|muscles?)\b/.test(t) && !/\b(?:lose|loss|losing|fat|after)\b/.test(t),
    say: (t, p) => `**Half right.** Walking is great for your heart, and I want you to keep it. But it does not replace strength training.

- **What walking does not do well:** keep your muscles and strength as you get older. Strength training does.
- **What the World Health Organization advises adults:** both. 150 to 300 minutes of moderate activity such as brisk walking a week, and strength training on 2 or more days.
- **Lifting does not have to mean a gym.** Squats to a chair, push-ups against a wall and a bridge on the floor count.

So walk with them, and do your two or three sessions as well.${kept(p) ? ` ${kept(p).replace('I chose these with', 'Your sessions are planned with')}` : ''}`, source: 'World Health Organization, 2020; National Strength and Conditioning Association, 2019' },
  { id: 'steps-trip', ask: (t) => /\b(?:temple|trek\w*|hike|hill|fort|pilgrimage|yatra|climb\w*|stairs|\d+ steps)\b/.test(t) && /\b(?:ready|prepare|preparation|train for|practi[cs]e for|before (?:the|my))\b/.test(t) && !/\b\d{4,} steps\b/.test(t),
    say: (t, p) => { const legs = pickMoves(['quads', 'glutes', 'calves', 'hamstrings'], p.body, 3).map((id) => MOVES[id].label.toLowerCase());
      return `**A month is enough to get clearly better at it.** Practise what you will do: climbing, a little more each week.

1. **Week 1:** on three days, go up one or two floors slowly, with the rail. Rest at the top. Walk down with care.
2. **Weeks 2 and 3:** add a floor whenever it felt easy. Take a rest between floors as often as you need.
3. **Last week:** one longer practice a few days before, then only easy walks.
${legs.length ? `- **Twice a week for your legs:** ${listed(legs)}, two or three sets of 8 to 12 slow reps.\n` : ''}
**On the day:** go early, rest before you are out of breath, drink, and hold the rail on the way down. Stop and get help for chest pain, dizziness or breathlessness that does not settle.${p.conditions.length || p.body.rules.injury.any ? '\n\nBecause of what you noted in your health check, ask your doctor before you go, and do not practise through pain.' : ''}

How many floors can you climb today without a break?`; }, source: OWN },
  { id: 'knee-noise', ask: (t) => /\bknees?\b/.test(t) && /\b(?:click\w*|crack\w*|pop\w*|noise|sound|tak|kat)\b/.test(t) && /\b(?:no pain|without pain|painless|not pain\w*|doesn'?t hurt)\b/.test(t), always: true,
    say: () => `**Without pain or swelling, a clicking knee is common and usually nothing to fear.** You can go on squatting.

- **Go down slowly** and only as deep as you control well.
- **Let your knees point where your toes point.**
- **Add weight in small steps,** and stay with a weight that feels smooth.

**See a doctor if** it starts to hurt, swells, locks, or gives way under you.

Does it happen on every rep, or only on the first ones?`, source: OWN },
  { id: 'whey-skin', ask: (t) => /\b(?:whey|protein powder|protein shakes?)\b/.test(t) && /\b(?:pimples?|acne|skin|face)\b/.test(t), always: true,
    say: () => `**It could be, but I have no study I checked that proves it.** So test it on yourself instead of guessing.

1. **Stop the powder for four weeks** and change nothing else.
2. **Get the protein from food** in that time. You do not need whey to build muscle.
3. **Compare your skin.** Clearly better? Leave it out. No change? Then it was probably not the whey.

Do not squeeze them, and wash your face after training. If it is painful, leaves marks or stays, a skin doctor can treat it well.

How much whey do you take on a normal day?`, source: OWN },
  { id: 'one-supplement', ask: (t) => /\bsupplements?\b/.test(t) && /\b(?:only|one|worth|budget|rupees|rs|₹|cheap\w*|money)\b/.test(t) && /\b(?:which|what|worth|best|buy)\b/.test(t) && !/\b(?:kidney|liver|heart|diabet\w*|bp|disease|medicine|tablets?)\b/.test(t),
    say: (t, p) => p.conditions.length || p.health ? null : `**None of them is a must, so food comes first.** For muscle, spend it on eggs, dal, curd, soya chunks or whatever protein food you eat.

**If you still want one:** plain creatine monohydrate, 3 to 5 g a day, any time. It is the best tested supplement for strength and muscle, and one tub lasts for weeks.

- **No need for** fat burners, BCAA, test boosters or mass gainers.
- **Buy** a plain, unflavoured one with an FSSAI number on the tub.
- **Not for you** without a doctor's yes if you have kidney trouble or are under 18.

Is your protein from food already good on most days?`.replace('eggs, dal, curd, soya chunks or whatever protein food you eat', p.names('eggs, dal, curd, soya chunks') ? 'the protein foods you eat' : 'eggs, dal, curd or soya chunks'), source: 'International Society of Sports Nutrition, creatine, 2017' },
  { id: 'scale-stuck', ask: (t) => /\b(?:weight|scale)\b/.test(t) && /\b(?:not (?:moved|moving|changed|changing|going down|dropping)|same|stuck|no change|plateau)\b/.test(t) && /\b(?:eat\w*|run|diet|calories|lose|losing|loss)\b/.test(t) && /\b\w+ (?:weeks?|months?)\b/.test(t) && !/\b(?:gain\w*|bench|squat|lift)\b/.test(t),
    say: (t, p) => p.gaining || p.health ? null : `**Neither yet. First check whether you are really stuck.** Three weeks can hide fat loss behind water, salt and sleep.

1. **Compare weekly averages,** not single days: this week with the week three weeks ago, in the **Progress** tab. Look at your waist as well.
2. **Log everything for one week:** oil, tea with sugar, snacks and weekend food. In a small classic study, ten people who could not lose weight had written down only about half of what they ate. That is normal, not lying.
3. **Average still flat after that?** Then change one thing: walk 20 to 30 minutes more on most days, or eat a little less. Not both, and never by skipping meals.

Keep your strength sessions as they are. A flat stretch is normal: a lighter body uses less energy and gets hungrier.

What is your average weight this week compared with three weeks ago?`, source: 'Lichtman, New England Journal of Medicine, 1992; Polidori, Obesity, 2016' },
  { id: 'cake-day', always: true, ask: (t) => /\b(?:birthday|anniversary)\b/.test(t) && /\b(?:cake|sweets?|party|food|eat)\b/.test(t) && !TRAIN.test(t),
    say: (t, p) => has(p, 'diabetes') ? `**${/\bmy birthday\b/.test(t) ? 'Happy birthday! ' : ''}Yes, you can have a small piece of cake.** One small piece, right after a proper meal, is the kindest way for your sugar.

- **Eat your normal meals,** also before the party. Never skip one to make room for the cake.
- **Have a little less rice or roti** in the meal with the cake, and share the rest.
- **Take a slow walk afterwards** if you feel like it.
- **Check your reading** the way your doctor told you, and do not change your medicine for it.

Then put the plate down and enjoy your people. What was the best thing you did for yourself this year?

*Source: American Diabetes Association, carbohydrates.*` : `**${/\bmy birthday\b/.test(t) ? 'Happy birthday! ' : ''}Have the cake and enjoy it.** One piece, or one party, does not undo your weeks of work.

- **Eat normal meals before it.** Do not save up, or you arrive starving.
- **Take the piece you really want,** sit down, and enjoy it slowly.
- **The next day:** your normal meals and your next session. Nothing to pay back.

What was the best thing you did for yourself this year?` },
  { id: 'late-session', ask: (t) => /\b(?:at|by|till|until|after|past|around) (?:9|10|11)(?:[.:]\d\d)?(?: ?pm)?\b(?! ?(?:min|hours?|km|days?|weeks?))/.test(t) && !/\b(?:opens?|office|work at)\b/.test(t) && /\b(?:gym|train\w*|work-?out|session)\b/.test(t) && /\b(?:late|skip|reach|too late|better|worth)\b/.test(t) && !FOOD.test(t) && !/\bam\b|\bmorning\b|\breps?\b|\bsets?\b/.test(t),
    say: () => `**Go, but keep it short.** Training in the evening did not harm sleep in a review of 23 studies. Only hard exercise that ends within an hour of bed might.

- **On late days:** warm up, then the first two or three moves of your plan. 30 minutes, then home.
- **Leave at least an hour** between the last set and bed, with dim light and a light meal.
- **If you would get under 6 hours of sleep,** skip it and move the session to another day.
- **If it is late every week,** train before work on two days, or at home. Then no meeting can take it from you.

Which two days are usually safe from meetings?`, source: 'Stutz, Sports Medicine, 2019; ' + OWN },
];

// The same questions in chatty words: they get the answer that is already checked, with the same health rules.
const REWORDED: [RegExp, string][] = [
  [/\btired\b[^.?!]*\b(?:stairs|floors?)\b/, 'i get tired on stairs'],
  [/\bnever warm[- ]?up\b|\bwarm[- ]?up\b[^]*\b(?:no time|waste)\b/, 'do i need to warm up'],
  [/\bmuscles?\b[^.?!]*\b(?:look (?:bad|ugly)|not nice)\b[^.?!]*\bwomen\b|\b(?:don'?t|do not) want (?:to )?(?:get|be|look) (?:big|bulky|muscular)\b/, 'will lifting weights make me bulky'],
  [/\b(?:feel(?:ing)?|am|so) hungry\b[^]*\ball the time\b/, 'why am i always hungry'],
  [/^(?!.*\b(?:how much|heart|cholesterol|weight)\b).*\bghee\b/, 'should i eat ghee'],
];
/** The checked everyday question a chatty message is about, or null. */
export const reworded = (message: string): string | null => { const t = plainly(message); return t && !HURT.test(t) ? REWORDED.find(([re]) => re.test(t))?.[1] ?? null : null; };

const plainly = (message: string) => (message.length > 260 || /\n/.test(message.trim()) ? '' : message.toLowerCase().replace(/[’‘]/g, "'").replace(/\b(push|pull|sit|chin) (ups?)\b/g, '$1-$2').replace(/\bwork outs?\b/g, 'workout'));
/** The coach's answer to a messy everyday question, or null. */
// Answers that ask for hard work, a race or a change of weight: not while the plan stays light until a doctor allows more.
const NOT_LIGHT = /^(?:run-soon|pushup-challenge|hard-class|both-goals|game-and-run|look-good-soon|deep-squat-claim|dry-fast|bulk-or-cut|nothing-works|scale-stuck|steps-trip)$/;
/** These name moves: not after a pain they told in this chat, which is not saved. */
const NAMES_MOVES = /^(?:travel|short-night|bored|steps-trip)$/;
const TRAINS_ON = /\b(?:reps?|sets|session|lift\w*|gym)\b/;
const LIGHT = '**Your plan is light until your doctor allows more,** so keep it at two sets a move, always with 3 or more good reps left.';
/** An answer for someone whose plan stays light: two sets, 3 or more reps left, nothing added. */
const lighter = (a: string) => a.replace(/2–3 ×/g, '2 ×').replace(/Two or three rounds, 8 to 15 slow reps, always 2 or 3 left/g, 'Two rounds, 8 to 15 slow reps, always 3 or more left').replace(/2 or 3 good reps left/g, '3 or more good reps left')
  .replace(/stop each set with 1 to 3 good reps left/g, 'stop each set with 3 or more good reps left').replace('end each set with only 1 to 3 good reps left, and add a rep or a little weight over the weeks', 'clean reps, every week, always with 3 or more good reps left')
  .replace('two hard sets each', 'two easy sets each').replace('one more rep than last time, or the same work in less time with clean form', 'the same reps as last time, but slower and cleaner').replace(' Add a rep or a little weight whenever all sets feel controlled.', '')
  .replace(/^- \*\*What makes it work:\*\*.*$/m, '- **For now:** your plan is light until your doctor allows more, so add no weight and no extra sets yet.');
const finished = (e: Entry, t: string, p: Person): string | null => {
  const said = e.say(t, p);
  return said ? `${p.light ? lighter(said) : said}${p.light && !e.always && TRAINS_ON.test(said) ? `\n\n${LIGHT}` : ''}${e.source ? `\n\n*Source: ${e.source}.*` : ''}` : null;
};
export function realLife(message: string, p: Person): string | null {
  const t = plainly(message);
  if (!t || HURT.test(t.replace(/\b(?:no|without|not|zero) (?:any )?pain\w*/g, ''))) return null;
  const e = ENTRIES.find((x) => (!p.hold || x.always) && !(p.light && NOT_LIGHT.test(x.id)) && x.ask(t, p));
  return e && !(p.pain && NAMES_MOVES.test(e.id)) ? finished(e, t, p) : null;
}
/** A pain they told in this chat: which moves fit then is not for the table. */
export const saidPain = (earlier: string[]) => earlier.map((m) => worryOf(m)?.rest ?? m).some((m) => /\bach(?:e|es|ed|ing)\b|\bsprain\w*|\binjur\w*/i.test(m) || HURT.test(m.toLowerCase()));
/** Moves for the part they want to train, from the app and fitted to them, or null. */
export function movesFor(message: string, p: Person): string | null {
  const t = plainly(message);
  // Someone who wants to loosen a muscle is not asking for sets that load it.
  return !t || /\b(?:mobility|flexib\w*|stretch\w*|loosen\w*|touch (?:my|your|the) toes)\b/.test(t) || p.hold || p.pain || HURT.test(t) || p.body.sore && p.body.rules.injury.any && !p.body.rules.injury.areas.size ? null : p.light ? lighter(moves(t, p) ?? '') || null : moves(t, p);
}
export const REAL_LIFE_IDS = ENTRIES.map((e) => e.id);
/** Every answer of someone, for the test that reads them all. */
export const everyAnswer = (p: Person) => ENTRIES.filter((x) => !(p.light && NOT_LIGHT.test(x.id))).map((x) => ({ id: x.id, text: finished(x, '', p) }));
/** Which answer a message gets, for reading the hits over many questions. */
export const idOf = (message: string, p: Person) => { const t = plainly(message); return !t || HURT.test(t) ? null : ENTRIES.find((x) => (!p.hold || x.always) && x.ask(t, p))?.id ?? null; };
