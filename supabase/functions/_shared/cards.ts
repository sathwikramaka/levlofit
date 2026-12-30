// The engine's own decision for an everyday coaching question: the card (cards-data.ts) whose phrasings are nearest to the message.
// A clear match is the answer itself; a near one goes to the AI as the coach's decision, so the AI only words it. No topic regex to
// maintain: a new topic is one more card. Pure functions, no I/O.
import { ASKS, OTHER } from './cards-asks.ts';
import { type Card, CARDS } from './cards-data.ts';
import { SAVED } from './cards-saved.ts';
import { commonAnswer } from './common-answers.ts';
import { type Person, realLife } from './real-life.ts';

const STOP = new Set(`wrong student college engineer worker mother a an the i im ive id me my we our you your he she it its is are am be been was were do does did done can could should shall will would may might must to of for in on at by with from as and or but if so than then that this these those there here have has had
 get got getting really very just also any some please tell bro bhai sir hey hi hello coach ok okay kya hai hu hoon ho ka ki ke ko se me mein mai main kar karu karna chahiye kaise kitna kitne kitni mujhe mera meri aur ya par tak jau jana what how which when why who know about need want like good best better right properly correctly correct think feel much many lot explain explained meaning mean today tomorrow yesterday now aaj kal use using take taking day days thing`.split(/\s+/));
const SAME: [RegExp, string][] = [
  [/\b(push|pull|chin|sit) ?-? ?ups?\b/g, '$1up'], [/\bsetting\b/g, 'aim'], [/\bmuscle ?-?ups?\b/g, 'muscleup'], [/\bv ?-?o ?2 ?-?max\b/g, 'vo2max'],
  [/\bwork(?:ing)? ?-?outs?\b|\bexerci[sc]\w*\b|\btraining\b|\btrain(?:ed|s)?\b/g, 'train'], [/\bprogram(?:me)?s?\b|\broutines?\b/g, 'plan'],
  [/\b(?:lose|losing|lost|reduce|drop) (?:some |my |the |\d+ ?)?(?:kgs? |kilos? )?(?:weight|fat|kgs?|kilos?)\b|\b(?:weight|fat)[- ]loss\b|\bburns? fat\b/g, 'fatloss'],
  [/\bfast(?:ing|ed)\b|\bupvaas\b|\bvrat\b/g, 'upvas'], [/\b\d{3,4} (?:k?cals?|calories)\b/g, 'littlefood'], [/\b(?:not|no|never|nt) (?:getting |feeling |be |any )?sore(?:ness)?\b/g, 'unsore'],
  [/\bheavier\b|\bincrease (?:the |my )?weights?\b/g, 'heavier'], [/\btired\b|\bexhausted\b|\bfatigued?\b/g, 'tired'], [/\bpictures?\b|\bpics?\b/g, 'photo'], [/\btravell?ing\b|\btravels?\b|\btrip\b/g, 'travel'],
  [/\brestaurants?\b|\bhotel\b|\bdhaba\b|\beat(?:ing)? (?:out|outside)\b/g, 'restaurant'], [/\bmarriage\b|\bshaadi\b|\bweddings?\b/g, 'wedding'], [/\bpaani\b|\bpani\b/g, 'water'], [/\bshould(?:er)s?\b/g, 'shoulder'], [/\bstomach\b|\btummy\b|\bpet\b|\bbelly\b/g, 'belly'],
];
const stem = (w: string) => (w.length < 5 ? w.replace(/(?<=[a-z]{2}[^s])s$/, '') : w.replace(/ies$/, 'y').replace(/(?:ings?|ers?|ed|es|s|ly)$/, '').replace(/([bdgmnprt])\1$/, '$1'));
export const words = (s: string): string[] => {
  let t = s.toLowerCase().replace(/[’‘]/g, "'").replace(/n't\b/g, 'nt').replace(/'\w+/g, '');
  for (const [re, to] of SAME) t = t.replace(re, to);
  return t.replace(/[^a-z0-9 ]+/g, ' ').split(/\s+/).filter((w) => w && !STOP.has(w)).map(stem);
};

