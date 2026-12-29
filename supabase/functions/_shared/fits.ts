// What this one person can do: their kit, a joint they told us about, last night's sleep, a saved condition. The model gets a
// ready list of moves (never which joint: the privacy page says only that an injury was noted), and its answer is checked
// here afterwards. New-user walk 2026-12-29: after 4 hours of sleep it gave "gentle band rows" to someone with no kit whose
// shoulder had stopped a session, and after a wedding meal it forgot their diabetes. Pure functions, no I/O.
import { type Area, MOVES, type SwapRules } from './swap.ts';
import { AREA_NAME, CARE } from './session-table.ts';
import { LOADS } from './health.ts';
import { renumbered, withoutEmptyHeadings } from './red-flags.ts';

/** [sore]: pain logged lately, so the moves the app keeps with a care note go too. [said]: what they wrote, latest first. [own]: their week and kit as text. */
export type Body = { rules: SwapRules; sore: boolean; said: string[]; own: string };

// ---- kit ----------------------------------------------------------------------------------------------------------
// The words that need a piece of kit, and the kit (words of allowedEquipment) that covers them; none covers it: gym only.
const KIT: [RegExp, string[]][] = [
  [/\b(?:(?:resistance|mini|loop|thera|exercise|elastic)[- ]?)?(?<!\b(?:it|iliotibial|wrist|sweat|head|smart) )bands?\b|\bbanded\b/i, ['band']],
  [/\bdumb-?bells?\b/i, ['dumbbell']],
  [/\bkettle-?bells?\b/i, ['kettlebell']],
  [/\bbar-?bells?\b|\bbench press\w*\b/i, ['barbell', 'bench']],
  [/\bcables?\b|\b(?:lat )?pull-?downs?\b|\bleg press\w*\b|\bsmith machine\b|\b(?:gym|weight|resistance|chest press|leg curl|leg extension|rowing) machines?\b|\bpec deck\b|\btread-?mills?\b|\belliptical\b|\bcross-?trainer\b/i, []],
  [/\bface pulls?\b/i, ['band']],
  [/\b(?:pull|chin)-?ups?\b|\bdead hangs?\b|\bhanging (?:leg|knee) raises?\b/i, ['pull-up bar']],
  [/\bgoblet\b/i, ['dumbbell', 'kettlebell']],
  [/\b(?:medicine|stability|swiss|bosu) balls?\b|\btrx\b|\bsuspension trainer\b|\bfoam roll\w*\b/i, []],
  [/\b(?:(?:romanian|stiff-leg\w*|sumo) )?dead-?lifts?\b|\blateral raises?\b|\bbiceps? curls?\b/i, ['dumbbell', 'kettlebell', 'barbell', 'band']],
];
// A bag, two bottles or their own weight does the job of a dumbbell.
const HOUSEHOLD = /\b(?:back-?packs?|(?:school|loaded|heavy) bags?|bottles?|buckets?|towels?|books?|body-?weight|own weight|without (?:any )?(?:weights?|equipment)|no (?:weights?|equipment)|single-leg|one-leg\w*)\b/i;
const NOT_HERE = /\b(?:no|not|without|don'?t have|do not have|can'?t (?:go|get)|cannot|skip\w*|miss\w*|instead of|nahi|nahin|nhi|closed)\b/i;
const AT_GYM = /\b(?:at|in|to|join(?:ed|ing)?|have) (?:a |the |my |hotel )?gym\b/i, BUYING = /\b(?:buy\w*|purchas\w*|kharid\w*|order)\b|\bwhich (?:equipment|kit)\b/i;

/** The kit they lack that [text] names, as the match; null when they have it, wrote about it themselves, or a bag will do. */
function missingKit(text: string, b: Body): RegExpExecArray | null {
  if (!b.rules.equipment || b.said.some((s) => AT_GYM.test(s) && !NOT_HERE.test(s) || BUYING.test(s))) return null;
  for (const [re, needs] of KIT) {
    const m = re.exec(text);
    if (!m || needs.some((k) => b.rules.equipment!.has(k)) || re.test(b.own) || needs.length > 2 && HOUSEHOLD.test(text) || /^goblet$/i.test(m[0]) && HOUSEHOLD.test(text)) continue;
    if (b.said.some((s) => { const said = re.exec(s); return said !== null && !NOT_HERE.test(s); })) continue;
    return m;
  }
  return null;
}

