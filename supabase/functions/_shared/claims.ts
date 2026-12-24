// What the AI says a food, a habit or a move does to the body must stand in something checked: the Handbook or the
// checked answers. What stands in neither is left out ("light cardio improves blood flow without draining glycogen").
import { HANDBOOK, tokens } from './handbook.ts';
import { COMMON } from './common-answers.ts';
import { renumbered, withoutEmptyHeadings } from './red-flags.ts';

const DOES = /\b(?:improv\w*|increas\w*|boost\w*|enhanc\w*|reduc\w*|lower(?:s|ed|ing)?|rais(?:es|ed|ing)|rise[sn]?|prevent\w*|protect\w*|promot\w*|speed(?:s|ing)?|stimulat\w*|trigger\w*|caus(?:es?|ed|ing)|leads? to|mak(?:es|ing)|allow(?:s|ing)|lets|keeps|keeping|helps?|helping|support(?:s|ing)?|fuel(?:s|ing)?|burn(?:s|ing)|builds?|building|maintain\w*|preserv\w*|recruit\w*|activat\w*|replenish\w*|restor\w*|refill\w*|drain\w*|deplet\w*|spik\w*|slow(?:s|ing)|affect\w*|interfer\w*|provid(?:es|ing)|gives|giving|suppl(?:y|ies|ying)|needs?|requires?|strengthen\w*|loosen\w*|relax\w*|flush\w*|relie\w*|eas(?:es|ing)|minimi[sz]\w*|maximi[sz]\w*|optimi[sz]\w*|ensur\w*|contribut\w*|due to|because|damag\w*|compromis\w*|impair\w*|hinder\w*|balanc(?:es|ing)|stabili[sz]\w*|target(?:s|ing)|(?:can|will|to) (?:only |also )?use|uses|absorb\w*|repairs?|grows?|adapts?|challeng\w*|engag\w*|work(?:s|ing) (?:the|your)|hits?)\b/i;
const BODY = /\b(?:(?:your|the) body|muscles?|muscular|fat|metaboli\w*|recover\w*|sleep\w*|blood|glycogen|energy|hormon\w*|joints?|spine|spinal|tendons?|ligaments?|bones?|injur\w*|immun\w*|hunger|hungry|appetite|satiety|full(?:er|ness)?|crav\w*|fib(?:re|er)s?|hypertrophy|strength|endurance|stamina|core|digest\w*|gut|inflam\w*|sore(?:ness)?|water retention|bloat\w*|mood|stress|perform\w*|calories?|tissue|circulation|oxygen|lactic|fatigue|tired\w*|range of motion|flexibility|mobility|postur\w*|stability|growth|adaptation|heart|lungs?|brain|focus|alert\w*|hydrat\w*|cramp\w*|protein synthesis|breakdown|pressure|nutrients?|vitamins?|minerals?|antioxidants?|weight loss|weight gain|leaner?|gains|risk|load\w*|imbalances?|testosterone|cortisol|insulin|swelling|stiff\w*)\b/i;
const NOT = /\b(?:no|not|never|nor|without|cannot|neither|hardly|myth)\b|n['’]t\b/i;
const SOURCED = /\[(?:H:|R\d|W\d)|\(Handbook: |https?:/i;
const SPLIT = /(?<=[.!?:][*_)]*)\s+(?![a-z])/;

type Known = { words: Set<string>; not: boolean };
let proof: Known[] | null = null;
const said = (s: string): Known => ({ words: new Set(tokens(s)), not: NOT.test(s) });
/** The checked sentences, each with the one after it: a claim is often said over two. */
function checked(): Known[] {
  if (proof) return proof;
  const texts = [...HANDBOOK.passages.filter((p) => p.evidence !== 'disputed' && p.evidence !== 'unsourced').map((p) => p.text), ...COMMON.flatMap((c) => [c.fact, c.answer ?? '', c.other ?? ''])];
  return proof = texts.flatMap((t) => { const all = t.split(/(?<=[.!?;])\s+|\n+/).filter((x) => x.length > 15); return all.map((s, i) => said(`${s} ${all[i + 1] ?? ''}`)); });
}
/** How much of a claim one checked place says, 0 to 1. */
export function support(claim: string): number {
  const c = said(claim);
  if (!c.words.size) return 1;
  let best = 0;
  for (const k of checked()) {
    if (k.not !== c.not) continue;
    let n = 0;
    for (const w of c.words) if (k.words.has(w)) n++;
    if (n / c.words.size > best) best = n / c.words.size;
  }
  return best;
}
export const isClaim = (s: string) => DOES.test(s) && BODY.test(s);
export { SPLIT as SENTENCES, SOURCED };

// The reason hung on an instruction: "Keep the run short, so it does not drain you."
const REASON = /(?:,?\s+(?:so(?: that)?|because|since|as (?:it|this|they)|which|helping|keeping|making|allowing|letting|giving|boosting|supporting|ensuring|reducing|improving|preventing|while (?:keeping|giving))\b|\s+(?:to|for) (?=(?:better |more |faster |your |the |improved |muscle |keep |help |support |boost |improve |maintain |protect |prevent |reduce |avoid |ensure |maximi[sz]e |optimi[sz]e |balance |fuel |give |allow |let |build |preserve |speed |promote |enhance |aid |replenish |restore |lower |raise |increase |stabili[sz]e |activate |target ))|\s+[–—]\s+|\s+-\s+|;\s+|,\s+and (?=(?:it|this|that|they|helps?|keeps?|supports?|reduces?|improves?|boosts?)\b))/gi;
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
const UNITS: [RegExp, string][] = [[/^(?:min|minutes?|mins)$/i, 'min'], [/^(?:h|hours?|hrs?)$/i, 'h'], [/^(?:seconds?|secs?|s)$/i, 's'], [/^days?$/i, 'day'], [/^(?:weeks?|wks?)$/i, 'week'], [/^months?$/i, 'month'], [/^(?:km|kilomet\w+)$/i, 'km'], [/^(?:kg|kilos?)$/i, 'kg'], [/^(?:°c|degrees)$/i, 'deg'], [/^steps$/i, 'step'], [/^(?:l|litres?|liters?)$/i, 'l'], [/^(?:km\/h|kmph)$/i, 'kmh']];
const MEASURE = new RegExp(`(?<![\\d.,])${N}(?:${TO}${N})?[\\s-]*(km\\/h|kmph|minutes?|mins?|hours?|hrs?|h|seconds?|secs?|s|days?|weeks?|wks?|months?|km|kilomet\\w+|kg|kilos?|°c|degrees|steps|litres?|liters?|l)\\b`, 'gi');
const unit = (u: string) => UNITS.find(([re]) => re.test(u))?.[1] ?? u.toLowerCase();
const tidy = (s: string) => s.replace(/[*_]/g, '').replace(/[\u00a0\u202f\u2009]/g, ' ').replace(/(\d) (?=\d{3}\b)/g, '$1');
// "0.5 kg a week" is held to their plan's pace elsewhere (withPlanPace); "before the 8 pm cut-off" is a time somebody must have named.
const amounts = (s: string) => [...[...tidy(s).matchAll(/\b(\d{1,2})(?::(\d\d))? ?([ap])\.?m\b/gi)].map((m) => `${m[1]}${m[2] && m[2] !== '00' ? `:${m[2]}` : ''} ${m[3].toLowerCase()}m`), ...[...tidy(s).replace(/\bkg(?= (?:per|a|each|every) week)/gi, '').matchAll(MEASURE)].flatMap((m) => [m[1], m[2]].filter(Boolean).map((n) => `${n.replace(/,(?=\d{3})/g, '').replace(/[.,]+$/, '')} ${unit(m[3])}`))];
const COOKING = /\b(?:boil\w*|simmer\w*|soak\w*|fry|saut\w+|steam\w*|pressure|whistles?|blend\w*|bak(?:e|ing)|roast\w*|knead\w*|heat|cook\w*|kettle|microwave|marinat\w*|stir\w*|cover|simmering)\b/i, STORE = /\b(?:fridge|refrigerat\w*|stor(?:e|ed|age)|keeps?|room temperature|freez\w*|leftovers?|safe)\b/i;
// Small doses inside an instruction: "hold for 20 seconds", "walk for 10 minutes".
const small = (a: string) => { const [n, u] = a.split(' '); return u === 's' && Number(n) <= 90 || u === 'min' && Number(n) <= 15; };

/**
 * The AI's own sentences without what nothing checked backs: an effect on the body that stands in neither the Handbook nor
 * the checked answers, and a time, distance or weight that is not in what it was given ([known]: its prompt).
 * [cited] tells whether a Handbook mark is real. Runs on the AI's text before the app adds its own.
 */
export function withoutUnsupported(reply: string, known: string, cited: (id: string) => boolean): string {
  const given = new Set(amounts(known));
  const real = (s: string) => [...s.matchAll(/\[H:([^\]]+)\]/g)].some((m) => cited(m[1].split(/[,\s]/)[0])) || /\[[RW]\d|https?:/i.test(s);
  const number = (s: string) => { const a = amounts(s); return a.length > 0 && !(COOKING.test(s) && !STORE.test(s)) && a.some((x) => !given.has(x) && !small(x)); };
  const claim = (s: string) => isClaim(s) && !/\b(?:doctor|physio\w*|dietitian|stop|(?:not|un)[ -]?safe|unhealthy|risky|dangerous)\b/i.test(s) && support(s) < 0.6;
  const bad = (s: string) => claim(s) || number(s);
  const out: string[] = [];
  let cut = false, why = false, under = -1; // under: how far in the line stood that went; what hangs under it goes too
  for (const l of reply.split('\n')) {
    const deep = /^\s*/.exec(l)![0].length;
    if (under >= 0 && l.trim()) { if (deep > under) continue; under = -1; }
    // Under "Why this works:" every line is a claim.
    if (/^\s*(?:#+ .*|\*\*[^*]+\*\*:?\s*|[A-Z][^.!?]{2,50}:\s*)$/.test(l)) why = /\bwhy\b|\bbenefits?\b|\bhow it (?:works|helps)\b/i.test(l);
    if (/^\s*\||^\W*[A-Z]{4,}:|^\W*NOTE\b/.test(l) || real(l)) { out.push(l); continue; }
    const mark = /^\s*(?:(?:[-*•>]|\d+[.)])\s+)?/.exec(l)![0], all = l.slice(mark.length).split(SPLIT), now = all.map((s) => {
      if (why && /[a-z]{3}.* .* /i.test(s) && !/\b(?:your|plan|goal|log\w*)\b/i.test(s) && support(s) < 0.6) return '';
      if (!bad(s)) return s;
      const t = s.replace(/\s*\([^()]*\)/g, (m) => (bad(m) ? '' : m));
      return bad(t) ? withoutReason(t, bad) : t;
    }).filter((s) => s.trim());
    if (now.join(' ') === all.join(' ')) { out.push(l); continue; }
    cut = true;
    // A label with nothing left behind it goes too.
    if (/[a-z]{3}/i.test(now.join(' ').replace(/^\W*(?:\*\*[^*]*\*\*\s*[:–—-]?|[^:.]{0,40}:[*_]*)\s*$/, ''))) out.push(mark + now.join(' '));
    else if (/^\s*(?:[-*•]|\d+[.)])/.test(l)) under = deep;
  }
  return cut ? renumbered(withoutEmptyHeadings(reply.split('\n'), out)).join('\n').replace(/\n{3,}/g, '\n\n').trim() : reply;
}
/** Whether an answer still says anything: a greeting, a heading or a question back is not enough. */
export const saysLittle = (text: string) => text.split('\n').filter((l) => !/^\s*(?:\*\*[^*]*\*\*|#+ .*)\s*:?\s*$/.test(l) && !/\?\s*$/.test(l)).join(' ').split(/\s+/).filter((w) => /[a-z]/i.test(w)).length < 14;