type Said = { card: Card; ask: string; bag: Set<string> };
/** Holds the questions other parts of the app answer: nearest to it means no card. */
const NONE: Card = { id: 'none', ask: OTHER.replace(/\n/g, ''), say: '', src: [] };
export const VIA: Card[] = SAVED.trim().split('\n').map((ask) => { const via = ask.split('|')[0]; return { id: `saved-${words(via).join('-')}`, ask, say: '', src: [], via }; });
export const VIA_ASKS = VIA.map((c) => c.via!);
const ALL = [...CARDS, ...VIA, NONE];
export const SAID: Said[] = ALL.flatMap((card) => `${card.ask}|${ASKS[card.id] ?? ''}`.split('|').filter(Boolean).map((a) => ({ card, ask: a, bag: new Set(words(a)) })));
/** How many phrasings of each card hold a word. */
const uses = new Map<Card, Map<string, number>>(ALL.map((c) => [c, new Map()]));
for (const { card, bag } of SAID) for (const w of bag) uses.get(card)!.set(w, (uses.get(card)!.get(w) ?? 0) + 1);
const seenIn = new Map<string, number>();
for (const m of uses.values()) for (const w of m.keys()) seenIn.set(w, (seenIn.get(w) ?? 0) + 1);
/** A word no card knows, one letter away from a single one they do ("cutt", "excercise"): that word. */
const near1 = (a: string, b: string): boolean => {
  if (Math.abs(a.length - b.length) > 1 || a[0] !== b[0]) return false;
  let i = 0; while (i < a.length && a[i] === b[i]) i++;
  const x = a.slice(i), y = b.slice(i);
  return x.slice(1) === y || x === y.slice(1) || x.slice(1) === y.slice(1) || x.length > 1 && x[0] === y[1] && x[1] === y[0] && x.slice(2) === y.slice(2);
};
const typo = (w: string): string => { if (w.length < 4 || seenIn.has(w) || /\d/.test(w)) return w; const once = w.replace(/(.)\1/g, '$1'); if (seenIn.has(once)) return once; const k = [...seenIn.keys()].filter((x) => x.length > 2 && near1(w, x)); return k.length === 1 ? k[0] : w; };
/** Rare words decide; a word no card knows counts as much as the rarest, so an unknown subject pulls the match down. */
const weight = (w: string) => Math.log(1 + ALL.length / (seenIn.get(w) ?? 1));
const size = (b: Set<string>) => Math.sqrt([...b].reduce((n, w) => n + weight(w) ** 2, 0));

/** The cards nearest to a message, best first: half the nearest phrasing, half how much of the message the whole card covers. [skip] leaves one phrasing out, for the test; [known]: words no card knows do not count. */
export function nearCards(message: string, skip = -1, known = false): { card: Card; score: number }[] {
  const q = new Set(words(message).map(typo).filter((w) => !known || seenIn.has(w))), len = size(q), best = new Map<Card, number>();
  if (!len) return [];
  SAID.forEach(({ card, bag }, i) => {
    if (i === skip) return;
    const shared = [...q].filter((w) => bag.has(w)).reduce((n, w) => n + weight(w) ** 2, 0);
    const score = shared ? shared / (len * size(bag)) : 0;
    if (score > (best.get(card) ?? 0)) best.set(card, score);
  });
  return [...best].map(([card, one]) => {
    const cover = [...q].reduce((n, w) => { const k = (uses.get(card)!.get(w) ?? 0) - (SAID[skip]?.card === card && SAID[skip].bag.has(w) ? 1 : 0); return n + weight(w) ** 2 * k / (k + 0.75); }, 0) / len ** 2;
    return { card, score: (one + cover) / 2 };
  }).sort((a, b) => b.score - a.score);
}

