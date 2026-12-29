// "What should I do today?", "Any suggestions for me?", "What am I doing wrong?": the broadest questions a person asks a coach.
// The AI answered them with a food table and no session, or told a beginner to end each move with a 1-rep max (read 2026-12-26).
// The app knows the session, the meals, the targets and the logs, so code writes the day in order: train, eat, drink, sleep, tell me.
import { bare } from './no-ai.ts';
import { parseWeek, spelled } from './session-table.ts';

// bare() has already taken "tell me" and "give me" off the front.
const DAY = '(today|tomorrow|aaj|kal)', STEPS = '(?: (?:in detail|step by step|in order|one by one|from morning (?:to|till|until) (?:night|evening)))*';
const DAY_ASK = new RegExp(`^(?:show me )?(?:${[
  `what (?:all |exactly |else )?(?:should|do|must|can) i (?:do|need to do|have to do)(?: for)? ${DAY}`,
  `(?:everything|all(?: the things)?|exactly what|what(?: all)?) (?:that )?(?:i (?:should|need to|have to|must) do|to do)(?: for)? ${DAY}`,
  `(?:plan|guide me through|walk me through) (?:my |the )?(?:whole |full )?(?:day|${DAY})(?: ${DAY})?`,
  `(?:(?:what is|what's) )?(?:my |the |a )?(?:full |whole |complete )?(?:day )?plan (?:for )?${DAY}`,
  `${DAY} (?:main |mai |mein )?kya (?:karna (?:hai|chahiye)|karu|karun|karoon)`,
].join('|')})${STEPS}$`);
const SUGGEST_ASK = /^(?:(?:do you have |have you got |give me |can you give me |tell me |share |i (?:need|want) )?(?:any|some|your|a few)?(?: more| other| good)? ?(?:suggestions?|advice|tips|recommendations?)(?: (?:for me|for this week|for today|please|coach))*|what (?:do|would|can) you (?:suggest|recommend|advise)(?: (?:me|for me|to me))?|(?:how|where) (?:can|do|should) i (?:improve|do better|get better)(?: (?:myself|more|now|from here))?|(?:what|where) am i (?:doing|going) wrong|(?:what is|what's) (?:the )?one thing i (?:should|can|must|need to) (?:focus on|do|improve|change|fix)(?: (?:this week|now|first|today))?|what should i (?:focus on|concentrate on|prioriti[sz]e)(?: (?:this week|now|first|today))?)$/;

export type DayFacts = {
  week: string | null; meals: string | null; today: string; // as the app sends them; [today] as 2026-12-26
  logged: boolean | null; waterMl: number | null; proteinG: number | null;
  conditions: string[]; health: boolean; // health: a saved condition, a pregnancy or a medical hold
  locked?: boolean; // a warning sign: nothing to do but see a doctor
  injured: boolean; review: ((firstOnly: boolean) => string) | null; planDays: number | null; // days since the plan was made
};

const joined = (v: string[]) => (v.length < 2 ? v.join('') : `${v.slice(0, -1).join(', ')} and ${v.at(-1)}`);
const plus = (day: string, n: number) => new Date(Date.parse(`${day}T12:00:00Z`) + n * 864e5).toISOString().slice(0, 10);

/** "Breakfast: poha, curd" for each meal of the day the app sent; empty when it is not today's. */
function mealLines(meals: string | null): string[] {
  const [head, ...lines] = (meals ?? '').split('\n'), rows: { name: string; foods: string[] }[] = [];
  if (!head.includes('(today)')) return [];
  for (const l of lines) {
    const meal = /^(\S[^:|]*(?:\([^)]*\))?): \d+ kcal, P /.exec(l), food = /^ {2}([^|:]+?)(?: \([^()]*\))?: \d+ kcal, P /.exec(l);
    if (meal) rows.push({ name: meal[1], foods: [] });
    else if (food && !/\boil\b/i.test(food[1])) rows.at(-1)?.foods.push(food[1].replace(/\s*\([^()]*\)/g, '').trim());
  }
  return rows.filter((r) => r.foods.length).map((r) => `   - ${r.name}: ${joined(r.foods)}`);
}

function theDay(p: DayFacts, tomorrow: boolean): string | null {
  const days = parseWeek(p.week), date = tomorrow ? plus(p.today, 1) : p.today, at = days.findIndex((d) => d.date === date.slice(5));
  if (at < 0 && tomorrow) return null; // tomorrow is next week, which the app did not send
  const day = days[at], next = at < 0 ? undefined : days.slice(at + 1).find((d) => d.moves.length > 0);
  const names = (day?.moves ?? []).map((m) => m.name.toLowerCase().replace(/\b(?:romanian|bulgarian|nordic)\b/g, (w) => w[0].toUpperCase() + w.slice(1)));
  const train = names.length > 0, done = !tomorrow && p.logged === true, out: string[] = [];
  const later = next ? ` Your next session is on ${next.label}.` : '';
  if (p.locked) out.push('**Rest:** no training and no long walks until a doctor has seen you about the warning signs you told me. Once they have cleared you, tap **A doctor has cleared me** on **Today**.');
  else if (p.health) out.push('**Move:** only what your doctor has agreed to. If you feel well, an easy walk is a good start.');
  else if (done) out.push(`**Train:** done, well done. Nothing is added on top today.${later}`);
  else if (at < 0) out.push('**Train:** open the **Train** tab. It shows whether today has a session, or is a rest day with an easy walk.');
  else if (!train) out.push(`**Move:** a rest day in your plan. A walk of 20 to 30 minutes is plenty.${later}`);
  else if (p.injured) out.push(`**Train:** ${day.title}. Open it in the **Train** tab, and leave out any move that hurts your old injury.`);
  else out.push(`**Train:** ${day.title}. Start with ${names[0]}${names.length > 1 ? `, then ${joined([...names.slice(1, 4), ...(names.length > 4 ? [`${names.length - 4} more`] : [])])}` : ''}. The **Train** tab has your sets, reps and rest.`);
  const kidney = p.conditions.includes('kidney'), meals = tomorrow || kidney ? [] : mealLines(p.meals);
  if (kidney) out.push('**Eat:** the meals your kidney doctor or renal dietitian gave you.');
  else if (meals.length) out.push(`**Eat:** your planned meals.\n${meals.join('\n')}${p.conditions.length ? '\n   With your health condition, show them to your doctor or a dietitian first.' : ''}`);
  else out.push(`**Eat:** your planned meals from the **Food** tab, with protein in each one${p.proteinG && !p.health ? `, about ${Math.round(p.proteinG)} g over the day` : ''}.`);
  // Some conditions come with a fluid limit, so water is then the doctor's to set.
  if (!p.health) out.push(p.waterMl ? `**Drink:** about ${Math.round(p.waterMl / 100) / 10} litres over the day, a glass with each meal to start.` : '**Drink:** a glass of water with each meal, and some before, during and after training.');
  out.push(train && !done && !p.health ? '**Sleep:** 7 hours or more tonight. That is when the training pays off.' : '**Sleep:** 7 hours or more tonight.');
  out.push('**Tell me how it went:** tap "How is today going?" on **Today**. I plan the next day with it.');
  return [`Here is your day${tomorrow ? ' tomorrow' : ''}, in order:`, '', ...out.map((x, i) => `${i + 1}. ${x}`), '', `If you manage only one thing, make it the first. What could get in the way ${tomorrow ? 'tomorrow' : 'today'}?`].join('\n');
}

/** The whole answer to one of these questions, or null: not asked, or the app sent too little to say it. */
export function dayPlan(message: string, p: DayFacts): string | null {
  const t = bare(spelled(message)).replace(/[?.!,]+/g, ' ').replace(/\s+/g, ' ').trim();
  // "kal" is tomorrow in "kal kya karna hai".
  if (DAY_ASK.test(t)) return theDay(p, /\b(?:tomorrow|kal)\b/.test(t));
  if (!SUGGEST_ASK.test(t)) return null;
  // In the first week the log cannot show a weak point yet: the day is the best advice.
  if (!p.review || p.health || p.planDays === null || p.planDays < 7) return theDay(p, false);
  const today = parseWeek(p.week).find((d) => d.date === p.today.slice(5));
  const now = !today ? '' : p.logged ? '\n\n**Today:** your session is done, so eat well and sleep 7 hours.' : today.moves.length ? `\n\n**Today:** ${today.title}. Start it in the **Train** tab, even if it is only the first two moves.` : '\n\n**Today:** a rest day. Eat your planned meals, take a walk and sleep 7 hours.';
  return `${p.review(true)}${now}\n\nWhat makes that hard for you at the moment? Tell me, and we find a way around it.`;
}
