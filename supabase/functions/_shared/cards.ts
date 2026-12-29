// The engine's own decision for an everyday coaching question: the card (cards-data.ts) whose phrasings are nearest to the message.
// A clear match is the answer itself; a near one goes to the AI as the coach's decision, so the AI only words it. No topic regex to
// maintain: a new topic is one more card. Pure functions, no I/O.
import { ASKS, OTHER } from './cards-asks.ts';
import { type Card, CARDS } from './cards-data.ts';
import type { Person } from './real-life.ts';

const STOP = new Set(`a an the i im ive id me my we our you your he she it its is are am be been was were do does did done can could should shall will would may might must to of for in on at by with from as and or but if so than then that this these those there here have has had
 get got getting really very just also any some please tell bro bhai sir hey hi hello coach ok okay kya hai hu hoon ho ka ki ke ko se me mein mai main kar karu karna chahiye kaise kitna kitne kitni mujhe mera meri aur ya par tak jau jana what how which when why who know about need want like good best better right properly correctly correct think feel much many lot explain explained meaning mean today tomorrow yesterday now aaj kal use using take taking day days thing`.split(/\s+/));
const SAME: [RegExp, string][] = [
  [/\b(push|pull|chin|sit) ?-? ?ups?\b/g, '$1up'], [/\bsetting\b/g, 'aim'], [/\bmuscle ?-?ups?\b/g, 'muscleup'], [/\bv ?-?o ?2 ?-?max\b/g, 'vo2max'],
  [/\bwork(?:ing)? ?-?outs?\b|\bexerci[sc]\w*\b|\btraining\b|\btrain(?:ed|s)?\b/g, 'train'], [/\bprogram(?:me)?s?\b|\broutines?\b/g, 'plan'],
  [/\b(?:lose|losing|lost|reduce|drop) (?:some |my |the |\d+ ?)?(?:kgs? |kilos? )?(?:weight|fat|kgs?|kilos?)\b|\b(?:weight|fat)[- ]loss\b|\bburns? fat\b/g, 'fatloss'],
  [/\bheavier\b|\bincrease (?:the |my )?weights?\b/g, 'heavier'], [/\btired\b|\bexhausted\b|\bfatigued?\b/g, 'tired'], [/\bpictures?\b|\bpics?\b/g, 'photo'], [/\btravell?ing\b|\btravels?\b|\btrip\b/g, 'travel'],
  [/\brestaurants?\b|\bhotel\b|\bdhaba\b|\beat(?:ing)? (?:out|outside)\b/g, 'restaurant'], [/\bmarriage\b|\bshaadi\b|\bweddings?\b/g, 'wedding'], [/\bpaani\b|\bpani\b/g, 'water'], [/\bshould(?:er)s?\b/g, 'shoulder'], [/\bstomach\b|\btummy\b|\bpet\b|\bbelly\b/g, 'belly'],
];
const stem = (w: string) => (w.length < 5 ? w.replace(/(?<=[a-z]{2}[^s])s$/, '') : w.replace(/ies$/, 'y').replace(/(?:ings?|ers?|ed|es|s|ly)$/, ''));
export const words = (s: string): string[] => {
  let t = s.toLowerCase().replace(/[’‘]/g, "'").replace(/n't\b/g, 'nt').replace(/'\w+/g, '');
  for (const [re, to] of SAME) t = t.replace(re, to);
  return t.replace(/[^a-z0-9 ]+/g, ' ').split(/\s+/).filter((w) => w && !STOP.has(w)).map(stem);
};

type Said = { card: Card; bag: Set<string> };
/** Holds the questions other parts of the app answer: nearest to it means no card. */
const NONE: Card = { id: 'none', ask: OTHER.replace(/\n/g, ''), say: '', src: [] };
const ALL = [...CARDS, NONE];
const SAID: Said[] = ALL.flatMap((card) => `${card.ask}|${ASKS[card.id] ?? ''}`.split('|').filter(Boolean).map((a) => ({ card, bag: new Set(words(a)) })));
/** How many phrasings of each card hold a word. */
const uses = new Map<Card, Map<string, number>>(ALL.map((c) => [c, new Map()]));
for (const { card, bag } of SAID) for (const w of bag) uses.get(card)!.set(w, (uses.get(card)!.get(w) ?? 0) + 1);
const seenIn = new Map<string, number>();
for (const m of uses.values()) for (const w of m.keys()) seenIn.set(w, (seenIn.get(w) ?? 0) + 1);
/** Rare words decide; a word no card knows counts as much as the rarest, so an unknown subject pulls the match down. */
const weight = (w: string) => Math.log(1 + CARDS.length / (seenIn.get(w) ?? 1));
const size = (b: Set<string>) => Math.sqrt([...b].reduce((n, w) => n + weight(w) ** 2, 0));