// A pain, an illness or a pregnancy in the message belongs to the health rules, except where the card is about just that.
const HURT = /\b(?:eating disorder|anorexi\w*|bulimi\w*|stiff(?:ness)? (?:\w+ ){0,2}(?:knees?|ankles?|shoulders?|wrists?|elbows?|hips?|neck)|(?:knees?|ankles?|shoulders?|wrists?|elbows?|hips?|neck) (?:\w+ ){0,2}stiff\w*|pain(?!ing? from)\w*|hurt\w*|swollen|swelling|injur\w*|sprain\w*|dizz\w*|faint\w*|pregnan\w*|surgery|operation|fractur\w*|dard|numb\w*|(?:can(?:no|['’]?)t|cannot) feel|steroids?|fever|bukhar|throat|heart (?:condition|disease|problem|attack)|kidneys?|liver|asthma\w*|hit on|(?:sugar|bp) (?:is )?\d+|tingl\w*|medicines?|tablets?|insulin)\b/i;
// A condition, a medicine or a child makes it another question than the everyday one a saved answer is for.
const NOT_EVERYDAY = /\b(?:hernia|thyr\w*|diabet\w*|insulin|pcos|pcod|tablets?|medicines?|medication|disease|conditions?|cholesterol|gout|uric|arthritis|migraine|cancer|asthma|epilep\w*|gas|acidity|ibs|allerg\w*|bab(?:y|ies)|child(?:ren)?|(?<!\b(?:college|with \d|have \d|of \d|two|three) )kids?|sons?|daughters?|teen\w*|i(?:['’]?m| am) 1[0-7]\b(?! (?:kg|kgs|kilos?|weeks?|days?|months?))|(?:[1-9]|1[0-7])[- ]?(?:year|yr)s?[- ]old|breastfeed\w*|shaky|shak(?:e|ing)|vomit\w*|blood|starv\w*|caffeine|i (?:just )?(?:ate|will eat|lost)|is left)\b/i;
/** A saved answer is the whole answer only when nearly every word of the question is one of its own. */
const covers = (c: Card, message: string) => { const w = [...new Set(words(message).map(typo))], odd = w.filter((x) => !uses.get(c)!.has(x)); return odd.length === 0 || w.length > 3 && odd.length * 3 <= w.length; };
const OWN = "Levlofit's own coaching guidance";
const FOODS = 'eggs|chicken|fish|curd|paneer|milk|buttermilk|soya|tofu|peanuts|dal|chana|ghee', LIST = new RegExp(`\\b(?:${FOODS})(?:, (?:${FOODS}))*(?:,? (?:or|and) (?:${FOODS}))?\\b`, 'g');
/** The text without the foods they do not eat, or null when a list would be empty. */
function theirFoods(text: string, names: (t: string) => boolean): string | null {
  let empty = false;
  // A bullet that is only about a food they leave out goes; the other points still stand.
  const lines = text.split('\n'), kept = lines.filter((l) => !/^- /.test(l) || !names(l) || theirFoods(l.slice(2), names) !== null);
  if (kept.length < lines.length) return kept.filter((l) => /^- /.test(l)).length > 1 ? theirFoods(kept.join('\n'), names) : null;
  const out = text.replace(LIST, (l) => {
    const all = l.split(/,? (?:or|and) |, /), keep = all.filter((f) => !names(f));
    if (!keep.length) empty = true;
    return keep.length === all.length ? l : keep.length > 1 ? `${keep.slice(0, -1).join(', ')} or ${keep.at(-1)}` : keep[0] ?? '';
  });
  return empty || names(out) ? null : out;
}
/** Whether a card suits this person: joints, conditions, a light plan, a hold. */
export const suits = (c: Card, p: Person): boolean => !p.hold && !(c.hard && (p.light || p.health && !p.conditions.length)) && !(p.pain && c.loads) && !(c.loads && (p.body.rules.injury.any && !p.body.rules.injury.areas.size || c.loads.some((a) => p.body.rules.injury.areas.has(a)))) && !(c.not?.some((x) => p.conditions.includes(x)));
/** What the app itself answers to [q], for this person. */
export const savedFor = (q: string, p: Person): string | null => { const a = p.body.rules.injury.areas; return realLife(q, p) ?? commonAnswer(q, { health: p.health, conditions: p.conditions, badBack: a.has('lowerBack'), injured: a.size > 0, age: p.age, names: p.names }); };
const written = (c: Card, p: Person) => { if (c.via) return savedFor(c.via, p); const t = theirFoods(c.say, p.names); return t && `${t}\n\n*Source: ${c.from ? `${c.from}; Levlofit Handbook` : OWN}.*`; };

// Measured on every phrasing left out in turn (cards.test.ts): at these marks about 94 of 100 sure answers are the right card.
export const SHORT = 5; // words that carry meaning
export const SURE = 0.45, NEAR = 0.3, MARGIN = 0.15, LOOSE = 0.35;
export type Decision = { id: string; sure: boolean; /** Near enough to stand in when the AI is out. */ firm: boolean; text: string; src: string[]; /** For the AI: the nearest cards, best first. */ near: { id: string; text: string }[] };
/** A long story, read part by part and by the words the cards know: the cards the AI may pick from. */
function loosely(message: string): { card: Card; score: number }[] {
  const best = new Map<Card, number>();
  for (const part of [message, ...message.split(/[.?!,;\n]+| (?:but|because|and|so|or|lekin|aur|kyunki) /i)]) {
    if (new Set(words(part).filter((w) => seenIn.has(w))).size < 2) continue;
    const all = nearCards(part, -1, true), none = all.find((x) => x.card === NONE)?.score ?? 0;
    for (const x of all.filter((x) => x.card !== NONE && x.score >= Math.max(LOOSE, none - MARGIN)).slice(0, 2)) if (x.score > (best.get(x.card) ?? 0)) best.set(x.card, x.score);
  }
  return [...best].map(([card, score]) => ({ card, score })).sort((a, b) => b.score - a.score);
}
/** "I am 28, office worker, how to lose belly fat?": the one part that asks, when it names its card clearly and no other part does. */
function asked(message: string): Card | null {
  const parts = message.split(/[.?!,;\n]+| (?:but|because|and|so|or|lekin|aur|kyunki) /i).filter((x) => words(x).length);
  if (parts.length < 2) return null;
  const clear = new Set<Card>();
  for (const part of parts) {
    const [a, b] = nearCards(part), known = a ? words(part).map(typo).filter((w) => uses.get(a.card)!.has(w)).length : 0;
    if (a && known > 1 && a.score >= SURE && a.score - (b?.score ?? 0) >= MARGIN && (!a.card.via || covers(a.card, part))) clear.add(a.card);
  }
  const [c] = clear;
  // "Slept 4 hours. Something to wake my body up": they want something made, not the answer to the first part.
  if (parts.some((x) => /\b(?:something|give me|make me|suggest|show me|plan (?:a|an|my|me|the))\b/i.test(x) && !clear.has(nearCards(x)[0]?.card))) return null;
  return clear.size === 1 && c !== NONE ? c : null;
}
const one = (c: Card, message: string, p: Person): Decision | null => {
  const other = NOT_EVERYDAY.exec(message)?.[0].toLowerCase(), text = suits(c, p) && !(c.via && other && !c.ask.toLowerCase().includes(other)) ? written(c, p) : null;
  return text ? { id: c.id, sure: true, firm: true, text, src: c.src, near: [{ id: c.id, text }] } : null;
};
/** The checked answer of a topic the AI picked (route.ts), when it fits this person and nothing in the message makes it another question. */
export const routed = (c: Card, message: string, p: Person): Decision | null => (message.length > 1000 || NOT_EVERYDAY.test(message) && !c.ask.toLowerCase().includes(NOT_EVERYDAY.exec(message)![0].toLowerCase()) ? null : one(c, message, p));
const ILLNESS: Record<string, string> = { kidney: 'a kidney problem', hypertension: 'high blood pressure', diabetes: 'diabetes', thyroid: 'a thyroid problem', pregnancy: 'a pregnancy' };
const JOINT: Record<string, string> = { lowerBack: 'back' };
/**
 * The topic is clear, but its answer is not for this person: then the engine says so and what to do now. The AI must not get it
 * (new questions, 2026-12-29: hard intervals and supplement doses for people the engine had held back).
 */
export function unfit(c: Card, p: Person): string | null {
  const area = c.loads && [...p.body.rules.injury.areas].find((a) => c.loads!.includes(a)), ill = c.not?.find((x) => p.conditions.includes(x)), end = `\n\n*Source: ${OWN}.*`;
  if (p.hold || suits(c, p)) return null;
  if (ill) return `**Ask your doctor about this one first.** You told me about ${ILLNESS[ill] ?? 'a health condition'}, and the usual advice on this is written for people without it.\n\n- **Until then:** change nothing in what you eat, drink or take because of a general tip.\n- **Ask them:** "Is this safe for me, and how much?" Take the packet or the exact name with you.\n- **What goes on as normal:** the sessions in your Train tab.\n\nTell me what they say, and we go on from there.${end}`;
  if (area) return `**Your ${JOINT[area] ?? area} comes first: this loads it, and you told me about an injury there.**\n\n- **Now:** train the rest of your body. Your plan already leaves out the moves that load it.\n- **Ready to try again** when daily life and your normal sessions feel fine. Then start with half of what you did before, and see how the next morning feels.\n- **Still sore after two easier weeks,** or it swells or gives way? See a doctor or physiotherapist.\n\nWhen it is better, tap **My injury is better** in the Train tab. How does it feel today?${end}`;
  return p.light || p.health ? `**Easy work first: your health answers keep your training light for now.**\n\n- **What you can do today:** your light session in the Train tab, or a walk at a pace where you can still talk.\n- **Make progress there:** a few more minutes, or one more easy day, before anything gets harder.\n- **Stop and get help** with chest pain, dizziness or unusual breathlessness.\n\nWhen your doctor says normal training is fine, tell the app in the Train tab. Then ask me this again and you get the full answer.${end}` : null;
}
/** Under 18: the plans are for adults, so no plan, diet or supplement from here (Handbook, Welcome). */
/** "I'm 16", "i'm a 16yo student", "16 year old here", "age 16": the person who writes, not their child, and no other number. */
const YOUNG = /\bi(?:['’]?m| am),? (?:(?:only|just|still|an?|now|turning) )*1[0-7](?![\d.,]\d|\d)(?!(?:st|nd|rd|th)\b)(?![ -]?(?:kgs?|kilos?|weeks?|days?|months?|min(?:ute)?s?|h(?:ou)?rs?|lbs?|pounds?|cms?|kms?|sessions?|reps?|stone|per ?cent|percent)\b|[ -]?%|[ -]?y(?:ea)?rs? (?!old))/i;
const AGED = /(?<!\b(?:was|at|since|from|until|till|over|under|above|below) (?:the )?)(?:\baged?:? 1[0-7]\b(?!\s?(?:-|to)\s?\d)|\b1[0-7][ -]?(?:yo|y\/o|y(?:ea)?rs?[ -]old)\b)/i, OTHERS = /\b(?:sons?|daughters?|brothers?|sisters?|kids?|child(?:ren)?|nephews?|nieces?|cousins?|friends?|he|she|his|her|they|their|was)\b/i;
export const saysYoung = (message: string): boolean => YOUNG.test(message) || AGED.test(message) && !OTHERS.test(message);
export const teenAnswer = (message: string): string | null => saysYoung(message) ? `**Levlofit's plans are for adults of 18 and over, so I set you no plan, no diet and no supplement.** Training itself is good for you at your age.\n\n- **Lift with a trained adult watching:** light weights first, good technique, no attempts at a maximum.\n- **It does not stop you growing.** Strength training makes young people stronger.\n- **Thin at your age?** You are still growing. Regular meals and enough sleep do more than any powder.\n- **Losing weight, supplements or worries about your body:** talk to your parents and your doctor first.\n\nIs there a coach or a teacher at your school or gym who can show you the moves?\n\n*Source: a review of youth strength training; Levlofit Handbook.*` : null;
/** The coach's decision for this message: [sure] is the answer itself, otherwise the AI picks from [near] and words it. */
// Back after a baby is not back after a holiday: "welcome back, start with squats" went to a new mother (emulator walk 2026-12-29).
const BIRTH = /\bpelvic floor\b|\bpost-?partum\b|\b(?:maternity|child ?birth|giving birth|c-?section|cesarean|caesarean)\b|\b(?:after|since|had|having) (?:my |a |the |our )?(?:baby|birth|delivery|newborn|pregnancy)\b|\bdelivery ke baad\b/i;
const MOVES = /\b(?:exerci[sc]\w*|train\w*|work ?outs?|gym|yoga|run\w*|jog\w*|walk\w*|lift\w*|squats?|core|abs|strength|fit|active|pelvic floor|start again|resume|(?:get|come|getting) back)\b/i;
const NOT_BIRTH = /\b(?:delivery (?:boy|guy|job|shift|work|partner)|food|eat\w*|diet|milk|breast\w*|protein|supplements?|pregnant|(?<!\b(?:after|since) (?:my |a |the |our )?)pregnancy|sleep\w*|my (?:wife|sister|friend|bhabhi))\b/i;
export const birthAnswer = (message: string): string | null => {
  const c = BIRTH.test(message) && MOVES.test(message) && !NOT_BIRTH.test(message) ? CARDS.find((x) => x.id === 'after-birth')! : null;
  return c && `${c.say}\n\n*Source: ${c.from}; Levlofit Handbook.*`;
};

export function decide(message: string, p: Person): Decision | null {
  const own = ALL.find((c) => c !== NONE && plainly(questionOf(c)) === plainly(message)); // sent back from didYouMean
  if (own) return one(own, message, p);
  if (message.length > 600 || HURT.test(message)) return null;
  const all = nearCards(message), [a, b] = all, shared = a ? words(message).filter((w) => uses.get(a.card)!.has(w)) : [];
  // One shared word is a subject only when it is nearly the whole message ("detox?") and belongs to that card.
  const sole = shared.length < 2 && ((seenIn.get(shared[0]) ?? 9) > 2 || a.score < SURE), firm = !!a && a.card !== NONE && a.score >= NEAR && !sole;
  const sure = firm && a.score >= SURE && a.score - (b?.score ?? 0) >= MARGIN && (shared.length > 1 || words(message).length < 2) && (!a.card.via || covers(a.card, message));
  if (a?.card === NONE && a.score >= SURE) return null;
  // The very words of one phrasing need no margin.
  const mine = new Set(words(message)), same = mine.size > 1 ? new Set(SAID.filter(({ bag }) => bag.size === mine.size && [...mine].every((w) => bag.has(w))).map((x) => x.card)) : new Set<Card>();
  const part = sure ? null : same.size === 1 && !same.has(NONE) ? [...same][0] : asked(message);
  // Found inside a longer message, a match was wrong too often on new questions (2 of 5, 2026-12-29): the AI's turn, or a question back.
  const long = words(message).length > SHORT && same.size !== 1;
  if (part) { const d = one(part, message, p); return d && long ? { ...d, sure: false } : d; }
  const list = sure ? [a] : [...(firm ? all.filter((x) => x.score >= Math.max(NEAR, a.score - MARGIN)) : []), ...loosely(message)];
  const other = NOT_EVERYDAY.exec(message)?.[0].toLowerCase();
  const fit = [...new Set(list.map((x) => x.card))].filter((c) => c !== NONE && suits(c, p) && !(c.via && other && !c.ask.toLowerCase().includes(other))).map((c) => ({ card: c, text: written(c, p) })).filter((x): x is { card: Card; text: string } => !!x.text).slice(0, 3);
  if (!fit.length) return null;
  return { id: fit[0].card.id, sure: sure && !long, firm: firm && fit[0].card === a.card, text: fit[0].text, src: fit[0].card.src, near: fit.map((x) => ({ id: x.card.id, text: x.text })) };
}
const sourceOf = (text: string) => text.slice(text.lastIndexOf('*Source: '));
/** What the AI has to word: the engine decided, so it adds no verdict or figure of its own. */
export const decisionRule = (near: Decision['near']) => `COACH'S DECISION (written by the app from the checked Handbook). If one of these answers their question, that is your answer: keep its verdict and its figures, say it in your own words in 2 to 6 short sentences, fit it to this person, and end with its mark, such as [C:${near[0].id}]. Never contradict them. If none is about their question, ignore them and write no mark.\n${near.map((n) => `[C:${n.id}] ${n.text.slice(0, n.text.lastIndexOf('*Source: ')).replace(/\s*\n+\s*/g, ' ').trim()}`).join('\n')}`;
/** The AI's text without the marks, and the source line of the decision it worded. */
export function takeMark(text: string, near: Decision['near']): { text: string; source: string | null } {
  const id = /\[C:([a-z0-9-]+)\]/.exec(text)?.[1], hit = near.find((n) => n.id === id);
  return { text: text.replace(/ ?\[C:[^\]\n]*\]/g, ''), source: hit ? sourceOf(hit.text) : null };
}
/** The question a topic stands for, as a person would ask it. */
export const questionOf = (c: Card) => { const q = (c.via ?? c.ask.split('|')[0]).trim().replace(/\bi\b/g, 'I'); return q[0].toUpperCase() + q.slice(1) + (/[.?!]$/.test(q) ? '' : '?'); };
const plainly = (t: string) => t.toLowerCase().replace(/[^\p{L}\p{M}\d]+/gu, ' ').trim();
/** With no AI to read a long message: the nearest questions the app can answer, for them to pick. Sent back, each finds its own card. */
export const didYouMean = (near: Decision['near']) => `I cannot reach the AI right now, so I cannot read your whole message. These I can answer without it. Send me the one you mean:\n\n${near.map((n) => `- ${questionOf(ALL.find((c) => c.id === n.id)!)}`).join('\n')}`;
