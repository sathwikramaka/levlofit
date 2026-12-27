// What the AI says a food, a habit or a move does to the body must stand in something checked: the Handbook or the
// checked answers. What stands in neither is left out ("light cardio improves blood flow without draining glycogen").
import { HANDBOOK, tokens } from './handbook.ts';
import { COMMON } from './common-answers.ts';
import { BOLD_ANSWER, renumbered, withoutEmptyHeadings } from './red-flags.ts';

const DOES = /\b(?:improv\w*|increas\w*|boost\w*|enhanc\w*|reduc\w*|lower(?:s|ed|ing)?|rais(?:es|ed|ing)|rise[sn]?|prevent\w*|protect\w*|promot\w*|speed(?:s|ing)?|stimulat\w*|trigger\w*|caus(?:es?|ed|ing)|leads? to|mak(?:es|ing)|allow(?:s|ing)|lets|keeps|keeping|helps?|helping|support(?:s|ing)?|fuel(?:s|ing)?|burn(?:s|ing)|builds?|building|maintain\w*|preserv\w*|recruit\w*|activat\w*|replenish\w*|restor\w*|refill\w*|drain\w*|deplet\w*|spik\w*|slow(?:s|ing)|affect\w*|interfer\w*|provid(?:es|ing)|gives|giving|suppl(?:y|ies|ying)|needs?|requires?|strengthen\w*|loosen\w*|relax\w*|flush\w*|relie\w*|eas(?:es|ing)|minimi[sz]\w*|maximi[sz]\w*|optimi[sz]\w*|ensur\w*|contribut\w*|due to|because|damag\w*|compromis\w*|impair\w*|hinder\w*|blunt\w*|balanc(?:es|ing)|stabili[sz]\w*|target(?:s|ing)|(?:can|will|to) (?:only |also )?use|uses|absorb\w*|repairs?|grows?|adapts?|challeng\w*|engag\w*|work(?:s|ing) (?:the|your)|hits?|best|greatest|superior|(?:more|most|less|least) effective|ideal|optimal|better (?:for|than)|safer|gentler|easier on)\b/i;
const BODY = /\b(?:(?:your|the) body|muscles?|muscular|chest|glutes?|hamstrings?|quads?|quadriceps|calves|biceps|triceps|shoulders?|lats?|abs|abdominals?|fat|metaboli\w*|recover\w*|sleep\w*|blood|glycogen|energy|hormon\w*|probiotic\w*|joints?|spine|spinal|tendons?|ligaments?|bones?|injur\w*|immun\w*|hunger|hungry|appetite|satiety|full(?:er|ness)?|crav\w*|fib(?:re|er)s?|hypertrophy|strength|endurance|stamina|core|digest\w*|gut|inflam\w*|sore(?:ness)?|water retention|bloat\w*|mood|stress|perform\w*|calories?|tissue|circulation|oxygen|lactic|fatigue|tired\w*|range of motion|flexibility|mobility|postur\w*|stability|growth|adaptation|heart|lungs?|brain|focus|alert\w*|hydrat\w*|cramp\w*|protein synthesis|breakdown|pressure|nutrients?|vitamins?|minerals?|antioxidants?|weight loss|weight gain|leaner?|gains|risk|load\w*|imbalances?|testosterone|cortisol|insulin|swelling|stiff\w*)\b/i;
const NOT = /\b(?:no|not|never|nor|without|cannot|neither|hardly|myth)\b|n['’]t\b/i;
const SOURCED = /\[(?:H:|R\d|W\d)|\(Handbook: |https?:/i;
const SPLIT = /(?<=[.!?:][*_)]*)\s+(?![a-z])/;

const FILLER = /^(?:because|also|just|really|often|usually|actually|simply|overall)$/;
type Known = { words: Set<string>; not: boolean; nums: Set<string> };
let proof: Known[] | null = null;
const said = (s: string): Known => ({ words: new Set(tokens(s).filter((w) => !FILLER.test(w))), not: NOT.test(s), nums: new Set((s.replace(/(\d),(?=\d{3})/g, '$1').match(/\d+(?:\.\d+)?/g) ?? [])) });
/** The checked sentences, each with the one after it: a claim is often said over two. */
function checked(): Known[] {
  if (proof) return proof;
  const texts = [...HANDBOOK.passages.filter((p) => p.evidence !== 'disputed' && p.evidence !== 'unsourced').map((p) => p.text), ...COMMON.filter((c) => !/^Levlofit (?:Handbook|coaching)/.test(c.source)).flatMap((c) => [c.fact, c.answer ?? '', c.other ?? ''])];
  return proof = texts.flatMap(sentencesOf);
}
function sentencesOf(t: string): Known[] {
  const all = t.split(/(?<=[.!?;])\s+|\n+/).filter((x) => x.length > 15 && !/^\W*(?:claim|myth|people say|you may hear)\b/i.test(x)); // a myth is no proof of itself
  // Alone as well: a "no change" in the next sentence turned the one before it into its opposite.
  return all.flatMap((s, i) => (all[i + 1] ? [said(s), said(`${s} ${all[i + 1]}`)] : [said(s)]));
}
/** How much of a claim one checked place says, 0 to 1. */
export function support(claim: string, near: string[] = []): number {
  const c = said(claim);
  if (!c.words.size) return 1;
  let best = 0;
  for (const k of [...near.flatMap(sentencesOf), ...checked()]) {
    if (k.not !== c.not || [...c.nums].some((n) => !k.nums.has(n))) continue; // "20 to 25 g" is not backed by "0.25 g"
    let n = 0;
    for (const w of c.words) if (k.words.has(w)) n++;
    if (n / c.words.size > best) best = n / c.words.size;
  }
  return best;
}
const supported = support;
export const isClaim = (s: string) => DOES.test(s) && BODY.test(s);
export { SPLIT as SENTENCES, SOURCED };

// The reason hung on an instruction: "Keep the run short, so it does not drain you."
const REASON = /(?:,\s+(?:so(?: that)?|because|since|as (?:it|this|they)|which|helping|keeping|making|allowing|letting|giving|boosting|supporting|ensuring|reducing|improving|preventing|while (?:keeping|giving))\b|\s+(?:to|for) (?=(?:better |more |faster |your |the |improved |muscle |keep |help |support |boost |improve |maintain |protect |prevent |reduce |avoid |ensure |maximi[sz]e |optimi[sz]e |balance |fuel |give |allow |let |build |preserve |speed |promote |enhance |aid |replenish |restore |lower |raise |increase |stabili[sz]e |activate |target ))|\s+[–—]\s+|\s+-\s+|;\s+|,\s+and (?=(?:it|this|that|they|helps?|keeps?|supports?|reduces?|improves?|boosts?)\b))/gi;
/** The sentence up to the reason nobody checked, or '' when nothing useful is left. */
function withoutReason(s: string, bad: (x: string) => boolean): string {
  const end = /[.!?][*_)]*$/.exec(s)?.[0] ?? '';
  for (const m of [...s.matchAll(REASON)].reverse()) {
    const head = s.slice(0, m.index).replace(/[\s,;:–—-]+$/, '');
    if (bad(head)) continue;
    const words = head.replace(/^\W*(?:\*\*[^*]*\*\*:?|[^:]{0,30}:)\s*/, '').split(/\s+/).filter(Boolean).length;
    return words >= 3 && !/^\W*(?:this|that|it|these|those|they|if|when|while|because|since)\b/i.test(head) && (head.match(/\*\*/g) ?? []).length % 2 === 0 ? head + (end || '.') : '';
  }
  return '';
}

const N = '(\\d[\\d.,]*)', TO = '\\s*(?:[-\u2010-\u2014−]|to)\\s*';
const UNITS: [RegExp, string][] = [[/^(?:min|minutes?|mins)$/i, 'min'], [/^(?:h|hours?|hrs?)$/i, 'h'], [/^(?:seconds?|secs?|s)$/i, 's'], [/^days?$/i, 'day'], [/^(?:weeks?|wks?)$/i, 'week'], [/^months?$/i, 'month'], [/^(?:km|kilomet\w+)$/i, 'km'], [/^(?:kg|kilos?)$/i, 'kg'], [/^(?:°c|degrees)$/i, 'deg'], [/^steps$/i, 'step'], [/^(?:l|litres?|liters?)$/i, 'l'], [/^(?:km\/h|kmph)$/i, 'kmh'], [/^mm$/i, 'mm'], [/^(?:m|met(?:re|er)s?)$/i, 'm']];
const MEASURE = new RegExp(`(?<![\\d.,])${N}(?:${TO}${N})?[\\s-]*(km\\/h|kmph|minutes?|mins?|hours?|hrs?|h|seconds?|secs?|s|days?|weeks?|wks?|months?|km|kilomet\\w+|kg|kilos?|°c|degrees|steps|litres?|liters?|mm|l|m|met(?:re|er)s?)\\b`, 'gi');
const unit = (u: string) => UNITS.find(([re]) => re.test(u))?.[1] ?? u.toLowerCase();
const tidy = (s: string) => s.replace(/[*_]/g, '').replace(/[\u2010\u2011]/g, '-').replace(/[\u00a0\u202f\u2009]/g, ' ').replace(/(\d) (?=\d{3}\b)/g, '$1');
// "0.5 kg a week" is held to their plan's pace elsewhere (withPlanPace); "before the 8 pm cut-off" is a time somebody must have named.
const amounts = (s: string) => [...[...tidy(s).matchAll(/\b(\d{1,2})(?::(\d\d))? ?([ap])\.?m\b/gi)].map((m) => `${m[1]}${m[2] && m[2] !== '00' ? `:${m[2]}` : ''} ${m[3].toLowerCase()}m`), ...[...tidy(s).replace(/\bkg(?= (?:per|a|each|every) week)/gi, '').matchAll(MEASURE)].flatMap((m) => [m[1], m[2]].filter(Boolean).map((n) => `${n.replace(/,(?=\d{3})/g, '').replace(/[.,]+$/, '')} ${unit(m[3])}`))];
// A daily limit is a figure too: "less than 10 g of added sugar" (fresh questions 2026-12-24).
const STUFF = '(sugar|salt|sodium|fib(?:re|er)|caffeine|cholesterol|water|fluids?|sips?|sipping)', DOSE = '(\\d[\\d.,]*) ?(m?g|ml|grams?|tsp|teaspoons?|l(?:it(?:re|er)s?)?)\\b';
const limits = (s: string) => [...(/\bhydrat\w*/i.test(s) ? [...tidy(s).matchAll(/(\d[\d.,]*) ?(ml|l)\b/gi)].map((m) => [m[1], m[2], 'water']) : []), ...[...tidy(s).matchAll(new RegExp(`${DOSE}[^.?!\\n|]{0,30}\\b${STUFF}`, 'gi'))].map((m) => [m[1], m[2], m[3]]), ...[...tidy(s).matchAll(new RegExp(`\\b${STUFF}s?\\b[^.?!\\n|\\d]{0,30}${DOSE}`, 'gi'))].map((m) => [m[2], m[3], m[1]])]
  .map(([n, u, what]) => `${n.replace(/,(?=\d{3})/g, '').replace(/[.,]+$/, '')} ${/^m/i.test(u) ? u.toLowerCase() : u[0].toLowerCase()} ${what.toLowerCase().replace('fiber', 'fibre').replace(/^(?:fluids?|sips?|sipping)$/, 'water')}`);
// "2-3 slices of bread per day": an amount for every day that nobody gave.
const DAILY = /\b(\d+)(?:\s*(?:[-\u2010-\u2014]|to)\s*(\d+))? (?:[a-z-]+ ){0,2}?(slices?|cups?|servings?|scoops?|pieces?|eggs?|rotis?|glasses|bowls?|litres?|tablets?|bananas?|portions?)\b[^.?!\n]{0,40}\b(?:per|a|each|every|in a|one) day\b/gi;
const daily = (s: string) => [...tidy(s).matchAll(DAILY)].flatMap((m) => [m[1], m[2]].filter(Boolean).map((n) => `${n} ${m[3].toLowerCase().replace(/s$/, '')}`));
const COOKING = /\b(?:boil\w*|simmer\w*|soak\w*|fry|saut\w+|steam\w*|pressure|whistles?|blend\w*|bak(?:e|ing)|roast\w*|knead\w*|heat|cook\w*|kettle|microwave|marinat\w*|stir\w*|cover|simmering)\b/i, STORE = /\b(?:fridge|refrigerat\w*|stor(?:e|ed|age)|keeps?|room temperature|freez\w*|leftovers?|safe)\b/i;
// Small doses inside an instruction: "hold for 20 seconds", "walk for 10 minutes".
const small = (a: string) => { const [n, u] = a.split(' '); return u === 's' && Number(n) <= 90 || u === 'min' && Number(n) <= 15; };
// Everyday advice within what the Handbook says anyway: an easy walk of up to 30 minutes on some days, 7 to 9 hours of sleep ("a 20–30 min walk"
// on a rest day was cut and left one stretching line, fresh questions 2026-12-24).
const everyday = (a: string, s: string) => { const [n, u] = a.split(' '), x = Number(n);
  return /\b(?:walk\w*|cycling|yoga|stretch\w*|mobility|naps?|napping)\b/i.test(s) && !/\b(?:run\w*|sprint\w*|jog\w*|hiit|fasted)\b/i.test(s) && (u === 'min' && x <= 30 || u === 'day' && x <= 7) || u === 'h' && x >= 7 && x <= 9 && /\b(?:sleep|bed|nights?)\b/i.test(s); };
// Leaving a meal out is never the coach's advice.
const SKIPS = /\bskip(?:ping)? (?:(?:a|an|the|your|one|that|this) )?(?:evening |afternoon |next )?(?:snacks?|meals?|breakfast|lunch|dinner)\b/i;

/**
 * The AI's own sentences without what nothing checked backs: an effect on the body that stands in neither the Handbook nor
 * the checked answers, and a time, distance or weight that is not in what it was given ([known]: its prompt).
 * [cited] tells whether a Handbook mark is real. [near]: the Handbook passages it was given, general guidance included.
 * Runs on the AI's text before the app adds its own.
 */
export function withoutUnsupported(reply: string, known: string, cited: (id: string) => boolean, near: string[] = []): string {
  const support = (s: string) => supported(s, near);
  const given = new Set(amounts(known)), held = new Set([...limits(known), ...[...known.matchAll(/waterTargetMl"?:\s*(\d+)/g)].flatMap((m) => [`${m[1]} ml water`, `${Number(m[1]) / 1000} l water`])]);
  reply = withoutLooseTables(withoutWhyColumn(reply), (r) => amounts(r).some((x) => !given.has(x) && !small(x)) || limits(r.replace(/\|/g, ' ')).some((x) => !held.has(x)) || /\d ?(?:%|mg|g|kcal)\b|\d ?%/i.test(r) || isClaim(r) && support(r) < 0.6);
  const real = (s: string) => [...s.matchAll(/\[H:([^\]]+)\]/g)].some((m) => cited(m[1].split(/[,\s]/)[0])) || /\[[RW]\d|https?:/i.test(s);
  const number = (s: string) => { const a = amounts(s);
    // "A 3-minute dead hang", "1–3 rest days after a race", "350 g of chicken per day" (fresh questions 2026-12-24).
    if (/\b(?:hangs?|hanging|planks?|wall sits?|holds?|carr(?:y|ies))\b/i.test(s) && a.some((x) => / min$/.test(x) && !given.has(x))) return true;
    if ([...tidy(s).matchAll(/\b\d+ ?(?:[-\u2010-\u2014]|to) ?\d+ (?:full |complete )?rest days\b/gi)].some((m) => !known.includes(m[0]))) return true;
    if ([...tidy(s).matchAll(/\b(\d{2,4}) ?g(?:rams?)? (?:of )?((?:[a-z-]+ ){1,4}?)(?:per|a|each|every) day\b/gi)].some((m) => !/\b(?:protein|carb\w*|fat|fib\w*|sugar|salt)\b/i.test(m[2]) && !new RegExp(`\\b${m[1]} ?g\\b`).test(known))) return true;
    if (SKIPS.test(s) && !NOT.test(s)) return true;
    // "200 ml every 30 min" at a wedding: a drinking clock only where it was given.
    if ([...tidy(s).matchAll(/\b(\d+) ?ml\b[^.?!\n]{0,20}\b(?:every|per|each) (\d+) ?min/gi)].some((m) => !new RegExp(`\\b${m[1]} ?ml\\b[^\\n]{0,40}\\b${m[2]} ?min`, 'i').test(known))) return true;
    if (daily(s).some((x) => !new RegExp(`\\b${x}`, 'i').test(known))) return true;
    if (limits(s).some((x) => !held.has(x)) && !(COOKING.test(s) && !STORE.test(s))) return true;
    return a.length > 0 && !(COOKING.test(s) && !STORE.test(s)) && a.some((x) => !given.has(x) && !small(x) && !everyday(x, s)); };
  // "Yes, you can play football and still build muscle" is the coach's answer, no effect on the body.
  const plain = (s: string) => /^\W*(?:yes|sure|absolutely)?\W*you can\b[^.;:]{0,60}\b(?:and|while) (?:still )?(?:build(?:ing)?|gain(?:ing)?|los(?:e|ing)|keep(?:ing)?)\b/i.test(s) && !/\d|\b(?:because|since|which|thanks to|supplement\w*|fast\w*|starv\w*|skip\w*|only|without)\b/i.test(s);
  const claim = (s: string) => isClaim(s) && !plain(s) && !/\b(?:doctor|physio\w*|dietitian|stop|(?:not|un)[ -]?safe|unhealthy|risky|dangerous)\b/i.test(s) && support(s) < 0.6;
  const bad = (s: string) => claim(s) || number(s);
  const out: string[] = [];
  let cut = false, why = false, under = -1; // under: how far in the line stood that went; what hangs under it goes too
  for (const l of reply.split('\n')) {
    const deep = /^\s*/.exec(l)![0].length;
    if (under >= 0 && l.trim()) { if (deep > under) continue; under = -1; }
    // Under "Why this works:" every line is a claim.
    if (/^\s*(?:#+ .*|\*\*[^*]+\*\*:?\s*|[A-Z][^.!?]{2,50}:\s*)$/.test(l)) why = /\bwhy\b|\bbenefits?\b|\bhow it (?:works|helps)\b/i.test(l);
    if (/^\s*\||^\W*[A-Z]{4,}:|^\W*NOTE\b/.test(l)) { out.push(l); continue; }
    const mark = /^\s*(?:(?:[-*•>]|\d+[.)])\s+)?/.exec(l)![0], all = l.slice(mark.length).split(SPLIT), now = all.map((s, at) => {
      if (real(s) || /^\W*\[(?:H:|[RW]\d)/.test(all[at + 1] ?? '') && real(all[at + 1])) return s; // its own mark, or the one right after it
      if (why && /[a-z]{3}.* .* /i.test(s) && !/\b(?:your|plan|goal|log\w*)\b/i.test(s) && support(s) < 0.6) return '';
      if (!bad(s)) return s;
      const t = s.replace(/\s*\([^()]*\)/g, (m) => (bad(m) ? '' : m));
      return bad(t) ? withoutReason(t, bad) : t;
    // "That gives you steady movement", after the sentence it was about went.
    }).filter((s, at, x) => s.trim() && !(at && !x[at - 1].trim() && /^\W*(?:that|this|it|these|those|they)\b/i.test(s)));
    if (now.join(' ') === all.join(' ')) { out.push(l); continue; }
    cut = true;
    // A label with nothing left behind it goes too.
    if (/[a-z]{3}/i.test(now.join(' ').replace(/^\W*(?:\*\*[^*]*\*\*\s*[:–—-]?|[^:.]{0,40}:[*_]*)\s*$/, ''))) out.push(mark + now.join(' '));
    else if (/^\s*(?:[-*•]|\d+[.)])/.test(l)) under = deep;
  }
  if (!cut) return reply;
  // "Pick one of these:" whose list went, and "It uses the same lifts" with nothing before it.
  const was = reply.split('\n'), LIST = /^\s*(?:[-*•|]|\d+[.)])/, after = (x: string[], i: number) => x.slice(i + 1).find((y) => y.trim()) ?? '';
  const led = out.filter((l, i) => !(/:[*_\s]*$/.test(l) && !LIST.test(after(out, i)) && was.includes(l) && LIST.test(after(was, was.indexOf(l)))));
  const text = renumbered(withoutEmptyHeadings(was, led)).join('\n').replace(/\n{3,}/g, '\n\n').trim();
  return text.startsWith(reply.trim().slice(0, 25)) ? text : text.replace(/^(?:it|this|that|they|these|those|instead|also|however|but|so|otherwise)\b[^.!?\n]*[.!?][*_)]*\s*/i, '').trim();
}
/** A table's "Why it matters" column holds nothing but claims. */
function withoutWhyColumn(reply: string): string {
  const rows = reply.split('\n');
  for (let i = 0; i < rows.length; i++) {
    if (!/^\s*\|/.test(rows[i]) || i && /^\s*\|/.test(rows[i - 1])) continue;
    const cells = (r: string) => r.trim().replace(/^\||\|$/g, '').split('|'), head = cells(rows[i]), drop = head.findIndex((h, c) => c > 0 && /\bwhy\b|\bbenefits?\b|\breason\b|\bhow it helps\b/i.test(h));
    if (drop < 0 || head.length < 3) continue;
    for (let k = i; k < rows.length && /^\s*\|/.test(rows[k]); k++) if (cells(rows[k]).length === head.length) rows[k] = `|${cells(rows[k]).filter((_x, c) => c !== drop).join('|')}|`;
  }
  return rows.join('\n');
}
/** A table that is no meal and no session, with a figure or a claim nobody checked in it ("Sodium | 700-1,200 mg"), goes whole. */
function withoutLooseTables(reply: string, bad: (row: string) => boolean): string {
  const rows = reply.split('\n'), out: string[] = [];
  for (let i = 0; i < rows.length; i++) {
    if (!/^\s*\|/.test(rows[i])) { out.push(rows[i]); continue; }
    let end = i; while (end < rows.length && /^\s*\|/.test(rows[end])) end++;
    const own = /\b(?:kcal|foods?|meals?|sets?|reps?|exercise|move|dose|session|day)\b/i.test(rows[i]);
    // "Spread | How to use | Quick tip": only the column with the claims goes, the list itself stays.
    const cells = rows.slice(i, end).map((r) => r.trim().replace(/^\||\|$/g, '').split('|')), clean = cells[0].map((_h, c) => c).filter((c) => !cells.slice(2).some((r) => bad(`| ${r[c] ?? ''} |`)));
    if (own || !rows.slice(i, end).some(bad)) out.push(...rows.slice(i, end));
    else if (clean[0] === 0 && clean.length > 1 && clean.length < cells[0].length) out.push(...cells.map((r) => `|${clean.map((c) => r[c] ?? '').join('|')}|`));
    else while (out.length && (!out.at(-1)!.trim() || !BOLD_ANSWER.test(out.at(-1)!) && /:[*_\s]*$|^\s*(?:#+ .*|\*\*[^*]+\*\*)\s*$/.test(out.at(-1)!))) out.pop();
    i = end - 1;
  }
  return out.join('\n');
}
/** Whether the sentence that answers them is gone or cut short: what hangs under it is no answer ("Next step: check the label"). */
export function lostAnswer(before: string, after: string): boolean {
  const first = before.split('\n').filter((l) => l.trim() && (BOLD_ANSWER.test(l) || !/^\s*(?:#+ .*|\*\*[^*]+\*\*:?|\|.*)\s*$/.test(l))).flatMap((l) => l.split(SPLIT))
    .find((s) => !/^\W*(?:i(?:['’]m| am) glad|thanks for|thank you|i (?:hear|understand)|sure|great|good (?:question|morning)|ok|absolutely|got it|thanks)\b[^.!?]{0,60}[.!?,]?$/i.test(s) && !/[?:][*_\s]*$/.test(s) && s.split(/\s+/).length > 2);
  return first !== undefined && !after.includes(first.trim());
}
/** Whether most points of its list or table went: "2. Rate your effort" as the only one left of three, or a warm-up whose table was cut (live v98). */
export function lostList(before: string, after: string): boolean {
  const points = (t: string) => t.split('\n').filter((l) => /^\s*(?:(?:[-*•]|\d+[.)])\s+\S|\|(?!\s*:?-))/.test(l)).length, had = points(before);
  return had > 1 && points(after) <= had / 2;
}
/** Whether an answer still says anything: a greeting, a heading or a question back is not enough. */
export const saysLittle = (text: string) => text.split('\n').filter((l) => !/^\s*(?:\*\*[^*]*\*\*|#+ .*)\s*:?\s*$/.test(l) && !/\?\s*$/.test(l)).join(' ').split(/\s+/).filter((w) => /[a-z]/i.test(w)).length < 14;
