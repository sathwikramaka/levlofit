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
const LABEL = /\s*\[\s*(?:HANDBOOK|SUPPLEMENT REFERENCE|PLAN|PROFILE|ABOUT YOU|PROGRESS|COACH BRIEF|CONFIRMED FACTS|SAFETY FLAGS|THIS WEEK IN THE APP|PLANNED MEALS IN THE APP|FOOD SETTINGS|FOODS THEY CAN LOG|MEMORY|RESEARCH|WEB|DUE CHECK-IN|SUMMARY OF EARLIER MESSAGES|TODAY'S SWAP OPTIONS)(?:\s*:[^\]\n]*)?\s*\](?!\()/gi;
const DUE_HEADING = /(\*{0,2})\bDUE CHECK[-\u2010\u2011 ]IN\b/g;

/** A reply without internal labels; a malformed Handbook marker is turned into [H:id] first. */
export function stripLabels(reply: string): string {
  return reply.replace(HANDBOOK_MARKER, (_m, id: string) => `[H:${id.toLowerCase()}]`).replace(LABEL, '').replace(DUE_HEADING, '$1Check-in').replace(/[ \t]+\n/g, '\n');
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
