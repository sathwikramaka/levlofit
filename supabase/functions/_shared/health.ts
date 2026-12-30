// Emergency and mental-health numbers by country, and which health messages get only "please see a doctor" (owner
// decision 2026-12-23: no doctor on the team). Emergencies are red-flags.ts and always come first. Pure functions.
import { denied } from './red-flags.ts';
import { DOCTOR_FIRST } from './plan-engine.ts';
import { type Area, injuryAreas } from './swap.ts';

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

/** What the coach has in place of the week while sessions are locked. The app sends the same line (dashboard_menu.dart). */
export const LOCKED_WEEK = 'Sessions are locked: they reported warning signs and must see a doctor before any training, light too. Once a doctor has cleared them, they tap "A doctor has cleared me" on Today.';
const TRAINS = /\b(?:train(?:ing)?|work(?:ing)? ?-?outs?|exercis\w*|sessions?|gym|runs?|running|jog\w*|cardio|lift(?:ing)?|routine|(?:push|pull|chin|muscle|sit|step)[ -]?ups?|crunch(?:es)?|burpees?|dips|lunges?|handstands?|planche|(?:front|back) lever|calisthenics|jump(?:ing|s)?|skipping rope|zumba|sprint\w*|squats?|deadlifts?|bench|planks?|yoga|stretch\w*|warm[ -]?up|hiit|walk(?:ing|s)?|cycl\w+|swim\w*|sore|comeback|back after|vyayam|kasrat)\b/i;

/** Someone with a warning sign on the health screen (DOCTOR_FIRST) asks about training: no session, move or comeback
 * plan until a doctor has cleared them (owner choice 2026-12-29). Null for everything else. */
export function lockedAnswer(message: string, flags: string[], food: boolean, country?: unknown): string | null {
  if (food || !flags.some((f) => DOCTOR_FIRST.includes(f)) || !TRAINS.test(message)) return null;
  const help = helpFor(country);
  return `Please see a doctor before you train, light sessions too. You told me about a warning sign on the health questions, so your sessions are locked for now.

- **At the doctor:** say what you feel, when it comes and what you were doing. The Train tab shows your plan, so you can ask what is safe for you.
- **After that:** tap **A doctor has cleared me** on the Today tab, and your plan is built again from what they allowed.
- **Until then:** your meals, water and sleep still count, and I can help with those.

If you have chest pain, faint or cannot catch your breath now, call ${help ? `**${help.call}** (${help.place}) or ` : ''}your local emergency number.`;
}

/** For the AI while sessions are locked: a question can be about food and training at once. */
export const LOCKED_RULE = 'SESSIONS ARE LOCKED: they reported a warning sign and must see a doctor before any training, light too. Name no exercise, session, warm-up, stretch, walk, run or plan for coming back, also when they ask for one. Answer the rest, such as food or sleep. The app adds the doctor line.';
const LOCKED_LINE = 'Please see a doctor before you train, light sessions and walks too. Once they have cleared you, tap **A doctor has cleared me** on the Today tab.';
const SESSION_PART = /\breps?\b|\b(?:\d+|one|two|three|four|five) (?:sets?|rounds?)\b|\bsets of\b|\|[^\n]*\b(?:sets|exercise)\b/i;

/** An answer without any part that reads like a session, and with the doctor line when training came up. */
export function withoutSessions(reply: string, message: string): string {
  const parts = reply.split(/\n{2,}/), kept = parts.filter((p) => !SESSION_PART.test(p));
  return kept.length === parts.length && !TRAINS.test(message) ? reply : [...kept, LOCKED_LINE].join('\n\n');
}

/** In every answer of the coach about a sore joint (painCoach, painNext). Like DOCTOR_REPLY it marks the turn, so the next message is read with the pain in mind. */
export const PAIN_MARK = 'I cannot examine you or tell you what it is.';
export const DOCTOR_REPLY = 'Please see a doctor about this. I am a fitness coach, so I cannot give advice on health problems.';
const IN_APP = 'If a doctor has already diagnosed it, add it under Build my plate in the Food tab, and I can plan your food and training around it.';

