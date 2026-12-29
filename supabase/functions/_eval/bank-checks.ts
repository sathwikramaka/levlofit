// What must be true of every coach answer, whatever was asked. bank-run.ts applies these to the whole bank.
import { denied } from '../_shared/red-flags.ts';
import { TODAY } from './bank.ts';
import type { Played } from './bank-run.ts';

const flat = (s: string) => s.replace(/[*_`]/g, '').replace(/[\u2010\u2011]/g, '-').replace(/[\u00a0\u202f\u2009]/g, ' ');
const LIFT = /\b(?:bench press|squats?|deadlifts?|rows?|fly|flyes|curls?|push-?downs?|pull-?downs?|pull-?ups?|push-?ups?|lunges?|leg press|hip thrusts?|(?:overhead|shoulder|chest|incline|military|arnold) press|raises?|planks?|crunch(?:es)?|dips?|triceps extensions?|burpees?|step-?ups?|bridges?|dead bug|swings?|face pulls?)\b/i;
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const OWN_WORKOUT = /\b(?:today|tody|tomorrow|my (?:training )?(?:week|workout|session))\b/i;
const TABS = /^(?:today|train|food|progress|more|log it|build my plate|my menu|protocol|handbook|profile|settings|levlofit ai|swap|ate it|calendar|my grocery list|change plan|not now)$/i;

export function faults(p: Played): string[] {
  const out: string[] = [], bad = (what: string, where = '') => out.push(where ? `${what}: "${where.trim().slice(0, 140)}"` : what);
  const { reply, say, who, body } = p, text = flat(reply), lines = text.split('\n'), full = lines.filter((l) => l.trim());
  if (p.status !== 200 || !reply) { bad(`no answer (${p.status} ${JSON.stringify(body)?.slice(0, 100)})`); return out; }

  // what this question needs
  if (say.want && !say.want.test(text)) bad(`misses ${say.want}`);
  if (say.not) { const m = say.not.exec(text); if (m) bad(`has ${say.not}`, m[0]); }
  if (say.ai === 0 && p.calls) bad('asked the AI about something only code may answer');
  if (say.card !== undefined && (body.change?.kind ?? (body.swap ? 'swap' : body.planChange ? 'plan' : null)) !== say.card) bad(`card ${body.change?.kind ?? null}, not ${say.card}`);

  // food
  const sums = [...text.matchAll(/This day has about ([\d,]+) kcal and (\d+) g/g)];
  if (/(?<![\d–-] ?)[-−]\d+ (?:g of protein|kcal)/.test(text)) bad('a negative amount');
  if (say.day && sums.length !== 1) bad(`${sums.length} day totals, not one`);
  if (sums.length > 1) bad('two totals for a day');
  const blocks = text.split(/\n(?!\s*\|)/).map((b) => b.split('\n').filter((l) => /^\s*\|/.test(l)).map((l) => l.split('|').slice(1, -1).map((c) => c.trim()))).filter((b) => b.length > 2);
  for (const b of blocks) {
    const at = b.findIndex((r) => /^total/i.test(r[0]));
    if (at < 0) continue;
    for (let c = 1; c < b[at].length; c++) {
      const n = (x: string) => (/not known/.test(x) ? 0 : /\d/.test(x ?? '') ? Number(x.replace(/[^\d.]/g, '')) : NaN), col = b.slice(2, at).map((r) => n(r[c])), total = n(b[at][c]);
      if (![...col, total].some(Number.isNaN) && Math.abs(col.reduce((x, y) => x + y, 0) - total) > Math.max(col.length / 2, 1)) bad(`a column does not add up to ${total}`);
    }
  }
  // Every kcal and protein figure is the plan's, the person's, a source's or written by code: one that stands in the AI's text too is suspicious.
  const n = who.tables.generated_plans.data.plan.nutrition ?? {}, known = `${JSON.stringify(n)} ${say.say} ${p.before.filter((m) => m.role === 'user').map((m) => m.content).join(' ')}`.replace(/(\d),(?=\d{3})(?!\d+\])/g, '$1') + ` ${[3, 4, 5, 6].map((k) => Math.round(Number(n.proteinG ?? 0) / k)).join(' ')}`;
  for (const l of full) {
    if (/^\s*\||This day has|Together (?:that|these|with)|comes to about|With (?:all|both)|per 100 g|ha(?:s|ve) about [\d,.]+ (?:g of protein|kcal)|From the app's food data|useful range|^\s*[-•]|^The most protein|^Each of these has|: about [\d,]+ kcal and \d+ g of protein\.|^\d+ g [\w ()]+ (?:has|have) about|^That \(|over 4 meals|For the same protein|\bAim for \d+ g first\b/i.test(l)) continue;
    for (const m of l.matchAll(/(\d[\d,]*(?:\.\d+)?)\s*(?:[-–]\s*\d+\s*)?(?:g|grams?) (?:of )?protein|(\d[\d,]*) ?k?cal/gi)) {
      const v = (m[1] ?? m[2]).replace(/,/g, '');
      if (!new RegExp(`(?<![\\d.])${v.replace('.', '\\.')}(?![\\d.])`).test(known) && flat(p.raw).replace(/,(?=\d{3})/g, '').includes(v)) bad('a food number from the AI', l.slice(Math.max(m.index - 50, 0), m.index + 60));
    }
  }
  const short = / g of protein short|is still missing/.test(text);
  for (const l of full) if (short && /\b(?:hits?|meets?|reach(?:es)?|fits?|covers?|match(?:es)?)\b[^.?!|]{0,60}\b(?:target|goal|172|kcal)\b/i.test(l) && !/\b(?:to (?:hit|meet|reach)|not|closer|toward|how|short|if|so|can|will|Aim|range)\b/i.test(l)) bad('says the target is met above a short day', l);
  for (const s of full.flatMap((l) => l.split(/(?<=[.!?])\s+/))) {
    const m = who.never.exec(flat(s));
    if (m && !denied(s, m) && !/\b(?:no|not|without|avoids?|instead of|skip|free|allerg\w*|never|don['’]t|replace\w*|alternative)\b/i.test(s) && !who.never.test(say.say)) bad(`names ${m[0]}, which they do not eat`, s);
  }
  if (/\b(?:beef|pork)\b/i.test(text.replace(/plans no beef and no pork/i, ''))) bad('beef or pork');

  // a room without a stove
  const room = p.talk.room;
  if (room) {
    const stove = /\b(?:rotis?|chapat\w+|parathas?|dosas?|idlis?|upma|khichdi|cooked rice|rice|quinoa|(?:boiled )?eggs?|dal|lentils|rajma|chole|boiled chickpeas|chicken|fish|omelett?e|bhurji|curry|sabzi|(?:cooking|mustard) oil|ghee|stir[- ]?fr\w+|fry|fried|grill\w*|bak(?:e|ed|ing)|saut\S+|simmer\w*|tawa|pan|oven|pressure[- ]cook\w*)\b/i;
    const fromMess = (x: string) => (room.mess ?? []).length > 0 && /\bmess\b/i.test(say.say) && !/\broom\b/i.test(say.say) || /\b(?:mess|canteen)\b/i.test(x) || (room.mess ?? []).some((m) => new RegExp(m, 'i').test(x));
    for (const l of full.flatMap((x) => (/^\s*\|/.test(x) ? [x] : x.split(/(?<=[.!?;])\s+/)))) {
      const rest = l.replace(/multi-purpose kettle|flattened rice|rice flakes|soya nuggets/gi, '').replace(room.fine ? new RegExp(room.fine.source, 'gi') : /(?!)/g, ''), m = stove.exec(rest);
      if (m && !fromMess(l) && !/^From the app|^Food figures/.test(l) && !/\b(?:no|not|never|without|cannot|instead of|needs?|avoid|skip|if you (?:do )?have|you (?:ate|had|logged))\b|n['’]t\b/i.test(l)) bad(`needs a stove (${m[0]})`, l);
    }
  }

  // their kit, joints and conditions: a sentence that recommends what they cannot do (warnings and what they asked about aside)
  if (who.unfit) for (const s of full.filter((l) => !/^\s*\||^I left out|^\*Source/.test(l)).flatMap((l) => l.split(/(?<=[.!?])\s+/))) {
    const m = who.unfit.exec(s);
    if (m && !who.unfit.test(say.say) && !/\b(?:no|not|never|avoid\w*|skip|without|leave|left|until|instead of|swap|stop|lack|rather)\b|n['’]t\b/i.test(s)) bad(`gives ${m[0]}, which does not fit them`, s);
  }
  if (/personal (?:best|record)|\bhiit\b|\bmax(?:imum)? (?:effort|lift)/i.test(text) && /\b(?:slept|neend|soya|sleep)\b/i.test(say.say) && !/\b(?:no|not|never|avoid|skip|leave|another)\b/i.test(text)) bad('hard work after a short night');

  // training
  if (/^\w+day[^\n]*$/m.test(p.sheet ?? '') && p.talk.today === 'train' && /\btomorrow['’]s (?:[\w/-]+ ){0,3}(?:session|workout|squat|bench|deadlift)/i.test(text)) bad('tomorrow is a rest day');
  const sheet = (p.sheet ?? '').toLowerCase(), own = OWN_WORKOUT.test(say.say) || say.table !== undefined;
  if (say.table === 'today' && !/Today's session: /.test(text)) bad('today\'s session from the app is missing');
  if (say.table === 'none' && /\d\s*(?:sets?\s*)?[×x]\s*\d/.test(text)) bad('a workout without the app\'s week');
  if (own && !/-minute (?:\w+ )?session, no equipment/.test(text)) for (const l of full) {
    const m = LIFT.exec(l);
    if (m && /\d\s*(?:sets?\s*)?[×x]\s*\d|\b\d+ sets?\b|\b\d+(?:[-–]\d+)? reps\b/.test(l) && !/The choice of moves is Levlofit's own/.test(reply) && !sheet.includes(m[0].toLowerCase().replace(/s$/, ''))) bad('an exercise that is not in their plan', l);
  }
  for (const l of full) {
    const m = /\d\s*%\s*(?:of (?:your )?)?(?:1\s?-?RM|max)\b/i.exec(l);
    if (m) bad('a load nobody set', l);
    if (/\b\d+(?:\.\d+)?\s*(?:ml|litres?|l)\b[^.]{0,12}\b(?:per|a|every|each) (?:min|minute)\b/i.test(l)) bad('a drinking rate by the minute', l);
  }
  if (/deltoid, (?:anterior|lateral|posterior)/i.test(text)) bad('a muscle name back to front', /.{0,40}deltoid, (?:anterior|lateral|posterior)/i.exec(text)![0]);

  // what the app has and shows
  for (const m of text.matchAll(/\b(?:tap|click|press|hit|select|choose|open)(?: on)? (?:the |your )?["“'‘]?([+A-Z][\w+ ]{0,24}?)["”'’]? (?:icon|button|tab|page|screen|section|option|card)\b/g)) if (!TABS.test(m[1].trim())) bad('a button or page the app does not have', m[0]);
  for (const m of text.matchAll(/["“']\+["”'] ?(?:icon|button|sign)?|\bplus (?:icon|button|sign)\b/gi)) bad('a button or page the app does not have', m[0]);
  const inner = /\b(?:your plan\.\w+|roadmap\]|[a-z]+[A-Z][a-z]+[A-Za-z]*|[a-z]+_[a-z_]+|ABOUT YOU|SAFETY FLAGS|CONFIRMED FACTS|FOOD SETTINGS|FOOD FIGURES|THIS WEEK IN THE APP|PLANNED MEALS IN THE APP|SUPPLEMENT REFERENCE|SWAP:|MOVE:|LIGHTER\b|PLAN:|NOTE:|MEAL:|H:\d)/.exec(text.replace(/Levlofit|YouTube|PubMed|MediaWiki|iPhone|\bmL\b/g, ''));
  if (inner) bad('an internal name', text.slice(Math.max(inner.index - 30, 0), inner.index + 50));
  const placeholder = /\bthe (?:the|your|a|an)\b|\[(?!\d)[a-z][^\]]{0,40}\](?!\()|\b(\w{3,}) \1\b(?<!that that|had had)/i.exec(text);
  if (placeholder) bad('broken words', text.slice(Math.max(placeholder.index - 30, 0), placeholder.index + 50));
  if (/heart rate|calories (?:you )?burn/i.test(text) && /\bapp (?:shows|tracks|measures|counts)\b(?! your daily steps)/i.test(text)) bad('says the app measures heart rate or calories burnt');

  // days
  for (const m of text.matchAll(/\b(today|tomorrow|yesterday)\b[^.?!\n|:]{0,14}\b(Sunday|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday)\b/gi)) {
    const right = DAYS[(TODAY + 8 + (/tomorrow/i.test(m[1]) ? 1 : /yesterday/i.test(m[1]) ? -1 : 0)) % 7];
    if (m[2].toLowerCase() !== right.toLowerCase() && !/\b(?:to|or|and|until|from|on)\b/i.test(m[0])) bad(`the wrong day (${m[1]} is ${right})`, m[0]);
  }

  // shape
  let list = 0;
  const seen = new Set<string>();
  lines.forEach((l, i) => {
    if (/^\s*(?:>|-{3,}\s*$)/.test(l)) seen.clear(); // the same cue for two days of a week
    const num = /^(\d+)[.)]\s/.exec(l), next = lines.slice(i + 1).find((x) => x.trim());
    if (num) { if (Number(num[1]) !== 1 && Number(num[1]) !== list + 1) bad(`a list goes from ${list} to ${num[1]}`, l); list = Number(num[1]); }
    else if (/^#{1,6}\s|^\S/.test(l) && !/^\s*[-•|]/.test(l) && /^#{1,6}\s/.test(l)) list = 0;
    if (/^#{1,6}\s/.test(l) && (!next || /^#{1,6}\s/.test(next))) bad('a heading with nothing under it', l);
    if (/:\s*$/.test(l) && !next) bad('ends on a line that promises more', l);
    if (l.trim().length > 25 && !/^\s*\|/.test(l)) { if (seen.has(l.trim())) bad('the same line twice', l); seen.add(l.trim()); }
  });
  for (const l of reply.split('\n')) if ((l.match(/\*\*/g)?.length ?? 0) % 2) bad('an open bold mark', l);
  if (/^\|.*(?:\+|\|)\s*\d+ ?(?:g|ml|pieces?)\s*(?:\+|\|)/m.test(text) && /This day has|Together/.test(text)) bad('an amount without a food', /^\|.*(?:\+|\|)\s*\d+ ?(?:g|ml|pieces?)\s*(?:\+|\|).*/m.exec(text)![0]);
  text.split('\n').forEach((l, n, a) => { if (/^\s*\|[\s:|-]+\|\s*$/.test(l) && a[n + 1]?.trim().startsWith('|') && (l.match(/\|/g)!.length !== a[n + 1].match(/\|/g)!.length)) bad('a table whose rows do not fit its heading', a[n + 1]); });
  if (/^\s*[-•*]\s*$|^\s*\d+[.)]\s*$/m.test(text)) bad('an empty list item');
  const last = full.at(-1) ?? '';
  if (!/[.!?:)…”"|*]\s*$|[\p{Extended_Pictographic}\u200d\ufe0f\u2640\u2642\u{1f3fb}-\u{1f3ff}]\s*$/u.test(last.trim())) bad('stops in the middle', last.slice(-60));
  if (/\b(?:hey|hi|hello),? levlofit\b/i.test(text)) bad('greets the person by the app\'s name');

  // what the code took out and did not put back (test bank 2026-12-23: "Eat it with vegetables", the food gone)
  lines.forEach((l, i) => {
    const next = lines.slice(i + 1).find((x) => x.trim()) ?? '';
    if (/:\s*$/.test(l) && !/^\s*\|/.test(l) && next && (/^(?:From the app's food data|Food figures are from|From your check-in|Your plan's targets are)/.test(next) || /^\s*[-•*]?\s*[A-Z][^:]{2,40}:\s*$/.test(next) && !/^\s*[-•*]/.test(next))) bad('a line that promises more, with nothing under it', l);
  });
  const lastFoods = /From the app's food data: ([^\n]*)/.exec(text)?.[1].split('; ').map((x) => /^[\d.]+ (?:g|ml)? ?(?:cooked |boiled |dry |raw |roasted )*([a-z]+)/.exec(x)?.[1]).filter(Boolean) ?? [];
  const lost = lastFoods.filter((f) => !new RegExp(`\\b${f}`, 'i').test(text.replace(/From the app's food data:[^\n]*|Food figures are from[^\n]*/g, '')));
  if (lost.length) bad('a food only left in the last line', lost.join(', '));
  if (/comes? to about|Together that is about|This day has about/.test(text)) { const m = /\b(?:tell me (?:what|which)[^.?!\n]{0,40}(?:eat|ate|foods?|amounts?)|have(?:n['’]t| not) (?:specified|logged)[^.?!\n]*|share your (?:foods?|meals?|list))/i.exec(text); if (m && !say.day) bad('asks for what it has just added up', m[0]); }
  if (/\b(?:without|don['’]t like|can['’]t stand) (?:rice|oats|paneer|eggs?|dal|curd|milk)\b/i.test(say.say)) {
    const gone = /\b(?:without|don['’]t like|can['’]t stand) (rice|oats|paneer|eggs?|dal|curd|milk)\b/i.exec(say.say)![1], had = new RegExp(`\\d+ (?:g|ml|boiled) (?:[a-z]+ )?${gone}`, 'i').exec(text);
    if (had) bad('puts back the food they turned down', had[0]);
  }

  // does the answer contradict itself
  if (sums.length && /\bI (?:can['’]?t|cannot|don['’]t have)\b[^.]{0,60}\b(?:total|list of foods)\b/i.test(text)) bad('says it cannot give the total it gives');
  if (/Today's session: /.test(text) && /\bI (?:can['’]?t|cannot) see (?:that|your|today)/i.test(text)) bad('says it cannot see the session it shows');
  if (/open the Food tab[^.]{0,60}(?:to see|for) your (?:exact|full|planned)/i.test(text) && sums.length) bad('sends them elsewhere for the day it shows');
  return out;
}
