/**
 * What a message asks of a day of food: a number of calories or protein, gaining or losing, no onion, a gym time, little money.
 * The day itself is put together by dayDraft and weighed by buildFood (food-facts.ts). Before this the AI wrote every longer
 * request itself, and once gave barley to someone who leaves gluten out (28 new questions, 2026-12-30).
 */
import type { Limits } from './food-facts.ts';
import { RULES, weightDirection } from './plan-engine.ts';
import { spelled } from './session-table.ts';

const FOR_OTHERS = /\bfor (?:my|our) (?!(?:body|goals?|weight|age|height|work|job|office|gym|training|workouts?|lunch|dinner|breakfast|shift|day|week|diet|health|busy|night|daily|routine|schedule|muscle|bulk|cut|needs?|self|hostel|lifestyle|size)\b)(?:[a-z-]+ ){0,3}?(?:mother|mom|mum|father|dad|wife|husband|son|daughter|kids?|child\w*|bab(?:y|ies)|brother|sister|friend|parents?|grand\w+)\b/i;
const FOOD = '(?:meals?|menus?|diet|food|eating|eats?|veg\\w*|nutrition|k?cal\\w*|protein)';
const PLATES = '(?:meals?|menus?|diet|food|eating|nutrition)';
const WHOLE = new RegExp(`\\b(?:full|whole|entire|one|1|single)[- ]?day(?:['’]?s)?\\b[^.?!\\n]{0,60}\\b${FOOD}\\b|\\b${PLATES}\\b[^.?!\\n]{0,60}\\b(?:for|of) (?:the |a |an |my )?(?:full |whole |entire |one |1 |single )?day\\b(?! (?:after|before|when))|\\b${PLATES} (?:plan|chart|menu)\\b|\\bday(?:['’]?s)? (?:meal |diet |food |eating )?(?:plan|menu|chart)\\b[^\\n]{0,80}\\b${FOOD}\\b|\\b${FOOD}\\b[^\\n]{0,80}\\bday (?:plan|menu|chart)\\b|\\b(?:daily|day) (?:menu|meals?)\\b|\\bk?cal\\w* (?:[a-z-]+ ){0,3}?(?:menu|(?:meal|diet|food) plan)\\b`, 'i');
const MAKE = /\b(?:make|plan|write|give|create|design|draft|suggest|need|want|build|prepare|show|share|send|set|put together|chart|looking for|help me with|any|what should|what (?:can|do) i eat)\b/i;
const NOT_MAKE = /\b(?:is|are|was) (?:my|this|the|it|that)\b[^.?!]{0,40}\b(?:ok|okay|good|enough|right|fine|bad|healthy)\b|\b(?:week|weekly|7[- ]?days?|month)\b|\bmy (?:current )?(?:diet|meal|food) (?:plan|chart) (?:is|has|says|gives|was)\b|\b(?:swap|replace|substitute|instead of|recipe)\b|\bhow (?:much|many)\b|\bworkout plan\b|\b(?:fits?|goes?|belongs?|works?) (?:in|into|with) my (?:diet|meal|food)\b/i;
// "No beef or pork" is a rule for the day; wanting them has its own answer.
const NEVER = /\b(?:no|not|without|avoid\w*|don'?t (?:eat|want|like)|never)\b[^.?!]{0,40}\b(?:beef|pork|ham|bacon)\b/gi, WANTS_IT = /\b(?:beef|pork|ham|bacon)\b/i;
// A second question about a supplement is not answered by a table of meals.
const POWDER_TOO = /\b(?:should|can|could|is|are|do|what|which)\b[^.?!]*\b(?:whey|supplements?|creatine|(?:protein )?powders?|shakes?)\b[^.?!]*\?/i;
/** They want a whole day of eating written for them, however long the message is. */
export function menuAsk(message: string): boolean {
  const t = spelled(message);
  return message.length <= 600 && WHOLE.test(t) && MAKE.test(t) && !NOT_MAKE.test(t) && !FOR_OTHERS.test(t) && !POWDER_TOO.test(t.slice(Math.max(0, t.search(/[.?!]/)))) && !WANTS_IT.test(t.replace(NEVER, ' '));
}

const n = (s: string) => Number(s.replace(/[, ]/g, '')), mid = (a: string, b?: string) => (b ? Math.round((n(a) + n(b)) / 2) : n(a));
const KCAL = /\b(\d{1,2},?\d{3}|\d{3})(?: ?(?:-|–|to) ?(\d{1,2},?\d{3}|\d{3}))?[\s-]?(?:k?cals?\b|k?calor\w*)/i, KCAL_AFTER = /\b(?:k?cals?|k?calor\w*)\b[^.\d]{0,20}?\b(\d{1,2},?\d{3})\b/i;
const PROTEIN = /\b(\d{2,3})(?: ?(?:-|–|to) ?(\d{2,3}))? ?(?:g|gms?|grams?)? ?(?:of )?(?:daily |total )?protein\b/i, PROTEIN_AFTER = /\bprotein\b[^.,\d]{0,20}?\b(\d{2,3}) ?(?:g|gms?|grams?)\b/i;
const GAIN = /(?<!\b(?:without|not|avoid|no|stop) )\b(?:weight gain|gain(?:ing)? (?:some |more |healthy |\d+ ?(?:kg|kilos?) )?(?:weight|mass|kg|kilos?)|bulk(?:ing)?|put on (?:some )?weight)\b/i;
const LOSE = /\b(?:weight loss|fat loss|(?:lose|losing|loose|drop|shed) (?:some |more |belly |\d+ ?(?:kg|kilos?) ?(?:of )?)?(?:weight|fat|kg|kilos?)|calorie deficit|cutting)\b/i;
export type MenuWant = { kcal: number | null; proteinG: number | null; way: 'gain' | 'loss' | null };
export function menuWant(message: string): MenuWant {
  const k = KCAL.exec(message) ?? KCAL_AFTER.exec(message), p = PROTEIN.exec(message.replace(KCAL, ' ')) ?? PROTEIN_AFTER.exec(message);
  return { kcal: k ? mid(k[1], k[2]) : null, proteinG: p ? mid(p[1], p[2]) : null, way: GAIN.test(message) ? 'gain' : LOSE.test(message) ? 'loss' : null };
}

const g = (x: number) => x.toLocaleString('en-US'), up10 = (x: number) => Math.round(x / 10) * 10;
/** [least]: the fewest kcal a day the plan would ever give them (r_cut_floor, their BMR and r_cut_deficit_max). */
export type MenuBounds = { least: number | null; keep: boolean }; // keep: a health condition or a hold, so the plan's own numbers stay
/** The limits for the day they ask for, and what has to be said about it: before the table, and after it. */
export function menuLimits(message: string, l: Limits, b: MenuBounds): { limits: Limits; before: string[]; after: string[]; changed: boolean } {
  const want = menuWant(message), before: string[] = [], after: string[] = [], t = message.toLowerCase().replace(/[’‘]/g, "'");
  let { kcal, proteinG } = l, weightGoal = l.weightGoal ?? null;
  const upkeep = l.energy?.maintenanceKcal ?? null;
  if (b.keep && !want.kcal && want.way && want.way !== weightDirection(weightGoal)) before.push(`Your plan is not set to ${want.way === 'gain' ? 'gain' : 'lose'} weight. With what you told me about your health I stay with your plan's ${g(kcal ?? 0)} kcal; talk to your doctor before you change that goal.`);
  if (kcal && want.kcal && Math.abs(want.kcal - kcal) > 30) {
    const most = Math.max(kcal, (upkeep ?? kcal) + RULES.r_gain_surplus.value[2]);
    if (b.keep) before.push(`You asked for ${g(want.kcal)} kcal. With what you told me about your health I stay with your plan's ${g(kcal)} kcal; change that number only with your doctor.`);
    else if (b.least && want.kcal < Math.min(b.least, kcal)) { const to = up10(Math.min(b.least, kcal)); before.push(`You asked for ${g(want.kcal)} kcal. That is too little for your body, so this day has about ${g(to)} kcal, the least I plan for you.`); kcal = to; }
    else if (want.kcal > most) { before.push(`You asked for ${g(want.kcal)} kcal. That is more than you need even to gain weight, so this day has about ${g(up10(most))} kcal.`); kcal = up10(most); }
    else { kcal = want.kcal; before.push(`As you asked, this day is built for about ${g(kcal)} kcal. Your plan's own number is ${g(l.kcal!)} kcal.${upkeep && kcal < upkeep - RULES.r_cut_deficit_max.value ? ` That is more than ${RULES.r_cut_deficit_max.value} kcal under what you burn, which can cost you muscle, so do not make it a habit.` : ''}`); }
  } else if (kcal && upkeep && want.way && want.way !== weightDirection(weightGoal) && !b.keep) {
    const to = up10(want.way === 'gain' ? upkeep + RULES.r_gain_surplus.value[0] : Math.max(b.least ?? 0, upkeep - 300));
    before.push(`Your saved goal is not to ${want.way === 'gain' ? 'gain' : 'lose'} weight, so for this day I took ${want.way === 'gain' ? `about ${RULES.r_gain_surplus.value[0]} kcal more` : 'fewer kcal'} than you burn: ${g(to)} kcal. If that is your new goal, change it in your plan.`);
    kcal = to, weightGoal = want.way === 'gain' ? 'gain' : 'cut';
  }
  if (proteinG && want.proteinG && Math.abs(want.proteinG - proteinG) > 4) {
    const low = Math.min(proteinG, l.proteinFrom ?? proteinG), top = Math.max(proteinG, l.proteinRule?.top ?? proteinG);
    if (b.keep) before.push(`For protein I also keep to your plan's ${proteinG} g.`);
    else if (want.proteinG < low) { const least = Math.min(low, Math.round((l.proteinRule?.kg ?? 0) * RULES.r_protein_food_reach.least) || low); proteinG = want.proteinG >= least * 0.9 ? want.proteinG : least; before.push(`${proteinG > want.proteinG ? `You asked for ${want.proteinG} g of protein, but ${proteinG} g is the least for your weight, so I aim for that` : `It aims for the ${proteinG} g of protein you asked for`}. Your plan aims for ${l.proteinG} g, which helps more to build and keep muscle.`); }
    else if (want.proteinG > top) { before.push(`You asked for ${want.proteinG} g of protein. More than ${top} g brings you nothing extra, so I aim for that.`); proteinG = top; }
    else proteinG = want.proteinG;
  }
  // A day cannot hold more protein than about a third of its energy.
  if (kcal && proteinG && proteinG * 4 > kcal * 0.33 && kcal !== l.kcal) proteinG = Math.round(kcal * 0.33 / 4);
  const NO = "(?:no|without|avoid\\w*|not? eat\\w*|don'?t (?:eat|like|want|use)|allergic to|skip)";
  const root = new RegExp(`\\b${NO} (?:any )?(?:[a-z]+(?:,| or| and|/) ?(?:no )?)?(onions?|garlic)\\b`).exec(t)?.[1] ?? (/\bjain\b/.test(t) ? 'onion' : null);
  if (root) after.push(`**No ${root.replace(/s$/, '')}${/\bjain\b/.test(t) || /onion/.test(root) && /garlic/.test(t) ? ' or garlic' : ''}:** nothing in this day needs it. Cook the dal and vegetables with cumin${restricted(l, 'tomato') ? '' : ', tomato'}${/\bjain\b/.test(t) ? '' : ', ginger'} and turmeric.`);
  const gym = /\b(?:gym|train\w*|work-?outs?|exercise|run)\b[^.?!\d]{0,30}\b(\d{1,2})(?:[:.]\d\d)? ?(a\.?m|p\.?m)?\b(?! ?(?:min|days?|hours?|hrs?|k|times|x|sets))/.exec(t);
  const hour = gym ? (Number(gym[1]) % 12) + (gym[2]?.startsWith('p') || !gym[2] && Number(gym[1]) >= 4 && Number(gym[1]) <= 9 && !/\b(?:morning|subah)\b/.test(t) ? 12 : 0) : /\bevening (?:gym|workouts?|training)\b|\b(?:gym|train\w*|work-?outs?)[^.?!]{0,30}\b(?:in the evening|after (?:work|office|college|class(?:es)?))\b/.test(t) ? 18 : /\bmorning (?:gym|workouts?|training)\b|\b(?:gym|train\w*|work-?outs?)[^.?!]{0,20}\bin the morning\b/.test(t) ? 7 : null;
  if (hour !== null) after.push(`**Around the gym:** ${hour >= 15 ? 'have the evening snack an hour or two before, and dinner after it' : hour < 11 ? 'have only the fruit before if you are hungry, and the rest of breakfast after it' : 'have a meal or snack an hour or two before, and your next meal after it'}. The day's total counts more than the exact hour (ISSN, 2017).`);
  const by = /\b(?:eat|dinner|finish\w*|last meal|done)\b[^.?!\d]{0,25}\b(?:before|by|till|until) (\d{1,2}(?::\d\d)? ?(?:pm|p\.m)?)/.exec(t)?.[1];
  if (by) after.push(`**Dinner before ${by.trim()}:** move it forward and keep the amounts. Going to bed without a late meal is fine.`);
  if (/\b(?:office|work|college|school|tiffin|lunch ?box|canteen)\b/.test(t) && !l.person?.kitchen) after.push('**Lunch away from home:** it packs well in a box. Keep anything wet in its own small one.');
  if (l.person?.lowBudget) after.push(`**Money:** I have no shop prices, so I cannot add up ${/\d ?(?:rs|rupees?|₹|inr)|(?:rs\.?|₹|inr) ?\d/.test(t) ? 'the rupees' : 'the cost'}. I kept to foods that usually cost little, so check the total where you buy.`);
  if (/\blow(?:er)?[- ](?:sodium|salt)\b|\bless (?:salt|sodium)\b|\b(?:sodium|salt)[- ]free\b|\bno (?:added )?salt\b/.test(t)) after.push('**Little salt:** I have no salt figures for this day. Leave the salt out when you cook or prepare it, take lemon and spices for taste, buy nuts and chana unsalted, and compare the salt on the packs of bread and cereals.');
  if (/\b(?:week|weekly|7 days?)\b/.test(t)) after.push('**For the week:** this is one day. Write "Give me another full day of meals", and I plan one with other foods.');
  if (/\b(?:add|with|and|plus|also)\b[^.?!]{0,30}\b(?:work-?out|exercise) ?(?:plan|routine)?\b(?! (?:at|after|before|from|days?))/.test(t) && !/\b(?:after|before|around|post|pre)[ -](?:my |the |a )?work-?out/.test(t)) after.push('**The workout:** ask me for it in a message of its own, and I plan it for you.');
  const changed = kcal !== l.kcal || proteinG !== l.proteinG;
  // buildFood reads the message again for foods to add up or a question about water; here it is a request for a day and nothing else.
  return { limits: { ...l, kcal, proteinG, weightGoal, fill: true, proteinFrom: changed ? null : l.proteinFrom, reachNote: changed ? null : l.reachNote, message: 'Give me a full day of eating.' }, before, after, changed };
}
const restricted = (l: Limits, food: string) => new RegExp(`\\b(?:no|without|avoid\\w*) (?:\\w+,? (?:or |and |no )?)?${food}`, 'i').test(l.message) || !!l.person?.terms.some((x) => x.startsWith(food));
/** The day as buildFood wrote it, with what they asked for around it. */
export function menuText(lead: string, built: string, m: { limits: Limits; before: string[]; after: string[]; changed: boolean }): string {
  const day = m.changed ? built.replace(/your plan's targets are (?=[\d,]+ kcal and \d+ g)/, 'the aim for this day is ') : built;
  const at = day.lastIndexOf('\n\n*'), notes = m.after.map((x) => `- ${x}`).join('\n');
  return [lead, ...m.before, notes && at > 0 ? `${day.slice(0, at)}\n\n${notes}${day.slice(at)}` : notes ? `${day}\n\n${notes}` : day].join('\n\n');
}