// ---- joints -------------------------------------------------------------------------------------------------------
// The moves the app sets aside for a joint (MOVES) in the words people and models use, and close relatives no session has.
const PUSH_UP = '(?<!\\b(?:incline|wall|knee|table|counter) )push-?ups?', JUMPS = 'jump(?:ing)?[ -](?:squats?|lunges?|rope|jacks?)|box jumps?|burpees?|plyometric\\w*|skipping rope|rope skipping|jumps';
const AVOID: Record<Area, RegExp> = {
  knee: new RegExp(`\\b(?:${JUMPS}|pistol squats?|deep squats?|sprints?|sprinting)\\b`, 'i'),
  ankle: new RegExp(`\\b(?:${JUMPS}|sprints?|sprinting)\\b`, 'i'),
  wrist: new RegExp(`\\b(?:${PUSH_UP}|burpees?|mountain climbers?|hand-?stands?|front squats?|(?:power |hang )?cleans?(?= and| \\d)|l-sits?|(?:bench|chair|triceps?) dips?)\\b`, 'i'),
  shoulder: /\b(?:(?:overhead|shoulder|military|arnold|push) press\w*|pike push-?ups?|hand-?stands?|upright rows?|(?:pull|chin)-?ups?|dead hangs?|hanging (?:leg|knee) raises?|(?:bench|chair|triceps?|bar|weighted|ring) dips?|(?<!hip )dips(?! (?:in|of|into|below))|snatch(?:es)?|archer push-?ups?)\b/i,
  lowerBack: /\b(?:dead-?lifts?|kettlebell swings?|good mornings?|bent-?over (?:barbell )?rows?|barbell rows?|sit-?ups?|russian twists?|(?:hang |power )?cleans?(?= and| \d)|back extensions?|supermans?)\b/i,
};
// While it still hurts, what the app keeps with a care note goes too.
const SORE: Record<Area, RegExp> = {
  knee: /\b(?:squats?|lunges?|step-?ups?|runs?|running|jog\w*|high knees|stairs|wall sits?)\b/i,
  ankle: /\b(?:lunges?|step-?ups?|runs?|running|jog\w*|high knees|cal(?:f|ves) raises?|jumps?)\b/i,
  wrist: /\b(?:push-?ups?|planks?|(?:biceps? )?curls?|(?<!leg )press(?:es)?|rows?|carr(?:y|ies))\b/i,
  shoulder: /\b(?:arm (?:circles?|swings?)|push-?ups?|(?<!side )planks?|side (?:planks?|bridges?)|rows?|(?<!leg |calf |knee )raises?|(?<!leg )press(?:es)?|pull-?downs?|pull-?aparts?|face pulls?|mountain climbers?|bear crawls?|swim\w*)\b/i,
  lowerBack: /\b(?:squats?|rows?|carr(?:y|ies)|crunch(?:es)?|twists?|leg raises?|runs?|running|jump\w*|hip hinges?)\b/i,
};
function loadsJoint(text: string, b: Body): RegExpExecArray | null {
  for (const a of b.rules.injury.areas) for (const re of b.sore ? [AVOID[a], SORE[a]] : [AVOID[a]]) {
    const m = re.exec(text);
    if (m && !b.said.slice(0, 1).some((s) => re.test(s))) return m; // a move they ask about gets its care line (injuryCare), not silence
  }
  return null;
}

