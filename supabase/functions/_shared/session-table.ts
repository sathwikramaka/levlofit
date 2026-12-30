// The person's own session in a coach answer, written from the week the app sent, never by the AI model.
// The model invented a whole exercise table with loads ("60 % 1RM, about 1-2 kg lighter") when it had no week to read
// (live test 2026-12-23): the app had not sent it, or the server had left it out to fit the request limit.
// Pure functions, no I/O.
import { LOADS } from './health.ts';
import { MUSCLES, soreMuscles } from './red-flags.ts';
import { type Area, asksLighter, injuryAreas, isLighterTalk, isMoveTalk, isSwapTalk, MOVES, type SwapRules, UNWELL } from './swap.ts';

type Move = { name: string; targets: string; dose: string; rest: string };
type Day = { label: string; date: string; title: string | null; free: string; warmUp: string; moves: Move[]; addOns: string[] }; // title null: no session

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const WEEKDAYS: Record<string, string> = { MON: 'Monday', TUE: 'Tuesday', WED: 'Wednesday', THU: 'Thursday', FRI: 'Friday', SAT: 'Saturday', SUN: 'Sunday' };

// "deltoid, anterior, deltoid, lateral" in the words a trainer uses.
const muscles = (s: string) => s.replace(/deltoid, anterior/gi, 'front shoulders').replace(/deltoid, lateral/gi, 'side shoulders').replace(/deltoid, posterior/gi, 'rear shoulders').replace(/trapezius, middle fibres/gi, 'middle trapezius');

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
      if (dose) day.moves.push({ name, targets: muscles(take('targets')), dose, rest: take('rest') });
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

const SESSION = String.raw`(?:work-?outs?|sessions?|training|exercises|routine|gym|runs?|rides?)`;
const OWN = new RegExp(String.raw`\b(?:my|today['’]?s?|tonight['’]?s?|tomorrow['’]?s?|yesterday['’]?s?|this|next|aaj (?:ka|ki|mera)|kal (?:ka|ki))\b[^.?!\n]{0,40}\b${SESSION}\b|\b${SESSION}\b[^.?!\n]{0,40}\b(?:today|tonight|tomorrow|this week|(?:on|for) (?:mon|tues|wednes|thurs|fri|satur|sun)day)\b|\b(?:what|which)\b[^.?!\n]{0,20}\b(?:do|should|am) i (?:train|training)\b|\bwhat i (?:train|am training)\b`, 'i');
// A workout made to order is no session of the plan: "a hotel workout", "a 10-minute version", "without equipment".
const TO_ORDER = /\b(?:hotel|travel\w*|at home|outdoors?|park|without|no (?:gym|equipment|weights)|\d+[- ]?min(?:ute)?s?|instead|alternatives?|another|different|new|sample|example|add|include|change|modify|customi[sz]e|improve|progress\w*|increase|harder)\b|\b(?:create|design|write|build|suggest|make me|give me)\s+(?:me\s+)?an?\b/i;
// Asking to see the session itself, not something around it ("a snack before my workout", "protein this training week").
const SHOW = new RegExp([
  String.raw`\bwhat(?:['’]?s| is| are)?\s+(?:(?:my|in|on|the|for|today['’]?s|tomorrow['’]?s|yesterday['’]?s|this|next)\s+){0,3}(?:\w+day['’]?s?\s+)?${SESSION}\b`,
  String.raw`\bwhat (?:should|do|am|will|did) i (?:do|train|training|have)\b(?! (?:about|before|after|if|with|to|for)\b)[^.?!\n]{0,30}(?:${SESSION}|today|tonight|tomorrow|\w+day)\b`,
  String.raw`\b(?:show|list|tell|give)\b[^.?!\n]{0,12}\b(?:my|today['’]?s|tomorrow['’]?s|yesterday['’]?s|the|\w+day['’]?s)\b[^.?!\n]{0,20}\b${SESSION}\b`,
  String.raw`\bwhat i (?:train|am training)\b`, String.raw`\bwhich (?:exercises|moves)\b`, String.raw`\b${SESSION} (?:kya|batao)\b`,
].join('|'), 'i');
const WEEK = /\b(?:week|weekly|schedule|every day|all (?:my )?(?:days|sessions|workouts))\b/i;

// What they logged before is in their log, not in the week.
const PAST = /\b(?:last|previous|logged|history|did i|have i (?:already |ever )?(?:done|logged|trained|finished|lifted))\b/i;
// A sore chest is a muscle only when training explains it and nothing else is wrong; everything else stays a warning sign.
const MUSCLE_SORE = /^(?!.*\b(?:tight\w*|heaviness|pressure|numb\w*|tingl\w*|jaw|stairs|climb\w*|breath\w*|sweat\w*|heart|no reason|strange|weird)\b).*\b(?:bench\w*|press\w*|push|push-?ups?|dips?|fl(?:y|yes|ies)|train\w*|work-?out|gym|session|chest day|exercis\w*|(?:mon|tues|wednes|thurs|fri|satur|sun)day|yesterday)\b/is;
// "My chest workout" is about the muscle, not about pain in the chest.
const unwell = (message: string) => UNWELL.test((MUSCLE_SORE.test(message) ? message.replace(/\bchest\b(?=[^.?!]{0,15}\b(?:sore|stiff)\b)|(?<=\b(?:sore|stiff) )chest\b/gi, ' ') : message).replace(/\bchest(?= (?:and \w+ )?(?:work-?out|day|session|training|exercises?|press|fly|muscles?)\b)/gi, ' '));
/** Whether the message is about a session of their own plan. */
export const isOwnSession = (message: string) => !isSwapTalk(message) && !PAST.test(message) && !TO_ORDER.test(message.replace(/\b(?:give|make) me an? (?=(?:easier|lighter)\b)/i, '')) && (OWN.test(message) || EASIER.test(message) || isLighterTalk(message) && new RegExp(String.raw`\b${SESSION}\b|\btoday\b`, 'i').test(message));

