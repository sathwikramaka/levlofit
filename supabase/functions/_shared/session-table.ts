// The person's own session in a coach answer, written from the week the app sent, never by the AI model.
// The model invented a whole exercise table with loads ("60 % 1RM, about 1-2 kg lighter") when it had no week to read
// (live test 2026-12-23): the app had not sent it, or the server had left it out to fit the request limit.
// Pure functions, no I/O.
import { isLighterTalk, isSwapTalk } from './swap.ts';

type Move = { name: string; targets: string; dose: string; rest: string };
type Day = { label: string; date: string; title: string | null; free: string; warmUp: string; moves: Move[]; addOns: string[] }; // title null: no session

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const WEEKDAYS: Record<string, string> = { MON: 'Monday', TUE: 'Tuesday', WED: 'Wednesday', THU: 'Thursday', FRI: 'Friday', SAT: 'Saturday', SUN: 'Sunday' };

/** The app's week sheet (dashboard_menu.dart, _weekSheet), day by day. A sheet cut at its length limit loses its last move. */
export function parseWeek(sheet: string | null): Day[] {
  const days: Day[] = [];
  for (const line of (sheet ?? '').split('\n')) {
    const head = /^(MON|TUE|WED|THU|FRI|SAT|SUN) (\d{1,2}) ([A-Z][a-z]{2})[a-z]*(?: \(today\))?: (.+)$/.exec(line);
    if (head) {
      const month = MONTHS.indexOf(head[3]) + 1;
      days.push({ label: WEEKDAYS[head[1]], date: `${String(month).padStart(2, '0')}-${head[2].padStart(2, '0')}`, title: /^(?:rest day|session moved to)/.test(head[4]) ? null : head[4], free: head[4].replace(/^r/, 'R').replace(/^s/, 'S'), warmUp: '', moves: [], addOns: [] });
      continue;
    }
    const day = days.at(-1);
    if (!day) continue;
    const move = /^ {2}\d+\. (.+)$/.exec(line), warm = /^ {2}Warm-up: (.+)$/.exec(line), add = /^ {2}Add-on: (.+)$/.exec(line);
    if (warm) day.warmUp = warm[1];
    else if (add) day.addOns.push(add[1]);
    else if (move) {
      const [name, ...rest] = move[1].split(' | ');
      const take = (word: string) => rest.find((x) => x.startsWith(`${word} `))?.slice(word.length + 1) ?? '';
      const dose = rest.find((x) => !/^(?:targets|rest) /.test(x));
      if (dose) day.moves.push({ name, targets: take('targets'), dose, rest: take('rest') });
    }
  }
  return days;
}

/** The week for the model within [max] characters: warm-ups after the first go, then whole days from the end. */
export function weekForModel(sheet: string, max: number): string {
  if (sheet.length <= max) return sheet;
  let warm = 0;
  const lines = sheet.split('\n').filter((l) => !l.startsWith('  Warm-up: ') || warm++ === 0);
  while (lines.join('\n').length > max) {
    const last = lines.reduce((n, l, i) => (l.startsWith(' ') ? n : i), 0);
    if (last <= 0) return lines.join('\n').slice(0, max);
    lines.splice(last);
  }
  return lines.join('\n');
}

/** The week cut down to today's and the next session, for a request with little room; null when neither is there. */
export function shortWeek(sheet: string | null, today: string): string | null {
  const days = parseWeek(sheet), at = days.findIndex((d) => d.date === today.slice(5));
  if (at < 0) return null;
  const keep = [at, days.findIndex((d, i) => i > at && d.moves.length > 0)], out: string[] = [];
  let n = -1;
  for (const line of sheet!.split('\n')) {
    if (/^(?:MON|TUE|WED|THU|FRI|SAT|SUN) /.test(line)) n++;
    if (keep.includes(n)) out.push(line);
  }
  return out.join('\n');
}

