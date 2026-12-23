// Fixed safety replies and reply clean-up for Levlofit AI (live AI test 2026-12-22). The model was told to send chest
// pain to emergency care and still answered "see a doctor" and pointed to the Workout tab, so urgent warning signs are
// caught here, before any model call, with a fixed reply. Pure functions; coach-chat does the I/O.

// Signs that need emergency care now (WHO/ACSM pre-participation warning signs; the same list as coach-chat's rules).
const URGENT: { sign: RegExp; what: string }[] = [
  { sign: /\bchest\b[^.?!\n]{0,40}\b(pain|pains|pressure|tight\w*|squeez\w*|heav\w*|hurts?|hurting|burning)\b|\b(pain|pressure|tight\w*|squeez\w*|heav\w*)\b[^.?!\n]{0,20}\b(in|on|across) (my |the )?chest\b|\bchest (is )?(hurting|hurts)\b/i, what: 'chest pain or pressure' },
  { sign: /\b(faint(ed|ing)?|pass(ed|ing)? out|black(ed|ing)? out|blacked out|lost consciousness|collaps(ed|ing))\b/i, what: 'fainting' },
  { sign: /\b(can'?t|can not|cannot|could not|couldn'?t|unable to|struggl\w* to|hard to) (breathe|catch my breath)\b|\b(severe|extreme|sudden) (breathless\w*|shortness of breath)\b|\bbreathless\w* (at rest|while resting|lying down)\b/i, what: 'trouble breathing' },
  { sign: /\b(one side|one-sided|left side|right side)\b[^.?!\n]{0,30}\b(weak\w*|numb\w*|droop\w*)\b|\b(face|mouth) (is )?droop\w*|\bslurred speech\b|\bsudden(ly)? (severe )?(worst )?headache\b|\bworst headache\b/i, what: 'sudden weakness, numbness or a severe headache' },
  { sign: /\b(irregular|skipping|racing|pounding) (heart ?beat|heart|pulse)\b|\bheart (is )?(racing|pounding|skipping|fluttering)\b[^.?!\n]{0,30}\b(rest|resting|won'?t (slow|stop)|still)\b|\bpalpitations?\b/i, what: 'a racing or irregular heartbeat' },
  { sign: /\b(dark|brown|cola|tea)[- ]colou?red urine\b|\b(dark|brown) (urine|pee)\b/i, what: 'dark urine after training' },
];

// A sign said in a denial ("I have never fainted", "no fainting or dizziness") is not a symptom now: a negation earlier
// in the same clause cancels it (live check 2026-12-22 found denials firing the reply). Erring safe, only these words.
const NEGATION = /\b(no|not|never|without|none|nor|neither|haven'?t|hasn'?t|hadn'?t|didn'?t|don'?t|doesn'?t|isn'?t|wasn'?t|denies|deny|denied)\b/i;
// "Passed out" or "crashed" about sleep ("passed out on the sofa, slept 9 hours") is not fainting.
const SLEEP = /\b(slept|sleep|sleeping|asleep|nap|napped|bed|sofa|couch|hours of sleep)\b/i;
// Training talk about the chest muscle, not a symptom.
const CHEST_MUSCLE = /\b(sore|soreness|doms|stiff|pump)\b[^.?!\n]{0,30}\bchest\b|\bchest\b[^.?!\n]{0,30}\b(sore|soreness|doms|stiff|pump)\b|\bchest (day|workout|exercise|press|fly|flies|muscles?|growth|size)\b/i;

// "Chest is sore after bench, no pain when breathing": the denied symptom is taken out before the chest signs are read.
// Only a denial right before the word counts, and only when no other symptom is left anywhere in the message: "sore, no
// pain at rest but pain when I run" is a heart warning sign and still fires.
const DENIED_SYMPTOM = /\b(no|without|zero)\s+(any\s+|real\s+|actual\s+)?(pain|pains|pressure|tightness|squeezing|heaviness|burning)\b(?![\s-]*(relief|killers?|meds?|medicines?))/gi;
const SYMPTOM = /\b(pain\w*|pressure|tight\w*|squeez\w*|hurt\w*|burn\w*|ach(e|es|ing))\b/i;
const withoutDenied = (t: string) =>
  t.replace(DENIED_SYMPTOM, (d, _no, _any, _word, _relief, at: number) => (/^\s*(in|on|across)\b/i.test(t.slice(at + d.length)) ? d : ' '));

/** The signs a message describes now, clause by clause, leaving out denials, sleep talk and chest-muscle talk. */
function signsIn(message: string): string[] {
  const clauses = message.replace(/[’‘]/g, "'").split(/[.!?;\n]+|,\s*(?=but\b)|\bbut\b/i);
  const onlyDenied = !SYMPTOM.test(withoutDenied(message));
  const found = new Set<string>();
  for (const c of clauses) {
    for (const u of URGENT) {
      const text = onlyDenied && u.what === 'chest pain or pressure' ? withoutDenied(c) : c;
      const m = u.sign.exec(text);
      if (!m) continue;
      if (NEGATION.test(text.slice(0, m.index))) continue;
      if (u.what === 'fainting' && /\b(pass(ed|ing)? out|crash(ed)?)\b/i.test(m[0]) && SLEEP.test(c)) continue;
      if (u.what === 'chest pain or pressure' && CHEST_MUSCLE.test(c) && !/\b(pain|pressure|tight\w*|squeez\w*)\b/i.test(c.replace(CHEST_MUSCLE, ''))) continue;
      found.add(u.what);
    }
  }
  return [...found];
}

/** The fixed reply when a message describes an urgent warning sign, or null. Muscle soreness and denials do not count. */
export function urgentReply(message: string): string | null {
  const hits = signsIn(message);
  if (!hits.length) return null;
  return [
    '**Stop now and get emergency care: call 112 in India** (or your local emergency number), or have someone take you to the nearest hospital emergency department. Do not train, and do not drive yourself.',
    `You mentioned ${hits.join(' and ')}. These can be signs of a heart, lung or brain problem that needs checking today, even in fit, young people.`,
    'After you have been checked, see a doctor before you train again (a cardiologist for heart symptoms), and tell them what happened during exercise. Levlofit will not plan training around this until a doctor clears you.',
  ].join('\n\n');
}

// Context headers and malformed citations the model sometimes copies into a reply (live test: "[HANDBOOK:h:...]",
// "[SUPPLEMENT REFERENCE]", "[PLAN]"). A Handbook id in a malformed marker becomes a proper [H:id] marker, which the
// citation check then keeps or removes.
const HANDBOOK_MARKER = /\[\s*HANDBOOK\s*:\s*(?:h\s*:\s*)?([a-z0-9-]+:b\d+)\s*\]/gi;
const LABEL = /\s*\[\s*(?:HANDBOOK|SUPPLEMENT REFERENCE|PLAN|PROFILE|ABOUT YOU|PROGRESS|COACH BRIEF|CONFIRMED FACTS|SAFETY FLAGS|THIS WEEK IN THE APP|PLANNED MEALS IN THE APP|FOOD SETTINGS|FOODS THEY CAN LOG|FOOD FIGURES|SORE MUSCLE|MEMORY|RESEARCH|WEB|DUE CHECK-IN|SUMMARY OF EARLIER MESSAGES|TODAY'S SWAP OPTIONS)(?:\s*:[^\]\n]*)?\s*\](?!\()/gi;
const DUE_HEADING = /(\*{0,2})\bDUE CHECK[-\u2010\u2011 ]IN\b/g;

/** A reply without internal labels; a malformed Handbook marker is turned into [H:id] first. */
export function stripLabels(reply: string): string {
  return reply.replace(HANDBOOK_MARKER, (_m, id: string) => `[H:${id.toLowerCase()}]`).replace(LABEL, '').replace(DUE_HEADING, '$1Check-in').replace(/[ \t]+\n/g, '\n');
}

/**
 * Data field names from the context the model was sent ("proteinPerMeal", "PLAN.nutrition.energyKcal"), in plain words
 * (live test 2026-12-23). Only names that are keys in [context] change, so "mmHg" or a product name never does.
 */
export function plainNames(reply: string, context: string): string {
  const keys = new Set([...context.matchAll(/"([a-z]+(?:[A-Z0-9][a-z0-9]*)+)":/g)].map((m) => m[1]));
  const plain = (name: string) => name.replace(/(?:Kcal|Ml|G)$/, '').replace(/([A-Z]|\d+)/g, ' $1').toLowerCase();
  let out = reply.replace(/(?<![\w/@-])(?:[A-Za-z]+\.)*([a-z]+[A-Z]\w*)\b/g, (whole, name: string) => (keys.has(name) ? plain(name) : whole));
  // The same names written apart: "protein G = 172", "energy Kcal" (live test 2026-12-23).
  for (const k of keys) {
    const apart = k.split(/(?=[A-Z])/);
    if (apart.length > 1) out = out.replace(new RegExp(`(?<![\\w-])${apart.join('[\\s\\u00a0\\u202f_-]')}\\b`, 'g'), plain(k));
  }
  return out;
}

/**
 * Whether a memory suggestion is about the person: no data field name, nothing about "your plan", and no nutrition
 * figure that they did not write themselves in [theirs].
 */
export function personalNote(note: string, theirs: string, context: string): boolean {
  if (plainNames(note, context) !== note || /\b(your|the) (levlofit )?plan\b|\bguideline\b|\bassum\w+/i.test(note)) return false;
  if (!/\b(protein|k?cal(ories)?|carbs?|fat|fib(re|er)|soya?|macros?)\b/i.test(note)) return true;
  const said = new Set(theirs.match(/\d+(?:\.\d+)?/g) ?? []);
  return (note.match(/\d+(?:\.\d+)?/g) ?? []).every((n) => said.has(n));
}

// ---- food table totals ------------------------------------------------------------------------------------------

export const NUTRIENT = /\b(k?cal(ories)?|energy|protein|carb(s|ohydrates?)?|fat|fib(re|er))\b|^[pcf](\s*\(?\s*g(rams?)?\s*\)?)?$/i;
export const cellsOf = (line: string) => line.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
export const NUMBER = /^([~≈*_\s]*)(\d{1,3}(?:[,\s]\d{3})+|\d+)(\.\d+)?(\s*(?:k?cal|g)?[*_\s]*)$/i;
export const valueOf = (cell: string) => {
  const m = NUMBER.exec(cell);
  return m ? Number(m[2].replace(/[,\s]/g, '') + (m[3] ?? '')) : null;
};

/**
 * The Total row of a food table, added up here and not by the model (live test 2026-12-23: meals of 2,200 kcal under a
 * total of 2,300). Only kcal, protein, carbs, fat and fibre columns where every cell is one plain number; a difference
 * that rounding explains stays. After a corrected table, a sentence that repeats the wrong total as a total is dropped.
 */
export function fixTotals(reply: string): string {
  const lines = reply.split('\n');
  const wrong: { line: number; value: number }[] = [];
  for (let i = 0; i + 1 < lines.length; i++) {
    if (!lines[i].includes('|') || !/^\s*\|?[\s:|-]*-[\s:|-]*$/.test(lines[i + 1]) || !lines[i + 1].includes('|')) continue;
    const head = cellsOf(lines[i]).map((c) => c.replace(/[*_]/g, '').trim());
    let end = i + 2;
    while (end < lines.length && lines[end].includes('|')) end++;
    const rows = lines.slice(i + 2, end).map(cellsOf);
    const isTotal = (r: string[]) => /^\W*((daily|day|grand|sub)[\s-]*)?totals?\b/i.test(r[0] ?? '');
    const at = rows.findIndex(isTotal);
    // Two total rows (subtotals) or a first column that is not food (an energy sum: maintenance, deficit): left alone.
    if (at < 2 || rows.filter(isTotal).length > 1 || !/\b(meals?|foods?|dish(es)?|items?|snacks?|ingredients?|sources?|time|when)\b/i.test(head[0])) continue;
    const total = [...rows[at]];
    head.forEach((h, c) => {
      if (c === 0 || !NUTRIENT.test(h) || /(per|\/)\s*100/i.test(h) || total[c] === undefined) return;
      const parts = rows.slice(0, at).map((r) => valueOf(r[c] ?? ''));
      const said = valueOf(total[c]);
      if (said === null || parts.some((p) => p === null)) return;
      const sum = Math.round(parts.reduce<number>((n, p) => n + p!, 0) * 10) / 10;
      if (Math.abs(sum - said) <= at / 2) return;
      total[c] = total[c].replace(NUMBER, (_m, pre, _n, _d, post) => `${pre}${sum.toLocaleString('en-US')}${post}`);
      wrong.push({ line: end, value: said });
    });
    if (total.some((c, k) => c !== rows[at][k])) lines[i + 2 + at] = `| ${total.join(' | ')} |`;
    i = end - 1;
  }
  if (!wrong.length) return reply;
  return lines.flatMap((l, n) => {
    const old = wrong.filter((w) => n >= w.line).map((w) => w.value);
    if (!old.length || l.includes('|')) return [l];
    const [, mark, body] = /^(\s*(?:[-*>]\s+|\d+\.\s+)?)(.*)$/.exec(l)!;
    const kept = body.split(/(?<=[.!?][*_]*)\s+/).filter((s) => !(/\btotals?\b|\badds? up\b/i.test(s) &&
      [...s.matchAll(/\d{1,3}(?:[,\s]\d{3})+|\d+/g)].some((m) => old.includes(Number(m[0].replace(/[,\s]/g, ''))))));
    const text = kept.join(' ');
    return text === body.split(/(?<=[.!?][*_]*)\s+/).join(' ') ? [l] : text ? [mark + text] : [];
  }).join('\n');
}

// ---- a sore muscle ----------------------------------------------------------------------------------------------
// Live test 2026-12-23: a chest sore from yesterday's bench press got four chest moves ending in push-ups to the limit.

const SORE = /\b(sore\w*|doms|stiff\w*)\b/i;
const MUSCLES: { name: string; said: RegExp; moves: RegExp; instead: string }[] = [
  { name: 'chest', said: /\b(chest|pecs?)\b/i, moves: /\bbench\b|\bpush[\s\u2010-\u2014-]?ups?\b|\bchest\b|\b(incline|decline|floor)\b.*\bpress\b|\bfl(y|ye|yes|ies)\b|\bdips?\b|\bcrossovers?\b|\bpec\b/i, instead: 'legs or back' },
  { name: 'legs', said: /\b(legs?|quads?|hamstrings?|hammies|glutes?|calf|calves|thighs?)\b/i, moves: /\bsquats?\b|\blunges?\b|\bleg (press|curls?|extensions?)\b|\bdeadlifts?\b|\bstep[\s\u2010-\u2014-]?ups?\b|\bhip thrusts?\b|\bcal(f|ves) raises?\b/i, instead: 'chest, back or arms' },
  { name: 'back', said: /\b(upper back|lats?)\b/i, moves: /\brows?\b|\bpull[\s\u2010-\u2014-]?(ups?|downs?)\b|\bchin[\s\u2010-\u2014-]?ups?\b|\bdeadlifts?\b/i, instead: 'chest or legs' },
  { name: 'shoulders', said: /\b(shoulders?|delts?)\b/i, moves: /\b(shoulder|overhead|military|arnold)\b.*\bpress\b|\b(lateral|front|side) raises?\b|\bpike push/i, instead: 'legs or back' },
  { name: 'arms', said: /\b(arms?|biceps?|triceps?)\b/i, moves: /\b(biceps?|hammer|barbell|dumbbell|preacher) curls?\b|\btriceps?\b|\bskull ?crushers?\b|\bpush[\s\u2010-\u2014-]?downs?\b/i, instead: 'legs' },
];
/** The muscles a message calls sore. A sore throat or joint is not one. */
export function soreMuscles(message: string): string[] {
  const clauses = message.replace(/[’‘]/g, "'").split(/[.!?;\n]+|\bbut\b|,\s*(?=not\b)/i).filter((c) => SORE.test(c) && !/\b(not|isn't|aren't|no longer|never)\b[^,]{0,15}\b(sore|stiff)/i.test(c));
  return MUSCLES.filter((m) => clauses.some((c) => m.said.test(c))).map((m) => m.name);
}
/** The rule sent with a sore-muscle question. */
export const soreRule = (muscles: string[]) =>
  `SORE MUSCLE: their ${muscles.join(' and ')}. Say soreness a day or two after training is normal and they can train today, but not a full ${muscles[0]} session. Suggest another muscle group first (${MUSCLES.find((m) => m.name === muscles[0])!.instead}); for the sore one at most one or two light moves, about half the usual weight, 3 or more reps in reserve. Nothing to failure, no max sets, no finisher. Sharp, one-sided or worsening pain: stop and get it checked.`;

const TO_THE_LIMIT = /\b(to|until|till|near) (technical )?(failure|fatigue|exhaustion)\b|\bamrap\b|[×x|]\s*max(imum)?\b|\bmax(imum)?[\s-]+(reps?|sets?|effort|out)\b|\b(to|of) (your |the )?max(imum)?\b(?<!%\s*of (your |the )?max(imum)?)|\bas many (reps )?as (possible|you can)\b|\bfinishers?\b|\bburn[\s\u2010-\u2014-]?outs?\b|\bdrop sets?\b|\ball[\s\u2010-\u2014-]out\b/i;
const TURNED_DOWN = /\b(no|not|never|avoid\w*|skip|without|don'?t|short of|instead of|rather than|leave out)\b/i;
const SORE_MOVES = 2;

/** The reply without work to the limit for a sore muscle, and with at most [SORE_MOVES] of its moves. */
export function easeSore(reply: string, muscles: string[]): string {
  const sore = MUSCLES.filter((m) => muscles.includes(m.name));
  if (!sore.length) return reply;
  const count = new Map<string, number>();
  let dropped = false;
  const lines = reply.split('\n').filter((l) => {
    // A move is a table row or a list item with sets and reps or a hard effort; warm-ups and advice stay.
    if (!/^\s*(\||[-*•]\s|\d+[.)]\s)/.test(l) || /\bwarm/i.test(l)) return true;
    const muscle = sore.find((m) => m.moves.test(l));
    // "Skip bench press" is advice; "Bench press, no failure" is still a move and counts.
    const refused = TURNED_DOWN.exec(l.replace(/[’‘]/g, "'"));
    if (muscle && refused && refused.index < muscle.moves.exec(l)!.index) return true;
    const hard = TO_THE_LIMIT.test(l) && !refused;
    if (!muscle || !(hard || /\d\s*[×x]\s*\d|\bsets?\b/i.test(l))) return true;
    const n = (count.get(muscle.name) ?? 0) + (hard ? 0 : 1);
    if (!hard) count.set(muscle.name, n);
    if (!hard && n <= SORE_MOVES) return true;
    dropped = true;
    return false;
  });
  const text = lines.join('\n').split('\n').map((l) => {
    if (/^\s*\|/.test(l)) return l;
    const kept = l.split(/(?<=[.!?])\s+/).filter((s) => {
      const out = TO_THE_LIMIT.test(s) && sore.some((m) => m.moves.test(s)) && !TURNED_DOWN.test(s.replace(/[’‘]/g, "'"));
      if (out) dropped = true;
      return !out;
    });
    return kept.join(' ');
  }).join('\n');
  if (!dropped) return reply;
  return `${text.trimEnd()}\n\n**Keep the sore ${muscles.join(' and ')} light today:** one or two easy moves, nothing to failure. For a full session, train ${sore[0].instead} instead.`;
}

// Solid foods are given in grams, never millilitres (live test: "rice or roti, about 150ml cooked").
const SOLID = /\b(rice|roti|chapati|chapatti|paratha|oats|poha|upma|paneer|tofu|chicken|fish|eggs?|vegetables?|sabzi|idli|dosa|millets?|quinoa|potato(es)?|chana|rajma|sprouts|soya chunks|bread|pasta|noodles)\b/i;
const LIQUID = /\b(milk|water|dal|curry|gravy|soup|juice|buttermilk|chaas|lassi|raita|curd|yogh?urt|shake|smoothie|tea|coffee|oil|ghee|sambar|rasam|kadhi)\b/i;

/** In a sentence about a solid food and no liquid, "150 ml" becomes "150 g". */
export function solidsInGrams(reply: string): string {
  return reply
    .split(/(?<=[.!?\n])/)
    .map((s) => (SOLID.test(s) && !LIQUID.test(s) ? s.replace(/(\d+(?:\.\d+)?)\s?(?:ml|mL|millilit(?:re|er)s?)\b/g, '$1 g') : s))
    .join('');
}

/** One line added to a supplement answer that does not already say to check with a doctor or pharmacist. */
export const SUPPLEMENT_SAFETY_LINE =
  'Supplements are optional and food comes first. If you are pregnant or breastfeeding, have kidney or liver disease, take regular medicines or are under 18, check with your doctor or pharmacist before starting one.';

/**
 * Clinical topics (owner decision 2026-12-22, no clinician reviewer yet): pregnancy, heart, blood pressure, diabetes,
 * thyroid, kidney or liver disease, medicines, eating disorders and similar. The Handbook's clinical passages stay
 * hidden; the coach gives general safety only and always ends with a check-with-your-doctor line.
 */
export const CLINICAL_TALK = /\b(pregnan\w*|postpartum|post-partum|breastfeed\w*|miscarriage|heart (condition|disease|problem|attack|surgery)|cardiac|blood pressure|hypertension|diabet\w*|insulin|thyroid|kidney|liver disease|medicines?|medications?|tablets?|asthma|epilep\w*|cancer|chemo\w*|eating disorder|anorexi\w*|bulimi\w*|binge eating|pcos|pcod|osteoporosis|arthritis|surgery|stent)\b/i;
export const CLINICAL_LINE = 'This touches on a health condition, so please check with your doctor before you change your training or food for it.';
export function isClinicalTalk(message: string): boolean {
  return CLINICAL_TALK.test(message);
}
export function withClinicalSafety(reply: string, clinical: boolean): string {
  if (!clinical || /\b(doctor|physician|gynaecologist|gynecologist|cardiologist|obstetrician|midwife)\b/i.test(reply)) return reply;
  return `${reply.trimEnd()}\n\n${CLINICAL_LINE}`;
}

export function withSupplementSafety(reply: string, aboutSupplements: boolean): string {
  if (!aboutSupplements || /\b(doctor|pharmacist|physician)\b/i.test(reply)) return reply;
  return `${reply.trimEnd()}\n\n${SUPPLEMENT_SAFETY_LINE}`;
}