const LIFT = /\b(?:bench(?: press)?|squats?|deadlifts?|rows?|fl(?:y|ye|yes|ies)|curls?|push-?downs?|pull-?downs?|pull-?ups?|chin-?ups?|push-?ups?|lunges?|leg (?:press|extensions?|curls?)|hip thrusts?|(?:overhead|shoulder|chest|incline|dumbbell) (?:press|extensions?)|(?:lateral|front|calf) raises?|planks?|crunch(?:es)?|dips?|farmer['’]?s? (?:walk|carry)|(?:loaded )?carry|triceps extensions?|skull ?crushers?|burpees?)\b/gi;
const DOSE = /\d\s*[×x]\s*\d|\b\d+\s*(?:-|–|to)?\s*\d*\s*(?:sets?|reps?)\b/i;
const LOAD = /\d\s*%\s*(?:of\s+)?(?:your\s+)?(?:1\s?-?RM|one[- ]rep max|max\b)/i;
// "0.5-1 min per km slower than your 5 km pace": no source gives it for them.
const PACE = /\d\s*(?:min(?:ute)?s?|s|sec(?:ond)?s?)\s*(?:per|a|\/)\s*(?:km|kilomet\w+|mile)\b/i;
const SPLIT = /\b(?:push|pull|legs?|upper(?: body)?|lower(?: body)?)[- ](?:day|session)\b|\bpush\/pull\b/i;
const plain = (s: string) => s.replace(/^(\s*)\*(?=\s)/, '$1-').replace(/[*_`]/g, '').replace(/[\u2010\u2011]/g, '-').replace(/[\u00a0\u202f\u2009]/g, ' ');
const isItem = (l: string | undefined) => /^\s*(?:[-*•]|\d+[.)])\s/.test(l ?? '');
const HEADING = /^\s*(?:#+\s|\*\*[^*]+\*\*:?\s*$)/;
const isRule = (l: string | undefined) => /^\s*\|?[\s:|-]*-[\s:|-]*$/.test(l ?? '') && l!.includes('|');
const doses = (l: string) => DOSE.test(plain(l)) && plain(l).search(LIFT) >= 0;
const isMoveLine = (l: string) => /^\s*(?:[-*•]|\d+[.)])\s/.test(l) && (doses(l) || /\brest \d/i.test(plain(l)) && plain(l).search(LIFT) >= 0)
  || /^\s*(?:\*\*|[A-Z])/.test(l) && l.length < 120 && doses(l) && /\d\s*[×x]\s*\d/i.test(plain(l)); // "**Bench press** – 3 × 8", no list mark
const key = (s: string) => plain(s).toLowerCase().replace(/\([^)]*\)| against a wall/g, ' ').replace(/[^a-z ]+/g, ' ').replace(/s\b/g, '').replace(/\s+/g, ' ').trim();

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

/** The warm-up of today's session as a list, then easy sets of its first move; on a rest day, that there is none (live v99). Null when the app sent no week. */
export function ownWarmUp(sheet: string | null, today: string): string | null {
  const day = parseWeek(sheet).find((d) => d.date === today.slice(5));
  if (day?.free === 'Rest day') return 'Today is a rest day in your plan, so there is nothing to warm up for. An easy walk is enough.\n\nOn a training day the warm-up is at the top of the session in the **Train** tab. If you train something else today, tell me what it is and I give you a warm-up for it.';
  if (!day?.warmUp || !day.moves.length) return null;
  const first = day.moves[0], name = first.name.toLowerCase();
  return `Your warm-up for today's session:\n\n${day.warmUp.split(/;\s*/).map((s) => `- ${s.trim()}`).join('\n')}\n\n${/heart and lungs/.test(first.targets) ? `Then start ${name}, your first move, slowly and build up over the first minutes.` : `Then do one or two easy sets of ${name}, your first move, before the hard ones.`} Start the session in the **Train** tab and the warm-up is at the top. If something hurts while you warm up, tell me before you go on.`;
}

/** Without the AI's own drawing of the week, which stood under the app's: the same seven days twice (fresh run 2026-12-23). */
function withoutWeekTable(lines: string[]): string[] {
  const out: string[] = [];
  for (let i = 0; i < lines.length; i++) {
    let end = i;
    while (/^\s*\|/.test(lines[end] ?? '')) end++;
    const days = lines.slice(i, end).filter((l) => /^\W*(?:mon|tue|wed|thu|fri|sat|sun)[a-z]*\b/i.test(l)).length;
    if (days < 4) { out.push(...lines.slice(i, Math.max(end, i + 1))); i = Math.max(end, i + 1) - 1; continue; }
    let lead = out.length - 1;
    while (lead >= 0 && !out[lead].trim()) lead--;
    if (lead >= 0 && /:\W*$/.test(out[lead])) {
      const bold = /^\*\*[^*]*\*\*$/.test(out[lead].trim()), kept = out[lead].trim().replace(/^\*\*|\*\*$/g, '').split(/(?<=[.!?])\s+/).slice(0, -1).join(' ');
      out.splice(lead, 1, ...(kept ? [bold ? `**${kept}**` : kept] : []));
    }
    i = end - 1;
  }
  return out;
}
const weekTable = (days: Day[]) => ['**Your week in the app**', '', '| Day | Session | Exercises |', '|---|---|---|',
  ...days.map((d) => `| ${d.label} | ${d.title ?? d.free} | ${d.moves.map((m) => m.name).join(', ') || '-'} |`)].join('\n');

/** Changes to a session they confirmed with the coach; the app's week does not show a lighter session or a swap. */
export type SessionChanges = { lighter: string[]; moved: { day: string; to: string }[]; swaps: { day: string; from: string; to: string }[]; done?: boolean }; // done: today's session is logged

function withChanges(days: Day[], c: SessionChanges): Day[] {
  const at = (day: string) => days.find((d) => d.date === day.slice(5));
  for (const s of c.swaps) for (const m of at(s.day)?.moves ?? []) {
    if (MOVES[s.from] && MOVES[s.to] && key(m.name) === key(MOVES[s.from].label)) Object.assign(m, { name: MOVES[s.to].label, targets: MOVES[s.to].target, dose: 'as the Train tab shows', rest: '' });
  }
  for (const m of c.moved) {
    const from = at(m.day), to = at(m.to);
    if (!from?.title) continue; // the app's week has it already
    if (to && !to.title) Object.assign(to, { title: from.title, warmUp: from.warmUp, moves: from.moves, addOns: from.addOns });
    Object.assign(from, { title: null, free: 'Session moved', moves: [], addOns: [] });
  }
  return days;
}

/** For someone unwell or in pain: the AI's exercises go and no session takes their place. */
export const REST_FIRST = 'I have not listed a session, because you feel unwell or have pain. Look after that first; your plan stays in the Train tab for when you feel better.';

export const OPEN_WORKOUT = 'I cannot see that session here, so I have not listed its exercises. Open the Train tab: it shows every move with sets, reps and rest.';

/**
 * [reply] with every exercise table or list for their own session replaced by the one the app sent, and without loads or
 * split days nobody set. [today]: their calendar day. [lighter]: a lighter session is being offered on a card.
 */
/** Without their week from the app, how to make today lighter: the rule the app's own lighter session follows. */
export const LIGHTER_RULE = 'Yes, take it easier today. Open your session in the Train tab and do one set fewer on each move, and stop every set with 3 or more reps left. If even the warm-up feels hard, rest today: one easy day costs you nothing.';

const COUNT: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6 };
const JOINT = '(?:knees?|shoulders?|elbows?|wrists?|ankles?|hips?|lower back|neck)';
// "Isolation moves can go closer, 0 to 1 RIR" under a table that says 1-3 for each of them.
const CLOSER = /\b0\s*(?:[-–]|to|or)\s*1\b[^.?!]{0,25}\b(?:RIR|reps?|left|reserve|tank)\b/i;
const SORE_JOINT = new RegExp(`\\b${JOINT}\\b[^.?!]{0,25}\\b(?:sore|stiff|ach\\w+|uncomfortable)\\b|\\b(?:sore|stiff|aching) (?:\\w+ )?${JOINT}\\b`, 'i');
const EASIER = /\b(?:give|make|do|want|have) (?:me |it )?(?:an? )?(?:easier|lighter|easy) (?:one|session|workout|day|version)\b/i;
const MISSED = /\b(?:missed|skipped|couldn['’]?t (?:do|go|make|train)|did ?n['’]?o?t (?:do|go|make|train))\b[^.?!]{0,40}\b(?:work-?outs?|sessions?|training|gym|train|leg day)\b/i;
/** One missed session: the next one as planned, from their week. Longer breaks and questions about reasons stay with the AI. */
const MISSED_WEEK = /\b(?:missed|dropped|skipped) (?:2|3|4|5|two|three|four|five|a few) (?:days|sessions|work-?outs)\b|\b(?:dropped|skipped) (?:a|one|this|last) week of (?:work-?outs|training|gym|sessions)\b|\bmissed\b[^.?!]{0,20}\b(?:the|a|one|this|last|my) (?:whole |entire |full |last )?week\b(?! of (?:food|meals))/i;
function missedAnswer(message: string, sheet: string | null, today: string, changes: SessionChanges): string | null {
  const week = MISSED_WEEK.test(message) && !/\b(?:sick|ill|fever|injur\w*|surgery|food|meals?|eat|diet)\b/i.test(message);
  if (!week && !MISSED.test(message) || unwell(message) || !week && /\b(?:weeks?|months?|days|why|eat|food|protein|always|keep|every|often|today|tomorrow|tonight|can i|could i)\b/i.test(message)) return null;
  const days = withChanges(parseWeek(sheet), changes), at = days.findIndex((d) => d.date === today.slice(5)), done = !!changes.done, next = days.findIndex((d, i) => i >= at + (done ? 1 : 0) && d.moves.length > 0);
  const when = at < 0 || next < 0 ? 'Do the next session in your Train tab as planned.'
    : next === at ? `Today is a training day: do ${days[at].title!.replace(/, level.*$/, '')} as planned (${days[at].moves.map((m) => m.name).join(', ')}).`
    : `${done ? 'You already trained today, so you are back on track.' : 'Today is a rest day, so rest.'} Your next session is ${days[next].label}: ${days[next].title!.replace(/, level.*$/, '')} (${days[next].moves.map((m) => m.name).join(', ')}).`;
  return `${week ? 'You do not start over. A few days or a week away costs you very little, and your plan goes on where it stopped.' : 'Leave it and go on: one missed session costs you almost nothing.'}\n\n${when}${week ? ' Start a little lighter than last time.' : ''} Do not add the missed sets on top; that only makes you sore.${days[at] && !days[at].moves.length && !done ? ' If you would rather train today, a brisk walk is a good way to keep the habit.' : ''}\n\n${week ? 'If such weeks come often, tell me how many days you can really train, and I will change the plan.' : `What got in the way? If that time keeps being hard, tell me, and we find a day or a session length that fits.`}`;
}

// "I can't train for 3 weeks" lies ahead; only what is behind them counts.
const AWAY = /(?:\b(?:not|never|no)|(?:have|had|did)n['’]?t)\b[^.?!]{0,20}\b(?:trained|worked out|exercised|lifted|been to (?:the )?gym|gone to (?:the )?gym|(?<=did ?n['’]?o?t )(?:train|work ?out|exercise|go to (?:the )?gym))\b[^.?!]{0,30}\b(?:\d+|an?|two|three|four|five|six|few|some|many|couple(?: of)?) (?:weeks?|months?|years?)\b|\bstopped (?:training|working out|exercising|going to the gym)\b[^.?!]{0,30}\b(?:weeks?|months?|years?)\b|\b(?:(?:i['’]?m|am|get|getting|come|coming|got|came) back|return\w*|restart\w*|start\w* again)\b[^.?!]{0,40}\b(?:after|from)\b[^.?!]{0,30}\b(?:weeks?|months?|break|holidays?|gap)\b|\b(?:missed|skipped|been off)(?: (?:my|the|all|about|around|almost|last|like|out|on|gym|training|work-?outs?|exercis\w+|cardio|running|runs?|sessions?|lifting|weights|class(?:es)?|for|a))* (?:\d+|two|three|four|five|six|few|some|many|couple(?: of)?) (?:weeks?|months?)\b[^.?!]{0,30}\b(?:restart|start|begin|come back|get back|what now|continue)\b/i;
// "Away for 2 months", "after 2 months vacation", "took 4 months off", "6 महीनों की छुट्टी के बाद" (new questions 2026-12-29); what still lies ahead is no comeback.
const N = '(?:\\d+|two|three|four|five|six|seven|eight|few|some|many|couple(?: of)?|do|teen|char|चार|तीन|दो|कुछ)', LONG = '(?:weeks?|months?|years?|hafte|mahine)';
const GAP_SAID = new RegExp(`\\b(?:away|off|break|gap|vacation|holidays?|leave|no (?:training|gym|running|exercise))\\b[^.?!]{0,12}\\b(?:for|of) (?:about |around |almost |the last )?(?:a )?${N} ${LONG}\\b|\\b${N}[- ]${LONG}['’]?s?(?: long)?(?: of)? (?:off|away|break|gap|vacations?|holidays?|leave|rest|pause)\\b|\\b(?:stopped|quit|left) (?:the )?(?:gym|training|running|cycling|cardio|exercis\\w*|work(?:ing)? ?outs?)\\b[^.?!]{0,12}\\b${N} ${LONG}\\b|\\b(?:stayed|been|was|were) (?:off|away from)\\b[^.?!]{0,20}\\b${N} ${LONG}\\b|\\b(?:sat|sitting) [^.?!]{0,20}\\bfor ${N} ${LONG}\\b|\\b(?:gym|training|running|cardio|exercise) (?:break|gap|band|chhut\\w+)\\b[^.?!]{0,12}\\b${N} ${LONG}\\b|\\b${N}[- ]${LONG}\\b[^.?!]{0,30}\\bused to (?:run|jog|cycle|train)\\b|\\bmissed (?:\\w+ )?months of\\b|\\b(?:took|had|after) (?:a )?(?:very )?(?:long|big|huge) (?:break|gap)\\b|\\b(?:badi|badaa?|lamb[ai]) (?:sa |si )?(?:break|gap|time|chhutti)\\b|\\b(?:slept through|missed|skipped)\\b[^.?!]{0,15}\\b${N}[- ]${LONG}\\b|\\b${N} ${LONG} (?:ke )?(?:baad|break|gap|chhutti)\\b|(?:\\d+|दो|तीन|चार|पांच|पाँच|छह|कुछ) (?:हफ्त|हफ़्त|महीन|साल)\\S*[^।?!]{0,20}(?:छुट्टी|ब्रेक|गैप|बाद|break|gap)|(?:साल|महीन\\S*|हफ्त\\S*) पहले[^।?!]{0,25}(?:छोड़|बंद)`, 'i');
const RESUME = /\b(?:back|again|ease|restart\w*|start\w*|begin|resume\w*|return\w*|train\w*|run\w*|jog\w*|gym|work-?outs?|cardio|shuru|phir se)\b|\bre-?join\w*\b|फिर से|शुरू|वापस|जॉगिंग|रनिंग|\bused to (?:run|jog|cycle|train)\b/i, AHEAD = /\b(?:will|going to|gonna|plan(?:ning)? to|about to|next) (?:be |take |go )?(?:\w+ ){0,2}(?:away|off|break|vacation|holiday|travel\w*|leave|months?|weeks?)\b/i;
const away = (m: string) => !/\b(?:physio\w*|tablets?|pills?|medicines?|creatine|whey|supplements?)\b/i.test(m) && (AWAY.test(m) || GAP_SAID.test(m) && RESUME.test(m) && (!AHEAD.test(m) || new RegExp(`\\b(?:took|had|after|was|were|been) (?:on |away |off |for |a |an )*${N}[- ]${LONG}\\b`, 'i').test(m)));
const CARDIO = /\b(?:runs?|running|jog\w*|treadmill?|marathons?|\d+ ?k|cardio|cycl\w+)\b|रनिंग|जॉगिंग|दौड़/i;
/** Weeks away, and it is running or cardio they come back to: the lengths of the same guideline the running plan uses. */
function cardioComeback(message: string, injured: ReadonlySet<Area>): string {
  const hurt = /\b(?:injur\w*|surgery|operation|fracture\w*)\b/i.test(message), tread = /\btread/i.test(message), race = /\b(?:marathons?|race|pace|speed)\b/i.test(message), ride = /\bcycl\w+/i.test(message) && !/\b(?:run\w*|jog\w*)\b/i.test(message), leg = (['knee', 'ankle'] as const).find((a) => injured.has(a));
  return `${hurt ? `**Ask your doctor or physiotherapist first whether you may ${ride ? 'ride' : 'run'} again.** With their yes, start like this:` : '**Welcome back. Start with short, easy sessions on three days a week, with a rest day between them.**'}

- **First week:** half of what you did before the break, or less. After two months or more, or if you are not sure, ${ride ? 'ride 15 to 20 minutes on flat roads' : 'run 1 minute and walk 2 minutes, 8 times'}.
- **Second week:** about 70% of what you did before, or the same again if the first week was hard.
- **From the third week:** back towards your old length, a little more each week.
- **How fast:** so slow that you can talk in full sentences.${race ? ' No race pace in these weeks. Then at most one faster run a week.' : ''}${tread ? '\n- **Treadmill or outside:** both are fine for a start. Take the one you will really do.' : ''}${leg ? `\n- **Your ${AREA_NAME[leg]}:** you told me about an injury there. Begin only when daily life and walking feel fine. If you are not sure, ask a doctor or physiotherapist first.` : ''}
- **Stop and rest** at a sharp pain, or one that grows while you ${ride ? 'ride' : 'run'}. Tired or sore legs for a day or two are normal.

What did you do in a usual week before the break?

*Source: the CSCCa and NSCA advice of 2019 for the first two weeks back, written for college athletes. The ${ride ? 'ride' : 'run and walk'} minutes, and the steps from the third week, are Levlofit's own careful rule.*`;
}
/** Back after weeks away: their own sessions, lighter for a while. The AI made up a week of its own (test bank 2026-12-23). */
function comebackAnswer(message: string, sheet: string | null, today: string, changes: SessionChanges, injured: ReadonlySet<Area>): string | null {
  if (!away(message) || unwell((/\b(?:recover\w*|rehab|healed|cleared)\b/i.test(message) ? message.replace(/\binjur\w*/gi, ' ') : message).replace(/\b(?:no|without|zero) (?:any )?pain\b/gi, ' ')) || /\b(?:eat|food|protein|creatine|whey|supplements?|vitamins?|tablets?|pills?|medicines?|log\w*|diet|weigh|surgery|operation|fracture\w*|covid|dengue|typhoid|malaria|hospital\w*|pregnan\w*|baby|why|lose|lost)\b/i.test(message)) return null;
  if (CARDIO.test(message) && (!/\b(?:gym|lift\w*|weights|strength|bench|squat\w*)\b/i.test(message) || /\b(?:start|restart|resume|begin|re-?introduc\w*|return(?:ing)? to|back (?:to|into))\b[^.?!]{0,12}\b(?:run\w*|jog\w*|cycl\w+|cardio)\b|\b(?:cardio|running|jogging)\b[^.?!]{0,15}\bshuru\b/i.test(message) && !/\b(?:lift\w*|weights|strength|bench|squat\w*)\b/i.test(message))) return cardioComeback(message, injured);
  const days = withChanges(parseWeek(sheet), changes), at = days.findIndex((d) => d.date === today.slice(5)), next = at < 0 ? -1 : days.findIndex((d, i) => i >= at + (changes.done ? 1 : 0) && d.moves.length > 0);
  return `Welcome back. Keep your plan and start lighter: strength returns fast, but muscles and joints need a few sessions to get used to it.

- **Your weights, by the time away:** up to 2 weeks, the same as before; 2 to 4 weeks, about 10% less; up to 6 months, about 30% less; longer, about half.
- **First two weeks after more than 2 weeks away:** one set fewer on each move, 3 or more reps left in every set, and few jumps. Run half as much in the first week, and about a third less in the second.
- **From the third week:** all your sets again, and more weight when every set reaches the top of its reps.

Do not make up for the sessions you missed. If you stopped because of an illness or an injury, ask your doctor before you start again.\n\n*Sources: the two easier weeks follow the CSCCa and NSCA advice of 2019, written for college athletes. The exact weights are Levlofit's own careful steps.*${next < 0 ? '\n\nYour next session is in the Train tab.' : `\n\n${next === at ? 'Start today with this:' : `Your next one is on ${days[next].label}:`}\n\n${dayTable(days[next], next === at ? "Today's session" : `${days[next].label}'s session`, true)}`}`;
}

const MUSCLE: [RegExp, RegExp, string][] = [
  [/\b(?:chest|pecs?)\b/i, /pector/i, 'chest'], [/\b(?:back|lats?)\b/i, /latissimus|rhomboid/i, 'back'], [/\b(?:quads?|thighs?)\b/i, /quadri/i, 'the front of your thighs'],
  [/\bhamstrings?\b/i, /hamstring|biceps femoris/i, 'hamstrings'], [/\bglutes?\b/i, /glute/i, 'glutes'], [/\bcal(?:f|ves)\b/i, /gastroc|soleus|cal(?:f|ves)/i, 'calves'], [/\blegs?\b/i, /quadri|hamstring|glute|gastroc|soleus|cal(?:f|ves)/i, 'legs'],
  [/\b(?:shoulders?|delts?)\b/i, /delt|shoulder/i, 'shoulders'], [/\bbiceps?\b/i, /biceps brachii/i, 'biceps'], [/\btriceps?\b/i, /triceps/i, 'triceps'], [/\b(?:abs|core)\b/i, /abdominis|oblique|core/i, 'core'],
];
/** "How many sets for chest a week?": counted from their own week. The AI said 9, from moves that are not in it. */
function setsAnswer(message: string, sheet: string | null, changes: SessionChanges): string | null {
  if (!/\bhow many (?:\w+ )?sets\b/i.test(message) || unwell(message.replace(/\bchest\b/gi, ''))) return null;
  const m = MUSCLE.find(([said]) => said.test(message)), days = withChanges(parseWeek(sheet), changes);
  if (!m || days.length !== 7 || !/\b(?:week|weekly|plan|my)\b/i.test(message)) return null;
  const found = days.flatMap((d) => d.moves.filter((x) => m[1].test(x.targets) || m[1].test(x.name)).map((x) => ({ day: d.label, name: x.name, sets: Number(/^(\d+) sets?/.exec(x.dose)?.[1] ?? 0) })));
  if (found.some((x) => !x.sets)) return null;
  const n = found.reduce((s, x) => s + x.sets, 0);
  const guide = 'As a guide, 4 to 10 hard sets per muscle a week is a good start for a beginner, and about 10 or more build more muscle once you have trained for a year.';
  return n ? `Your week in the app has **${n} sets for ${m[2]}**: ${found.map((x) => `${x.name} on ${x.day}, ${x.sets} sets`).join('; ')}.\n\n${guide} Moves for other muscles often train it a little too, so do not add much at once.` : `Your week in the app has no move that trains ${m[2]} directly.\n\n${guide}`;
}

/** "My bench has been stuck for 4 weeks": the move as their week has it, and the Handbook's order of checks. The AI said the plan has no bench press. */
function stuckAnswer(message: string, sheet: string | null, changes: SessionChanges): string | null {
  if (!/\b(?:stuck|plateau\w*|stall\w*|(?:not|isn['’]t|n['’]t|stopped) (?:going up|mov\w+|improv\w+|increas\w+|progress\w+)|no (?:progress|improvement))\b/i.test(message) || unwell(message) || SORE_JOINT.test(message) || /\b(?:weight loss|losing|lose|scale|kcal|calories|fat|body ?weight)\b/i.test(message)) return null;
  const days = withChanges(parseWeek(sheet), changes), words = new Set((message.toLowerCase().match(/[a-z]{3,}/g) ?? []).map((w) => w.replace(/s$/, '')));
  const own = (n: string) => (n.toLowerCase().match(/[a-z]{3,}/g) ?? []).filter((w) => !/^(?:press|dumbbell|barbell|seated|incline|cable|machine|and|biceps|triceps)$/.test(w));
  const names = [...new Set(days.flatMap((d) => d.moves.map((m) => m.name)))].filter((n) => own(n).length > 0 && own(n).every((w) => words.has(w.replace(/s$/, '')))).sort((a, b) => a.length - b.length);
  if (!names.length) return null;
  const on = days.filter((d) => d.moves.some((m) => m.name === names[0])), dose = on[0].moves.find((m) => m.name === names[0])!.dose;
  return `**${names[0]}** is in your week on ${on.map((d) => d.label).join(' and ')}: ${dose}. Do not change the plan yet; go through these in order.\n\n`
    + '1. **Is it really stuck?** The same weight with more reps than before is progress. When every set reaches the top of the range, take the smallest step up and start again at the bottom of it.\n'
    + '2. **Effort and range:** the last reps should be hard with 1 to 3 left, over the full movement. If the range has become smaller, go lighter and do it fully.\n'
    + '3. **Sleep and food:** short sleep, or eating well under your energy, holds strength back. While you lose fat, keeping a lift where it is counts as a good result.\n'
    + '4. **Other lifts:** if most of them are down too, you need recovery, not more work: one set fewer on each move for a week or two, then look again.\n\n'
    + 'If only this lift is stuck after that, tell me the weight and reps of your last three sessions of it, and we choose the next step.';
}

/**
 * "How heavy should I go on the first one?": found by the reps, never by a percentage of a maximum nobody measured or a jump
 * in kilograms (live test 2026-12-23). [lifts]: what they logged for their moves in the last 14 days.
 */
function loadAnswer(message: string, sheet: string | null, today: string, changes: SessionChanges, lifts: readonly { move: string; lastDate: string; bestSet: string }[]): string | null {
  if (!/\bhow heavy\b|\b(?:what|which|how much|kitna|kitne)\s+(?:weights?|loads?|kgs?|wazan|vajan)\b[^.?!]*\b(?:should|do|can|must|to|for|use|lift|start\w*|uthau\w*)\b/i.test(message) || unwell(message) || SORE_JOINT.test(message)
    || /\b(?:los(?:e|ing)|gain\w*|weigh|body ?weight|scale|goal|target|reach|ideal|healthy|eat|food|protein|bag|backpack)\b/i.test(message)) return null;
  const days = withChanges(parseWeek(sheet), changes), at = days.findIndex((d) => d.date === today.slice(5));
  const order = [...days.slice(Math.max(at, 0)), ...days.slice(0, Math.max(at, 0))].flatMap((d) => d.moves);
  const words = new Set((message.toLowerCase().match(/[a-z]{3,}/g) ?? []).map((w) => w.replace(/s$/, '')));
  const own = (n: string) => (listName(n).match(/[a-z]{3,}/g) ?? []).filter((w) => !/^(?:press|dumbbell|barbell|seated|incline|cable|machine|and|biceps|triceps)$/.test(w));
  const named = order.filter((m) => own(m.name).length > 0 && own(m.name).every((w) => words.has(w.replace(/s$/, '')))).sort((a, b) => a.name.length - b.name.length)[0];
  // A lift their week does not have: only how to find a first weight for it ("what weight should I start with on the bench press" got the answer for a break, 2026-12-30).
  const other = !named && new RegExp(LIFT.source, 'i').test(message);
  if (other && (!/\bstart/i.test(message) || /\b(?:again|back|break|gap|restart|after)\b/i.test(message))) return null;
  const move = other ? undefined : named ?? order.find((m) => /\d+\s*[–-]\s*\d+ reps/.test(m.dose)), reps = /(\d+)\s*[–-]\s*(\d+) reps/.exec(move?.dose ?? '');
  const lo = reps ? Number(reps[1]) : 8, hi = reps ? Number(reps[2]) : 12, last = move && lifts.find((x) => listName(x.move) === listName(move.name) && /kg/.test(x.bestSet));
  // "How much weight should I add every week?" got the way to find a first weight.
  if (/\badd\b|\b(?:increase|go up)\b[^.?!]*\b(?:by|every|each|next)\b/i.test(message)) return `Do not add by the week. Let your reps decide:\n\n1. **Stay at your weight** until every set${move ? ` of **${move.name}**` : ''} reaches ${hi} reps with good form.\n2. **Then take the smallest step** your gym has. Your reps drop back towards ${lo}, and that is the method working.\n3. **Build up to ${hi} again.** Some weeks you add weight, some weeks only a rep, and both count.${last ? `\n\nYour best logged set in the last two weeks is ${last.bestSet}.` : ' Log each set, so you can see it.'}`;
  return [`${move ? `For **${move.name}**` : 'For any lift'}, choose a weight you can move well for ${lo} to ${hi} reps, and stop while you could still do 1 to 3 more.${last ? ` Your best logged set in the last two weeks is ${last.bestSet}, so start around there.` : ''}`, '',
    '1. **Warm up with the same move:** one or two light sets, easy enough to talk through.',
    `2. **First working set:** ${last ? 'your last weight' : 'if you have no weight from last time, start lighter than you think'}. If you could have done many more than ${hi}, go one small step up for the next set. If you cannot reach ${lo} with clean form, go down.`,
    '3. **Log the weight and reps.** Next time you start from that, and take the smallest step up only when every set reaches the top of the range.', '',
    'I give no number in kilograms for a lift I have not seen you do. Tell me what you lifted and for how many reps, and I can say if it was right.'].join('\n');
}

/** "My chest is sore, can I train today?": which of today's own moves to do and which to ease. The AI listed moves of other days. */
function soreAnswer(message: string, sheet: string | null, today: string, changes: SessionChanges): string | null {
  const sore = soreMuscles(message);
  if (!sore.length || unwell(message) || SORE_JOINT.test(message) || !/\b(?:can|should|may|ok(?:ay)?|safe)\b[^.?!]{0,20}\b(?:train|work ?-?out|exercise|gym|session)\b/i.test(message) || /\b(?:tomorrow|eat|food|protein|why|severe|sharp|dark|swoll?en|red|hot|numb\w*|tingl\w*|one side|weeks?|worse)\b/i.test(message)) return null;
  const day = withChanges(parseWeek(sheet), changes).find((d) => d.date === today.slice(5));
  if (!day) return null;
  const name = sore.join(' and '), hits = (m: { name: string }) => MUSCLES.some((x) => sore.includes(x.name) && x.moves.test(m.name));
  const ease = day.moves.filter(hits).map((m) => m.name), rest = day.moves.filter((m) => !hits(m)).map((m) => m.name);
  const lead = 'Soreness a day or two after training is normal, and it is no reason to stop.', stop = `If the pain is sharp, only on one side, or no better after a week, stop and have a doctor look at it.${sore.includes('chest') ? ' **Do not train, and get medical help at once, if your chest feels tight, heavy or under pressure, or you are short of breath.**' : ''}`;
  if (!day.moves.length) return `${lead} Today is a rest day in your plan, so use it: an easy walk helps more than another session.\n\n${stop}`;
  return [`Yes, you can train today. ${lead}`, '',
    ...(rest.length ? [`- **Do as planned:** ${rest.join(', ')}.`] : []),
    ...(ease.length ? [`- **Go easy on ${ease.join(' and ')}**, because your ${name} ${/s$/.test(name) || sore.length > 1 ? 'work' : 'works'} there: one light set each at about half your usual weight, with 3 or more reps left. Or leave ${ease.length > 1 ? 'them' : 'it'} out today.`] : [`- None of today's moves trains your ${name} hard, so nothing has to change.`]),
    '', stop].join('\n');
}

// The moves the app keeps with a care note for that joint (the third column of moveLoads in app/lib/session.dart; a test compares them).
export const CARE: Record<Area, string[]> = {
  knee: ['Squat', 'Goblet squat', 'Lunge', 'Split squat', 'Step-up', 'Run', 'High knees', 'Kettlebell goblet squat', 'Front squat'],
  ankle: ['Lunge', 'Step-up', 'Run', 'Calf raise', 'High knees', 'Pistol squat'],
  wrist: ['Incline push-up', 'Shoulder press', 'Overhead press', 'Dip', 'Loaded carry', 'Bench press', 'Dumbbell bench press', 'Standing row', 'Inverted row', 'Dumbbell incline bench press', 'Dumbbell biceps curl', 'Dumbbell seated triceps extension', 'Kettlebell floor press', 'Kettlebell overhead press', 'Weighted dip', 'Close-grip bench press'],
  shoulder: ['Burpee', 'Mountain climber', 'Push-up', 'Incline push-up', 'Bench press', 'Dumbbell bench press', 'Pulldown', 'Standing row', 'Inverted row', 'Side bridge', 'Dumbbell incline bench press', 'Dumbbell lateral raise', 'Dumbbell seated triceps extension', 'Close-grip push-up', 'Kettlebell floor press', 'Kettlebell clean', 'Decline push-up', 'L-sit', 'Close-grip bench press'],
  lowerBack: ['Squat', 'Loaded carry', 'Hanging leg raise', 'Dumbbell row', 'Kettlebell row', 'One-leg glute bridge', 'Front squat'],
};
// The Train tab's names (exercise_guide.dart) in the words of the lists above: "Squat (loaded)", "High knees against a wall", "Bodyweight standing row".
export const listName = (n: string) => n.toLowerCase().replace(/ \(loaded\)$| against a wall$|^bodyweight (?=standing row$)/, '');
export const AREA_NAME: Record<Area, string> = { knee: 'knee', ankle: 'ankle', wrist: 'wrist', shoulder: 'shoulder', lowerBack: 'lower back' };
// The words of LOADS that name a lift or a sport, not a whole day or a body part.
const ANY_TRAINING = /^(?:legs?|lower body|upper body|quads?|cal(?:f|ves)|walk\w*|cardio|sports?|chest|arms?|biceps|triceps|heavy|grip|stairs|(?:push|pull) day)$/i;
/** A line for a question about a lift or sport that loads a joint they have an injury on ("How do I fix my squat form?" got "hips below parallel" with a knee injury saved, fresh questions 2026-12-24). */
export function injuryCare(message: string, answer: string, injured: ReadonlySet<Area>): string {
  if (!/\b(?:how|can|could|should|is|are|best|which|what|form|technique|teach|show)\b/i.test(message) || /\b(?:eat|food|meal|protein|drink|calories|kcal|pre-?workout|log(?:ged)?|did i)\b/i.test(message)) return '';
  for (const a of injured) {
    const name = AREA_NAME[a], move = [...message.matchAll(new RegExp(LOADS[a], 'gi'))].map((m) => m[0].toLowerCase()).find((x) => !ANY_TRAINING.test(x));
    if (!move || new RegExp(`\\byour ${name}\\b`, 'i').test(answer) || answer.length < 400 && /see (?:a|your) doctor/i.test(answer)) continue;
    return `\n\n**Your ${name}:** you told me about an injury there, and this loads it. Use only a range without pain${a === 'knee' && /squat|lunge/.test(move) ? ', even if that is less deep than above' : ''}, start light, and skip it if it hurts. If your ${name} hurts or swells, stop and see a doctor.`;
  }
  return '';
}
/**
 * "With my knee injury, which exercises should I do today?": an old injury that does not hurt now (pain goes to the doctor before
 * this). Their own session without the moves the app sets aside for that joint, and its care note on the others; the AI named moves of other days, and the reply
 * then said it had listed nothing because they are unwell (fresh run 2026-12-23).
 */
function injuredAnswer(message: string, sheet: string | null, today: string, changes: SessionChanges, saved: ReadonlySet<Area>): string | null {
  // The joint they name counts beside the saved one; one the app's lists do not know is not answered from them.
  const injured = new Set([...saved, ...injuryAreas([message]).areas]);
  if (/\b(?:elbows?|hips?|neck|hamstrings?|groin|cal(?:f|ves)|shins?|foot|feet|toes?|fingers?|hands?|ribs?|chest|thighs?|quads?|biceps|triceps|head)\b/i.test(message)) return null;
  if (!injured.size || !/\binjur(?:y|ies|ed)\b/i.test(message) || !/\b(?:what|which|can|should|show|give|tell)\b[^.?!]*\b(?:exercises?|moves?|work ?-?out|session|train)\b/i.test(message) || /\b(?:eat|food|protein|why|how|tomorrow|week|surgery|operation|fracture\w*|torn|new|just|yesterday)\b/i.test(message)) return null;
  const day = withChanges(parseWeek(sheet), changes).find((d) => d.date === today.slice(5)), where = [...injured].map((a) => AREA_NAME[a]).join(' and ');
  if (!day) return null;
  const stop = `Stop any move that hurts there. If your ${where} ${injured.size > 1 ? 'hurt' : 'hurts'} or ${injured.size > 1 ? 'swell' : 'swells'}, leave the session and see a doctor.`;
  if (!day.moves.length) return `Today is a rest day in your plan, so there is nothing to leave out.\n\n${stop}`;
  const loads = (name: string) => Object.values(MOVES).some((m) => m.label.toLowerCase() === listName(name) && m.setAside.some((a) => injured.has(a)));
  const out = day.moves.filter((m) => loads(m.name)).map((m) => m.name), moves = day.moves.filter((m) => !loads(m.name));
  if (!moves.length) return null;
  const care = moves.filter((m) => [...injured].some((a) => CARE[a].some((c) => c.toLowerCase() === listName(m.name)))).map((m) => m.name);
  return [...(changes.done ? ['You already trained today, so there is nothing left to do. This is the session:'] : [out.length ? `Do today's session without the ${out.length > 1 ? 'moves that load' : 'move that loads'} your ${where} most:` : `You can do today's session${care.length ? ', with care where it loads your ' + where : ''}:`]), '',
    dayTable({ ...day, moves }, "Today's session", changes.lighter.some((d) => d.slice(5) === day.date)), '',
    ...(out.length ? [`**Left out today:** ${out.join(', ')}. If you want something in ${out.length > 1 ? 'their' : 'its'} place, ask me to swap ${out[0]}.`, ''] : []),
    ...(care.length ? [`**Take care with ${care.join(' and ')}:** ${care.length > 1 ? 'they load' : 'it loads'} your ${where}. Use a pain-free range, or skip ${care.length > 1 ? 'them' : 'it'}.`, ''] : []), stop].join('\n');
}

/**
 * "Can I still do legs?" while a joint hurts now (owner decision 2026-12-23): only moves of their own week that the app
 * neither sets aside nor marks for care for that joint. [loads]: the words for what loads it. Null: nothing safe to name.
 */
export function aroundPain(message: string, sheet: string | null, today: string, area: Area, part: string, loads: RegExp): string | null {
  const days = parseWeek(sheet), at = days.findIndex((d) => d.date === today.slice(5));
  if (at < 0) return null;
  const spares = (m: Move) => !loads.test(m.name) && !CARE[area].some((c) => c.toLowerCase() === listName(m.name)) && !Object.values(MOVES).some((x) => x.label.toLowerCase() === listName(m.name) && x.setAside.includes(area));
  const muscle = MUSCLE.find(([said]) => said.test(message)), hits = (m: Move) => spares(m) && (!muscle || muscle[1].test(m.targets) || muscle[1].test(m.name));
  const ahead = days.slice(at), day = ahead.find((d) => d.moves.some(hits));
  if (!day) return null;
  const moves = day.moves.filter(hits), left = day.moves.filter((m) => !spares(m)).map((m) => m.name), isToday = day.date === today.slice(5);
  return [`${isToday ? 'Yes, today' : `Today has none in your plan. On ${day.label}`} you can do ${muscle ? `these for your ${muscle[2]}` : 'the moves of your session'} that spare your ${part}:`, '',
    '| Exercise | Targets | Sets × reps | Rest |', '|---|---|---|---|', ...moves.map((m) => `| ${m.name} | ${m.targets || '-'} | ${m.dose} | ${m.rest || '-'} |`), '',
    ...(left.length ? [`**Leave out for now:** ${left.join(', ')}.`, ''] : []), `Go light on the first set, and stop any move that you feel in your ${part}.`].join('\n');
}

/** "My gym is closed today, what now?": the AI's home moves came back as today's bench press and rows (fresh questions 2026-12-24). */
const SHUT = /\b(?:gym (?:is|was)(?: \w+)? (?:closed|shut)|gym (?:band|bandh) (?:hai|he|h)|no gym (?:today|tomorrow|this week)|(?:can ?not|can['’]?t|could(?: not|n['’]?t)) (?:go to|get to|make it to|reach) (?:the |my )?gym)\b/i;
const NO_GYM = /\b(?:hotel|travel\w*|no (?:gym|equipment|weights)|without (?:an? |any )?(?:gym|equipment|weights)|in my room|hostel room|bodyweight only|(?:home|ghar (?:pe|par|me)) (?:work-?outs?|sessions?|exercis\w*)|(?:work-?outs?|session|exercise|train) (?:at|from) home)\b/i;
const ROOM = ['QChZi3x', 'I4hDWkc', '9E25EOx', 'u0cNiij', 'RKjH6Lt'];
const ROOM_LEGS = ['QChZi3x', '9E25EOx', 'u0cNiij', 'IZVHb27', 'bJYHBIN'];
const ROOM_DOSE: Record<string, string> = { IZVHb27: '8–10 reps each side, one hand on the wall if you wobble', bJYHBIN: '15–20 reps, hold the top for a second', QChZi3x: '12–15 reps, slow on the way down', I4hDWkc: '8–12 reps, hands on the bed if the floor is too hard', B1EVP9F: '8–12 reps, hands on the bed or a chair that cannot slide', '9E25EOx': '8–10 reps each side', u0cNiij: '12–15 reps, hold the top for a second', RKjH6Lt: '20–30 seconds each side' };
/** A session for a room without equipment, from the moves the app itself uses: the AI had them row 250 m in a hotel room. */
// For each place in the session the moves that can fill it, the gym's first: the first one their equipment and injuries allow.
const SPLITS: Record<string, string[][]> = {
  push: [['EIeI8Vf', 'SpYC0Kp', 'I4hDWkc', 'B1EVP9F'], ['A6wtbuL'], ['ns0SIbU', 'B1EVP9F'], ['DsgkuIt'], ['kont8Ut', 'x6KpKpq']],
  pull: [['RVwzP10', 'lBDjFxJ', 'bZGHsAZ'], ['fUBheHs', 'wd4ds3s'], ['BJ0Hz5L'], ['NbVPDMW']],
  leg: [['qXTaZnJ', 'yn8yg1r', 'QChZi3x'], ['wQ2c4XD', 'rR0LJzx', 'u0cNiij'], ['IZVHb27'], ['bJYHBIN'], ['RKjH6Lt']],
};
const SPLIT_ASK = /^(?:please )?(?:give|make|show|suggest|create|i want|i need|can you (?:give|make))(?: me)?(?: an?| my)?(?: good| simple| gym| quick)?(?: gym)? (push|pull|legs?)[ -]?(?:day|session|workout)(?: workout| session| routine)?(?: for (?:the |my )?gym| today| please)*[.!?]*$/i;
/** "Give me a push day": moves the app knows, in the doses of its own muscle sessions; the AI invented one (older open fault). */
export function splitDay(message: string, r: SwapRules): string | null {
  const kind = SPLIT_ASK.exec(message.trim())?.[1].toLowerCase().replace(/s$/, '');
  const injured = r.injury.areas, fits = (id: string) => !MOVES[id].setAside.some((a) => injured.has(a)) && (!r.equipment || MOVES[id].kit.every((k) => r.equipment!.has(k)));
  const ids: string[] = [];
  for (const slot of kind ? SPLITS[kind] : []) { const id = slot.find((x) => fits(x) && !ids.includes(x)); if (id) ids.push(id); }
  if (!kind || ids.length < 3) return null;
  const muscles = { push: 'chest, shoulders and triceps', pull: 'back and biceps', leg: 'legs, calves and core' }[kind];
  return `**${kind[0].toUpperCase()}${kind.slice(1)} day: ${muscles}**

Warm-up: 5 minutes easy cardio, then two light sets of the first move.

| Exercise | Targets | Sets and reps |
|---|---|---|
${ids.map((id) => `| ${MOVES[id].label} | ${MOVES[id].target} | ${id === 'RKjH6Lt' ? '3 × 20–30 seconds each side' : /^(?:bJYHBIN|I4hDWkc|B1EVP9F|QChZi3x|u0cNiij|x6KpKpq)$/.test(id) ? '3 × 8–15' : id === 'IZVHb27' ? '3 × 8–12 each side' : '3 × 8–12'} |`).join('\n')}

Rest 90 seconds, and stop each set with 1 to 3 good reps left.${injured.size ? ' Leave out any move that hurts.' : ''}

Do it in place of the session your plan has for that day, not on top of it, and give these muscles about two days before you train them again. For steady progress the plan in the **Train** tab stays the better choice, because it counts your week as a whole.`;
}
function roomWorkout(message: string, injured: ReadonlySet<Area>): string | null {
  // "I have no gym today, only my room. Give me something for my legs.": jump squats and deadlifts on one leg from the AI.
  const legs = NO_GYM.test(message) && /\blegs?\b/i.test(message) && MUSCLE.filter(([said]) => said.test(message)).length === 1 && /\b(?:give|make|suggest|need|want|show|what|which|can i|something)\b/i.test(message) && !/\b(?:pain|hurts?|ache|sore|injur\w*|eat|foods?|why|week|skip|hotel gym)\b/i.test(message) && !unwell(message);
  const shut = SHUT.test(message) && message.length < 110 && !/\b(?:tired|lazy|exam\w*|because|motivat\w*|join|afford|rest|walk|run|weeks?|days|months?|plan|tomorrow|later|move|shift|instead of)\b/i.test(message.replace(/\bno gym tomorrow\b/i, '')) && !isMoveTalk(message) && !unwell(message) && !/\b(?:pain|hurts?|ache|sore|injur\w*|eat|foods?|diet|why|protein)\b/i.test(message) && !MUSCLE.some(([said]) => said.test(message));
  if (!shut && !legs && (!NO_GYM.test(message) || !new RegExp(String.raw`\b(?:give|make|suggest|need|want|plan|show|what|which|can i|do)\b[^.?!]*\b${SESSION}\b`, 'i').test(message) || unwell(message) || isMoveTalk(message) || SHOW.test(message) && !/\b(?:hotel|travel\w*|room)\b/i.test(message) || /\b(?:eat|foods?|meals?|mess|lunch|dinner|breakfast|snacks?|protein|why|week|days|skip|my plan|hotel gym)\b/i.test(message) || MUSCLE.some(([said]) => said.test(message)))) return null;
  const min = Number(/\b(\d{1,2})[- ]?min/i.exec(message)?.[1] ?? 20), rounds = min < 13 ? 2 : min < 26 ? 3 : 4;
  const ids = (legs ? ROOM_LEGS : ROOM).map((id) => (id === 'I4hDWkc' && (injured.size || /\bbeginner\b/i.test(message)) ? 'B1EVP9F' : id)).filter((id) => !MOVES[id].setAside.some((a) => injured.has(a)));
  return `**${min}-minute ${legs ? 'leg ' : ''}session, no equipment**

Warm-up, 3 minutes: march on the spot, 10 arm circles each way, 10 slow squats.

| Exercise | Targets | In each round |
|---|---|---|
${ids.map((id) => `| ${MOVES[id].label} | ${MOVES[id].target} | ${ROOM_DOSE[id]} |`).join('\n')}

Do them one after the other, rest 60 seconds, and go again: ${rounds} rounds. Stop each set with 1 to 3 good reps left. Short of time? Do one round fewer.${injured.size ? ' Leave out any move that hurts.' : ''}

It keeps your habit alive and stands in for the session you miss. Your plan goes on as before when you are back.`;
}

const bareMove = (s: string) => plain(s).replace(/[–—]/g, '-').replace(/^\s*(?:[-*•]|\d+[.)])\s+/, '').toLowerCase().replace(/[:,;.]| (?:for|of)(?= \d)/g, '').replace(/\s+/g, ' ').trim();
/** Sentences that give another dose or count of days than the app's own table beside them ("0–1 RIR", "two rest days"). */
function withoutOtherDoses(lines: string[], ours: string): string[] {
  const nums = (s: string) => s.replace(/–|—/g, '-').replace(/\s*-\s*/g, '-'), table = nums(ours), week = ours.includes('**Your week in the app**');
  const rest = (ours.match(/\| Rest day \|/g) ?? []).length, train = ours.split('\n').filter((l) => /^\| \w+day \|/.test(l)).length - rest;
  const tanks = [...table.matchAll(/(\d)(?:-(\d))?( or more)? left in the tank/g)].map((m) => [Number(m[1]), m[3] ? 9 : Number(m[2] ?? m[1])]);
  const lighter = ours.includes('lighter version'), level = /Today's session: [^\n]*level (\d)/i.exec(ours)?.[1];
  const wrong = (s: string) => {
    const t = nums(plain(s));
    if (/\bis already lighter in the app\b/.test(t)) return false; // the app's own line above the lighter table
    // "Today is a lighter day" beside the session as it stands.
    if (!lighter && ours.includes('Today\'s session') && /\btoday(?:['’]s (?:session|workout))?\b[^.]{0,12}\b(?:is|should be|will be)\b[^.]{0,8}\blighter\b|^\W*lighter day\W+yes\b/i.test(t)) return true;
    // "Go to failure only on your last move" beside 1-3 left in every set (local server talk 2026-12-23).
    if (tanks.length && tanks.every(([lo]) => lo > 0) && /\b(?:train|go|take|push)\w*\b[^.?!]{0,30}\bto (?:complete )?failure\b/i.test(t) && !/\b(?:not|n['’]t|avoid|never|without|instead|before|rather)\b/i.test(t)) return true;
    const left = [...t.matchAll(/(\d(?:-\d)?)(?: or more)?\+?\s*(?:reps? )?(?:RIR|(?:reps? )?(?:left )?in (?:the tank|reserve)|reps? left)|\b(?:RIR|reps? in reserve) (?:of |at |is |to )?\**(\d(?:-\d)?)/gi)].map((m) => m[1] ?? m[2]);
    const sets = [...t.matchAll(/\b(\d)(?:-\d)? (?:working |hard |total )?sets?\b/gi)].map((m) => m[0]);
    const days = week ? [...t.matchAll(/\b(\d|one|two|three|four|five|six)\b (?:\w+ )?(rest|training|workout|gym|lifting) days?\b/gi)] : [];
    return ours.includes('| Sets') && (tanks.length > 0 && left.some((x) => { const [lo, hi = lo] = x.split('-').map(Number); return !tanks.some(([a, b]) => lo >= a && hi <= b); }) || sets.some((x) => !table.includes(`${x[0]} set`)) || lighter && /\b(?:drop to|reduce|cut|one set (?:fewer|less)|fewer sets|less sets)\b/i.test(t))
      || days.some((m) => (COUNT[m[1].toLowerCase()] ?? Number(m[1])) !== (/rest/i.test(m[2]) ? rest : train));
  };
  return lines.flatMap((l) => {
    if (/^\s*\|/.test(l)) return [l];
    if (level) l = l.replace(/\b(level )\d\b/gi, `$1${level}`); // the table's own level
    if (/Warm-up: /.test(ours) && (/^\W*warm-?up\W*(?:\([^)]*\)\W*)?(?::|$)/i.test(plain(l)) || plain(l).trim().length > 20 && plain(ours).includes(plain(l).trim())
      || isItem(l) && plain(l).replace(/^\s*(?:[-*•]|\d+[.)])\s+/, '').trim().length > 9 && nums(plain(/Warm-up: .*/.exec(ours)![0])).includes(nums(plain(l).replace(/^\s*(?:[-*•]|\d+[.)])\s+/, '').trim())))) return []; // the table brings it
    // "Start with this warm-up:", "Easy cardio for 2-3 minutes", "Arm circles: 10 forward, 10 back" (live v95).
    if (/Warm-up: /.test(ours) && (/^\W*(?:start|begin) with (?:this|the|your|a)\b[^.]{0,20}\bwarm-?up\W*$/i.test(plain(l)) || isItem(l) && bareMove(l).length > 9 && bareMove(/Warm-up: .*/.exec(ours)![0]).includes(bareMove(l)))) return [];
    // "High knees | targets heart and lungs | 3 sets x 8-12 | rest 90 s": the row the table has, once more as text.
    if (/\|[^|]*\btargets\b|\|\s*rest \d/i.test(l) && ours.includes('| Sets')) return [];
    const mark = /^\s*(?:(?:[-*•]|\d+[.)])\s+)?/.exec(l)![0], all = l.slice(mark.length).split(/(?<=[.!?][*_)]*)\s+(?![a-z])/), kept = all.filter((s) => !wrong(s));
    if (kept.length === all.length) return [l];
    const text = kept.join(' ');
    return /[a-z]{3}/i.test(plain(text).replace(/^[^:]{0,40}:\s*$/, '')) ? [mark + text] : [];
  });
}

// "wat shud i do in gym tody"
// Whole everyday questions in Hinglish, as the English one the app has an answer for.
const HINGLISH: [RegExp, string][] = [
  [/^(?:kya )?(?:main |mai |me )?raat (?:ko|me|mein) (?:kela|banana) kha(?:na)? (?:sak\w+|theek|sahi)(?: (?:hai|he|hu|hoon|hain|h))?$/, 'can i eat a banana at night'],
  [/^(?:(?:raat|night) (?:ko|me|mein) )?(?:neend|nind) (?:nahi|nahin|nhi|kam) (?:aati|aa rahi|ati|aa rhi)(?: (?:hai|he))?$/, 'how can i sleep better'],
  [/^(?:exercise|work-?out|gym|training|kasrat) (?:ke|k) (?:baad|bad|beech|pehle|pahle|dauran) (?:kitna |kab )?(?:pani|paani|water) (?:kab |kitna )?(?:pi\w*|pe\w*|lena)(?: (?:chahiye|sakte|sakta|sakti))?(?: (?:hai|hu|hun|hain))?$/, 'how much water should i drink after exercise'],
  [/^(?:ek|1) (?:din|day) (?:me|mein) (?:kitni|kitna) (?:cheeni|chini|sugar|shakkar)(?: kha\w*| le\w*)?(?: (?:sakte|sakta|sakti|chahiye))?(?: (?:hai|hu|hun))?$/, 'how much sugar can i eat per day'],
  [/^(?:pet|tummy|pet ki charbi|belly fat) (?:kaise|kese) (?:kam|ghata\w*|andar) ?(?:kar\w*|ho\w*)?$/, 'how do i lose belly fat'],
  [/^(?:wajan|vajan|wazan|weight) (?:kaise|kese) (?:badha\w*|barha\w*|gain kar\w*)$/, 'how do i gain weight'], [/^(?:wajan|vajan|wazan|weight) (?:kaise|kese) (?:kam|ghata\w*)(?: kar\w*)?$/, 'how do i lose weight'],
  [/^(?:gym|workout|work-out|exercise) (?:ke|k) (?:baad|bad) (?:kya|kia) (?:khana|kha\w*|le\w*)(?: chahiye)?$/, 'what should i eat after my workout'], [/^(?:gym|workout|work-out|exercise) (?:se|ke|k) (?:pehle|pahle) (?:kya|kia) (?:khana|kha\w*|le\w*)(?: chahiye)?$/, 'what should i eat before my workout'],
  [/^creatine (?:lena|khana|le\w*) (?:safe|sahi|theek|thik|chahiye|acha|accha)(?: hai)?(?: kya)?$|^(?:kya )?creatine (?:safe hai|lena chahiye)(?: kya)?$/, 'should i take creatine'],
  [/^(?:kitne|kitna) (?:din|days) (?:gym|workout|exercise) ?(?:jana|karna|kar\w*)?(?: chahiye)?$|^(?:hafte|week) (?:me|mein) kitne din gym (?:jana|jau|jaun)(?: chahiye)?$/, 'how many days a week should i train'], [/^(?:kya )?(?:main|mai|me) (?:daily|roz|everyday|har din) gym (?:ja|kar) (?:sakta|sakti)(?: hu| hun| hoon)?$/, 'can i train every day'],
  [/^(?:protein powder|whey|protein shake)(?: se)? (?:kidney|kidneys|gurda|gurde) (?:ko )?(?:kharab|damage)(?: (?:karta|karti|hota|hoti))?(?: hai)?(?: kya)?$/, 'is whey protein bad for my kidneys'],
  [/^body (?:kab tak|kitne din me|kitne time me) (?:banegi|ban jayegi|banti hai)$|^result (?:kab|kitne din me) (?:milega|dikhega|aayega)$/, 'how long before i see results'],
  [/^(?:subah )?khali pet (?:running|gym|workout|exercise|cardio)(?: kar\w*)?(?: (?:sakte|sakta|sakti))?(?: hai| hu| hun)?(?: kya)?$/, 'can i train on an empty stomach'],
  [/^(?:raat ko |rat ko )?(?:chawal|rice) (?:khana|kha\w*) (?:chahiye|theek hai|sahi hai|sakte hai|sakta hu)(?: kya)?$/, 'does rice make me fat'], [/^(?:dard|sore) (?:kyu|kyun|kyon) (?:hota|ho raha) hai$/, 'why am i so sore'],
];
export const english = (message: string) => { const t = message.toLowerCase().replace(/[?.!,]+/g, ' ').replace(/\b(?:bhai|bhaiya|yaar|coach|bro|please|plz|mujhe|muje)\b/g, ' ').replace(/\s+/g, ' ').trim(); return HINGLISH.find(([re]) => re.test(t))?.[1] ?? message; };
const TYPOS: [RegExp, string][] = [[/^\s*(?:please )?(?:tell|give|show|suggest)(?: me)? (?:a |some )?home (?:work-?outs?|exercises?)\b(?=\W*$)/gi, 'give me a workout at home with no equipment'], [/^\s*what to (do|train) (?=in (?:the )?gym|today|tomorrow)/gi, 'what should I $1 '], [/^\s*(?:is|are) \d+ ?(?:g|gm|grams?|tsp|teaspoons?|spoons?)(?: of)? sugar (?:a|per|in a) day (?:too much|ok(?:ay)?|fine|bad|safe)\s*\??\s*$/gi, 'how much sugar per day'], [/\b(?:my gym has no|there is no|gym (?:me|mein) no) (?:squat )?rack\b|\bsquat rack is (?:always )?(?:busy|taken|full|occupied)\b/gi, 'what can I do instead of squats'], [/\bwhat if i miss a (?:day|session|work-?out)\b/gi, 'I missed a session'], [/\bghar (?:pe|par|me|mein) (?:work-?out|exercise|kasrat) (?:bata(?:o|iye| do| dijiye)?|kya karu|karna hai|do|dedo)\b/gi, 'give me a workout at home with no equipment'], [/\b(?:kal|aaj) (?:gym|work-?out|session) (?:nahi|nahin|nai|miss) (?:gaya|gayi|kiya|ho gaya|ho paya|hua|kar paya|kar payi)\b/gi, 'I missed my workout yesterday'], [/\bforgot (?:about )?my (work-?out|session|training) yesterday\b/gi, 'missed my $1 yesterday'], [/\baaj (?:gym|workout|jim) ?(?:me|mein|main)? kya (?:karna|karu|karun|karoon|karein)(?: hai| chahiye| h)?\b/gi, 'what is my workout today'], [/\b(?:wat|wht|wt)\b/gi, 'what'], [/\b(?:shud|shld|shoud)\b/gi, 'should'], [/\b(?:tody|2day|tdy|todya|toda)\b/gi, 'today'], [/\b(?:tmrw|tmr|tmrow|tomorow|tommorow|2moro)\b/gi, 'tomorrow'], [/\b(?:wrkout|workot|worktout|wrk ?out)\b/gi, 'workout'], [/\b(?:exersises?|excercises?|exercices?)\b/gi, 'exercises'], [/\btrainin\b/gi, 'training'], [/\b(?:aftr|aftar)\b/gi, 'after'], [/\b(?:befor|bfor|bfr|b4)\b/gi, 'before']];
export const spelled = (message: string) => TYPOS.reduce((m, [re, to]) => m.replace(re, to), english(message));

/** "Your plan targets 2-4 reps in reserve" where their week says 1-3: said beside no table, it is as wrong. */
function planDoses(reply: string, sheet: string | null): string {
  const moves = parseWeek(sheet).flatMap((d) => d.moves), table = moves.map((m) => m.dose).join('\n'), rests = moves.flatMap((m) => m.rest.match(/\d+/g) ?? []);
  if (!table) return reply;
  return reply.split('\n').flatMap((l) => {
    if (l.includes('|')) return [l];
    // "Aim for 0-1 rep in reserve", "train to failure", "90-120 seconds of rest": theirs is 1-3 and 90 s.
    const mine = (s: string) => /\bplan\b/i.test(s) || /\b(?:RIR|in reserve|in the tank)\b/i.test(s);
    const wrong = (s: string) => CLOSER.test(plain(s)) && /1[-–]3 left/.test(table) || /\b(?:train|go|take|push)\w*\b[^.?!]{0,30}\bto (?:complete )?failure\b/i.test(plain(s)) && !/\b(?:not|n['’]t|avoid|never|without|instead|before|rather)\b/i.test(s)
      || /\bplan\b/i.test(s) && /\brest\b/i.test(s) && [...plain(s).matchAll(/\b(\d+)(?:\s*[-–]\s*(\d+))? ?(?:s|sec|seconds)\b/g)].some((m) => [m[1], m[2]].some((x) => x && rests.length && !rests.includes(x)));
    const all = l.split(/(?<=[.!?][*_)]*)\s+(?![a-z])/), kept = all.filter((s) => !wrong(s) && (!mine(s) || withoutOtherDoses([s.replace(/\b\d+(?:[-–]\d+)? (?:\w+ )?sets?\b/gi, '')], `| Sets\n${table}`).length > 0));
    return kept.length === all.length ? [l] : kept.length ? [kept.join(' ').replace(/^((?:\s*[-*•]\s+)?)However, ([a-z])/, (_m, a: string, b: string) => a + b.toUpperCase())] : [];
  }).join('\n');
}

/** "A cue for tomorrow's squat" with a rest day tomorrow (test bank 2026-12-24): it is the next session's, whichever day that is. */
export function nextNotTomorrow(reply: string, sheet: string | null, today: string, changes: SessionChanges = { lighter: [], moved: [], swaps: [] }): string {
  const days = withChanges(parseWeek(sheet), changes), at = days.findIndex((d) => d.date === today.slice(5));
  // "Your next session (Thursday 24 Dec)" with nothing on Thursday: the day the app has.
  const next = at < 0 ? undefined : days.slice(at + 1).find((d) => d.moves.length);
  if (next) reply = reply.replace(/\b((?:your|the) next (?:scheduled |planned )?(?:session|workout|training day|workout day)(?: (?:is|falls))?(?: on)?\s*[*_]*\(?[*_]*)((?:mon|tues|wednes|thurs|fri|satur|sun)day|today|tomorrow)\b(?!['’]s)([*_]*)((?:,? \d{1,2} [A-Z][a-z]{2,8})?)/gi, (m, lead: string, said: string, bold: string, date: string) => {
    const named = /^today$/i.test(said) ? at : /^tomorrow$/i.test(said) ? at + 1 : days.findIndex((d, i) => i >= at && d.label.toLowerCase() === said.toLowerCase());
    if (!days[named] || days[named].moves.length) return m; // next week's days are not in the sheet
    return `${lead}${next.label}${bold}${date && ` ${Number(next.date.slice(3))} ${MONTHS[Number(next.date.slice(0, 2)) - 1]}`}`;
  });
  if (at >= 0 && days[at + 1]?.moves.length) return reply;
  return reply.replace(new RegExp(String.raw`\b(t)omorrow['’]s (?=(?:\w+[ /-]){0,3}?(?:${SESSION}|${LIFT.source})\b)`, 'gi'), (_m, t: string) => (t === 'T' ? 'Your next ' : 'your next '));
}

export function ownSession(reply: string, typed: string, sheet: string | null, today: string, lighter = false, changes: SessionChanges = { lighter: [], moved: [], swaps: [] }, known = false, injured: ReadonlySet<Area> = new Set(), lifts: readonly { move: string; lastDate: string; bestSet: string }[] = []): string {
  const message = spelled(typed), missed = missedAnswer(message, sheet, today, changes);
  if (missed) return missed;
  const written = comebackAnswer(message, sheet, today, changes, injured) ?? soreAnswer(message, sheet, today, changes) ?? injuredAnswer(message, sheet, today, changes, injured) ?? roomWorkout(message, injured) ?? setsAnswer(message, sheet, changes) ?? stuckAnswer(message, sheet, changes) ?? loadAnswer(message, sheet, today, changes, lifts);
  if (written) return written;
  // "70-75 % of your 1RM": a maximum nobody measured, unless they asked about it.
  if (!/\b(?:1 ?rm|one[- ]rep|max\w*|percent\w*)\b|%/i.test(message)) reply = reply.split('\n').flatMap((l) => {
    const all = l.split(/(?<=[.!?][*_)]*)\s+(?![a-z])/), kept = l.includes('|') ? all : all.filter((s) => !LOAD.test(plain(s)));
    return kept.length === all.length ? [l] : /[a-z]{3}/i.test(kept.join('')) ? [kept.join(' ')] : [];
  }).join('\n');
  if (!/\d ?(?:km|k|miles?)\b/i.test(message)) reply = reply.split('\n').flatMap((l) => {
    const all = l.split(/(?<=[.!?][*_)]*)\s+(?![a-z])/), kept = l.includes('|') || /\[[HRW]/.test(l) ? all : all.filter((s) => !PACE.test(plain(s)));
    return kept.length === all.length ? [l] : /[a-z]{3}/i.test(kept.join('')) ? [kept.join(' ')] : [];
  }).join('\n');
  // "Deadlifts at 50 % load": of what, nobody set.
  reply = reply.replace(/\b(?:at|with|using) (?:about |around )?[≈~]?\d+(?:\s*[-–]\s*\d+)?\s*% (?:of (?:your )?)?(?:usual |working |normal )?(?:load|weight)\b/gi, 'with a light weight');
  // "2 x 30-minute easy walks (≈70-80 % fat)": the share of fat burnt is a guess.
  reply = reply.replace(/\s*\([≈~]?\s*\d+(?:\s*[-–]\s*\d+)?\s*%\s*(?:of (?:the )?energy from )?fat\)/gi, '');
  if (!sheet && !known && !unwell(message) && (asksLighter(message) || isLighterTalk(message) && EASIER.test(message))) return LIGHTER_RULE;
  // "Here's your plan for today" over exercises of the AI's own, to "my chest is sore, can I train?".
  const calledTheirs = sheet !== null && !TO_ORDER.test(message) && !isSwapTalk(message) && !PAST.test(message) && /\b(?:plan|session|workout) for today\b|\btoday['’]s (?:plan|session|workout)\b/i.test(plain(reply)) && reply.split('\n').some((l, i, all) => l.includes('|') && isRule(all[i + 1]) && doses(all[i + 2] ?? ''));
  if (!isOwnSession(message) && !calledTheirs) return planDoses(reply, sheet);
  // No week sent: what the app holds is guessed at, so nothing the AI says about it stays, unless they asked for more than the session.
  if (!sheet && !known && !unwell(message) && !/\b(?:eat|food|meals?|protein|diet|before|after|why|how (?:much|many|heavy|fast|long))\b/i.test(message)) {
    if (SHOW.test(message)) return `${OPEN_WORKOUT} Then ask me again, and we go through it together.`;
  }
  const days = withChanges(parseWeek(sheet), changes), at = days.findIndex((d) => d.date === today.slice(5));
  const lines = reply.split('\n'), out: string[] = [], theirs: string[] = [];
  let spot = -1, changed = false;
  // A table of exercises by its heading, or by its rows: "| Warm-up | 5 min |" headed the one of the v86 live test.
  const isWorkout = (at: number) => {
    let n = 0;
    for (let k = at + 2; k < lines.length && lines[k].includes('|'); k++) if (doses(lines[k])) n++;
    // "| Warm-up | 3 min easy cardio |" over the session: our table brings both.
    return n >= 2 || /^\W*warm-?up\b/i.test(plain(lines[at])) || /\b(?:exercises?|moves?|movements?|lifts?)\b/i.test(plain(lines[at]));
  };
  for (let i = 0; i < lines.length; i++) {
    let end = i;
    if (lines[i].includes('|') && isRule(lines[i + 1]) && isWorkout(i)) {
      end = i + 2;
      while (end < lines.length && lines[end].includes('|')) end++;
    } else if (isMoveLine(lines[i])) {
      while (end < lines.length && (isMoveLine(lines[end]) || !lines[end].trim() && isMoveLine(lines[end + 1] ?? ''))) end++;
    }
    const after = lines.slice(end).find((l) => l.trim()), before = lines.slice(0, i).filter((l) => l.trim()).at(-1);
    const table = end > i && lines[i].includes('|');
    // "1. **Deadlift** – stop with 3 reps in reserve" among tips is a tip: words follow the name, no dose and no sets.
    if (end === i + 1 && !table && /^\s*(?:[-*•]|\d+[.)])\s+[^:–—]{3,45}?\s*(?::|–|—|\s-\s)\s*(?!\d|about|for \d|do \d)[a-z]/i.test(plain(lines[i])) && !/\d\s*[×x]\s*\d|\bsets?\b|\d\s*(?:kg|lbs?)\b/i.test(plain(lines[i])) && (isItem(after) || isItem(before))) end = i;
    if (end > i) {
      theirs.push(...lines.slice(i, end));
      while (out.length && (!out.at(-1)!.trim() || /^\W*warm-?up\b[^:]{0,20}:/i.test(out.at(-1)!))) out.pop(); // our table brings the warm-up
      if (HEADING.test(out.at(-1) ?? '') && (table || !isItem(after))) out.pop(); // the title of the table that went
      if (spot < 0) spot = out.length;
      changed = true;
      i = end - 1;
      continue;
    }
    if (/^\s*\|/.test(lines[i])) { out.push(lines[i]); continue; }
    const kept = lines[i].split(/(?<=[.!?][*_)]*)\s+(?![a-z])/).filter((s) => !(LOAD.test(plain(s)) || SPLIT.test(plain(s)) || CLOSER.test(plain(s))
      // "Replace the squat with a leg curl and the bench press with push-ups" for a sore knee, over the session with both in it.
      || SORE_JOINT.test(message) && /\b(?:replac\w*|swap\w*|substitut\w*|in place of|instead of)\b/i.test(plain(s)) && plain(s).search(LIFT) >= 0));
    const text = kept.join(' ');
    if (text === lines[i] || kept.length === lines[i].split(/(?<=[.!?][*_)]*)\s+(?![a-z])/).length) { out.push(lines[i]); continue; }
    changed = true;
    const whole = (text.replace(/\*\*/g, '').match(/\*/g) ?? []).length % 2 ? text.replace(/(?<!\*)\*(?!\*)/, '') : text;
    if (/[a-z]{2}/i.test(whole)) out.push(whole);
  }
  // Tips on the invented exercises go with them: "1. **Bench press** – elbows at 45°" for a day without bench press.
  const dropTips = (ours: string) => {
    const shown = key(ours), tip = (l: string) => { const name = /^\s*(?:[-*•]|\d+[.)])\s+([^:–—]{3,45}?)\s*(?::|–|—|\s-\s)/.exec(plain(l))?.[1]; return name !== undefined && name.search(LIFT) >= 0 && !shown.includes(key(name)); };
    for (let i = out.length - 1; i >= 0; i--) {
      if (!tip(out[i])) continue;
      out.splice(i, 1);
      if (i < spot) spot--;
      const next = out.slice(i).find((l) => l.trim());
      if (HEADING.test(out[i - 1] ?? '') && !isItem(next)) { out.splice(i - 1, 1); if (i - 1 < spot) spot--; i--; }
    }
  };
  // A numbered list that lost a line counts on from 1.
  const renumber = () => {
    const lists = new Map<string, { was: number; now: number }>(); // by indent
    out.forEach((l, i) => {
      const m = /^(\s*)(\d+)([.)]\s)/.exec(l);
      if (!m) return;
      for (const k of lists.keys()) if (k.length > m[1].length) lists.delete(k);
      const n = Number(m[2]), last = lists.get(m[1]), now = !last || n <= last.was ? 1 : last.now + 1;
      lists.set(m[1], { was: n, now });
      if (n > now) out[i] = `${m[1]}${now}${m[3]}${l.slice(m[0].length)}`;
    });
  };
  if (unwell(message)) { dropTips(''); if (theirs.length) renumber(); }
  if (unwell(message)) return changed ? [...out, '', REST_FIRST].join('\n').replace(/\n{3,}/g, '\n\n').trim() : reply;
  if (!changed && !(SHOW.test(message) && days.length)) return reply;
  // The day they ask about: a named one, else the one the model's own rows fit best, else today or the next session.
  const names = theirs.map(key), fits = (d: Day) => d.moves.filter((m) => names.some((n) => n.includes(key(m.name)))).length;
  const said = calledTheirs ? -1 : days.findIndex((d) => new RegExp(String.raw`\b${d.label}\b`, 'i').test(message));
  const step = /\byesterday\b/i.test(message) ? -1 : /\b(?:tomorrow|kal)\b/i.test(message) ? 1 : 0;
  // A day the sheet does not hold: tomorrow on a Sunday, a weekday that has passed, next week.
  const outside = at >= 0 && (step !== 0 && !days[at + step] || step === 0 && said >= 0 && said < at) || /\bnext week\b/i.test(message);
  const named = outside ? -1 : step && at >= 0 ? at + step : said;
  const now = lighter || calledTheirs || /\b(?:today|tonight|aaj)\b/i.test(message);
  const best = now || !names.length ? -1 : days.map((d, i) => [fits(d), i]).filter(([n]) => n >= 2).sort((a, b) => b[0] - a[0])[0]?.[1] ?? -1;
  const asked = outside ? -1 : named >= 0 ? named : best >= 0 ? best : at;
  let ours: string;
  if (spot < 0 && SHOW.test(message)) { const lead = out.findIndex((l) => l.trim()); spot = lead < 0 || /^\s*(?:[-*•|]|\d+[.)])/.test(out[lead]) || HEADING.test(out[lead]) ? Math.max(lead, 0) : lead + 1; }
  if (WEEK.test(message) && !now && named < 0 && !outside && days.length === 7) ours = weekTable(days);
  else if (asked >= 0) {
    const free = !days[asked].title, i = free ? days.findIndex((d, k) => k > asked && d.moves.length > 0) : asked;
    const when = asked === at ? 'Today' : days[asked].label;
    const next = i < 0 ? null : !days[i].moves.length ? OPEN_WORKOUT : dayTable(days[i], i === at ? "Today's session" : `${days[i].label}'s session`, lighter && i === at || changes.lighter.some((d) => d.slice(5) === days[i].date));
    ours = `${free ? `${when} has no session in your plan.${next ? ' The next one:\n\n' : ''}` : ''}${next ?? ''}`;
  } else ours = changed && spot < 0 ? '' : OPEN_WORKOUT;
  if (!ours) return out.join('\n').trim();
  // "If you want the standard plan as written:" over the lighter one they took.
  if (ours.includes('lighter version') && spot > 0) out[spot - 1] = out[spot - 1].split(/(?<=[.!?][*_)]*)\s+(?![a-z])/).filter((s) => !/\b(?:standard|original|normal|full|regular|usual) (?:plan|session|version|work-?out)\b[^.?!]*:\W*$/i.test(s)).join(' ');
  dropTips(ours);
  if (theirs.length) renumber();
  const own = (x: string[]) => withoutOtherDoses(ours.startsWith('**Your week in the app**') ? withoutWeekTable(x) : x, ours);
  const head = own(out.slice(0, spot < 0 ? out.length : spot)), tail = spot < 0 ? [] : own(out.slice(spot));
  if (theirs.length) { out.splice(0, out.length, ...tail); renumber(); tail.splice(0, tail.length, ...out); }
  // "My knee is sore": a joint, no worked muscle. The moves stay the plan's; what to do about pain does not wait for the AI.
  if (SORE_JOINT.test(message) && ours.includes('| Sets')) ours += '\n\nLeave out any move that hurts there. If it stays sore, or it swells, see a doctor or physiotherapist before you load it again.';
  out.splice(0, out.length, ...head, ...(head.length ? [''] : []), ours, '', ...tail);
  return out.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}