// ---- the answer ---------------------------------------------------------------------------------------------------
const LEFT_OUT = /\b(?:avoid\w*|skip\w*|leav(?:e|ing) out|left out|no|not|never|without|instead of|rather than|stay away|until|don['’]t|stop|swap|replac\w*|hold off|pause|unless|once you|later)\b/i;
const START = /[,;:(]|\b(?:and|or|plus|then|with)\b/gi, END = /[,;:).!?]|\s(?:and|or|plus|then)\b/i;
/** [s] without the list item around [m] ("arm circles, hip hinges, gentle band rows"), or '' when it is no list. */
function withoutItem(s: string, m: RegExpExecArray): string {
  const before = [...s.slice(0, m.index).matchAll(START)].at(-1), from = before ? before.index + before[0].length : 0;
  const after = END.exec(s.slice(m.index + m[0].length)), to = after ? m.index + m[0].length + after.index : s.length;
  const left = before?.[0].toLowerCase() ?? '', right = after?.[0].trim().toLowerCase() ?? '', listed = /^(?:,|and|or|plus)$/;
  if (s.slice(from, to).trim().split(/\s+/).length > 6 || !listed.test(left) && !listed.test(right)) return '';
  // A whole clause ("Do 10 push-ups and rest") is no list item: the verb would go with it.
  if (!before && !/^\W*(?:try|do|add|use|include)\b/i.test(s)) return '';
  const lead = before ? '' : /^\W*(?:try|do|add|use|include)\b/i.exec(s)![0];
  const head = before ? (listed.test(left) ? s.slice(0, before.index).replace(/,\s*$/, '') : s.slice(0, from)) : lead;
  const tail = listed.test(left) ? s.slice(to) : s.slice(to).replace(/^\s*(?:,|and\b|or\b|plus\b)\s*(?:and\b|or\b)?\s*/i, before && left === '(' ? '' : ' ');
  // "A, B and C" without C is "A and B".
  return `${head}${tail}`.replace(/ {2,}/g, ' ').replace(/\( /g, '(').replace(/\s+([,.;:!?)])/g, '$1');
}
const OK = /[a-z]{3}/i;

/** Up to four moves of the app's own that they can do now, one per part of the body. */
export function fitMoves(b: Body): string[] {
  if (b.rules.injury.any && !b.rules.injury.areas.size) return [];
  const areas = [...b.rules.injury.areas], fits = (id: string) => {
    const m = MOVES[id];
    return !m.hard && !/jump|high knees|^run$|^pull-up|kettlebell|barbell/i.test(m.label) && m.kit.every((k) => !b.rules.equipment || b.rules.equipment.has(k)) && m.kit.includes('body weight')
      && !m.setAside.some((a) => b.rules.injury.areas.has(a)) && !(b.sore && areas.some((a) => CARE[a].includes(m.label) || SORE[a].test(m.label)));
  };
  return ['quads', 'glutes', 'chest', 'back', 'core'].flatMap((t) => Object.keys(MOVES).filter((id) => MOVES[id].target === t && fits(id)).slice(0, 1)).map((id) => MOVES[id].label.toLowerCase()).slice(0, 4);
}
const or = (x: string[]) => (x.length > 1 ? `${x.slice(0, -1).join(', ')} and ${x.at(-1)}` : x[0]);

/** For the prompt: the moves that fit. Null in a gym with nothing noted. The reason (which joint) stays here. */
export function fitRule(b: Body): string | null {
  if (!b.rules.equipment && !b.rules.injury.any) return null;
  const has = b.rules.equipment ? [...b.rules.equipment].filter((k) => k !== 'body weight' && k !== 'band') : null, moves = fitMoves(b);
  return `MOVES FOR THEM (checked by the app against what they have and what they noted): ${has === null ? 'they train in a gym' : has.length ? `they have only ${has.join(', ')}` : 'they have NO equipment: no bands, dumbbells, bars or machines'}. ${moves.length ? `Outside THIS WEEK IN THE APP, name only: ${moves.join(', ')}, or an easy walk.` : 'Name no move outside THIS WEEK IN THE APP.'}`;
}

/**
 * They want to train the very part that hurt in their last sessions ("wide shoulders in my hostel room", a day after shoulder pain
 * stopped one): the AI wrote pike push-ups and handstands (messy questions 2026-12-29). In words from code; null for anything else.
 */
export function soreAnswer(message: string, b: Body): string | null {
  if (!b.sore || message.length > 250 || /\b(?:eat\w*|foods?|meals?|diet|protein|calories|kcal|drink\w*|water|slept|sleep\w*|log(?:ged)?|did i|swap)\b/i.test(message)) return null;
  const area = [...b.rules.injury.areas].find((a) => LOADS[a].test(message) || new RegExp(`\\b${a === 'lowerBack' ? '(?:back|kamar)\\b(?! (?:to|from|on|in)\\b)' : `${a}s?\\b`}`, 'i').test(message));
  if (!area) return null;
  const name = AREA_NAME[area], moves = fitMoves(b);
  return `Not yet. Your ${name} hurt in your last sessions, and this would load it. Pushing on now is the slow way, so let us do it in the right order.

1. **First the ${name}:** please see a doctor or physiotherapist about it before you train it again.
2. **Until then:** ${moves.length ? `train the rest. ${or(moves).replace(/^./, (c) => c.toUpperCase())} fit you, as long as nothing hurts.` : 'keep to easy walks that do not hurt.'}
3. **When it no longer hurts:** tap **My injury is better** in the **Train** tab. Then these moves come back, the easiest version first, and we build what you asked for from there.

How is it today: better, the same or worse?`;
}

/** A table whose rows all went: its header says nothing. */
const withoutEmptyTables = (lines: string[]) => lines.filter((l, i) => {
  const rule = (s: string | undefined) => /^\s*\|[\s:|-]+\|?\s*$/.test(s ?? '') && !!s?.includes('-'), row = (s: string | undefined) => /^\s*\|/.test(s ?? '');
  return !(row(l) && rule(lines[i + 1]) && !row(lines[i + 2])) && !(rule(l) && !row(lines[i + 1]));
});

/** "What injury are you dealing with?" to someone who saved it: the AI is not told which joint, so the app says that it was kept in mind. */
const ASKS_INJURY = /\b(?:what|which|where|let me know|tell me)\b[^.?!]*\b(?:injur(?:y|ies)|(?:body )?parts?(?: of your body)?|area|joint|limb)\b[^.?!]*\b(?:deal\w*|have|has|had|hurt\w*|sore|bother\w*|protect\w*|affected|is it|pain\w*|injured)\b/i;
export function withoutInjuryQuestion(reply: string, b: Body): string {
  if (!b.rules.injury.areas.size) return reply;
  const lines = reply.split('\n'), out = lines.flatMap((l) => {
    if (l.includes('|')) return [l];
    const all = l.split(/(?<=[.!?][*_)]*)\s+(?![a-z])/), kept = all.filter((s) => !ASKS_INJURY.test(s) && !/^That['’]ll help me pick\b/i.test(s));
    return kept.length === all.length ? [l] : kept.length ? [kept.join(' ')] : [];
  });
  if (out.length === lines.length && out.every((l, i) => l === lines[i])) return reply;
  const names = [...b.rules.injury.areas].map((a) => AREA_NAME[a]).join(' and ');
  return `${withoutEmptyHeadings(lines, out).join('\n').replace(/\n{3,}/g, '\n\n').trim()}\n\nI know about your ${names}, so leave out any move that hurts there.`.trim();
}

/** The AI's answer without moves they have no kit for or that load a joint they told us about, and one line that says so. */
export function withFittingMoves(reply: string, b: Body): string {
  let kit = false, joint = false;
  const clean = (s0: string): string => {
    let s = s0;
    for (let n = 0; n < 8; n++) {
      const k = missingKit(s, b), j = loadsJoint(s, b), m = k ?? j;
      if (!m || LEFT_OUT.test(s.slice(0, m.index))) return s;
      if (k) kit = true; else joint = true;
      s = withoutItem(s, m);
      if (!OK.test(s)) return '';
    }
    return '';
  };
  const lines = reply.split('\n'), out = lines.flatMap((l) => {
    if (/^\s*(?:\*\*Left out|\*Source)/.test(l)) return [l]; // the app's own
    if (/^\s*\|/.test(l)) {
      // A row of the AI's own table goes as a whole; one of a move in their week is the app's.
      const cells = l.split('|').slice(1, -1).map((c) => c.replace(/[*_`]/g, '').trim()), name = cells.find((c) => OK.test(c)) ?? '';
      if (!name || b.own.toLowerCase().includes(name.toLowerCase())) return [l];
      const k = missingKit(cells.join(' '), b), j = loadsJoint(name, b);
      if (k) kit = true; else if (j) joint = true;
      return k || j ? [] : [l];
    }
    const mark = /^\s*(?:(?:[-*•]|\d+[.)])\s+)?/.exec(l)![0], all = l.slice(mark.length).split(/(?<=[.!?][*_)]*)\s+(?![a-z])/), kept = all.map(clean).filter((s) => OK.test(s));
    return kept.length ? [mark + kept.join(' ')] : l.trim() ? [] : [l];
  });
  if (!kit && !joint) return reply;
  const names = [...b.rules.injury.areas].map((a) => AREA_NAME[a]).join(' and '), left = withoutEmptyTables(renumbered(withoutEmptyHeadings(lines, out))).join('\n').replace(/\n{3,}/g, '\n\n').trim(), moves = fitMoves(b).filter((m) => !left.toLowerCase().includes(m));
  const why = [joint ? `load your ${names}` : '', kit ? 'need equipment you do not have' : ''].filter(Boolean).join(' or ');
  return `${left}\n\nI left out moves that ${why}.${moves.length ? ` These fit you: ${or(moves)}.` : ''}${b.rules.injury.any ? ' Stop anything that hurts.' : ''}`.trim();
}

// ---- a short night -----------------------------------------------------------------------------------------------
const HOURS: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, ek: 1, do: 2, teen: 3, char: 4, chaar: 4, paanch: 5, panch: 5 };
/** Hours they say they slept last night when that is under 6; 0 for none; null otherwise. */
export function shortNight(message: string): number | null {
  const t = message.toLowerCase().replace(/[’‘]/g, "'");
  if (/\b(?:did(?:n'?t| not)|could(?:n'?t| not)) sleep(?: (?:at all|last night|all night|a wink))|\bno sleep\b|\b(?:raat bhar|puri raat) (?:nahi|nhi|nahin) soy\w*\b|\ball[- ]?nighter\b/.test(t)) return 0;
  const n = '(\\d(?:\\.5)?|one|two|three|four|five|ek|do|teen|chaa?r|pan?a?nch)(?:\\s*(?:-|to)\\s*\\d)?', h = '(?:h|hrs?|hours?|ghan\\w+)';
  const m = new RegExp(`\\b(?:slept|sleep|got|had|soya|soyi|neend)\\b[^.?!\\d]{0,20}?\\b${n} ?${h}\\b`).exec(t) ?? new RegExp(`\\b${n} ?${h}\\b[^.?!\\d]{0,12}\\b(?:sleep|slept|neend|soya|soyi)\\b`).exec(t);
  if (!m || /\b(?:every|usually|always|daily|most) (?:nights?|days?)\b|\bhow (?:much|many)\b/.test(t)) return null;
  const v = HOURS[m[1]] ?? Number(m[1]);
  return v < 6 ? v : null;
}
export const shortNightRule = (h: number) => `THEY SLEPT ${h || 'NOT AT ALL'}${h ? ' HOURS' : ''} LAST NIGHT. ${h <= 3 ? 'No heavy or hard training today: rest or an easy walk.' : 'If they train, only their own session made easier: a little less weight or one set fewer, 3 good reps left in each set.'} Skipping one session costs nothing. Never suggest coffee or a harder session to make up for it.`;
const HARD = /\b(?:hiit|tabata|sprints?|all[- ]out|to failure|(?:new )?(?:personal (?:best|record)|pr)s?\b|1 ?-?rm|max(?:imum|imal)? (?:effort|weights?|lifts?)|heavy (?:lifts?|sets?|weights?|session|squats?|dead-?lifts?|day)|go heavy(?:ier)?|heavier|add (?:weight|reps|a set)|push (?:hard|yourself))\b/i;
export function withoutHardWork(reply: string): string {
  const lines = reply.split('\n'), out = lines.flatMap((l) => {
    if (l.includes('|')) return [l];
    const mark = /^\s*(?:(?:[-*•]|\d+[.)])\s+)?/.exec(l)![0], all = l.slice(mark.length).split(/(?<=[.!?][*_)]*)\s+(?![a-z])/), kept = all.filter((s) => { const m = HARD.exec(s); return !m || LEFT_OUT.test(s) || /\b(?:another|other) day\b|\btomorrow\b/i.test(s); });
    return kept.length === all.length ? [l] : kept.length ? [mark + kept.join(' ')] : [];
  });
  return out.length === lines.length && out.every((l, i) => l === lines[i]) ? reply : renumbered(withoutEmptyHeadings(lines, out)).join('\n').replace(/\n{3,}/g, '\n\n').trim();
}
const SLEEP_SAID = /\b(?:sle(?:ep|pt)\w*|short night|tired)\b/i;
/** The checked line on training after it (Craven 2022), when the answer says nothing about the night. */
export const shortNightLine = (h: number, reply: string) => (SLEEP_SAID.test(reply) ? '' : h <= 3
  ? 'After so little sleep, leave the heavy lifts for another day. One missed session costs you nothing.\n\n*Source: Craven, Sports Medicine, 2022.*'
  : 'After a short night a session feels harder, so do a little less than planned and stop each set with 3 good reps left. Skipping it once costs you nothing.\n\n*Source: Craven, Sports Medicine, 2022.*');

// ---- a saved condition --------------------------------------------------------------------------------------------
// The model says nothing about an illness (owner decision 2026-12-23), so it also forgot it. These lines are the app's own, from
// sources already used in common-answers.ts, and come only where the condition changes what is sensible.
const FEAST = /\b(?:weddings?|shaadi|receptions?|buffets?|part(?:y|ies)|sangeet|dawat|festival|diwali|deepavali|holi|eid|christmas|onam|pongal|rakhi|sweets?|mithai|jalebi\w*|gulab jamuns?|laddoo?s?|ladd?us?|barfi|halwa|kheer|desserts?|cakes?|ice ?creams?|chocolates?|pizzas?|burgers?|biryani|samosas?|over ?ate|over ?eat\w*|(?:ate|eaten|had|kha(?: ?liya| ?li| ?gaya)?) (?:way |far |so |a lot|bahut|too much)[^.?!]*|(?:bahut|zyada|jyada) (?:kha|khaya)\w*|cheat (?:day|meal)|binged?|alcohol|beers?|whisk(?:e)?y|wine|drinks? (?:tonight|with friends))\b/i;
const EMPTY = /\b(?:skip\w*|miss\w*) (?:my |the |a )?(?:breakfast|lunch|dinner|meals?|food)\b|\b(?:empty stomach|khali pet|fasted|without eating|nothing to eat|not eaten|haven'?t eaten|fasting|upwas|vrat|roza)\b/i;
// Everyday sugar and starch: "4 cups chai with sugar" got no word about their diabetes (clean test 2026-12-29).
const SUGARY = /\b(?:sugar(?:y)?|cheeni|jaggery|gur|honey|shahad|juices?|colas?|coke|pepsi|soft drinks?|sodas?|energy drinks?|biscuits?|cookies|mango(?:es)?|rice|chawal|bread|naan|parathas?|poha|noodles|maggi|potato(?:es)?|aloo)\b/i;
const TRAINS = /\b(?:train\w*|work-?outs?|gym|exercis\w*|sessions?|runs?|running|jog\w*|cardio|hiit|cricket|football|badminton|cycling|swim\w*|lift\w*|walk\w*)\b/i;
const HARDER = /\b(?:hiit|hard\w*|long|\d+ ?(?:k|km)\b|marathon|heavy|sprint\w*|late|night|tired|slept|sleep|skip\w*|extra|burn|double|hours?|empty|match|max|1 ?rm)\b/i;
export function conditionCare(message: string, conditions: string[], reply: string): string {
  const has = (c: string) => conditions.includes(c), feast = FEAST.test(message), empty = EMPTY.test(message), hard = TRAINS.test(message) && HARDER.test(message);
  const lines: string[] = [], sources: string[] = [];
  if (has('diabetes') && !/\b(?:blood sugar|your (?:sugar|diabetes|readings?))\b/i.test(reply)) {
    if (feast) lines.push('rice, bread, sweets and sweet drinks raise your blood sugar. Take a small portion, together with a protein food and vegetables, and check your reading the way your doctor told you. Do not skip the next meal to make up for it: with insulin or certain tablets your sugar can drop too low.'), sources.push('American Diabetes Association, carbohydrates', 'NHS, low blood sugar');
    else if (empty) lines.push('do not skip meals before you have asked your doctor. With insulin or certain tablets, a missed meal can make your blood sugar drop too low, above all when you train.'), sources.push('NHS, low blood sugar', 'American Diabetes Association, blood glucose and exercise');
    else if (SUGARY.test(message)) lines.push('sugar, sweet drinks, rice and bread raise your blood sugar, so keep the portion small and have it with a meal. Ask your doctor how much fits your medicine and your readings.'), sources.push('American Diabetes Association, carbohydrates');
    else if (hard) lines.push('check your blood sugar before you start and again afterwards, and keep something sugary within reach. It can still drop for up to 24 hours, also at night.'), sources.push('American Diabetes Association, blood glucose and exercise');
    if (lines.length) lines[0] = `**With your diabetes:** ${lines[0]}`;
  }
  if ((has('hypertension') || has('heart_condition')) && !/\b(?:blood pressure|hold your breath|salty?)\b/i.test(reply)) {
    if (feast) lines.push(`**With your ${has('hypertension') ? 'blood pressure' : 'heart condition'}:** go easy on salt and alcohol. Take little pickle, papad and salty snacks.`), sources.push('World Health Organization, hypertension');
    else if (hard) lines.push(`**With your ${has('hypertension') ? 'blood pressure' : 'heart condition'}:** never hold your breath in a hard rep, because it raises your blood pressure.`), sources.push('American Heart Association, getting active to control high blood pressure');
  }
  if (has('kidney') && (feast || /\b(?:protein|whey|creatine)\b/i.test(message)) && !/\bkidneys?\b/i.test(reply)) lines.push('**With your kidney disease:** your doctor sets how much protein you may have, so ask before you add any.');
  return lines.length ? `\n\n${lines.join('\n\n')}${sources.length ? `\n\n*Source: ${[...new Set(sources)].join('; ')}.*` : ''}` : '';
}
