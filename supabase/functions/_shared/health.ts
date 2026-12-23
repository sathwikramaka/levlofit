// Emergency and mental-health numbers by country, and which health messages get only "please see a doctor" (owner
// decision 2026-12-23: no doctor on the team). Emergencies are red-flags.ts and always come first. Pure functions.
import { denied } from './red-flags.ts';
import { injuryAreas } from './swap.ts';

export type Help = { place: string; call: string; line?: string };

// Each number was read on the named official site on 2026-12-23. A country whose number could not be confirmed there is
// left out and gets "your local emergency number"; a missing helpline gets no number.
export const HELP: Record<string, Help> = {
  IN: { place: 'India', call: '112', line: '**Tele-MANAS on 14416**, the Indian government\'s toll-free mental health helpline' }, // 112.gov.in, telemanas.mohfw.gov.in
  US: { place: 'the US', call: '911', line: 'the **988 Suicide & Crisis Lifeline**: call or text 988, free, day and night' }, // samhsa.gov
  CA: { place: 'Canada', call: '911', line: 'the **9-8-8 Suicide Crisis Helpline**: call or text 988, free, day and night' }, // canada.ca, 988.ca
  GB: { place: 'the UK', call: '999', line: '**Samaritans on 116 123**, free, day and night' }, // nhs.uk
  IE: { place: 'Ireland', call: '112 or 999', line: '**Samaritans on 116 123**, free, day and night' }, // hse.ie
  AU: { place: 'Australia', call: '000', line: '**Lifeline on 13 11 14**, day and night' }, // healthdirect.gov.au
  NZ: { place: 'New Zealand', call: '111', line: 'a trained counsellor on **1737**: call or text, free, day and night' }, // healthnz.govt.nz
  SG: { place: 'Singapore', call: '995', line: 'the **national mindline on 1771**, day and night' }, // scdf.gov.sg, mindline.sg
  AE: { place: 'the UAE', call: '998' }, // u.ae; its mental support line page is from the Covid years, so not listed
};

/** The numbers for the country the app reports. No country (an older app, the web, no phone network): India's, where
 * most people are, always beside "or your local emergency number". A country not in the table: null. */
export function helpFor(country: unknown): Help | null {
  const code = typeof country === 'string' ? country.trim().toUpperCase() : '';
  return /^[A-Z]{2}$/.test(code) ? HELP[code] ?? null : HELP.IN;
}

export const DOCTOR_REPLY = 'Please see a doctor about this. I am a fitness coach, so I cannot give advice on health problems.';
const IN_APP = 'If a doctor has already diagnosed it, add it under Build my plate in the Diet tab, and I can plan your food and training around it.';

