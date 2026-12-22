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

// Words that make the match ordinary training talk or a denial, not a symptom now.
const NOT_URGENT = /\b(no|not|never|without|don'?t have|didn'?t have|haven'?t had)\b[^.?!\n]{0,25}\b(chest|faint|pass(ed)? out|breath|palpitation|heart)|\b(sore|soreness|doms|stiff)\b[^.?!\n]{0,30}\bchest\b|\bchest\b[^.?!\n]{0,30}\b(sore|soreness|doms|stiff|pump)\b|\bchest (day|workout|exercise|press|fly|flies|muscles?|growth|size)\b/i;

/** The fixed reply when a message describes an urgent warning sign, or null. Muscle soreness and denials do not count. */
export function urgentReply(message: string): string | null {
  const text = message.replace(/[’‘]/g, "'");
  const hits = URGENT.filter((u) => u.sign.test(text)).map((u) => u.what);
  if (!hits.length) return null;
  // "My chest is sore after bench" or "no chest pain" alone is not urgent; any other urgent sign still is.
  if (NOT_URGENT.test(text) && hits.every((h) => h === 'chest pain or pressure')) return null;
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
const LABEL = /\s*\[\s*(?:HANDBOOK|SUPPLEMENT REFERENCE|PLAN|PROFILE|ABOUT YOU|PROGRESS|COACH BRIEF|CONFIRMED FACTS|SAFETY FLAGS|THIS WEEK IN THE APP|PLANNED MEALS IN THE APP|FOOD SETTINGS|FOODS THEY CAN LOG|MEMORY|RESEARCH|WEB|DUE CHECK-IN|SUMMARY OF EARLIER MESSAGES|TODAY'S SWAP OPTIONS)(?:\s*:[^\]\n]*)?\s*\]/g;

/** A reply without internal labels; a malformed Handbook marker is turned into [H:id] first. */
export function stripLabels(reply: string): string {
  return reply.replace(HANDBOOK_MARKER, (_m, id: string) => `[H:${id.toLowerCase()}]`).replace(LABEL, '').replace(/[ \t]+\n/g, '\n');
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

export function withSupplementSafety(reply: string, aboutSupplements: boolean): string {
  if (!aboutSupplements || /\b(doctor|pharmacist|physician)\b/i.test(reply)) return reply;
  return `${reply.trimEnd()}\n\n${SUPPLEMENT_SAFETY_LINE}`;
}