/** The cards nearest to a message, best first: half the nearest phrasing, half how much of the message the whole card covers. [skip] leaves one phrasing out, for the test; [known]: words no card knows do not count. */
export function nearCards(message: string, skip = -1, known = false): { card: Card; score: number }[] {
  const q = new Set(words(message).filter((w) => !known || seenIn.has(w))), len = size(q), best = new Map<Card, number>();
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
const HURT = /\b(?:pain(?!ing? from)\w*|hurt\w*|swollen|swelling|injur\w*|sprain\w*|dizz\w*|faint\w*|pregnan\w*|surgery|operation|fractur\w*|dard|numb\w*|(?:can(?:no|['’]?)t|cannot) feel|steroids?|fever|bukhar|throat|heart (?:condition|disease|problem|attack)|kidneys?|liver|asthma\w*|hit on|(?:sugar|bp) (?:is )?\d+|tingl\w*|medicines?|tablets?|insulin)\b/i;
const OWN = "Levlofit's own coaching guidance";
const FOODS = 'eggs|chicken|fish|curd|paneer|milk|buttermilk|soya|tofu|peanuts|dal|chana|ghee', LIST = new RegExp(`\\b(?:${FOODS})(?:, (?:${FOODS}))*(?:,? (?:or|and) (?:${FOODS}))?\\b`, 'g');
/** The text without the foods they do not eat, or null when a list would be empty. */
function theirFoods(text: string, names: (t: string) => boolean): string | null {
  let empty = false;
  const out = text.replace(LIST, (l) => {
    const all = l.split(/,? (?:or|and) |, /), keep = all.filter((f) => !names(f));
    if (!keep.length) empty = true;
    return keep.length === all.length ? l : keep.length > 1 ? `${keep.slice(0, -1).join(', ')} or ${keep.at(-1)}` : keep[0] ?? '';
  });
  return empty || names(out) ? null : out;
}
/** Whether a card suits this person: joints, conditions, a light plan, a hold. */
export const suits = (c: Card, p: Person): boolean => !p.hold && !(c.hard && (p.light || p.health && !p.conditions.length)) && !(p.pain && c.loads) && !(c.loads && (p.body.rules.injury.any && !p.body.rules.injury.areas.size || c.loads.some((a) => p.body.rules.injury.areas.has(a)))) && !(c.not?.some((x) => p.conditions.includes(x)));
const written = (c: Card, p: Person) => { const t = theirFoods(c.say, p.names); return t && `${t}\n\n*Source: ${c.from ? `${c.from}; Levlofit Handbook` : OWN}.*`; };

// Measured on every phrasing left out in turn (cards.test.ts): at these marks about 94 of 100 sure answers are the right card.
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
/** The coach's decision for this message: [sure] is the answer itself, otherwise the AI picks from [near] and words it. */
export function decide(message: string, p: Person): Decision | null {
  if (message.length > 600 || HURT.test(message)) return null;
  const all = nearCards(message), [a, b] = all, own = a ? words(message).filter((w) => uses.get(a.card)!.has(w)) : [];
  // One shared word is a subject only when it is nearly the whole message ("detox?") and belongs to that card.
  const sole = own.length < 2 && ((seenIn.get(own[0]) ?? 9) > 2 || a.score < SURE), firm = !!a && a.card !== NONE && a.score >= NEAR && !sole;
  const sure = firm && a.score >= SURE && a.score - (b?.score ?? 0) >= MARGIN;
  if (a?.card === NONE && a.score >= SURE) return null;
  const list = sure ? [a] : [...(firm ? all.filter((x) => x.score >= Math.max(NEAR, a.score - MARGIN)) : []), ...loosely(message)];
  const fit = [...new Set(list.map((x) => x.card))].filter((c) => c !== NONE && suits(c, p)).map((c) => ({ card: c, text: written(c, p) })).filter((x): x is { card: Card; text: string } => !!x.text).slice(0, 3);
  if (!fit.length) return null;
  return { id: fit[0].card.id, sure, firm: firm && fit[0].card === a.card, text: fit[0].text, src: fit[0].card.src, near: fit.map((x) => ({ id: x.card.id, text: x.text })) };
}
const sourceOf = (text: string) => text.slice(text.lastIndexOf('*Source: '));
/** What the AI has to word: the engine decided, so it adds no verdict or figure of its own. */
export const decisionRule = (near: Decision['near']) => `COACH'S DECISION (written by the app from the checked Handbook). If one of these answers their question, that is your answer: keep its verdict and its figures, say it in your own words in 2 to 6 short sentences, fit it to this person, and end with its mark, such as [C:${near[0].id}]. Never contradict them. If none is about their question, ignore them and write no mark.\n${near.map((n) => `[C:${n.id}] ${n.text.slice(0, n.text.lastIndexOf('*Source: ')).replace(/\s*\n+\s*/g, ' ').trim()}`).join('\n')}`;
/** The AI's text without the marks, and the source line of the decision it worded. */
export function takeMark(text: string, near: Decision['near']): { text: string; source: string | null } {
  const id = /\[C:([a-z0-9-]+)\]/.exec(text)?.[1], hit = near.find((n) => n.id === id);
  return { text: text.replace(/ ?\[C:[^\]\n]*\]/g, ''), source: hit ? sourceOf(hit.text) : null };
}