const SESSION = String.raw`(?:work-?outs?|sessions?|training|exercises|routine|gym)`;
const OWN = new RegExp(String.raw`\b(?:my|today['’]?s?|tonight['’]?s?|tomorrow['’]?s?|this|next|aaj (?:ka|ki|mera)|kal (?:ka|ki))\b[^.?!\n]{0,40}\b${SESSION}\b|\b${SESSION}\b[^.?!\n]{0,40}\b(?:today|tonight|tomorrow|this week|(?:on|for) (?:mon|tues|wednes|thurs|fri|satur|sun)day)\b|\b(?:what|which)\b[^.?!\n]{0,20}\b(?:do|should|am) i (?:train|training)\b`, 'i');
// A workout made to order is no session of the plan: "a hotel workout", "a 10-minute version", "without equipment".
const TO_ORDER = /\b(?:hotel|travel\w*|at home|outdoors?|park|without|no (?:gym|equipment|weights)|\d+[- ]?min(?:ute)?s?|instead|alternatives?|another|different|new|sample|example)\b|\b(?:create|design|write|build|suggest|make me|give me)\s+(?:me\s+)?an?\b/i;
const SHOW = /\b(?:what(?:['’]?s| is| are| should i do| do i (?:do|train|have)| am i)|which exercises|show|list|tell me|give me)\b/i;
const WEEK = /\b(?:week|weekly|schedule|every day|all (?:my )?(?:days|sessions|workouts))\b/i;

/** Whether the message is about a session of their own plan. */
export const isOwnSession = (message: string) => !isSwapTalk(message) && !TO_ORDER.test(message) && (OWN.test(message) || isLighterTalk(message) && new RegExp(String.raw`\b${SESSION}\b|\btoday\b`, 'i').test(message));

const LIFT = /\b(?:bench(?: press)?|squats?|deadlifts?|rows?|fl(?:y|ye|yes|ies)|curls?|push-?downs?|pull-?downs?|pull-?ups?|chin-?ups?|push-?ups?|lunges?|leg (?:press|extensions?|curls?)|hip thrusts?|(?:overhead|shoulder|chest|incline|dumbbell) (?:press|extensions?)|(?:lateral|front|calf) raises?|planks?|crunch(?:es)?|dips?|farmer['’]?s? (?:walk|carry)|(?:loaded )?carry|triceps extensions?|skull ?crushers?|burpees?)\b/gi;
const DOSE = /\d\s*[×x]\s*\d|\b\d+\s*(?:-|–|to)?\s*\d*\s*(?:sets?|reps?)\b/i;
const LOAD = /\d\s*%\s*(?:of\s+)?(?:your\s+)?(?:1\s?-?RM|one[- ]rep max|max\b)/i;
const SPLIT = /\b(?:push|pull|legs?|upper(?: body)?|lower(?: body)?)[- ](?:day|session)\b|\bpush\/pull\b/i;
const plain = (s: string) => s.replace(/[*_`]/g, '').replace(/[\u2010\u2011]/g, '-').replace(/[\u00a0\u202f\u2009]/g, ' ');
const isRule = (l: string | undefined) => /^\s*\|?[\s:|-]*-[\s:|-]*$/.test(l ?? '') && l!.includes('|');
const isMoveLine = (l: string) => /^\s*(?:[-*•]|\d+[.)])\s/.test(l) && (DOSE.test(plain(l)) || /\brest \d/i.test(plain(l))) && plain(l).search(LIFT) >= 0;
const key = (s: string) => plain(s).toLowerCase().replace(/\([^)]*\)/g, ' ').replace(/[^a-z ]+/g, ' ').replace(/s\b/g, '').replace(/\s+/g, ' ').trim();

const lighterDose = (dose: string) => dose.replace(/^(\d+)( sets)/, (_m, n: string, w: string) => (Number(n) > 2 ? `${Number(n) - 1}${w}` : Number(n) === 2 ? '1 set' : `${n}${w}`)).replace(/, \d+[–-]\d+ left in the tank/, ', 3 or more left in the tank');

function dayTable(day: Day, title: string, lighter: boolean): string {
  return [
    `**${title}: ${day.title}${lighter ? ', lighter version' : ''}**`,
    ...(day.warmUp ? ['', `Warm-up: ${day.warmUp}.`] : []), '',
    '| Exercise | Targets | Sets × reps | Rest |', '|---|---|---|---|',
    ...day.moves.map((m) => `| ${m.name} | ${m.targets || '-'} | ${lighter ? lighterDose(m.dose) : m.dose} | ${m.rest || '-'} |`),
    ...(day.addOns.length ? ['', ...day.addOns.map((a) => `Add-on: ${a}.`)] : []),
  ].join('\n');
}

const weekTable = (days: Day[]) => ['**Your week in the app**', '', '| Day | Session | Exercises |', '|---|---|---|',
  ...days.map((d) => `| ${d.label} | ${d.title ?? d.free} | ${d.moves.map((m) => m.name).join(', ') || '-'} |`)].join('\n');

export const OPEN_WORKOUT = 'I cannot see that session here, so I have not listed its exercises. Open the Workout tab: it shows every move with sets, reps and rest.';

/**
 * [reply] with every exercise table or list for their own session replaced by the one the app sent, and without loads or
 * split days nobody set. [today]: their calendar day. [lighter]: a lighter session is being offered on a card.
 */
export function ownSession(reply: string, message: string, sheet: string | null, today: string, lighter = false): string {
  if (!isOwnSession(message)) return reply;
  const days = parseWeek(sheet), at = days.findIndex((d) => d.date === today.slice(5));
  const lines = reply.split('\n'), out: string[] = [], theirs: string[] = [];
  let spot = -1, changed = false;
  for (let i = 0; i < lines.length; i++) {
    let end = i;
    if (lines[i].includes('|') && isRule(lines[i + 1]) && /\b(?:exercises?|moves?|movements?|lifts?)\b/i.test(plain(lines[i]))) {
      end = i + 2;
      while (end < lines.length && lines[end].includes('|')) end++;
    } else if (isMoveLine(lines[i])) {
      while (end < lines.length && (isMoveLine(lines[end]) || !lines[end].trim() && isMoveLine(lines[end + 1] ?? ''))) end++;
    }
    if (end > i) {
      theirs.push(...lines.slice(i, end));
      while (out.length && !out.at(-1)!.trim()) out.pop();
      if (/^\s*(?:#+\s|\*\*[^*]+\*\*:?\s*$)/.test(out.at(-1) ?? '')) out.pop(); // the title of the table that went
      if (spot < 0) spot = out.length;
      changed = true;
      i = end - 1;
      continue;
    }
    if (/^\s*\|/.test(lines[i])) { out.push(lines[i]); continue; }
    const kept = lines[i].split(/(?<=[.!?][*_)]*)\s+/).filter((s) => !(LOAD.test(plain(s)) || SPLIT.test(plain(s))));
    const text = kept.join(' ');
    if (text === lines[i] || kept.length === lines[i].split(/(?<=[.!?][*_)]*)\s+/).length) { out.push(lines[i]); continue; }
    changed = true;
    const whole = (text.replace(/\*\*/g, '').match(/\*/g) ?? []).length % 2 ? text.replace(/(?<!\*)\*(?!\*)/, '') : text;
    if (/[a-z]{2}/i.test(whole)) out.push(whole);
  }
  if (!changed && !(SHOW.test(message) && days.length)) return reply;
  // The day they ask about: a named one, else the one the model's own rows fit best, else today or the next session.
  const names = theirs.map(key), fits = (d: Day) => d.moves.filter((m) => names.some((n) => n.includes(key(m.name)))).length;
  const named = days.findIndex((d, i) => new RegExp(String.raw`\b${d.label}\b`, 'i').test(message) || at >= 0 && i === at + 1 && /\b(?:tomorrow|kal)\b/i.test(message));
  const now = lighter || /\b(?:today|tonight|aaj)\b/i.test(message);
  const best = now || !names.length ? -1 : days.map((d, i) => [fits(d), i]).filter(([n]) => n >= 2).sort((a, b) => b[0] - a[0])[0]?.[1] ?? -1;
  const asked = named >= 0 ? named : best >= 0 ? best : at;
  let ours: string;
  if (WEEK.test(message) && !now && named < 0 && days.length === 7) ours = weekTable(days);
  else if (asked >= 0) {
    const free = !days[asked].moves.length, i = free ? days.findIndex((d, k) => k > asked && d.moves.length > 0) : asked;
    const when = asked === at ? 'Today' : days[asked].label;
    const next = i < 0 ? null : dayTable(days[i], i === at ? "Today's session" : `${days[i].label}'s session`, lighter && i === at);
    ours = `${free ? `${when} has no session in your plan.${next ? ' The next one:\n\n' : ''}` : ''}${next ?? ''}`;
  } else ours = changed && spot < 0 ? '' : OPEN_WORKOUT;
  if (!ours) return out.join('\n').trim();
  out.splice(spot < 0 ? out.length : spot, 0, ...(spot === 0 ? [] : ['']), ours, '');
  return out.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}