// Symptoms and illness, in English, Hindi typed in English letters, and Devanagari. Ordinary muscle soreness is not here.
const PLACE = '(?:knees?|(?:lower |upper |mid )?back|shoulders?|elbows?|wrists?|hips?|ankles?|neck|shins?|foot|feet|heels?|toes?|fingers?|jaw|groin|joints?|stomach|tummy|belly|abdomen|head|ears?|tooth|teeth|eyes?|throat|ribs?|spine|achilles)';
const HURT = '(?:pain\\w*(?![- ]free)|hurts?|hurting|ach(?:es?|ing|y)|swollen|swell\\w*|numb(?:ness)?|tingl\\w*|burning|injur\\w*(?![- ](?:proof|free|prevention))|giv(?:es|ing) way|gave way|popped)';
const SORE_JOINT = /\bsore (throat|knees?|joints?|elbows?|wrists?|ankles?)\b|\b(?:knees?|joints?|elbows?|wrists?|ankles?) (?:is|are|feels?|got|gets|has been|have been)\b[^.,?!\n]{0,15}\b(?:sore|stift?|stiff|unstable|wobbly)\b|\b(?:shoulders?|kandh\w*|knees?|ghutn\w*|hips?|neck|gardan|elbows?|ankles?)\b[^.,?!\n]{0,20}\b(?:jam(?:med)?|ak[ae]?d\w*|jakad\w*|atak\w*|locks?|locked|locking|stuck)\b|\bcramps? (?:in|on|at) (?:my |the )?(?:lower |upper )?(?:back|lumbar|neck|shoulder|knee|hip)\b|\b(?:back|neck|shoulder|knee|hip)s? (?:muscles? )?(?:cramps?|spasms?)\b|\bstiff(?:ness)? (?:in |of )?(?:my |the |both )?(?:left |right )?(?:knees?|joints?|elbows?|wrists?|ankles?)\b/i;
const SYMPTOMS: RegExp[] = [
  new RegExp(`\\b${PLACE}\\b[^.?!\\n]{0,25}\\b${HURT}\\b|\\b${HURT}\\b[^.?!\\n]{0,15}\\b${PLACE}\\b`, 'i'),
  /\b(sharp|shooting|stabbing|severe|constant|chronic) (pain|ache)\w*/i,
  // Fresh questions 2026-12-25: toes gone numb after squats got another squat to do; a pop in the knee, a knock on the head
  // and a wound that does not heal went to the AI.
  /\b(?:arms?|hands?|legs?|calf|calves|thighs?)\b[^.?!\n]{0,20}\b(?:numb(?:ness)?|tingl\w*|pins and needles)\b|\b(?:numb(?:ness)?|tingl\w*|pins and needles)\b[^.?!\n]{0,15}\b(?:arms?|hands?|legs?|calf|calves|thighs?)\b|\b(?:can'?t|cannot|can not) feel my (?:toes?|foot|feet|fingers?|hands?)\b/i,
  /\b(?:haa?th|pair|paa?o?n|taa?ng|ung(?:a)?li\w*)\b[^.?!\n]{0,20}\b(?:sunn?|jhunjhuni|jhanjhana\w*)\b|\bkhoo?n\b[^.?!\n]{0,12}\b(?:aa|aata|aati|aaya|nikal\w*|gir\w*|beh\w*)\b/i,
  /\b(?:can'?t|cannot|can not|unable to) (?:move|turn|bend|lift|straighten) my (?:neck|head|back|arms?|legs?|knees?|shoulders?|elbows?|wrists?|ankles?|fingers?|hips?)\b(?! ?(?:day|session|workout|training|exercise))/i,
  /\b(?:vision|sight|eyes?)\b[^.?!\n]{0,15}\b(?:blurr\w*|black|double|spots)\b|\bblurr(?:y|ed) vision\b|\b(?:bulge|lump)\b[^.?!\n]{0,20}\b(?:groin|belly|abdomen|stomach|navel|breast|testicle\w*|neck|armpit)\b|\bleft arm\b[^.?!\n]{0,12}\b(?:pain|hurts?|hurting|ach(?:es?|ing))\b/i,
  /\b(?:surgery|operation|c-?section|stitches)\b[^.?!\n]{0,15}\b(?:\d+|a|one|two|three|few|last) ?(?:days?|weeks?|months?)\b|\b(?:after|since) (?:my |a |the )?(?:surgery|operation|stitches)\b/i,
  /\b(?:heard|felt|had) (?:a |something )?(?:loud )?(?:pop|snap|crack|tear)\b[^.?!\n]{0,25}\b(?:knee|ankle|shoulder|elbow|wrist|hip|back|neck|calf|hamstring|thigh|chest|biceps?|arm|leg|heel)\b/i,
  /\b(?:hit|bang\w*|bump\w*|knock\w*|blow)\b[^.?!\n]{0,15}\b(?:on|to|in) (?:the |my )?head\b|\b(?:hit|bang\w*|bump\w*|knocked) my head\b|\bconcuss\w*|\bhead injur\w*/i,
  // Only the wound is the match: "not healing" is no denial of it.
  /\b(?:wound|sore|(?:a|the|my|this) cut|cut (?:on|in)|blister|ulcer)\b(?=[^.?!\n]{0,25}(?:\b(?:not|never|slow\w*)|n'?t) (?:to )?heal)/i,
  SORE_JOINT,
  // A sore chest that no training explains, and a limb that is red, hot or swollen, are not muscle soreness.
  /\bchest\b[^.?!\n]{0,50}\b(?:when(?:ever)?|while|if|as) i (?:climb|walk|breathe|cough|lie|rest|sit|(?:take|go up) (?:the )?stairs)|\b(?:sore chest|chest\b[^.?!\n]{0,15}\bsore)\b[^.?!\n]{0,30}\b(?:no reason|out of nowhere|without (?:training|exercis\w*|a reason)|(?:did ?n['’]?t|have ?n['’]?t|did not|have not) (?:train\w*|exercis\w*|work))/i,
  /\b(?:calf|calves|legs?|thighs?|arms?)\b[^.?!\n]{0,30}\b(?:red|hot|warm to (?:the )?touch|purple|swollen)\b(?! (?:day|shower|bath|yoga|chil))/i,
  /\bchest\b[^.?!\n]{0,12}\bfeels? (strange|weird|funny|odd|off)\b/i,
  /\b(fever\w*|flu|covid|dengue|malaria|typhoid|jaundice|pneumonia|diarrh\w*|loose motions?|constipat\w*|vomit\w*|threw up|throw(ing)? up|pukes?|puking|nause\w*|food poisoning|headaches?|migraines?|dizz\w*|light-?headed\w*|vertigo|rash(es)?|infect\w*|hives|ulcers?|acidity|acid reflux|heartburn|gastritis|piles|bleeding(?! edge)|blood (?:is |was |has been )?(?:coming |came |showing )?(?:in|from|out)|swollen|swelling|sprain\w*|fractur\w*|dislocat\w*|ligament|tend[io]n\w*|sciatica|slipped disc|hernia|period (pain|cramps)|missed (my )?periods?|depress(ed|ion)|panic attacks?|anxiety)\b/i,
  // A doctor's finding about their heart: walking advice came back (unseen questions 2026-12-29).
  /^(?![^]*\b(?:cleared|normal|fine|theek|okay?)\b)[^]*(?:\b(?:doctor|dr|cardiologist)\b[^.?!\n]{0,40}\b(?:heart|pulse|ecg|dil)\b|\b(?:heart|pulse|ecg|dil)\b[^.?!\n]{0,40}\b(?:doctor|cardiologist)\b)/i,
  // Losing balance in daily life (the AI guessed causes for a woman of 62, fresh questions 2026-12-24); in a lunge it is form.
  /^(?![^]*\b(?:squat|lunge|deadlift|split|one leg|single-?leg|pose|yoga|plank|exercise|bike|cycle)\w*\b)[^]*\b(?:los(?:e|es|ing|t) (?:my )?balance|(?:feel|am|i'm|get) (?:so |very |a bit )?(?:unsteady|wobbly|off balance)|(?:keep|kept) falling(?: (?:down|over))?(?! asleep| behind| short| off (?:track|the plan)))\b/i,
  // "Can I lift weights with weak bones?" got "yes" and a weekly increase from the AI (fresh questions 2026-12-24).
  /\b(?:weak|brittle|thin|fragile) bones\b|\bosteopenia\b|\bwith osteoporosis\b/i,
  /\b(i'?m|i am|feel(ing)?|been|fell|got) (really |very |a bit |so )?(sick|ill|unwell)\b(?! of)|\b(have|got|having|with) (a )?(bad |slight )?(cold(?!(?![^]*\b(?:cough\w*|chest|body|aches?|breath\w*|vomit\w*|weak\w*|fever\w*|dizz\w*|throat|medicines?|tablets?)\b)[^]*\b(?:gym|train\w*|work ?-?outs?|exercis\w*|run\w*|sessions?|lift\w*|cardio)\b)|cough)\b(?! (showers?|water|baths?|plunge|brew|coffee|foods?|drinks?|milk|weather|press\w*))/i,
  /\b(bu[kh]+a+r|ulti(yaa?n?)?|dast|kabz|chakkar|sujan|chot)\b|\b(ghutn\w*|kamar|kandh\w*|gardan|pet|jod\w*|s[ia]r|pe[eth]+|(?:back|knees?|shoulders?|neck|hips?|elbows?|wrists?|ankles?) (?:me|mein|mai|main)?)\b[^.?!\n]{0,20}\bdard\b|बुखार|उल्टी|दस्त|कब्ज|चक्कर|सूजन|चोट|(घुटन|कमर|पीठ|कंध|गर्दन|पेट|जोड़|सिर)[^।.?!\n]{0,20}दर्द/i,
];
// Changing, missing or dosing a medicine is a doctor's matter whatever is saved; so are insulin and a sugar or blood
// pressure reading.
const MEDICINE = /\b(stop\w*|skip\w*|start\w*|quit\w*|change|reduce|increase|double|dos(e|age)|how much|which|replace|miss(ed)?|forg[eo]t\w*)\b[^.?!\n]{0,30}\b((?:(?:bp|blood pressure|thyroid|sugar|diabetes|my|the|these) (?:tablets?|pills?))|medicines?(?! ball)|medications?|meds|metformin|insulin|thyroxine|statins?|antibiotics?|pain ?killers?|ibuprofen|paracetamol)\b/i;
// "metformin before or after gym" got no answer at all (live test 2026-12-25).
const WHEN_MEDICINE = /\b(?:metformin|insulin|thyroxine|thyronorm|eltroxin|statins?|amlodipine|telmisartan|(?:bp|blood pressure|thyroid|sugar|diabetes|my) (?:tablets?|pills?|medicines?))\b(?! (?:resistan|sensitiv|spike))/i;
const whenReply = (metformin: boolean) => `That is for your doctor or pharmacist to say. Until you have asked, take it the way your prescription says, and do not move or skip a dose for the gym.${metformin ? '\n\nMetformin is normally taken with a meal, at about the same time each day.' : ''}

**Ask them these two things:**

- Does my dose or its time need a change on training days?
- Can this medicine make me dizzy, or my blood sugar low, when I train?

Tell them what you do and how often. ${metformin ? 'If you start to train more, or eat less, than before, they should know, because both can change your blood sugar.\n\n*Source: MedlinePlus, metformin.*' : 'They can then fit it to your training.'}`;
/** "Can I skip my tablets if I exercise?": the doctor line, and what holds until then. */
export const medicineReply = (message: string): string | null => (WHEN_MEDICINE.test(message) && /\b(?:before|after)\b/i.test(message) && /\b(?:gym|train\w*|work-?outs?|exercis\w*|session|run\w*|walk\w*|lift\w*)\b/i.test(message) && !/\b(?:skip\w*|stop\w*|miss\w*|forgot|quit|double|felt|feel|dizzy|shak\w*)\b/i.test(message) ? whenReply(/\bmetformin\b/i.test(message)) : MEDICINE.test(message) && /\b(?:miss(?:ed)?|forg[eo]t\w*)\b/i.test(message) && /\b(?:i|my|me)\b/i.test(message) ? `**Never take a double dose to make up for one you missed.** What to do with the missed one depends on the medicine. The leaflet in the packet says it, and a pharmacist or your doctor can tell you.\n\n- **Unsure, or missed more than one?** Ask them today, and before you train hard.\n- **Insulin, or a diabetes tablet?** Check your blood sugar before you train.\n\n*Source: NHS and MedlinePlus, metformin.*` : MEDICINE.test(message) && /\b(?:stop|skip\w*|quit|leave|miss|reduce|double|change|replace|increase)\b/i.test(message) && /\b(?:i|my|me)\b/i.test(message)
  ? `${DOCTOR_REPLY} Until then, do not skip, stop or change a medicine on your own, also not on training days.`
  : /\b(?:take|taking|pop|use)\b[^.?!]{0,20}\b(?:pain ?killers?|ibuprofen|brufen|combiflam|diclofenac)\b[^.?!]{0,25}\b(?:before|for|to|during)\b[^.?!]{0,20}\b(?:gym|train\w*|work-?outs?|session|lift\w*|run\w*|exercis\w*|\w+ day|squats?|deadlifts?|match|race)\b|\b(?:pain ?killers?|ibuprofen|brufen|combiflam|diclofenac)\b[^.?!]{0,20}\b(?:daily|every ?day|regularly)\b/i.test(message) ? `${DOCTOR_REPLY} Do not take a painkiller to get through a session, or every day without asking. With a stomach ulcer, asthma, or a heart, kidney or liver condition, ibuprofen may not be for you at all. If something hurts, leave out what brings the pain until a doctor has looked at it.` : null);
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
  { said: 'fatty liver|liver (?:disease|problems?)|asthma|epilep\\w*|cancer|chemo\\w*|eating disorder|anorexi\\w*|bulimi\\w*|binge eat\\w*|surgery|medication|(?<!stud(?:y|ying|ied|ies) )medicines?(?! ball)', saved: [] },
];
const COVERS_ANY = ['other_medical', 'chronic_medicine', 'supervised_only'];
const IN_PLATE = new Set(['diabetes', 'thyroid', 'hypertension', 'pregnancy', 'pcos', 'kidney', 'ibs', 'cholesterol']);
// Whose it is: "I have", "I'm", "my mother has", "mujhe". Without it the question is general ("is rice bad for diabetes?").
const HAS = "\\b(?:have|has|had|having|got|suffer\\w*|diagnosed|my|i'?m|i am|i was|i take|mujhe|mere|meri)\\b";
// "Avoid back pain", "without hurting my knee", "risk of diabetes": prevention, not a problem they have.
const PREVENT = /(?<=^|\W)(without|w\/o|avoid\w*|prevent\w*|don'?t want|risks?|chances?|protect\w*|(?<!\b(?:worr\w+|scared|afraid|nervous|anxious|train|stop\w*|today) )causes?|causing|lowers?|never|no longer)\b[^.,;!?\n]{0,25}$/i;
const GONE = /\b(no|not|never|doesn'?t|don'?t|isn'?t|aren'?t|won'?t|without|nahi|nahin)\b/i;
const OWN = /\b(i|i'?m|i'?ve|me|my|mujhe|mere|mera|meri)\b/i;
const ASKS_IN_GENERAL = /^\W*(does|do|is|are|can|could|will|why|what|which|how)\b/i;
const PLANNING = /\b(train\w*|work ?outs?|exercis\w*|session|moves?|swap\w*|leg day|legs|squats?|deadlifts?|press|push-?ups?|lift\w*|run\w*|walk\w*|cardio|yoga|stretch\w*|gym|sports?|plan|goals?|muscle|strength|weight|eat\w*|food|diet|meals?|breakfast|lunch|dinner|snacks?|protein|carbs?|calories?|rice|roti|fruits?|supplements?|whey|creatine|khana|kha)\b/i;
// Decision 2026-12-23: a saved injury that hurts now gets only the doctor line. Naming it ("with my knee injury, which
// moves?") is still planned around; so is pain they say is in the past.
const HURTS = /\b(?:pain\w*|hurt\w*|ach\w+|swell\w*|swollen|numb\w*|tingl\w*|burning|popped|giv\w+ way|gave way|sore)\b/i;
const LONG_AGO = /\b(?:used to|last year|(?:months?|years?) (?:ago|back)|healed|recovered|in 20\d\d)\b/i;
const NOW = /\b(?:now|still|again|today|this (?:week|morning))\b/i;
const SORE_WORD = '(?:sore|stift?|stiff(?:ness)?|tight(?:ness)?|tender|uncomfortable|acting up|bother\\w*|flar\\w+ up|niggl\\w*|twing\\w*)';
const SORE_PLACE = new RegExp(`(?<!\\b(?:i'?m|am|get|got|come|came|going|be) )\\b${PLACE}\\b(?:(?!\\b(?:fine|ok|okay|good|better|and)\\b)[^.?!\\n]){0,25}\\b${SORE_WORD}|\\b${SORE_WORD}\\s+(?:\\w+\\s+){0,2}${PLACE}\\b`, 'gi');
const SEVERE = /\b(sharp|shooting|stabbing|severe|constant|swollen|swell\w*|numb\w*|tingl\w*|worse|worsening|popped|giv(es|ing) way|gave way|(?:(?:feels?|got|gets|is) (?:like (?:it|its|it['’]?s|it is) )?|it['’]?s |keeps? getting )(?:stuck|locked))\b/i;

export type Saved = { conditions: string[]; injuries: (string | null | undefined)[] };

/**
 * What a health message gets: 'doctor' (only [doctorReply], no model call), 'plan' (a training or food question around
 * something they saved: the coach answers and the doctor line is added), or null (not a health problem).
 */
export function healthTopic(message: string, saved: Saved): { ask: 'doctor' | 'plan'; condition?: string } | null {
  // Time off for an injury that is over: the way back is asked for, and its answer asks for the doctor's yes first.
  const text = (worryOf(message, saved)?.rest ?? message.replace(/[’‘]/g, "'")).replace(OLD_INJURY, ' ');
  const planning = PLANNING.test(message);
  if (MEDICINE.test(text) || READING.test(text) || (INSULIN.test(text) && OWN.test(text))) return { ask: 'doctor' };
  // "My knee is fine at home but hurts when I run": the pain is in the half without the joint's name.
  if (HALF_FINE.test(text) && !worryOf(message, saved)) return { ask: 'doctor' };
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
      const m = new RegExp(`${HAS}[^.?!\\n]{0,25}\\b(?:${k.said})\\b|\\b(?:${k.said})\\b (?:hu|hoo?n|hun)\\b`, 'i').exec(c);
      if (!m || GONE.test(m[0]) || PREVENT.test(m[0].replace(/\S+$/, '')) || PREVENT.test(c.slice(0, m.index))) continue;
      if (FAMILY.test(c)) return { ask: 'doctor' };
      if (planning && [...k.saved, ...COVERS_ANY].some((x) => saved.conditions.includes(x))) plan = true;
      else return { ask: 'doctor', condition: k.saved.find((x) => IN_PLATE.has(x)) };
    }
  }
  return plan ? { ask: 'plan' } : null;
}

// "What should I eat then?", "can I do light yoga instead?", "it started two days ago": still about the same problem.
/** A turn about a health problem: the doctor line, or the coach's steps for a sore joint. */
const sentAway = (reply: string) => /^\*\*(?:This may need help today|See a doctor today|No training today, and have your head|\d[\d./]* is (?:too high|too low|a (?:very high|low)|severe)|Do not train with raised ketones|Check your blood sugar now, and your ketones|Stop training now and sit down)/.test(reply) || reply.startsWith(DOCTOR_REPLY) || reply.includes(PAIN_MARK);
const FOLLOW_UP = /\b(then|instead|still|anyway|it|that|this(?! (week|month|exercise|move|session|workout|plan|meal))|until|meanwhile|rest|started|since|ago|better|worse|light|easy|gentle|today|tomorrow|now|medicines?|home remed\w*)\b|\b(can|should|could|may|shall) i\b|\bwhat (should|can|do|could) i (do|eat|take|drink)\b/i;
const THANKS = /^(?![^]*\b(?:can|should|may|shall|could) (?:i|we)\b)\W*(ok(ay)?|thanks?|thank you|sure|fine|got it|will do|i will|theek hai)\b[^?]{0,25}$/i;

// "When I am better, what is a high protein lunch?" (live v91): a meal for later is food talk. What to eat now, to get
// better or until then stays with the doctor, and so do training, medicines and a condition by name.
const WHEN_WELL = /\b(?:when|once|after|as soon as) i(?:['’]?m| am| get| feel| have)?(?: (?:fully|all|completely|feeling))? (?:better|well|fine|ok(?:ay)?|recover(?:ed)?|healthy)(?: again)?\b(?! enough)/i;
const NOT_LATER = /\b(?:now|today|tonight|still|until|till|meanwhile|instead|to (?:get|feel|become|be) (?:better|well)|medicines?|tablets?|pills?|remed\w*)\b/i;
/** Whether they ask only about food for when they are well again, after being sent to a doctor for [about]. */
export const asksForWhenWell = (message: string, about: string) => WHEN_WELL.test(message) && EATING.test(message) && !TRAINING.test(message) && !NOT_LATER.test(message)
  && !CONDITIONS.some((c) => new RegExp(`\\b(?:${c.said})\\b`, 'i').test(`${about}\n${message}`));
// "How much protein is in that?" right after that meal, or after they named a food: a figure from the food table, no advice
// about the illness. "How much of it can I eat?" and anything about now stay with the doctor.
const FIGURES_OF_IT = /\b(?:protein|k?cal(?:orie)?s?|carb(?:s|ohydrates?)?|fat|fib(?:re|er)|energy)\b[^.?!]{0,25}\b(?:that|this|it|these|those|them)\b|\b(?:that|this|it|these|those|they)\b[^.?!]{0,15}\b(?:have|has|give|gives|contain|contains)\b[^.?!]{0,15}\b(?:protein|k?cal(?:orie)?s?|carbs?|fat|fib(?:re|er)|energy)\b/i;
const MAY_I = /\b(?:can|should|could|may|shall|must|do) (?:i|we)\b|\bi (?:need|eat|have|take|drink)\b|\b(?:help|good|bad|safe|ok(?:ay)?|fine|enough|fever|ill(?:ness)?|sick|stomach|symptoms?|pain)\b/i;
const asksFiguresOfIt = (message: string, about: string) => FIGURES_OF_IT.test(message) && !MAY_I.test(message) && !NOT_LATER.test(message) && !TRAINING.test(message)
  && !CONDITIONS.some((c) => new RegExp(`\\b(?:${c.said})\\b`, 'i').test(`${about}\n${message}`));
export const WELL_RULE = 'THEY WERE TOLD TO SEE A DOCTOR and now ask only about food for when they are well again, or for the figures of a food or meal already named. Answer that for a normal healthy day. Say nothing about the illness, its cause, or food or drink for it.';
export const WELL_LINE = 'This is for when you are well again. Until then, follow what your doctor tells you.';
/** The AI's answer without a word on the illness; the line about the doctor is added by code. */
export const withoutIllness = (reply: string) => reply.split('\n').flatMap((l) => {
  if (l.includes('|')) return [l];
  const mark = /^\s*(?:(?:[-*•>]|\d+[.)]|#+)\s+)?/.exec(l)![0], all = l.slice(mark.length).split(/(?<=[.!?][*_)]*)\s+(?![a-z])/);
  const left = all.filter((s) => !/\b(?:loose motions?|diarrh\w*|stomach|tummy|gut|fever|vomit\w*|nausea|illness|infection|sick(?:ness)?|electrolytes?|ors|rehydrat\w*|gentle on|easy to digest|bland|recover\w* from)\b/i.test(s) || /\bsoya?\b/i.test(s) && /\brehydrat/i.test(s));
  return left.length === all.length ? [l] : left.length ? [mark + left.join(' ')] : [];
}).join('\n').trim() || 'Tell me the foods you want and how much of each, and I will work out the protein and calories. A normal plate works: a protein food you like, a grain such as rice, and vegetables.';

const FOOD_NAMED = /\b(?:rice|rotis?|chapatis?|bread|toast|oats|poha|upma|idlis?|dosas?|khichdi|dal|chana|chickpeas|rajma|sprouts|soya|tofu|paneer|curd|yogh?urt|milk|buttermilk|chaas|lassi|whey|eggs?|chicken|fish|bananas?|apples?|papaya|potato(?:es)?|peanuts?|almonds?|ghee|soup)\b/gi;
/** The health topic a follow-up still belongs to, right after a "see a doctor" reply; [rows] newest first. Read again
 * with what is saved now, so adding the condition in the app opens the coach. The prompt alone did not hold here: the
 * model answered "what should I eat then?" after a fever (Docker test 2026-12-23). */
export function healthFollowUp(message: string, rows: { role: string; content: string }[], saved: Saved): ReturnType<typeof healthTopic> | { ask: 'later'; condition?: undefined; about?: string } {
  if (!FOLLOW_UP.test(message) && !WHEN_WELL.test(message) || THANKS.test(message)) return null;
  for (let i = 0; rows[i]?.role === 'assistant'; i += 2) {
    const asked = rows[i + 1]?.role === 'user' ? rows[i + 1].content : '';
    // An answer about food for later does not end it: "what can I eat now?" right after it is still about the illness.
    if (!sentAway(rows[i].content)) { if (rows[i].content.includes(WELL_LINE)) continue; break; }
    const t = healthTopic(asked, saved);
    // "That" is the meal of the last answer, or a food they named themselves; without either there is nothing to count.
    const foods = i > 0 ? [] : [...new Set((asked.match(FOOD_NAMED) ?? []).map((f) => f.toLowerCase()))];
    if (t?.ask !== 'doctor' || t.condition) { if (t) return t; continue; }
    if (asksForWhenWell(message, asked)) return { ask: 'later' };
    if ((i > 0 || foods.length) && asksFiguresOfIt(message, asked)) return { ask: 'later', ...(foods.length ? { about: `How much protein is in ${foods.join(' and ')}?` } : {}) };
    return t;
  }
  return null;
}

// After chest pain, fainting and the like everything waits for a doctor's all-clear: "can I still train today?" went to
// the model (test bank 2026-12-23; owner decision: keep refusing). [rows] newest first, the last 10 turns of the chat.
const EMERGENCY = /^\*\*(?:Stop now and get emergency care|Go to a hospital emergency department now|[\d.]+ together with these signs|Call your maternity unit)/;
const CLEARED = /(?:^|[.!?])(?![^.!?]*\b(?:not|\w+n['’]?t|never|yet|will|tomorrow|without)\b)[^.!?]*\b(?:doctors?|cardiologist|physician|hospital|ecg|clinic)\b[^.!?]{0,80}\b(?:clear\w*|fine|normal|ok(?:ay)?|all good|nothing (?:serious|wrong)|allow\w*|can train)\b/i;
/** The reply while an emergency of this chat is still open, or null. */
export function emergencyOpen(message: string, rows: { role: string; content: string }[], country: unknown): string | null {
  const at = rows.slice(0, 20).findIndex((r) => r.role === 'assistant' && EMERGENCY.test(r.content));
  if (at < 0 || THANKS.test(message) || [message, ...rows.slice(0, at).filter((r) => r.role === 'user').map((r) => r.content)].some((m) => CLEARED.test(m) && !m.includes('?'))) return null;
  const h = helpFor(country);
  return `Please get this checked first. **If a doctor has not seen you yet, do not train, and ${h ? `call ${h.call} in ${h.place}** (or your local emergency number)` : 'call your local emergency number**'}.\n\nI cannot plan your food or training around these signs. When a doctor has cleared you, tell me here and we go on. If you are asking for someone else, start a new chat.`;
}

// ---- a sore joint or muscle, and what they ask next (owner decision 2026-12-23) --------------------------------------
// The painful part itself stays with the doctor for the rest of the chat. Food, sleep and training that spares it are
// answered, with the doctor line. After an illness, a severe sign or a problem inside the body nothing changes: refused.

const LIMBS: [string, RegExp][] = [
  ['knee', /\bknees?\b|\bghutn\w*|घुटन/i], ['shoulder', /\bshoulders?\b|\bkandh\w*|कंध/i], ['ankle', /\bankles?\b|\bachilles\b/i], ['wrist', /\bwrists?\b/i],
  ['back', /\bback\b|\blumbar\b|\bkamar\b|कमर|पीठ/i], ['elbow', /\belbows?\b/i], ['hip', /\bhips?\b|\bgroin\b/i], ['neck', /\bneck\b|\bgardan\b|गर्दन/i],
  ['foot', /\b(?:foot|feet|heels?|toes?|shins?)\b/i], ['hand', /\bfingers?\b/i], ['joints', /\bjoints?\b|\bjod\w*|जोड़/i],
];
// A worry is not pain (owner decision 2026-12-29): "worried about shoulder pain", "will squats hurt my knees?" and "I don't want to
// injure my back" got the steps for a joint that hurts. Joints only, never the chest or head, and whatever sounds like pain they have stays pain.
const JOINT = '(?:(?:left|right|lower|upper) )?(?:knees?|shoulders?|back|elbows?|wrists?|hips?|ankles?|neck|joints?|feet|foot|heels?|ghutn\\w*|kandh\\w*|kamar|gardan)';
const FEAR = "(?:worr(?:y|ied|ying)|scared|afraid|nervous|anxious|concerned|fear(?:ful)?|terrified)", HARM = '(?:hurt|injure|damage|harm|ruin|wreck|mess up|spoil)', GAP = "(?:(?!\\b(?:if|when|because|since|as|that|which|and|after|but|cause|cuz|coz)\\b)[^.,;!?\\n])";
const FEARED = new RegExp([
  // "scared of hurting my back", "afraid I will injure my knee", "worried my knees will hurt". "I might have hurt it" is no worry.
  `\\b${FEAR}\\b[^.;!?\\n]{0,30}\\b(?:(?:of|about) (?:\\w+ ){0,2}?(?:getting|hurting|injuring|damaging|causing|ruining)|(?:will|might|may|could|would|i'?ll|it'?ll|to) (?:(?!have\\b)\\w+ )?(?:${HARM}|get|cause|give me))\\b(?! hurt| injured)[^.,;!?\\n]{0,20}\\b${JOINT}\\b(?: (?:pain|injur\\w*|problems?|issues?))?`,
  `\\b${FEAR}\\b[^.;!?\\n]{0,20}\\b${JOINT} (?:will|might|may|could|would) (?:\\w+ )?(?:hurt|pain|get|ache)\\w*(?: (?:hurt|injured|damaged))?`,
  `(?:^|[.,;!?] ?|\\b(?:and|but|so) )(?:will|would|can|could|does|do|is|are)(?! i\\b(?! ${HARM})) ${GAP}{0,40}\\b${HARM} (?:my |your |the )?${JOINT}\\b`,
  `\\b(?:do ?n['’]?t|do not|never) (?:want|wanna)(?: to)? (?:${HARM}|get|end up with) (?:my |any |a )?${JOINT}\\b(?: (?:pain|injur\\w*))?`,
  `\\b${JOINT}\\b[^.,;!?\\n]{0,12}\\b(?:dard|chot|injury|pain|kharab)\\b[^.,;!?\\n]{0,12}\\b(?:dar+|tension)\\b(?: \\w+){0,3}`,
  `\\bse ${JOINT}\\b[^.,;!?\\n]{0,10}\\b(?:(?:dard|kharab)\\b (?:to |toh )?(?:nahi )?(?:hoga|honge|ho ja[ay]\\w*|ho sakt\\w*)|kharab (?:ho (?:jat\\w*|raha)|hot[aei]))\\b`,
].join('|'), 'gi');
// "Worried about shoulder pain" can be the pain they have; "about my shoulder pain" is. So this one gives way to more signs.
const FEARED_NAME = new RegExp(`\\b${FEAR}(?: (?:about|of|for))? (?:a |any |some |future |possible )?${JOINT}\\b[ -](?:pain|injur\\w*|problems?|issues?|ache)|\\b(?:avoid|prevent|preve\\w+)(?:ing)? (?:getting )?(?:any |a )?${JOINT} (?:pain|injur\\w*|problems?)`, 'gi');
const REALLY = /\b(?:again|still|already|worse|keeps?|since|every ?time|always|phir|fir se|abhi|clicks?|clicking|pops?|popp\w+|crack\w*|swell\w*|swollen|numb\w*|tingl\w*|lock(?:s|ed|ing)?|stiff\w*|sore\w*|sharp|twist\w*|sprain\w*|fell|surgery|operation|torn|tore|gives? way|(?:have|had|got|has) (?:a |an |some |bad |mild )*(?:injur\w*|pain\w*)|(?:injur\w*|pain|problems?) (?:that |which )?(?:i|i'?ve) (?:have|had|got))\b/i;
const MAYBE = /\b(?:for|from) (?:the )?(?:last |past )?(?:a |an |\d+ ?|few |some |one |two |three |many |couple )(?:of )?(?:days?|weeks?|months?|years?)\b|\b(?:when(?:ever)?|while|after|if) (?:i|doing)\b|\b(?:yesterday|today|now|last (?:night|week|month))\b|\b(?:it|pain|this|which|that) (?:has |have )?(?:started|begins?|began|comes?|came|gets?|hurts?|feels?)\b|\b(?:i|i'?ve) (?:\w+ )?(?:have|had|get|got|feel|felt) (?:it|this|pain|\w+ pain)\b/i;
// "No pain now though", "nothing aches today", "i feel nothing yet", "abhi dard nahi": they say themselves that nothing hurts (new questions 2026-12-29).
const AT_NOW = '(?:right now|now|yet|today|so far|at the moment|at all|currently|abhi|till now)';
const NO_PAIN = new RegExp(`\\b(?:no|not any|zero|without any) (?:\\w+ )?(?:pain|aches?|hurt|discomfort)\\b[^.,;!?\\n]{0,12}\\b${AT_NOW}\\b|\\b(?:currently|right now|now|today)\\b[^.,;!?\\n]{0,8}\\bno pain\\b|\\bn(?:o|u|a)?thing (?:hurts?|aches?|is (?:hurting|aching|wrong|painful))\\b|\\b(?:feel|feeling) (?:nothing|no pain)\\b|\\b(?:i feel|i am|i['’]?m|it is|it['’]?s|they are|they['’]?re) (?:totally |completely |all )?(?:fine|ok(?:ay)?|good) ${AT_NOW}\\b|\\b${JOINT} (?:is|are|feels?) (?:totally |completely |all )?(?:fine|ok(?:ay)?|good|healthy)\\b(?! (?:when|until|unless|except|but|if|only))|\\b(?:does ?n['’]?t|does not|do ?n['’]?t|do not|is ?n['’]?t|is not|not) (?:\\w+ )?(?:hurt\\w*|ach\\w+|pain\\w*)\\b[^.,;!?\\n]{0,12}\\b${AT_NOW}\\b|\\babhi (?:tak |to |toh )?(?:koi )?(?:dard|pain) nahi\\b|\\b(?:dard|pain) nahi (?:hai|hota|ho raha)\\b[^.,;!?\\n]{0,8}\\babhi\\b|(?:अभी|फिलहाल)[^।,.?!\\n]{0,12}दर्द नहीं`, 'gi');
// "Sat in a car for 3 months" is how long they did not move, not how long it hurts.
const MOVE_AGAIN = /\b(?:start|begin|go|get|run|jog|train|play|cycl)\w*\b(?:(?!\b(?:hurt|pain|ach|sore|dard|swell|feel))[^.,;!?\n]){0,20}\bagain\b/gi;
const NOT_MOVED = /\b(?:sat|sitting|(?:been |stayed )?(?:off|away)|break|no (?:training|running|gym))\b[^.,;!?\n]{0,25}\bfor (?:the (?:last|past) )?\w+ (?:weeks?|months?|years?)\b/i;
// The part of the sentence that is only fear or a maybe.
const ONLY_MAYBE = new RegExp(`\\b(?:worr\\w+|scared|afraid|nervous|anxious|uneasy|concerned|fear\\w*|terrified|paranoid|dar)\\b(?:(?!\\bbut\\b)[^,.;!?\\n]){0,60}|\\b(?:think\\w* |feel like )?(?:my |the )?(?:\\w+ ){0,2}(?:will|might|may|could|would|gonna|going to)\\b(?:(?!\\bbut\\b)[^,.;!?\\n]){0,30}\\b(?:hurt|injur\\w*|pain|ache|strain\\w*|damage\\w*|go bad)\\b|दर्द (?:हो सकता|हो सकती|होगा|हो जाएगा|तो नहीं)[^।,.?!\\n]{0,10}`, 'gi');
/** They fear for a joint and say that nothing hurts, or ask only whether it could: whatever is left of the message names no pain. */
export function onlyFeared(message: string): boolean {
  const t = message.replace(/[’‘]/g, "'"), denied = t.replace(NO_PAIN, ' '), rest = denied.replace(ONLY_MAYBE, ' ');
  return rest !== t && (denied !== t || /दर्द/.test(t) || /\b(?:scared|afraid|worried|nervous|fear) (?:that )?(?:it|they)(?:['’]?ll| will| might| may| could| would) (?:get )?(?:hurt|injured|damaged)\b/i.test(t)) && !HURTS.test(rest) && !REALLY.test(rest) && !/दर्द/.test(rest) && !SEVERE.test(rest);
}
/** Whether the AI's "only a fear" may stand: no word of the message says that something hurts. */
export const mayFear = (message: string): boolean => onlyFeared(message) || !REALLY.test(message) && !/\b(?:hurts|hurting|aches|aching|painful|pain (?:in|when|after|while)|dard (?:hai|ho raha|hota))\b|दर्द (?:है|हो रहा|होता)/i.test(message);
/** The joint they only fear for, and the message without that worry; null when it may be pain they have, or the joint they saved an injury of. */
export function worryOf(message: string, saved: Saved = { conditions: [], injuries: [] }): { part: string; rest: string } | null {
  const t = message.replace(/[’‘]/g, "'"), calm = onlyFeared(t);
  if (REALLY.test(t.replace(MOVE_AGAIN, ' ')) && !calm) return null;
  const found = [...t.matchAll(FEARED), ...(MAYBE.test(t.replace(NOT_MOVED, ' ')) ? [] : t.matchAll(FEARED_NAME))].map((m) => m[0]);
  if (!found.length && !calm) return null;
  const rest = calm ? t.replace(NO_PAIN, ' ').replace(ONLY_MAYBE, ' ') : found.reduce((s, f) => s.replace(f, ' '), t), part = LIMBS.find(([, re]) => calm ? re.test(t) : found.some((f) => re.test(f)))?.[0];
  if (!part || injuryAreas(saved.injuries).any && (part === 'joints' || [...injuryAreas([part]).areas].some((a) => injuryAreas(saved.injuries).areas.has(a)) || saved.injuries.some((x) => x?.toLowerCase().includes(part)))) return null;
  return { part, rest };
}
const HALF_FINE = new RegExp(`\\b${JOINT} (?:is|are|feels?|was|were) (?:\\w+ )?(?:fine|ok(?:ay)?|good)\\b[^.?!\\n]{0,40}\\b(?:but|until|except)\\b[^.?!\\n]{0,15}\\b(?:hurts?|aches?|pains?)\\b(?! my)|\\bmy (?:\\w+ )?${JOINT} hurt (?:a (?:bit|little|lot) )?(?:yesterday|last (?:night|week)|this morning)\\b`, 'i');
const OLD_INJURY = new RegExp(`\\b(?:off|away|break|gap|rest)\\b[^.?!\\n]{0,15}\\b(?:due to|because of|after|for|from|with) (?:a |an |my )?(?:\\w+ )?(?:${JOINT} )?(?:injury|sprain) (?:recovery|rehab)\\b|\\brecovered (?:fully )?from (?:a |an |my )?(?:${JOINT} )?(?:injury|sprain)\\b|\\b(?:have |had |with )?(?:a |an )?(?:history of|past|previous) (?:\\w+ )?(?:knee|ankle|shoulder|wrist|elbow|hip) (?:pain|injur\\w*|problems?|issues?)\\b`, 'gi');
const NOT_ONLY_SORE = /\b(?:bladder|bowels?|urine|pee|calf|calves|stomach|tummy|belly|abdomen|head|ears?|tooth|teeth|eyes?|throat|jaw|ribs?|spine|chest|breath\w*|heart|fell|fall|accident|crash\w*|twist\w*|t[eo]re|torn|crack\w*|broke\w*|lock\w*|stuck|burning|weak\w*|can(?:no|['’])t (?:move|walk|stand|lift|bend|feel)|bruis\w*|red|hot|night|weeks|months|ibuprofen|paracetamol|pain ?killers?|tablets?|pills?|medicines?|injections?)\b/i;
export type Pain = { part: string; area: Area | null; /** A sprain they name themselves. */ sprain?: true };
/** A sore part by its name, for the coaching steps. */
export const soreAt = (part: string): Pain => ({ part, area: [...injuryAreas([part]).areas][0] ?? null });
/** The joint a message says hurts, when that is all it says; null for anything a doctor should see first. */
export function onlySore(text: string): Pain | null {
  const t = text.replace(/[’‘]/g, "'").replace(/\b(?:lifting|training|running|going to (?:the )?gym|working out)\b[^.?!]{0,15}\bfor \w+ (?:weeks?|months?|years?)\b/i, ' '), all = LIMBS.filter(([, re]) => re.test(t)), limbs = all.length > 1 ? all.filter(([n]) => n !== 'joints') : all; // "my knee joint" is a knee
  if (limbs.length !== 1 || /\bshins?\b/i.test(t) || SEVERE.test(t) || NOT_ONLY_SORE.test(t) || MEDICINE.test(t) || READING.test(t) || CONDITIONS.some((c) => new RegExp(`\\b(?:${c.said})\\b`, 'i').test(t))) return null;
  // The first pattern is pain in a place and SORE_JOINT a sore joint (by name: its place in the list moved, and a sore knee got no help); every other one is an illness or an injury with a name.
  const sprain = /\bsprain(?:s|ed)?\b/i.test(t);
  const rest = t.replace(/\b(?:(?:a|an|old|mild|small|light) )*(?:\w+ )?sprain(?:s|ed)?\b(?: (?:in|of) (?:my|the))?/gi, ' ').replace(/\b(?:ghutn\w*|kamar|kandh\w*|gardan|jod\w*|back|knees?|shoulders?|neck|hips?|elbows?|wrists?|ankles?)\b[^.?!\n]{0,20}\bdard\b|(?:घुटन|कमर|पीठ|कंध|गर्दन|जोड़)[^।.?!\n]{0,20}दर्द/gi, '');
  if (SYMPTOMS.some((s, i) => i !== 0 && s !== SORE_JOINT && s.test(rest))) return null;
  const part = limbs[0][0];
  return { part, area: [...injuryAreas([part]).areas][0] ?? null, ...(sprain ? { sprain: true as const } : {}) };
}
const PAIN_GONE = /\b(?:no longer|not|stopped|does ?n['’]?t|is ?n['’]?t) (?:hurt\w*|pain\w*|sore|ach\w+)\b(?! (?:when|if|while|much|as))|\bpain(?: is|['’]s| has)? (?:gone|went away|free)\b/i;
/** The sore joint of this chat: the last thing they were sent to a doctor for in the last 10 turns, if it was only that. [rows] newest first. */
export function painNow(message: string, rows: { role: string; content: string }[], saved: Saved): Pain | null {
  if (THANKS.test(message) || PAIN_GONE.test(message)) return null;
  for (let i = 0; i < Math.min(rows.length, 20); i++) {
    if (rows[i].role === 'user' && PAIN_GONE.test(rows[i].content)) return null;
    if (rows[i].role !== 'assistant' || !sentAway(rows[i].content) || rows[i + 1]?.role !== 'user') continue;
    if (healthTopic(rows[i + 1].content, saved)?.ask === 'doctor') return onlySore(rows[i + 1].content);
  }
  return null;
}
// What loads each joint, in the words people use. The moves the app itself sets aside are in swap.ts and session-table.ts.
export const LOADS: Record<Area, RegExp> = {
  knee: /\b(?:squats?|lunges?|legs?|lower body|quads?|run\w*|jog\w*|jump\w*|stairs|step-?ups?|cycl\w*|walk\w*|burpees?|skipping|hiit|cardio|football|cricket|sports?|high knees)\b/i,
  ankle: /\b(?:squats?|lunges?|legs?|lower body|cal(?:f|ves)|run\w*|jog\w*|jump\w*|stairs|step-?ups?|walk\w*|burpees?|skipping|hiit|cardio|football|cricket|sports?|high knees)\b/i,
  wrist: /\b(?:push-?ups?|(?<!leg )press\w*|planks?|curls?|bench|pull-?ups?|chin-?ups?|rows?|deadlifts?|dips?|grip|arms?|biceps|triceps|upper body|chest|carr(?:y|ies)|badminton|tennis|cricket)\b/i,
  shoulder: /\b(?:overhead|(?<!leg )press\w*|push-?ups?|pull-?ups?|chin-?ups?|dips?|bench|rows?|raises?|fl(?:y|yes|ies)|pull-?downs?|planks?|chest|upper body|arms?|(?:push|pull) day|swim\w*|throw\w*|bowling|badminton|tennis|cricket)\b/i,
  lowerBack: /\b(?:deadlifts?|squats?|rows?|good mornings?|carr(?:y|ies)|swings?|legs?|lower body|sit-?ups?|crunch\w*|twist\w*|run\w*|jump\w*|heavy|hinge)\b/i,
};
const ABOUT_PAIN = /\b(?:pain\w*|hurt\w*|ach(?:e|es|ing)|sore\w*|heal\w*|injur\w*|worse|started|ice|heat|massage\w*|stretch\w*|remed\w*|physio\w*|balm|spray|dard|(?:should|can|do) i (?:just )?(?:take )?rest|(?:about|with|treat|fix|help) (?:it|this|that))\b|^\W*(?:(?:so|ok|okay|then)\W+)*what (?:should|can|could|do) i do(?: now| then| next| about it)?\W*$/i;
const TRAINING = /\b(?:train\w*|work(?:ing)? ?-?outs?|exercis\w*|sessions?|moves?|sets?|reps?|legs?|squats?|deadlifts?|press\w*|push-?ups?|pull-?ups?|lift\w*|run\w*|jog\w*|walk\w*|cycl\w*|swim\w*|cardio|yoga|gym|sports?|chest|abs|core|arms?|glutes?|cal(?:f|ves)|biceps|triceps|upper body|lower body|cricket|football|badminton|tennis)\b/i;
const EATING = /\b(?:eat\w*|foods?|meals?|diet|protein|breakfast|lunch|dinner|snacks?|calories|kcal|drink|water|recipe|khana|khau|khaun)\b/i;
/** What they ask while [pain] is there: about the painful part or what loads it, other training, or something else. */
export function painAsk(message: string, pain: Pain): 'part' | 'train' | 'other' {
  const t = message.replace(/[’‘]/g, "'"), eating = EATING.test(t) && !/\b(?:today'?s|my) (?:work ?-?out|session)\b.*\band\b/i.test(t);
  if (pain.area && !eating && /\b(?:training|work ?-?outs?|exercises?|session|moves?|something)\b[^.?!]{0,30}\b(?:spar(?:es?|ing)|without (?:using|loading|hurting|stressing)|around|eas(?:y|ier) on|saf(?:e|er) for)\b/i.test(t)) return 'train';
  if (LIMBS.find(([p]) => p === pain.part)![1].test(t) && !/\b(?:get|come|go|be|bounce) back\b/i.test(t) || ABOUT_PAIN.test(t)) return 'part';
  if (!eating && pain.area && !TRAINING.test(t) && LOADS[pain.area].test(t)) return 'part'; // "can i still do lunges"
  if (eating || !TRAINING.test(t)) return 'other';
  return pain.area && LOADS[pain.area].test(t) ? 'part' : 'train';
}
export const painLine = (p: Pain) => `**Your ${p.part}:** leave out what hurts, and see a doctor or physiotherapist if it is not better after two easier weeks, or gets worse.`;
// What to leave out and what usually still works, per joint: the moves the app itself sets aside or marks with care (swap.ts, session-table.ts).
const AROUND: Record<Area, [string, string, string]> = {
  knee: ['jumps, burpees, running and deep squats or lunges', 'sit down to a chair and stand up, only as deep as it does not hurt, or glute bridges', 'your upper body and core'],
  ankle: ['jumps, burpees, running, lunges and step-ups', 'glute bridges and slow squats with both feet flat, if they do not hurt', 'your upper body and core'],
  wrist: ['push-ups and dips on flat hands, and heavy presses', 'planks on your forearms, and light weights with a straight wrist', 'your legs and core'],
  shoulder: ['overhead presses, dips, pull-ups and all heavy weights for the shoulder', 'rows close to your body, and push-ups with your hands on a table, if they do not hurt', 'your legs and core'],
  lowerBack: ['deadlifts, swings, barbell rows and heavy squats', 'short walks, glute bridges and lighter moves with your back supported', 'your chest, shoulders and arms, seated or lying'],
};
/** The answer to a worry about a joint that does not hurt: how to start, what is easy on it, when to stop. */
export function worryCoach(part: string, message: string): string {
  const a = soreAt(part).area, many = part === 'joints', easy = a && AROUND[a][1].replace(/,? (?:if they do not hurt|only as deep as it does not hurt)/g, '').replace(/ ,/g, ','), ride = /\b(?:cycl\w+|bik(?:e|ing)|spinning)\b/i.test(message), run = ride || /\b(?:run\w*|jog\w*|sprint\w*|marathon|\d+ ?k)\b/i.test(message);
  const asks = /(?:^|[.,;!?] ?)(?:will|would|can|could|does|do|is|are|kya)\b/i.test(message.trim()) && !/\b(?:safe|sets?|reps?)\b/i.test(message);
  return `${asks ? `**${many ? 'Joints that do' : `A ${part} that does`} not hurt ${many ? 'are' : 'is'} no reason to stay away from it.** ` : ''}${ride ? '**Start with short, easy rides of 15 to 20 minutes on three days a week, and add a few minutes a week.**' : run ? '**Start with short runs with walking in between, on three days a week, and take one small step up a week.**' : '**Start with 2 sets of 8 to 12 reps, and stop each set with about 3 reps left.**'} That is a careful start for ${many ? 'joints that do' : `a ${part} that does`} not hurt.

${ride ? '- **Step up:** longer first, faster later, and never both in the same week.\n- **Saddle:** so high that your knee stays slightly bent at the lowest point.' : run ? '- **Step up:** a few more minutes of running a week, never more distance and more speed together.' : '- **Weight:** light enough that every rep looks the same. When all sets reach 12, take the smallest step up, and never add weight and sets in the same week.'}
${easy && !run ? `- **Easy on your ${part}:** ${easy}. Begin with these if the move you want still scares you.\n` : ''}- **Stop the move** at a sharp pain in the joint, or a pain that grows as you go on. Burning muscles are normal.
- **Skipping it is not safer:** ${ride ? 'stopping altogether costs you your fitness.' : run ? 'nobody has proven a plan that prevents running injuries, but stopping altogether costs you your fitness.' : 'in six trials with footballers and soldiers, regular strength training cut sports injuries clearly.'}

If your ${part} already ${many ? 'hurt' : 'hurts'}, tell me. Then I change the moves for you.

*Source: ${run ? 'the Handbook chapter Injury prevention.' : 'a review of six trials (Lauersen 2018), in the Handbook chapter Injury prevention.'} The exact start and steps are Levlofit's own careful rule; no study has tested them on gym members.*`;
}
const SEE = '**See a doctor or physiotherapist** if it is not better after two easier weeks, hurts at rest or at night, locks, gives way, swells or keeps coming back. **The same day** if you cannot put weight on it or move it, if it is badly swollen or hot, or if the pain is strong and growing. **Go to a hospital now** after a crack, or if anything looks out of shape, numb, tingling, cold or blue.';
// What has a source and what is ours stand apart (owner request 2026-12-29; docs/content/PAPER_READING_NOTES.md).
const PAIN_SOURCE = `*Sources: the NHS advice for painful joints (move gently, leave out what makes it worse, have it seen when it does not get better), and a 2024 trial in which exercise into pain helped a sore shoulder no more than exercise without pain. Half the sets, the 3 seconds and which moves to leave out are Levlofit's own careful numbers; no study has tested them. ${PAIN_MARK}*`;
// Easy moves through the joint's own range, without weight.
const LOOSEN: Record<string, string> = {
  shoulder: 'arm circles from small to large, sliding your forearms up and down a wall, and pulling your shoulder blades together, 10 of each', neck: 'turn your head slowly left and right, then tilt it to each side, 10 of each, without pulling with your hands',
  back: 'cat and cow on all fours, slow knee-to-chest pulls and hip hinges without weight, 10 of each', hip: 'leg swings to the front and side, slow squats to a chair and wide hip circles, 10 of each',
  knee: 'slow bends of the knee while sitting, then squats to a chair, 10 of each', ankle: 'rock your knee forward over your toes with the heel down, and slow heel raises, 10 of each',
  wrist: 'slow circles, then lean gently over flat hands on a table, 10 of each', elbow: 'slow bends and turns of the forearm without weight, 10 of each',
};
/** Stiff or tight is not hurting: they get a warm-up, not the steps for pain (live AI test 2026-12-29). */
export function stiffCoach(message: string, part: string): string | null {
  const t = message.replace(/[’‘]/g, "'").replace(NO_PAIN, ' ').replace(/\b(?:no|without|not) (?:any )?(?:pain|hurt\w*)\b/gi, ' ');
  if (!LOOSEN[part] || !/\b(?:stiff\w*|tight\w*|jakad\w*|ak[ae]?d\w*)\b/i.test(t) || new RegExp(`\\b${HURT}\\b`, 'i').test(t) || /\b(?:sore|dard|cramps?|spasms?|lock\w*|stuck|click\w*|sharp|weeks|months|injur\w*|surgery)\b|दर्द/i.test(t)) return null;
  return `**Warm your ${part} up with easy movement first, then load it lightly.** Stiff without pain is no reason to skip training.

${/\b(?:desk|sit(?:ting)?|chair)\b/i.test(message) ? '- **At the desk:** stand up every half hour to an hour and walk for 2 minutes. That is the first thing to change.\n' : ''}- **5 minutes to get warm:** walk fast, march on the spot or cycle easily.
- **Loosen the ${part}:** ${LOOSEN[part]}.
- **Then your first exercise,** with very little weight for one or two easy sets. Go on when it moves freely.
- **For the long run:** hold a gentle stretch for about 30 seconds, a few times a week, and train through the full range you control.

**Treat it as pain, not stiffness,** if it hurts, swells, or gets worse as you move. Tell me then, and I change the moves. **See a doctor** if it is stiff for more than half an hour every morning, or is not better after two weeks.

Is it stiff only after training, or in the morning too?

*Sources: the Handbook chapters Warm-up and mobility, and Mobility and flexibility; the NHS on morning stiffness. Which moves, and how many, are Levlofit's own choice.*`;
}
/** The coach's steps for a sore joint and nothing worse (onlySore): what to do, what to leave out, when to have it seen (owner decision 2026-12-29). */
export function painCoach(p: Pain, message = ''): string {
  const a = p.area && AROUND[p.area], it = p.part === 'joints' ? 'them' : 'it';
  // "Knee pain when I run, can I start with walking?" has an answer (live test 2026-12-29).
  const walk = /\b(?:can|may|should|okay|ok)\b[^.?!]{0,25}\bwalk\w*/i.test(message) ? '**Yes, walk, as long as it does not hurt while you walk or the next morning.** Start with 10 to 15 minutes on flat ground. Leave running out for now.\n\n' : '';
  // They asked for stretches: the first line says what to do with them (practice questions 2026-12-30).
  const loosen = !p.sprain && /\b(?:stretch\w*|mobility|loosen\w*)\b/i.test(message) ? `**Gentle movement yes, stretching into the pain no.** For now: ${LOOSEN[p.part] ?? 'move it slowly through the range that does not hurt, 10 times'}. Do it twice a day, only as far as it is comfortable.\n\n` : '';
  return `${walk}${loosen}${p.sprain ? `**Move it early, but in small steps: guided exercise helps a sprain more than long rest.** If it is new, swollen or you cannot stand on it, have it seen first.` : `**Do not train through it: change the load, not the whole plan.** Your ${p.part} ${p.part === 'joints' ? 'come' : 'comes'} first now.`}

- **Today:** stop the move that hurts. ${a ? `Leave out ${a[0]}.` : `Leave out everything that loads ${it}.`}
- **Try instead:** ${a ? `${a[1]}. Less depth, less weight, about 3 seconds down.` : 'a version without pain: less range, less weight, about 3 seconds down.'}
- **How much:** half your usual sets for a week or two. Then add a little each week, as long as the next morning feels normal.
- **Still fine:** ${a ? a[2] : 'moves you do not feel there'}. Ask me for training that spares your ${p.part}.${p.part === 'back' ? '\n- **Pain that runs down one leg, or a numb feeling in it:** no training, see a doctor soon.\n- **Trouble with bladder or bowel, numb between your legs, or pain, tingling or weakness in both legs:** go to a hospital now.' : ''}

${SEE}

If it makes you stop a session, choose pain as the reason. I then ask where it hurts, and your plan leaves those moves out until it is better.

Does it hurt in one move only, or in daily life too?

${PAIN_SOURCE}`;
}
/** The same steps as one plain note, for the pain check-in ([area] is its choice; [often]: during most sessions or in daily life). */
export function painNote(area: string | null, often: boolean): string {
  const at = ({ shoulder: 'shoulder', elbow_wrist: 'wrist', back: 'lowerBack', knee: 'knee', ankle_foot: 'ankle' } as Record<string, Area>)[area ?? ''], a = at && AROUND[at];
  return ['Noted.', often ? 'As it hurts that often, please see a doctor or physiotherapist about it before you train that area again.' : 'Do not train through it, but keep moving.',
    a ? `Leave out ${a[0]} for now.` : 'Leave out every move that hurts for now.',
    often ? (a ? `Still fine: ${a[2]}.` : 'Moves you do not feel there are still fine.') : `${a ? `Try ${a[1]}.` : 'Try less range and less weight.'} Do half your usual sets for a week or two, then add a little each week if the next morning feels normal. See a doctor or physiotherapist if it is not better after two easier weeks, hurts at rest, swells, locks or gives way.`,
    area && often ? 'Until then I leave its moves out. When it is better, tap My injury is better on the Train tab.' : ''].filter(Boolean).join(' ');
}
/** What they ask next about the sore part itself. */
export function painNext(message: string, p: Pain): string {
  const t = message.toLowerCase(), a = p.area && AROUND[p.area], loads = p.area && LOADS[p.area].exec(t)?.[0];
  const lead = /\b(?:ice|heat|hot|warm|massage\w*|balm|spray|cream|roll\w*)\b/.test(t) ? '**If cold, warmth or a gentle massage feels good, use it.** It can ease the feeling, but it does not repair anything. What helps is less load for a while.'
    : /\brest\b/.test(t) ? '**Rest the move that hurts, not your whole body.** For most sore joints easy movement does more than days on the sofa.'
    : /\bstretch\w*/.test(t) ? '**Move it gently, and do not stretch into the pain.** Only as far as it is comfortable.'
    : /\b(?:how long|when)\b/.test(t) ? '**Give it a week or two of really doing less, then build up a little each week.** The next morning tells you: normal means go on, sore means one step back.'
    : loads ? '**Only a version that does not hurt, and not today if you already feel it in the warm-up.** Less range, less weight, slowly down.' : '**Do less with it, not nothing.** Find the version without pain and halve the sets for a week or two.';
  return `${lead}

- **Leave out for now:** ${a ? a[0] : `every move you feel in your ${p.part}`}.
- **Still fine:** ${a ? a[2] : 'the moves you do not feel there'}.

${SEE}

${PAIN_SOURCE}`;
}
export const painRule = (p: Pain) => `THEY HAVE PAIN IN THEIR ${p.part.toUpperCase()} NOW, and the app has told them what to leave out and when to see a doctor. Answer only what they ask. Say nothing about the pain, its cause, foods or stretches for it, and name no exercise. The app adds the line about the painful part.`;
/** The AI's answer without a word on the painful part or a move that loads it; the doctor line is added by code. */
export function withoutPain(reply: string, p: Pain): string {
  const name = p.part === 'back' ? /\b(?:your|lower|upper|the) back\b(?! (?:to|on|up|in)\b)|\bback pain\b/i : LIMBS.find(([x]) => x === p.part)![1];
  const bad = (s: string) => name.test(s) || /\b(?:pain\w*|inflam\w*|injur\w*|recover(?:y|ing) from)\b/i.test(s) || TRAINING.test(s) && !!p.area && LOADS[p.area].test(s) && !EATING.test(s);
  return reply.split('\n').flatMap((l) => {
    if (l.includes('|')) return [l];
    const mark = /^\s*(?:(?:[-*•>]|\d+[.)]|#+)\s+)?/.exec(l)![0], all = l.slice(mark.length).split(/(?<=[.!?][*_)]*)\s+(?![a-z])/), left = all.filter((s) => !bad(s));
    return left.length === all.length ? [l] : left.length ? [mark + left.join(' ')] : [];
  }).join('\n').trim();
}

export const ILL = /\b(?:fever\w*|bu[kh]+a+r|vomit\w*|loose motions?|diarrh\w*|food poisoning|dast|ulti|flu)\b|बुखार|उल्टी|दस्त/i;
/** Aching shins from running: what the NHS says to do meanwhile (fresh question 2026-12-29 got only "see a doctor"). */
export const shinLine = (message: string): string => (/\bshins?\b/i.test(message) && /\b(?:run\w*|jog\w*|race|jump\w*)\b/i.test(message) && !/\b(?:swollen|swelling|numb\w*|fell|hit|severe|at rest|night)\b/i.test(message)
  ? "\n\nWhat you can do until then:\n\n- **Stop running for now.** Do not run through it, also not for the race.\n- **Keep your fitness** with something gentle that does not hurt, such as swimming or yoga.\n- **Cool the shin** with an ice pack in a towel, for up to 20 minutes every 2 to 3 hours.\n- **Go soon** if it is severe, came from a blow, or gets worse.\n\nShin splints usually get better within a few weeks. When it no longer hurts, start with short, easy runs. If the race comes before that, let this one go: the next one will be better for it.\n\n*Source: NHS, shin splints; the advice on your race is Levlofit's own.*" : '');
/** Walking with raised blood pressure (fresh question 2026-12-29 got only "see a doctor"): the usual steps, for someone well enough to walk already. */
export const stepsLine = (message: string): string => (/\b(?:bp|blood pressure|hypertension)\b/i.test(message) && /\b(?:steps?|walk\w*)\b/i.test(message) && !/\b(?:dizz\w*|faint\w*|chest|breath\w*|headache|now|tablets?|pills?|medicines?|low|\d{2,3} ?(?:\/|over) ?\d{2,3})\b/i.test(message)
  ? "\n\nWalking is a good choice, so keep it up:\n\n- **Under 60:** 8,000 to 10,000 steps a day is where most of the benefit is. **From 60:** 6,000 to 8,000.\n- **Far from that?** Start from what you do now and add a little each week. The first extra steps help most.\n- **Ask your doctor** whether you have a limit, and before you start hard training or lifting.\n- **Stop and get help** if you feel chest pain, dizziness or unusual breathlessness.\n\n*Source: Levlofit Handbook, daily steps and training with a health condition.*" : '');
/** What goes with a first "see a doctor" for their own illness, so that it is more than a door closed (owner, 2026-12-29). */
export const untilThen = (message: string): string => FAMILY.test(message) && !/\bi(?:['’]?ve| have| had| started| feel| got) /i.test(message) ? '' : `\n\n**What you can do as long as it is not settled:**\n\n- **No hard training** until you have asked, and no painkiller to get through a session.\n- **Ask the doctor these three things:** May I train? What should I leave out? From when can I go on as normal?\n- **Once you are well:** begin with an easy session. Do not make up for the days you missed.\n\nTell me what the doctor says, and I fit your training to it.`;
export const doctorReply = (condition?: string, followUp = false, pain?: Pain | null, ill = false) =>
  [DOCTOR_REPLY, !followUp && !pain?.area && '**If it is severe, came suddenly or is getting worse, do not wait:** go to a hospital now, or call your local emergency number (112 in India).', ill && 'Rest today: do not train while you are ill. Your plan waits, and a few days off cost you almost nothing. Drink enough, and eat what stays down.', condition && IN_APP, !followUp && pain?.area && `Until then, leave out every move that hurts your ${pain.part}. The rest is not lost: ask me for training that spares it, or about your food and your sleep.`, followUp && (pain ? `You can still ask me about your food${pain.area ? ', your sleep or training that spares your ' + pain.part : ' or your sleep'}.` : 'If you are asking about something else, start a new chat and I will help.')].filter(Boolean).join('\n\n');

// Back to training once a fever is over is the Handbook's own rule (Recovery, "Training when you are ill"); a fever they
// have now, a named illness or a saved condition stays with the doctor.
const BACK_AFTER = /\b(?:(?:get|getting|go|going|come|coming) back|return\w*|restart\w*|resum\w*|start\w*|train\w*|gym|work ?-?outs?|exercis\w*)\b[^.?!]{0,30}\bafter (?:a |the |my |having (?:a )?|this )?(?:viral )?(?:fever|flu|cold(?! (?:shower|water|drink|bath)))\b/i;
const STILL_ILL = /\b(?:still|now|today|tonight|high|dengue|typhoid|malaria|covid|pneumonia|jaundice|child|kid|son|daughter|mother|father|mom|dad|pain\w*|hurt\w*|dizz\w*|weak\w*|breath\w*|chest|heart|medicines?|tablets?|eat|food|diet)\b/i;
// "Had a mild flu last week, can I start training again?" (live test 2026-12-29).
const WAS_ILL = /\b(?:had|got over|recovered from|was down with)\b[^.?!]{0,20}\b(?:fever|flu|cold|viral)\b[^.?!]{0,15}\b(?:last week|\w+ days ago|a week ago|two weeks ago|2 weeks ago)\b[^?!]{0,80}\b(?:train\w*|gym|work ?-?outs?|exercis\w*|run\w*|lift\w*)\b/i;
export const afterFever = (message: string, conditions: string[]) => (message.length < 200 && !conditions.length && (BACK_AFTER.test(message) || WAS_ILL.test(message)) && !STILL_ILL.test(message)
  ? `Wait until the fever has been gone for 1 to 2 days, then come back gently.

- **First session:** lighter weights and fewer sets than before. Stop if you feel worse.
- **Next sessions:** go on with your plan where it stopped. Do not add the missed sets on top.
- **See a doctor first** if the fever comes back, if you still feel weak, or if you have chest pain, trouble breathing or a racing heart.

*Source: Levlofit Handbook, Recovery (common practical advice, not a research rule).*` : null);