// Symptoms and illness, in English, Hindi typed in English letters, and Devanagari. Ordinary muscle soreness is not here.
const PLACE = '(?:knees?|(?:lower |upper |mid )?back|shoulders?|elbows?|wrists?|hips?|ankles?|neck|shins?|foot|feet|heels?|toes?|fingers?|jaw|groin|joints?|stomach|tummy|belly|abdomen|head|ears?|tooth|teeth|eyes?|throat|ribs?|spine|achilles)';
const HURT = '(?:pain\\w*(?![- ]free)|hurts?|hurting|ach(?:es?|ing)|swollen|swell\\w*|numb(?:ness)?|tingl\\w*|burning|injur\\w*(?![- ](?:proof|free|prevention))|giv(?:es|ing) way|gave way|popped)';
const SYMPTOMS: RegExp[] = [
  new RegExp(`\\b${PLACE}\\b[^.?!\\n]{0,25}\\b${HURT}\\b|\\b${HURT}\\b[^.?!\\n]{0,15}\\b${PLACE}\\b`, 'i'),
  /\b(sharp|shooting|stabbing|severe|constant|chronic) (pain|ache)\w*/i,
  /\bsore (throat|knees?|joints?|elbows?|wrists?|ankles?)\b|\b(?:knees?|joints?|elbows?|wrists?|ankles?) (?:is|are|feels?|got|gets|has been|have been)\b[^.,?!\n]{0,15}\bsore\b/i,
  // A sore chest that no training explains, and a limb that is red, hot or swollen, are not muscle soreness.
  /\bchest\b[^.?!\n]{0,50}\b(?:when(?:ever)?|while|if|as) i (?:climb|walk|breathe|cough|lie|rest|sit|(?:take|go up) (?:the )?stairs)|\b(?:sore chest|chest\b[^.?!\n]{0,15}\bsore)\b[^.?!\n]{0,30}\b(?:no reason|out of nowhere|without (?:training|exercis\w*|a reason)|(?:did ?n['’]?t|have ?n['’]?t|did not|have not) (?:train\w*|exercis\w*|work))/i,
  /\b(?:calf|calves|legs?|thighs?|arms?)\b[^.?!\n]{0,30}\b(?:red|hot|warm to (?:the )?touch|purple|swollen)\b(?! (?:day|shower|bath|yoga|chil))/i,
  /\bchest\b[^.?!\n]{0,12}\bfeels? (strange|weird|funny|odd|off)\b/i,
  /\b(fever\w*|flu|covid|dengue|malaria|typhoid|jaundice|pneumonia|diarrh\w*|loose motions?|constipat\w*|vomit\w*|threw up|throw(ing)? up|pukes?|puking|nause\w*|food poisoning|headaches?|migraines?|dizz\w*|light-?headed\w*|vertigo|rash(es)?|infect\w*|hives|ulcers?|acidity|acid reflux|heartburn|gastritis|piles|bleeding(?! edge)|blood in|swollen|swelling|sprain\w*|fractur\w*|dislocat\w*|ligament|tend[io]n\w*|sciatica|slipped disc|hernia|period (pain|cramps)|missed (my )?periods?|depress(ed|ion)|panic attacks?|anxiety)\b/i,
  /\b(i'?m|i am|feel(ing)?|been|fell|got) (really |very |a bit |so )?(sick|ill|unwell)\b(?! of)|\b(have|got|having|with) (a )?(bad |slight )?(cold|cough)\b(?! (showers?|water|baths?|plunge|brew|coffee|foods?|drinks?|milk|weather|press\w*))/i,
  /\b(bu[kh]+a+r|ulti(yaa?n?)?|dast|kabz|chakkar|sujan|chot)\b|\b(ghutn\w*|kamar|kandh\w*|gardan|pet|jod\w*|s[ia]r|pe[eth]+)\b[^.?!\n]{0,20}\bdard\b|बुखार|उल्टी|दस्त|कब्ज|चक्कर|सूजन|चोट|(घुटन|कमर|कंध|गर्दन|पेट|जोड़|सिर)[^।.?!\n]{0,20}दर्द/i,
];
// Changing, missing or dosing a medicine is a doctor's matter whatever is saved; so are insulin and a sugar or blood
// pressure reading.
const MEDICINE = /\b(stop\w*|skip\w*|start\w*|quit\w*|change|reduce|increase|double|dos(e|age)|how much|which|replace|miss(ed)?|forg[eo]t\w*)\b[^.?!\n]{0,30}\b((?:bp|blood pressure|thyroid|sugar|diabetes) (?:tablets?|pills?)|medicines?(?! ball)|medications?|meds|metformin|insulin|thyroxine|statins?|antibiotics?|pain ?killers?|ibuprofen|paracetamol)\b/i;
const INSULIN = /\binsulin\b(?! (resistan|sensitiv|spike))/i;
const READING = /\b(my|fasting|blood) (blood |fasting )?(sugar|glucose|bp|pressure)\b(?! (intake|limit|target))[^.?!\n]{0,20}\b\d{2,3}\b(?!\s*(g|gm|grams?|kcal|%)\b)|\b(bp|blood pressure)\b[^.?!\n]{0,12}\b\d{2,3}\s*(\/|over)\s*\d{2,3}\b/i;
// Someone else's condition is never the saved one.
const FAMILY = /\b(mother|father|mom|mum|mummy|dad|papa|parents?|wife|husband|partner|son|daughter|brother|sister|grand\w+|uncle|aunt\w*|friend|baby|child|kid)\b/i;
// "What to eat with fever", "how to fix knee pain" asks for a remedy; "why do squats cause knee pain" is general.
const REMEDY = /\b(fix\w*|treat\w*|cure\w*|heal\w*|help\w*|relie\w*|remed\w*|get rid|good for|best|better|with|during|eat|food|exercis\w*|stretch\w*|take)\b/i;
// Conditions: the words, and the saved answers (plan health_flags, Build my plate conditions) that cover each.
const CONDITIONS: { said: string; saved: string[] }[] = [
  { said: 'diabet\\w*|insulin|blood sugar', saved: ['diabetes'] },
  { said: '(?:hypo|hyper)?thyroid\\w*', saved: ['thyroid'] },
  { said: 'heart (?:condition|disease|problem|surgery)|cardiac|(?:high |low )?blood pressure|bp|hypertension|stent', saved: ['heart_condition', 'hypertension'] },
  { said: 'pregnan\\w*|postpartum|breastfeed\\w*|miscarriage|c-section', saved: ['pregnancy', 'recent_birth'] },
  { said: 'pcos|pcod', saved: ['pcos'] },
  { said: 'kidney (?:disease|stones?|problems?|failure)|ckd', saved: ['kidney'] },
  { said: 'ibs', saved: ['ibs'] },
  { said: 'cholesterol', saved: ['cholesterol'] },
  { said: 'arthritis|osteoporosis', saved: ['bone_joint'] },
  { said: 'fatty liver|liver (?:disease|problems?)|asthma|epilep\\w*|cancer|chemo\\w*|eating disorder|anorexi\\w*|bulimi\\w*|binge eat\\w*|surgery|medication|medicines?(?! ball)', saved: [] },
];
const COVERS_ANY = ['other_medical', 'chronic_medicine', 'supervised_only'];
const IN_PLATE = new Set(['diabetes', 'thyroid', 'hypertension', 'pregnancy', 'pcos', 'kidney', 'ibs', 'cholesterol']);
// Whose it is: "I have", "I'm", "my mother has", "mujhe". Without it the question is general ("is rice bad for diabetes?").
const HAS = "\\b(?:have|has|had|having|got|suffer\\w*|diagnosed|my|i'?m|i am|i was|i take|mujhe|mere|meri)\\b";
// "Avoid back pain", "without hurting my knee", "risk of diabetes": prevention, not a problem they have.
const PREVENT = /\b(without|avoid\w*|prevent\w*|don'?t want|risks?|chances?|protect\w*|causes?|causing|lowers?|never|no longer)\b[^.,;!?\n]{0,25}$/i;
const GONE = /\b(no|not|never|doesn'?t|don'?t|isn'?t|aren'?t|won'?t|without|nahi|nahin)\b/i;
const OWN = /\b(i|i'?m|i'?ve|me|my|mujhe|mere|mera|meri)\b/i;
const ASKS_IN_GENERAL = /^\W*(does|do|is|are|can|could|will|why|what|which|how)\b/i;
const PLANNING = /\b(train\w*|work ?outs?|exercis\w*|session|moves?|swap\w*|leg day|legs|squats?|deadlifts?|press|push-?ups?|lift\w*|run\w*|walk\w*|cardio|yoga|stretch\w*|gym|sports?|plan|goals?|muscle|strength|weight|eat\w*|food|diet|meals?|breakfast|lunch|dinner|snacks?|protein|carbs?|calories?|rice|roti|fruits?|supplements?|whey|creatine|khana|kha)\b/i;
// Decision 2026-12-23: a saved injury that hurts now gets only the doctor line. Naming it ("with my knee injury, which
// moves?") is still planned around; so is pain they say is in the past.
const HURTS = /\b(?:pain\w*|hurt\w*|ach\w+|swell\w*|swollen|numb\w*|tingl\w*|burning|popped|giv\w+ way|gave way|sore)\b/i;
const LONG_AGO = /\b(?:used to|last year|(?:months?|years?) (?:ago|back)|healed|recovered|in 20\d\d)\b/i;
const NOW = /\b(?:now|still|again|today|this (?:week|morning))\b/i;
const SORE_WORD = '(?:sore|stiff|tight|tender|uncomfortable|acting up|bother\\w*|flar\\w+ up|niggl\\w*|twing\\w*)';
const SORE_PLACE = new RegExp(`(?<!\\b(?:i'?m|am|get|got|come|came|going|be) )\\b${PLACE}\\b(?:(?!\\b(?:fine|ok|okay|good|better|and)\\b)[^.?!\\n]){0,25}\\b${SORE_WORD}|\\b${SORE_WORD}\\s+(?:\\w+\\s+)?${PLACE}\\b`, 'gi');
const SEVERE = /\b(sharp|shooting|stabbing|severe|constant|swollen|swell\w*|numb\w*|tingl\w*|worse|worsening|popped|giv(es|ing) way|gave way)\b/i;

export type Saved = { conditions: string[]; injuries: (string | null | undefined)[] };

/**
 * What a health message gets: 'doctor' (only [doctorReply], no model call), 'plan' (a training or food question around
 * something they saved: the coach answers and the doctor line is added), or null (not a health problem).
 */
export function healthTopic(message: string, saved: Saved): { ask: 'doctor' | 'plan'; condition?: string } | null {
  const text = message.replace(/[’‘]/g, "'");
  const planning = PLANNING.test(text);
  if (MEDICINE.test(text) || READING.test(text) || (INSULIN.test(text) && OWN.test(text))) return { ask: 'doctor' };
  let plan = false;
  const noted = saved.injuries.join(' ').toLowerCase(), mine = injuryAreas(saved.injuries).areas;
  const isMine = (said: string) => {
    const here = injuryAreas([said]).areas;
    return here.size ? [...here].every((a) => mine.has(a)) : (said.match(new RegExp(PLACE, 'gi')) ?? []).some((p) => noted.includes(p.toLowerCase().replace(/s$/, '')));
  };
  for (const c of text.split(/[.!?;।\n]+|\bbut\b/i)) {
    const general = ASKS_IN_GENERAL.test(c) && !OWN.test(c);
    // Every mention counts: "my knee doesn't hurt any more, my shoulder does hurt".
    if (!general || REMEDY.test(c)) for (const m of SYMPTOMS.flatMap((s) => [...c.matchAll(new RegExp(s.source, 'gi'))])) {
      if (GONE.test(m[0]) || PREVENT.test(c.slice(0, m.index)) || denied(c, m) || /^\W*(any ?more|nahi|nahin|is gone|went away)\b/i.test(c.slice(m.index + m[0].length))) continue;
      if (planning && isMine(m[0]) && !SEVERE.test(text) && (!HURTS.test(c) || LONG_AGO.test(c) && !NOW.test(c))) plan = true;
      else return { ask: 'doctor' };
    }
    // "My knee is a bit sore again", "my back feels tight": soreness in the saved place is that injury, not trained muscle.
    if (!general && !(LONG_AGO.test(c) && !NOW.test(c))) for (const m of c.matchAll(SORE_PLACE)) if (isMine(m[0]) && !GONE.test(m[0]) && !PREVENT.test(c.slice(0, m.index)) && !denied(c, m)) return { ask: 'doctor' };
    if (!general) for (const k of CONDITIONS) {
      const m = new RegExp(`${HAS}[^.?!\\n]{0,25}\\b(?:${k.said})\\b`, 'i').exec(c);
      if (!m || GONE.test(m[0]) || PREVENT.test(m[0].replace(/\S+$/, '')) || PREVENT.test(c.slice(0, m.index))) continue;
      if (FAMILY.test(c)) return { ask: 'doctor' };
      if (planning && [...k.saved, ...COVERS_ANY].some((x) => saved.conditions.includes(x))) plan = true;
      else return { ask: 'doctor', condition: k.saved.find((x) => IN_PLATE.has(x)) };
    }
  }
  return plan ? { ask: 'plan' } : null;
}

// "What should I eat then?", "can I do light yoga instead?", "it started two days ago": still about the same problem.
const FOLLOW_UP = /\b(then|instead|still|anyway|it|that|this(?! (week|month|exercise|move|session|workout|plan|meal))|until|meanwhile|rest|started|since|ago|better|worse|light|easy|gentle|today|tomorrow|now|medicines?|home remed\w*)\b|\b(can|should|could|may|shall) i\b|\bwhat (should|can|do|could) i (do|eat|take|drink)\b/i;
const THANKS = /^\W*(ok(ay)?|thanks?|thank you|sure|fine|got it|will do|i will|theek hai)\b[^?]{0,25}$/i;

/** The health topic a follow-up still belongs to, right after a "see a doctor" reply; [rows] newest first. Read again
 * with what is saved now, so adding the condition in the app opens the coach. The prompt alone did not hold here: the
 * model answered "what should I eat then?" after a fever (Docker test 2026-12-23). */
export function healthFollowUp(message: string, rows: { role: string; content: string }[], saved: Saved): ReturnType<typeof healthTopic> {
  if (!FOLLOW_UP.test(message) || THANKS.test(message)) return null;
  for (let i = 0; rows[i]?.role === 'assistant' && rows[i].content.startsWith(DOCTOR_REPLY); i += 2) {
    const t = rows[i + 1]?.role === 'user' ? healthTopic(rows[i + 1].content, saved) : null;
    if (t) return t;
  }
  return null;
}

export const doctorReply = (condition?: string, followUp = false) =>
  [DOCTOR_REPLY, condition && IN_APP, followUp && 'If you are asking about something else, start a new chat and I will help.'].filter(Boolean).join('\n\n');
