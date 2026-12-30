// Questions the coach answers without the AI (owner decision 2026-12-24): the free AI limit is shared by everyone, and
// for these the app's own data already holds the whole answer. Nothing is guessed: the WHOLE message has to be one known
// question. One word more ("... and why?", "... for weight loss") and it goes to the AI as before.
// Nobody's AI answer is ever kept for someone else: the saved answers below are written by hand from checked sources.
import { menuAsk } from './menu.ts';
import { commonAnswer, DOCTOR_LEADS } from './common-answers.ts';
import { unplannedFood, isFoodTalk, plurals, SUPPLEMENTS } from './coach-context.ts';
import { firstAim, onlyFoods, readPlate, dishAsk, oneFoodAmount, recipeAsk, twoFoods } from './food-facts.ts';
import { glossaryAnswer } from './handbook.ts';
import { SUPPLEMENT_SAFETY_LINE } from './red-flags.ts';
import { english, isOwnSession, spelled } from './session-table.ts';

/** `about`: the question in full words, for a follow-up like "and paneer?". `wants`: what a complete answer has. */
export type Simple = { kind: 'day' | 'recipe' | 'swap' | 'session' | 'figures' | 'sum' | 'why' | 'which' | 'meal' | 'gap'; about: string; wants: RegExp; slot?: string };

/** The question without a greeting before it or a thank you after it. */
export const bare = (message: string) => english(message).toLowerCase().replace(/[’‘]/g, "'").replace(/\s+/g, ' ').trim()
  .replace(/^(?:(?:hi|hey|hello|namaste|ok|okay|so|and|also|now|then|well|coach|bro|please|pls|plz|actually|bhai|yaar|fine|(?:please )?forget (?:that|it|about (?:that|it)))[\s,!.]+)+/, '')
  .replace(/^(?:can|could|will|would) you (?:please )?(?=(?:tell|show|give) me\b)/, '').replace(/^(?:tell|give) me (?:please )?/, '')
  .replace(/(?:[\s,.!?]+(?:please|pls|plz|thanks|thank you|bro|coach|yaar))*[\s?.!]*$/, '');

const N = '(?:protein|proteins|calories|calorie|kcal)';
const NUTRIENTS = `${N}(?:(?:,| and| &) ${N})?`;
// "how much protein is there in", "calories in", "what is the protein content of"
const FIGURES = new RegExp(`^(?:how (?:much|many) ${NUTRIENTS} (?:is |are |does |do )?(?:there )?(?:in )?|(?:what(?:'s| is| are) the )?${NUTRIENTS}(?: content| value)? (?:in|of) )(.+?)(?: (?:have|has|contain|contains|give|gives|got))?$`);
const FOLLOW = /^(?:and |what about |how about |or )+(.+)$/;
export const THAT = new RegExp(`^how (?:much|many) ${NUTRIENTS} (?:is|are|does|do) (?:there )?(?:in )?(?:that|this|it|that meal|this meal)(?: (?:have|has))?(?: in total)?$`);

/** The figures question in full, also behind "and paneer?" after one. */
/** "Can I add 100 g extra paneer to my dinner?": the figures of the extra, and what decides it. */
const EXTRA = /^(?:can|could|should|may) i (?:add|have|eat|take) (\d+ ?g(?:rams?)?) (?:of )?(?:extra|more) ([a-z ]+?)(?: (?:to|in|with|at|for) (?:my |the )?(?:breakfast|lunch|dinner|snack|meal))?$/;
export const extraNote = (message: string, soyaCap = 50): string => { const m = EXTRA.exec(bare(message)); return !m ? '' : /soy/.test(m[2]) && !/milk|tofu/.test(m[2]) ? `\n\n**${parseInt(m[1]) > soyaCap ? 'No, that is too much' : 'Only if you had none yet today'}.** ${soyaCap > 0 ? `I stay at ${soyaCap} g of dry soya chunks in a whole day, all meals together.` : 'I plan no soya chunks for you.'}` : `\n\n**Yes, if your day still has room for it.** It comes on top of that meal, so check in the **Food** tab what is left for today.${/paneer/.test(m[2]) ? ' With paneer I stay at 100 g in one meal: skip it if the meal has that much already.' : ''}`; };
function figures(message: string, before: string[]): string | null {
  const extra = EXTRA.exec(bare(message));
  if (extra && onlyFoods(extra[2])) return `How much protein is in ${extra[1]} ${extra[2]}?`;
  const t = bare(message), foods = FIGURES.exec(t)?.[1];
  if (foods) return onlyFoods(foods) ? message : null;
  const next = FOLLOW.exec(message.toLowerCase().replace(/\s+/g, ' ').replace(/[\s?.!]+$/, '').trim())?.[1];
  // "and with 2 rotis?": the same plate with something more on it.
  const more = /^with (.+)$/.exec(next ?? '')?.[1], plate = FIGURES.exec(bare(before[0] ?? ''))?.[1];
  if (more) return plate && onlyFoods(plate) && onlyFoods(more) ? `How much protein is in ${plate} and ${more}?` : null;
  if (!next || !onlyFoods(next)) return null;
  // The question it follows: the last one that was no follow-up itself, a few messages back at most.
  for (const b of before.slice(0, 4)) {
    const said = FIGURES.exec(bare(b));
    if (said) return onlyFoods(said[1]) ? `How much protein is in ${next}?` : null;
    if (!FOLLOW.test(b.toLowerCase())) return null;
  }
  return null;
}

// "What should I do in my workout today?", "show me my training week", "aaj ka workout": nothing but these words.
const SESSION_WORDS = new Set("what what's whats is are my the show me which should do i in for at of to workout workouts session sessions training train exercise exercises gym run today today's todays tomorrow tomorrow's tomorrows this week plan schedule have will on moves aaj ka ki kal mera meri mujhe kya hai karna karu karun karoon me mein see".split(' '));

// "What can I make for dinner in 10 minutes?", "just give me a breakfast with 30 g protein", "and a snack for the evening?".
const SLOT = '(?<slot>breakfast|lunch|dinner|supper|(?:(?:evening|afternoon|morning|mid-?morning) )?snacks?)', KIND = '(?:(?:a|an|my|some|one|the|quick|easy|simple|good|nice|healthy|light|high|high-protein|protein|protein-rich|fast) )*';
const WHEN = '(?: (?:today|tonight|now|then|in \\d+ min(?:ute)?s?|for (?:the |this )?(?:evening|today|tonight)|with (?:about |at least )?\\d+ ?g (?:of )?protein|with (?:eggs?|paneer|chicken|curd|soya chunks|dal)|ideas?|options?))*';
const MEAL_ASK = new RegExp(`^what should (?:my |the )?(?:breakfast|lunch|dinner) be${WHEN}$|^(?:(?:what|which) (?:can|should|could|shall|do) i (?:eat|have|make|cook|prepare) (?:for|as) |what(?:'s| is) |(?:just )?(?:(?:give|suggest|show|get)(?: me)?|suggest|plan|make(?: me)?) )?${KIND}${SLOT}${WHEN}$`);
// "How do I get more protein in my hostel room?": the foods that fit them, from the food data.
const GAP_ASK = /^how (?:do|can|should|to) (?:i )?(?:get|eat|add|reach|hit|increase|raise|meet|complete) (?:more |enough |my |all my )*(?:daily )?protein(?: intake| target| goal| needs?)?(?: (?:in|from) (?:my |a |the )?(?:hostel|pg|room|hostel room|pg room|kitchen|food)| (?:every|each|a|per) day| daily| from food(?: only)?| today| (?:in|into|to|with) (?:it|this|that|(?:this |that |my |the )?(?:meal|breakfast|lunch|dinner|snack|plate)))*$/;
/** "How do I get more protein into it?" after a planned dinner that has its 100 g of paneer: no second portion (live v101). */
export const noMorePaneer = (text: string, last: string) => (/\b100 g paneer\b/i.test(last) ? text.replace(/^- \d+ g paneer:.*\n/m, '') : text);
function mealAsk(t: string, before: string[]): string | null {
  if (/^(?:aur )?(?:raat|dinner) (?:ko|me|mein|ke liye)(?: kya (?:khau|khaun|khaaun|khana))?$/.test(t) && (/khau|khaun|khana/.test(t) || /\b(?:khau|khaun|khana|eat|food|diet|meal)\b/i.test(before[0] ?? ''))) return 'dinner';
  const ask = MEAL_ASK.exec(t), slot = ask?.groups?.slot ?? (ask ? /breakfast|lunch|dinner/.exec(t)![0] : undefined);
  // "ok and what about dinner?" in talk of food.
  const also = new RegExp(`^(?:what|how) about (?:the |my )?${SLOT}$`).exec(t)?.groups?.slot;
  if (also) return /\b(?:breakfast|lunch|dinner|snack|food|eat(?:ing)?|meals?|diet)\b/i.test(before[0] ?? '') ? /snack/.test(also) ? 'snack' : also === 'supper' ? 'dinner' : also : null;
  // "dinner?" and "my lunch" alone may ask for anything; "a snack for the evening" asks for one.
  return !slot || new RegExp(`^(?:the |my )?${SLOT}$`).test(t) || /\bmy\b/.test(t) && !/^(?:plan|what should)/.test(t) ? null : /snack/.test(slot) ? 'snack' : slot === 'supper' ? 'dinner' : slot;
}

// "Plan my full day of eating. I live in a hostel.", "aaj kya khau?": a day of food and nothing else asked.
const DAY_WORDS = new Set("you your i i'm im me my a an the and for of to in on at with so that is it this what whats what's should can do could please just only have has got live stay hostel pg room kitchen no stove kettle blender microwave mess cook cooking cooked minutes minute mins min hour plan make give tell show suggest create build write full whole one 1 entire day days today today's tomorrow eating eat food foods meal meals diet menu chart simple easy good healthy quick high low protein calories target goal reach hit meet get enough need want gain lose weight fat muscle vegetarian veg vegan non-veg nonveg non eggetarian eggitarian indian home aaj kal kya khau khaun khaaun khana chahiye mera ka ke ki din me mein rehta rehti hu hun hoon sirf hai mujhe batao bata do kam pad raha yaar".split(' '));
const DAY = /\b(?:full|whole|one|1|entire)[- ]day\b|\b(?:food|meals?|diet|menu|eating|eat)\b[^.?!]*\b(?:today|tomorrow|the day|my day)\b|\b(?:day|today['’]?s)(?: of| meal| diet| food)* (?:eating|food|meals?|diet|menu|plan)\b|\b(?:aaj|kal)\b[^.?!]*\bkya kha/;
export function dayAsk(message: string): boolean {
  const t = spelled(message).toLowerCase().replace(/[’‘]/g, "'");
  return t.length < 160 && DAY.test(t) && !/^(?:should|can|could|may|is|are|do|does|did|will) (?:i|we|it|this|that|my)\b/.test(t) && !/\b(?:raat|subah|breakfast|lunch|dinner|snacks?|before|after|burn|week|did i|have i|why|which|or)\b/.test(t)
    && (t.match(/[a-z0-9][a-z0-9'-]*/g) ?? []).every((w) => DAY_WORDS.has(w) || /^\d+$/.test(w) || onlyFoods(w));
}
// "I don't like oats. Change breakfast.", "Swap the lunch for something without rice."
const SWAP_MEAL = /^(?:(?:i (?:do not|don['’]?t|dont) (?:like|want|eat|have) [a-z ]{3,20}[.,!]? (?:so |please )?)?(?:please )?(?:change|swap|replace)(?: the| my)? (?:breakfast|lunch|dinner)|(?:change|swap|replace)(?: the| my)? (?:breakfast|lunch|dinner) (?:for|to|with) (?:something|one|a meal|anything) without (?:any )?[a-z ]{3,20})$/;
/** "Is peanut butter good for me?" from someone who leaves peanuts out: the AI told them to log a spoon of it (fresh questions 2026-12-24). */
export function excludedAnswer(message: string, foods: string[], allergy: boolean, soya = false): string | null {
  const t = bare(message);
  // "Which milk can I drink?" from someone who leaves milk out got a refusal (fresh questions 2026-12-24).
  if (foods.includes('milk') && /^(?:which|what) (?:kind of |type of |other |plant )?milk\b/.test(t) && !/\b(?:powder|tea|coffee|brand)\b/.test(t)) return `${soya ? 'Your food settings leave out milk and soya, so look at drinks made from oats or rice, and check the label: most have little protein, so it has to come from your other food.' : 'Your food settings leave out milk, so take a plant drink. Unsweetened soya milk is the one to start with, because it brings protein along. Drinks from oats or rice mostly have little.'}

- **Read the label:** choose one without added sugar and with added calcium.
- **Try a small glass first** and see how your stomach takes it.${allergy ? '\n- **With a milk allergy,** check that the pack does not name milk among its traces. A lactose-free cow\'s milk still is milk.' : ''}

If you leave milk out because it upsets your stomach and no doctor has looked at it, have it checked before you cut out more foods.

*Source: NHS, lactose intolerance; Levlofit coaching guidance.*`;
  if (!foods.length || message.length > 90 || /\b(?:instead|replac\w*|without|recipe|allerg\w*|why|remove|change|settings?|ate|had|eaten|and|with|or|vs|than|plus)\b|[,+&]/i.test(t)
    || !/^(?:is|are|can|could|should|may|how about|what about|do i need|how (?:much|many)|what is the|when|which|protein|calories)\b|\bkha(?:na|u|un|o|yu)?\b|\b(?:sakt[aei]|acch?[aie]|theek|sahi|le lu)\b/i.test(t)) return null;
  const one = plurals(foods.filter((f) => !foods.some((x) => x !== f && x.includes(f)))), them = /s$/.test(one) ? 'them' : 'it';
  return `Your food settings leave out ${one}, so I do not suggest ${them}.${allergy ? ` If you are allergic, stay away from ${them}, also in small amounts, and read the label of ready-made food.` : ''}

Has that changed? Update it under Food in **Build my plate**, and I plan with it from then on. Or ask me for a snack or a meal that fits you.`;
}
/** "How should I warm up today?": their session's own warm-up. */
export const WARM_ASK = /^(?:(?:how|what) (?:should|do|can|must) i (?:do to )?warm[- ]?up|(?:what is|what's|show me|give me|tell me)? ?(?:my |the |a )?warm[- ]?up)(?: (?:today|for today|now|before (?:my |the |today's )?(?:work-?out|session|gym|training|run)(?: today)?))*$/;
export const AFTER_TOO = /^(?:show|what(?:'s| is))? ?(?:me )?(?:my |the )?(?:today's )?(?:work-?out|session)(?: (?:for )?today)? and what (?:to|should i|can i|do i) eat after(?:wards?| it| that)?$/;
export const ROTI_ASK = /^(?:how many (?:rotis?|chapatis?) (?:should|can|do|must) i (?:eat|have|take)|(?:rotis?|chapatis?) kitni (?:khau|khaun|khaani chahiye|khani chahiye|khana chahiye)|kitni (?:rotis?|chapatis?) (?:khau|khaun|khaani chahiye|khani chahiye))(?: (?:at|for|in|per|a) (?:a |one )?(?:lunch|dinner|meal|day)| daily)*$/;
export const ROTI_LEAD = 'There is no fixed number: it depends on what else is on the plate and on your calories for the day. Your protein food comes first, then 2 to 4 rotis next to it. For example:';
export const MESS_ASK = /^what (?:should|can|do|could) i (?:pick|eat|take|choose|have|get) (?:from|at|in) (?:the |my |our )?(?:hostel |college |office )?(?:mess|canteen)(?: (?:at|for) (?:lunch|dinner))?$/;
/** The food they want something else for: "Paneer is too costly for me. What can I use instead?", "what can I eat instead of paneer?". */
export function instead(message: string): string | null {
  const t = bare(message);
  const food = /^(?:the )?([a-z ]{3,24}?) (?:is|are)(?: (?:too|so|very|really|getting))* (?:costly|expensive|pricey|boring)(?: (?:for me|here|now|these days))*[.!,]? (?:so )?(?:what|which food) (?:can|should|do) i (?:use|eat|have|take|buy) (?:instead|in its place)$/.exec(t)?.[1]
    ?? /^(?:what|which food) (?:can|should|do) i (?:use|eat|have|take) (?:instead of|in place of) ([a-z ]{3,24})$/.exec(t)?.[1];
  return food && onlyFoods(food) ? food : null;
}

const CHEAP_WORDS = new Set("give me show tell suggest list some what whats what's is are the a an of in for to my i can way ways get eat reach hit protein proteins high high-protein rich source sources food foods snack snacks option options meal cheap cheapest budget affordable low cost low-cost inexpensive most hostel room pg vegetarian veg vegan student students with on from day daily target".split(' '));
/** Protein for little money, and nothing else asked. */
export const cheapProtein = (message: string) => { const t = bare(message); return /\bprotein\b/.test(t) && /\b(?:cheap(?:est)?|budget|affordable|inexpensive|low[- ]cost)\b/.test(t) && t.split(/[\s,?.!]+/).filter(Boolean).every((w) => CHEAP_WORDS.has(w)); };
const TOP_WORDS = new Set([...CHEAP_WORDS, ...'which bring brings give gives have has contain contains best good richest highest more very much me do does there indian'.split(' ')]);
/** "Which foods bring the most protein?", which the plan itself tells them to ask: the foods that fit them, richest first. */
const topProtein = (message: string) => { const t = bare(message); return /\bprotein\b/.test(t) && /\b(?:foods?|sources?)\b/.test(t) && /\b(?:most|high(?:est)?|high-protein|rich(?:est)?|best|good|more|sources?)\b/.test(t) && t.split(/[\s,?.!]+/).filter(Boolean).every((w) => TOP_WORDS.has(w)); };
const SKIP_SHAKE = /^(?:(?:what (?:if|happens if|happens when)|can|is it ok(?:ay)?(?: if| to)?) )(?:i )?(?:skip|leave out|miss|do not take|don't take|stop)(?: taking)? (?:the |my |a )?(?:protein |whey )?(?:shakes?|whey|powder)(?: today| sometimes| one day)?$/;
/** "I have 50 rupees a day extra. What do I buy?": the AI made up prices, and its list was cut (practice run 2026-12-29). */
const MONEY = /^(?:i (?:have|can spend|get|only have)|with|for)(?: (?:only|about|around|just))? (?:rs\.?|₹|inr)? ?\d{2,4} ?(?:rupees|rs\.?|₹|inr|bucks)?\b[^.?!]{0,30}[.,!]? (?:so )?what (?:do|should|can|could) i (?:buy|get|add|eat)(?: (?:for|with) (?:it|that|this|protein|muscle))*$/;
/** "I live in a hostel. Mess gives rice, dal, sabzi and roti. How do I gain muscle on that?" */
const MESS_MUSCLE = /\b(?:hostel|pg|mess|canteen)\b[^]*\bhow (?:do|can|should|to) (?:i )?(?:gain|build|get|grow|put on) (?:more |some )?(?:muscles?|weight|mass|size)\b/;
/** The line over the protein foods that fit them, for a question the list answers. */
export const listLead = (message: string) => (cheapProtein(message) || MONEY.test(bare(message)) ? CHEAP_LEAD : message.length < 200 && MESS_MUSCLE.test(message.toLowerCase()) ? MESS_LEAD : topProtein(message) ? 'These foods fit your settings, the most protein first.' : SKIP_SHAKE.test(bare(message)) ? 'You lose nothing by skipping it, as long as food brings that protein instead. The label on the tub says how many grams one scoop has. These foods can do the same job.' : null);
const MESS_LEAD = 'Yes, muscle grows on mess food too. You need your training, enough food in all, and more protein than rice, roti and sabzi bring. So take a second helping of dal when you can, eat enough rice or roti to gain slowly, and add one of these to two of your meals.';
const CHEAP_LEAD = 'I have no shop prices, so compare them where you buy: the pack price divided by its grams of protein. These foods fit your settings.';

/** "And if I eat the same thing at night too?" after a meal the app has added up: both together (live v98). */
export function againAnswer(message: string, last: string | undefined, target: number | null, reachNote?: string | null): string | null {
  if (!/^(?:and |ok(?:ay)? |so )?(?:what )?(?:if|when) i (?:eat|have|take) (?:the )?same (?:thing |food |meal |plate )?(?:again )?(?:(?:at|for|in the) )?(?:night|dinner|evening|lunch|breakfast)?(?: (?:too|also|again|as well))*$/.test(bare(message))) return null;
  const m = /^(?:Together that is|That is) about ([\d,]+) kcal and (\d+) g of protein/m.exec(last ?? '');
  if (!m) return null;
  const kcal = Number(m[1].replace(/,/g, '')) * 2, protein = Number(m[2]) * 2, first = target ? firstAim(reachNote) : null, goal = first ?? target, left = goal ? goal - protein : 0;
  return `The same meal twice is about ${kcal.toLocaleString('en-US')} kcal and ${protein} g of protein together.${goal ? left > 0 ? `\n\n${first ? `Aim for ${first} g of protein a day first` : `Your target is ${goal} g of protein a day`}, so about ${left} g has to come from the rest of the day. That is ${left > goal / 2 ? 'a lot, so add a protein food to both meals' : 'possible with a protein food at your other meals'}.` : `\n\nThat covers ${first ? `the ${first} g of protein a day to aim for first` : `your target of ${goal} g of protein a day`}.` : ''} Eating the same thing twice is fine in itself. Change the vegetable or the dal now and then.`;
}

// "What should I eat today?", the chat's own suggested question, with nothing else asked.
const EAT_TODAY = /^(?:so )?(?:what (?:should|can|do|will) i eat(?: for)? today|what(?:'s| is| are) (?:in |on )?(?:my|today's) (?:food|meals?|diet|menu|meal plan|diet plan|food plan)(?: plan)?(?: for)?(?: today)?|(?:show|give|tell) me (?:my|today's) (?:food|meals?|diet|menu|meal plan|diet plan)(?: for today| today)?|(?:my|today's) (?:meals?|food|diet|menu|meal plan|diet plan)(?: for today| today)?|aaj (?:main |mai |mein )?kya kha\w*)$/;
export const KIDNEY_FOOD = 'With kidney disease I do not plan your meals. The right protein, salt, potassium and phosphate depend on your blood tests, so your kidney doctor sets them. Ask the doctor to send you to a renal dietitian, and follow the meals they give you.\n\nWhat I can do: keep your food diary with you, so you have something to show at the next visit. Add what you eat on the Food tab.';
type MealRow = { name: string; foods: string[]; n: string[] };
/** The planned meals the app sent, meal by meal. */
function mealRows(lines: string[]): MealRow[] {
  const rows: MealRow[] = [];
  for (const l of lines) {
    const meal = /^(\S[^:|]*(?:\([^)]*\))?): (\d+) kcal, P ([\d.]+) C ([\d.]+) F ([\d.]+)$/.exec(l), food = /^ {2}([^|]+): \d+ kcal, P /.exec(l);
    if (meal) rows.push({ name: meal[1], foods: [], n: meal.slice(2) });
    else if (food) rows.at(-1)?.foods.push(food[1].replace(/(\d ?(?:g|ml)\b[^()]*\)?.*) \([^()]*\)$/, '$1'));
  }
  return rows;
}
const DOCTOR_MEALS = 'With the health condition you saved, show these meals to your doctor or a registered dietitian before you follow them. ';
/** Today's planned meal of one slot, word for word from the Food tab. */
function plannedMeal(meals: string | null, slot: string): string | null {
  const [head, ...lines] = (meals ?? '').split('\n'), row = head.includes('(today)') ? mealRows(lines).find((r) => r.name.toLowerCase().includes(slot)) : undefined;
  return row?.foods.length ? [`**${row.name}**: ${row.n[0]} kcal, ${Math.round(Number(row.n[1]))} g of protein`, ...row.foods.map((x) => `- ${x}`)].join('\n') : null;
}
const MY_MEAL = /^(?:so |and )?what(?:'s| is| do i (?:eat|have|do)(?: today| tonight)? for) (?:my |today's |tonight's )?(breakfast|lunch|dinner)(?: today| tonight)?$/;
const HEARD = /^(?:but )?(?:my |the |a |some |everyone |every )?(?:[a-z]+ (?:at|in) (?:my |the )?[a-z]+|[a-z]+)(?: always| all| also)? (?:says?|said|told me|tells me|keeps? saying|keeps? telling me|thinks?)(?: that)? (.{8,90}?)(?:[.!?,;] *| (?:and|but|so) (?=i\b|what\b|is\b|should\b|can\b|do\b))(.*)$/;
/**
 * "My mother says rice at night makes you fat and I work till 7. What do I do for dinner?" (new-user walk 2026-12-29): the AI got the
 * planned dinner's figures wrong and forgot their diabetes. The saying gets its written answer, the meal comes from the Food tab.
 * Null unless both parts are known: half an answer is none.
 */
function heardAnswer(message: string, meals: string | null, conditions: string[], p: Them): string | null {
  const m = message.length < 200 ? HEARD.exec(bare(spelled(message))) : null, slot = m && MY_MEAL.exec((m[2].split(/[.!?;]\s*/).filter(Boolean).at(-1) ?? '').replace(/^.*\b(?=what (?:do i|is|'s))/, ''))?.[1];
  const truth = slot ? commonAnswer(`Does ${m![1]}?`, p) ?? commonAnswer(`Is it true that ${m![1]}?`, p) : null, meal = truth && plannedMeal(meals, slot!);
  if (!meal) return null;
  const [text, source] = truth!.split(/\n\n(?=\*Source)/);
  return `${text}\n\nThis is your ${slot} for today, the same as on the Food tab:\n\n${meal}\n\n${conditions.length ? DOCTOR_MEALS : ''}Late home or tired of it? Swap it on the Food tab, or tell me what you have at home.${source ? `\n\n${source}` : ''}`;
}
/** An AI answer that shows "your planned dinner" gets the plan's own foods and figures in place of its table. */
export function withPlannedMeal(reply: string, meals: string | null): string {
  const slot = /\b(?:your plan|planned)\b[^.\n|]*\b(breakfast|lunch|dinner)\b/i.exec(reply)?.[1].toLowerCase(), table = /(?:^\|[^\n]*(?:\n|$))+/m, meal = slot && table.test(reply) ? plannedMeal(meals, slot) : null;
  if (!meal || !new RegExp(`\\|[^|\\n]*${slot}`, 'i').test(table.exec(reply)![0])) return reply;
  return reply.replace(table, `${meal}\n`).replace(/(?:This (?:meal|day)|That|Together that) (?:has|is) about [\d,]+ kcal[^\n]*?\bprotein\.\s*/g, '').replace(/I have no checked figures for [^\n]*?\.(?=\s|$)\s*/g, '').replace(/\n{3,}/g, '\n\n').trim();
}

/** The day's food for "What should I eat today?": the meals on their Food tab, word for word, so the coach and the app never
 * give two plans (2026-12-25: the coach made up its own day, 444 kcal short). [meals]: the day the app sent. Null: not asked, or
 * not today's. With kidney disease no meals at all, as on the Food tab. */
export function foodToday(message: string, meals: string | null, conditions: string[], p?: Them): string | null {
  const t = bare(spelled(message)).replace(/[?.!\s]+$/, '');
  if (conditions.includes('kidney')) return EAT_TODAY.test(t) || ['day', 'meal'].includes(simpleQuestion(message)?.kind ?? '') ? KIDNEY_FOOD : null;
  const [head, ...lines] = (meals ?? '').split('\n');
  const heard = p ? heardAnswer(message, meals, conditions, p) : null;
  if (heard) return heard;
  const one = MY_MEAL.exec(t)?.[1], mine = one ? plannedMeal(meals, one) : null;
  if (mine) return `This is your ${one} for today, the same as on the Food tab:\n\n${mine}\n\n${conditions.length ? DOCTOR_MEALS : ''}Do not like it? Swap it on the Food tab, or tell me what you have at home.`;
  if (!EAT_TODAY.test(t) || !head.includes('(today)')) return null;
  const rows = mealRows(lines);
  const sums = /target (\d+) kcal, (\d+) g protein; planned (\d+) kcal, (\d+) g protein/.exec(head);
  if (!sums || rows.length < 2 || rows.some((r) => !r.foods.length)) return null;
  return ['These are your meals for today, the same as on the Food tab:', '',
    // A list, not a table: six columns are cut off on a phone.
    ...rows.flatMap((r) => [`**${r.name}**: ${r.n[0]} kcal, ${Math.round(Number(r.n[1]))} g of protein`, ...r.foods.map((x) => `- ${x}`), '']),
    `Together about ${sums[3]} kcal and ${sums[4]} g of protein; your plan asks for ${sums[1]} kcal and ${sums[2]} g.`, '',
    `${conditions.length ? DOCTOR_MEALS : ''}Do not like one of them? Swap it on the Food tab, or tell me what you have at home.`].join('\n');
}

const MEAL_SLOT = /\b(breakfast|lunch|dinner|snack)\b/;
const COOKED_OTHER = /^(?:i|we|my (?:mom|mum|mother|wife|husband|roommate|cook)|mom|mum|mummy|amma|maa)(?: have|'ve| has)?(?: already| just)? (?:cooked|made|prepared|cooking|making|got) .*\b(?:instead|something (?:else|different)|(?:another|a different) (?:dish|meal|thing|curry))\b/;
const WANT_OTHER = /^(?:i|we)(?:'d| would)? (?:want|like|love|prefer|feel like|need)\b.*\b(?:eat|eating|have|having|cook|make|take)\b.*\b(?:something|anything) (?:else|different)\b/;
const CHANGE_MEAL = /^(?:(?:can|could|may|should|how (?:do|can|could|should|to))(?: i| we)?|i (?:want|need|would like) to) (?:change|swap|edit|replace|customi[sz]e|modify|adjust)\b.*\b(?:meals?|breakfast|lunch|dinner|snack)\b/;
const NO_FOOD = /^(?:i|we) (?:do not|don't|dont) have (?:any |the )?([a-z ]{3,24}?)(?: at home| today| right now| now| left| with me)*(?:[,.]? (?:so )?(?:what (?:do|can|should|now)\b.*|is (?:that|it) (?:ok|okay|fine|a problem)))?$/;
/**
 * "I cooked rajma instead of dal", "Can I change my lunch?", "I don't have paneer at home": the way to do it in the app. The AI did
 * not know that a planned meal can be changed (2026-12-27). Null when the app sent no meals (kidney disease, no plan), or when
 * the message names a food they avoid: that has its own answer, never "eat what you cooked".
 */
export function mealChange(message: string, meals: string | null, conditions: string[], names: (text: string) => boolean): string | null {
  const t = bare(message);
  if (!meals || t.length > 140 || names(message) || /\b(?:allerg\w*|vomit\w*|sick|pain|hurts?|calories|kcal|protein|diabet\w*|pregnan\w*|recipe|suggest)\b/.test(t)) return null;
  const cooked = COOKED_OTHER.test(t) && (/\b(?:cooked|cooking|prepared)\b/.test(t) || MEAL_SLOT.test(t) || isFoodTalk(t)), missing = NO_FOOD.exec(t)?.[1], none = missing !== undefined && onlyFoods(missing.replace(/^(?:moong|toor|masoor|urad|chana|brown|white|basmati|fresh) (?=[a-z])/, ''));
  if (!cooked && !none && !WANT_OTHER.test(t) && !CHANGE_MEAL.test(t)) return null;
  const slot = MEAL_SLOT.exec(t)?.[1], meal = slot ? `**${slot === 'snack' ? 'Evening snack' : slot[0].toUpperCase() + slot.slice(1)}**` : 'that meal';
  return [cooked ? 'That is fine, eat what you cooked. Put it in your plan, and the rest of your day fits around it:' : none ? 'No problem, use what you have. Put it in your plan, and the rest of your day fits around it:' : 'Yes, any planned meal can be changed:', '',
    `1. Open the **Food** tab, find ${meal} and tap **Change**.`,
    '2. For each food you can pick one that gives about the same, or take it out. **Add something else** is for anything you cooked.',
    '3. Set the amounts and tap **Save this meal**.', '',
    `The meals you have not eaten yet then change, so your protein, fibre, vitamins and minerals stay as close to your plan as they can. If the day still ends a little short, that is fine for one day: skip nothing.${conditions.length ? ' With the health condition you saved, keep to what your doctor or dietitian agreed with you.' : ''}`].join('\n');
}

// Foods for what a day is short of, each with a good amount in USDA FoodData Central; the first ones that fit the person are named.
const GAPS: { key: string; name: string; ask: RegExp; foods: string[]; tip?: string }[] = [
  { key: 'fibre', name: 'fibre', ask: /\bfib(?:re|er)\b/, foods: ['rajma', 'chana', 'guava', 'pear', 'oats'] },
  { key: 'calcium', name: 'calcium', ask: /\bcalcium\b/, foods: ['curd', 'milk', 'paneer', 'sesame seeds', 'firm tofu', 'mustard greens'] },
  { key: 'iron', name: 'iron', ask: /\biron\b/, foods: ['black-eyed peas (lobia)', 'rajma', 'spinach', 'sesame seeds'], tip: 'with something rich in vitamin C beside it, such as guava or lemon' },
  { key: 'zinc', name: 'zinc', ask: /\bzinc\b/, foods: ['whole wheat roti', 'chana', 'bajra', 'pumpkin seeds'] },
  { key: 'magnesium', name: 'magnesium', ask: /\bmagnesium\b/, foods: ['pumpkin seeds', 'bajra', 'spinach', 'almonds'] },
  { key: 'vitamin c', name: 'vitamin C', ask: /\bvitamin c\b/, foods: ['guava', 'orange', 'capsicum', 'papaya'] },
  { key: 'folate', name: 'folate', ask: /\bfol(?:ate|ic acid)\b/, foods: ['black-eyed peas (lobia)', 'chana', 'moong dal', 'spinach'] },
  { key: 'vitamin a', name: 'vitamin A', ask: /\bvitamin a\b/, foods: ['carrot', 'pumpkin', 'spinach', 'sweet potato'] },
  { key: 'vitamin b12', name: 'vitamin B12', ask: /\b(?:vitamin )?b ?12\b/, foods: ['eggs', 'milk', 'curd', 'fish'] },
];
const DIET_GAP_ASK = [
  /^(?:what|which)\b.*\b(?:missing|lacking|short of|low in|deficient)\b/,
  /^(?:is|are) (?:my|the|this) (?:\w+ )?(?:diet|food|meals?|(?:meal |diet |food )?plan) (?:\w+ )?(?:balanced|complete|healthy|enough)\b/,
  /^(?:am i|are we|do i|will i|does (?:my|the|this) (?:diet|food|meal plan|plan)|do my meals)\b.*\b(?:get|getting|eat|eating|have|having|give|cover|contain|short|lacking|missing|low)\b/,
  /^how much\b.*\b(?:am i|do i|does my|do my)\b.*\b(?:get|getting|eat|eating|have|give)\b/,
];
/**
 * "What is missing from my diet?", "Am I getting enough iron?": from the figures the Food page shows for the planned day
 * (app/lib/meal_edit.dart nutrientLine). Null without them: the app leaves them out in a pregnancy, kidney disease or on a doctor's hold.
 */
export function dayGaps(message: string, meals: string | null, conditions: string[], names: (text: string) => boolean): string | null {
  const t = bare(message), lines = (meals ?? '').split('\n');
  const said = /^Fibre (\d+) g \(25 or more\)\. Of the average need: (.+)\.$/.exec(lines.find((l) => l.startsWith('Fibre ')) ?? '');
  if (!said || t.length > 110 || !DIET_GAP_ASK.some((r) => r.test(t)) || /\b(?:tablets?|pills?|supplements?|capsules?|tired|hair|skin|blood|test|report|pregnan\w*|sleep|workouts?|training|gym|exercise|steps|need)\b/.test(t)) return null;
  const asked = GAPS.filter((g) => g.ask.test(t));
  if (!asked.length && !/\b(?:diet|food|meals?|plan|vitamins?|minerals?|nutrients?|micro-?nutrients?|nutrition)\b/.test(t)) return null;
  if (/\bprotein|calories|kcal\b/.test(t)) return null; // their own answers
  const pct = new Map(said[2].split(', ').map((x) => /^(.+) (\d+)%$/.exec(x)).filter((m) => m !== null).map((m) => [m[1], Number(m[2])]));
  pct.set('fibre', Math.round(Number(said[1]) / 25 * 100));
  if (GAPS.some((g) => !pct.has(g.key))) return null;
  const today = lines[0].includes('(today)'), day = today ? 'today' : `on ${lines[0][0]}${/^\w+/.exec(lines[0])![0].slice(1).toLowerCase()}`;
  const seen = asked.length ? asked : GAPS, short = seen.filter((g) => pct.get(g.key)! < 95).sort((a, b) => pct.get(a.key)! - pct.get(b.key)!);
  const list = (v: string[]) => (v.length < 2 ? v.join('') : `${v.slice(0, -1).join(', ')} and ${v.at(-1)}`);
  const fix = (g: typeof GAPS[number]) => {
    const foods = g.foods.filter((f) => !names(f)).slice(0, 3);
    return `- **${g.name[0].toUpperCase()}${g.name.slice(1)}, ${pct.get(g.key)}% of the average need:** ${foods.length ? `add ${foods.length > 1 ? `${foods.slice(0, -1).join(', ')} or ${foods.at(-1)}` : foods[0]}${g.tip ? `, ${g.tip}` : ''}.` : g.key === 'vitamin b12' ? 'plant foods hardly have any. Ask a doctor or pharmacist about a supplement, or choose foods with B12 added.' : 'the usual foods do not fit what you avoid, so ask a doctor for a blood test before you take anything.'}`;
  };
  const amount = asked.length === 1 && asked[0].key === 'fibre' ? `Your planned meals ${day} hold ${said[1]} g of fibre. 25 g or more a day is the aim, so ${Number(said[1]) >= 24 ? 'that is enough' : 'that is short'}.` : null;
  return [amount ?? (short.length ? `Your planned meals ${day} are short of ${list(short.map((g) => g.name))}.${asked.length ? '' : ' The rest is covered.'}`
    : `${/\b(?:missing|lack\w*|short|low|less)\b/.test(t) ? 'Nothing that I check' : 'Yes'}. Your planned meals ${day} cover ${asked.length ? list(asked.map((g) => `${g.name} (${pct.get(g.key)}% of the average need)`)) : 'fibre and all eight vitamins and minerals I check'}.`),
  ...(short.length ? ['', ...short.map(fix), '', 'Tap **Change** on a meal in the **Food** tab to add one of these.'] : []), '',
  `This is what your plan holds, not what you logged, and not a blood test. If you are often tired or short of breath, see a doctor before you take tablets.${conditions.length ? ' With the health condition you saved, ask your doctor or dietitian before you change your food.' : ''}`].join('\n');
}

/** One known question, or null. [before]: what they said before, newest first. */
export function simpleQuestion(message: string, before: string[] = []): Simple | null {
  if (menuAsk(message)) return { kind: 'day', about: message, wants: /This day has about/ };
  if (message.length > 300 || /\n/.test(message.trim())) return null;
  const t = bare(message), typo = bare(spelled(message));
  // "Walk me through today's session" is the app's own first suggestion (new-user walk 2026-12-30: it waited for the AI).
  const shown = typo.replace(/^(?:please )?(?:(?:can|could) you )?(?:please )?(?:walk|talk|take|guide) me through\b|^(?:please )?(?:(?:can|could) you )?(?:please )?(?:go through|explain)\b/, 'show me');
  if (!/^(?:is|are|should|do|will|have|can)\b/.test(shown) && shown.split(/[\s,]+/).every((w) => SESSION_WORDS.has(w)) && isOwnSession(spelled(message))) return { kind: 'session', about: message, wants: /^\*\*[^\n]*(?:session: |week in the app)[\s\S]*\n\|.*\|/m };
  const about = figures(message, before);
  if (about) return { kind: 'figures', about, wants: /\b(?:has|have) about \d[^\n]*\bprotein\b/ };
  if (THAT.test(t)) return { kind: 'figures', about: message, wants: /^(?:That|This|The|Together|In that|Your)[^\n]* (?:has|have|is|comes to) about \d[^\n]*\bprotein\b/m };
  // "I ate 2 rotis with dal and 100 g paneer. How much protein am I short?"
  const ate = /^i (?:ate|had|have eaten|have had|'ve had|'ve eaten) (.+?)(?: (?:today|so far|till now|until now))*[.,!]? (?:so |and )?how much (?:more )?protein (?:am i short|is left|do i (?:still )?need|is (?:that|it|this)|did i (?:get|eat|have)|have i (?:had|eaten|got)|is missing)(?: (?:today|now|so far|still|in total))*$/.exec(t);
  if (ate && onlyFoods(ate[1].replace(/ with (?=(?:\d|dal|curd|milk|paneer|an? ))/g, ', '))) return { kind: 'sum', about: message, wants: /\b(?:Together that is about|is left|(?:has|have) about \d)/ };
  if (dayAsk(message)) return { kind: 'day', about: message, wants: /This day has about/ };
  if (recipeAsk(t)) return { kind: 'recipe', about: message, wants: /\*\*How to make it:\*\*/ };
  if (twoFoods(message) || oneFoodAmount(message) || dishAsk(message)) return { kind: 'which', about: message, wants: /^One usual portion has:|^100 g of /m };
  if (SWAP_MEAL.test(t)) return { kind: 'swap', about: message, wants: /With this in place of the|in my last table has no/ };
  const plate = readPlate(message);
  if (plate) return { kind: 'sum', about: message, wants: plate.verdict ? /That is enough for one meal|this meal is about \d+ g short/ : /\bhas about \d|\bhave about \d/ };
  // "roti kitni khau?": no fixed number, so a plate that fits them.
  if (ROTI_ASK.test(t)) return { kind: 'meal', slot: 'lunch', about: message, wants: /^- .*about \d[^]*^- .*about \d/m };
  const slot = mealAsk(bare(spelled(message).replace(/^(?:ok[.,]? )?when i am (?:better|well|fit)(?: again)?,? /i, '').replace(/^(?:i (?:finish|end|leave|come (?:back|home) from) [^.?!]{0,40}|.{0,80}\b(?:hostel|pg|kettle|stove)\b[^.?!]*)[.!]\s+/i, '')), before);
  if (slot) return { kind: 'meal', slot, about: message, wants: /^- .*about \d[^]*^- .*about \d/m };
  const same = /^how much of (?:that|this|it|those|them|these) (?:equals|is equal to|matches|has the same protein as|is the same as|replaces) (.+?)(?: in protein| for protein)?$/.exec(t);
  if (same && /protein/.test(t) && onlyFoods(same[1])) return { kind: 'which', about: message, wants: /For the same protein you need about/ };
  if (/^what (?:can|should|do) i (?:eat|have|add|take) (?:now |next |today |tonight )*(?:to )?(?:close|cover|fill|make up|finish)(?: (?:it|that|the gap|the rest|this gap))?(?: (?:now|today|tonight))*$/.test(typo)) return { kind: 'gap', about: message, wants: /^About \d+ g of protein is left today/m };
  // "I don't want whey or any protein powder. How do I reach my protein?", "I live in a hostel, mess food only, dal chawal and sabzi. How to get protein?"
  const [, lead, ask] = /^([^.?!]{3,120})[.!] +([^.?!]+)[?!. ]*$/.exec(message.trim()) ?? [];
  if (ask && GAP_ASK.test(bare(ask)) && (/^i (?:do not|don['’]?t) (?:want|like|take|use)(?: to (?:take|use|buy))? (?:any )?(?:whey|protein|powders?|supplements?|or|any| )+$/i.test(lead) || /^i (?:live|stay|am) in (?:a |the |my )?(?:hostel|pg)\b[a-z, ]*$/i.test(lead))) return { kind: 'gap', about: message, wants: /^\*\*Protein foods that fit you/m };
  // "Give me cheap high protein snacks for my hostel room", "the cheapest way to get my protein": the same list, and no price made up.
  if (listLead(message)) return { kind: 'gap', about: message, wants: /^\*\*Protein foods that fit you/m };
  if (GAP_ASK.test(typo)) return { kind: 'gap', about: message, wants: /^\*\*Protein foods that fit you/m };
  const add = /^if i add (.+?) to (?:that|it|this|my day),? how much protein (?:do i have|will i have|is (?:that|it))(?: (?:in total|then|now|total))*$/.exec(t);
  if (add && onlyFoods(add[1])) return { kind: 'sum', about: message, wants: /then comes to about \d/ };
  if (/^which (?:one |food |meal |of (?:these|them|those) )?has the (?:most|highest) protein$/.test(t)) return { kind: 'which', about: message, wants: /^The most protein in/m };
  if (MESS_ASK.test(typo)) return { kind: 'gap', about: message, wants: /^Build the plate around protein first/ };
  // "Paneer is too costly for me. What can I use instead?"
  if (instead(message)) return { kind: 'gap', about: message, wants: /^(?:For the protein in \d|These fit your food settings and come closest)/m };
  if (/^how much protein (?:should|do|must|shall) i (?:eat|need|have|take|get)(?: (?:a|per|every|each|in a) day| daily)?$|^(?:protein kitna|kitna protein) (?:(?:lena|khana|chahiye|mujhe|roz|din me|hai) ?)+$/.test(t)
    || /\b\d{2,3} ?g(?:rams?)?(?: of protein)?(?: (?:a|per) day)? (?:is|are) (?:enough|too much|plenty)$/.test(t) && /\b(?:friends?|trainer|brother|sister|father|mother|dad|mom|mummy|papa|google|internet) (?:says?|said|told me|thinks?)\b/.test(t) && /protein/i.test(`${t} ${before[0] ?? ''}`)) return { kind: 'why', about: message, wants: /Your target is \d/ };
  if (/^why (?:is|are) my protein (?:target |goal )?(?:so |that |this )?(?:high|much|big)$|^how (?:did|do|have) you (?:work(?:ed)? out|calculated?|got|get|decided?|set) my protein(?: target| goal)?$/.test(t)) return { kind: 'why', about: message, wants: /^Your target is \d/m };
  if (/^how (?:did|do|have) you (?:work(?:ed)? out|calculated?|got|get|decided?|set) my (?:calories|calorie (?:target|goal)|kcal|energy target)$/.test(t)) return { kind: 'why', about: message, wants: /^It takes three steps/m };
  return null;
}

export type Them = {
  firstName: string | null; newChat: boolean; age?: number | null;
  session: boolean | null; // today has a session; null when the app sent none and it is not known
  logged: boolean | null; waterMl: number | null;
  health: boolean; // a saved condition, pregnancy or a medical hold
  hold?: boolean; // training stays light now: not for a condition a doctor has cleared
  conditions: string[]; badBack?: boolean; injured?: boolean; // a saved back injury; any saved injury
  names: (text: string) => boolean; // the text names a food they must not eat
  pace: { direction: string; kgPerWeek: number[] } | null; // the plan's weekly weight aim
  kcal?: number | null; proteinG?: number | null; // the plan's daily targets
  supplements: string[];
  days: number | null; review: ((firstOnly: boolean) => string) | null; // days: training days a week in the plan
  noStove: boolean; avoids: (food: string) => boolean; // avoids: their diet, allergies, and what they told the coach about a food
};

// Food around training. The first three that fit them; every figure is added by the food writer (buildFood).
const BEFORE = ['1 banana + 200 ml milk', '1 banana + 150 g curd', '1 banana + 30 g roasted chana', '1 banana + 20 g almonds'];
const AFTER = ['150 g cooked chicken breast + 150 g cooked rice', '2 boiled eggs + 2 rotis', '100 g paneer + 2 rotis', '150 ml cooked dal + 150 g cooked rice + 100 g curd', '150 g firm tofu + 2 rotis', '150 g boiled rajma + 150 g cooked rice', '150 g boiled chickpeas + 150 g cooked rice'];
const AFTER_NO_STOVE = ['200 g curd + 1 banana + 30 g roasted chana', '300 ml milk + 1 banana + 20 g almonds', '100 g paneer + 1 apple', '60 g roasted chana + 1 banana'];
const AROUND = /^what (?:should|can|do|could) i (?:eat|have) (before|after) (?:my |the |a )?(?:work-?outs?|gym|training|sessions?|exercis\w+|runs?|running|jog(?:ging)?)(?: sessions?)?(?: today)?$|^(pre|post)[- ]?work-?out (?:meals?|foods?|snacks?)(?: ideas?)?$/;

// "What snack should I have one hour before the gym today?" went to the AI, which made up a window for it (live v95).
const FOOD_WORDS = new Set("what what's which whats should can do could would i me my room hostel eat have take a an the good best ideal quick light small meal meals food foods snack snacks something is are to for in at on it of be idea ideas give suggest just right hour hours hr hrs minutes minute mins min half one two an before after pre post about around gym workout workouts work out training session sessions train run running jog jogging lifting exercise exercising today tonight tomorrow morning evening my go going hit lift need fuel empty stomach without having eating i'm am pm 1 2 3 15 20 30 45 60 90".split(' '));
/** 'before' or 'after' when the whole message asks what to eat around training, else null. */
function aroundTraining(t: string): 'before' | 'after' | null {
  const said = AROUND.exec(t);
  if (said) return said[1] === 'before' || said[2] === 'pre' ? 'before' : 'after';
  // "Tired after shopping, what quick pre-workout snack helps me?": the snack is named, whatever stands around it.
  const snack = /\b(pre|post)[- ]?work ?-?out (?:snack|meal|food)s?\b/.exec(t)?.[1];
  if (snack && t.length <= 300 && !/\b(?:powder|whey|creatine|caffeine|supplements?|drinks?|allerg\w*)\b/.test(t)) return snack === 'pre' ? 'before' : 'after';
  const when = [...t.matchAll(/\b(before|after|pre|post)\b/g)].map((m) => (/before|pre/.test(m[1]) ? 'before' as const : 'after' as const));
  return new Set(when).size === 1 && /\b(?:eat|have|snacks?|meals?|foods?|fuel)\b/.test(t) && /\b(?:what|which|give|suggest|ideas?|good|best|should i eat|do i need to eat)\b/.test(t) && /\b(?:gym|work ?-?outs?|training|sessions?|train|lift(?:ing)?|exercis\w+|run(?:ning)?|jog(?:ging)?)\b/.test(t)
    && t.replace(/-/g, ' ').split(/[\s,?.!]+/).filter(Boolean).every((w) => FOOD_WORDS.has(w) || /^\d{1,2}(?::\d\d)?(?:am|pm)?$/.test(w)) ? when[0] : null;
}
/** "How much weight can I lose in a month safely?": the plan's own pace, by code. The AI called the slow end "too fast". */
function paceAnswer(t: string, pace: Them['pace']): string | null {
  const quick = /^(?:how (?:can|do|should|to)(?: i)?|(?:can|could) i|i want to) (lose)(?: (?:some|my|this|the|more))?(?: (?:weight|fat|kgs?|kilos?|body fat))? (?:faster|quicker|quickly|fast|more quickly)$/.exec(t);
  const m = quick ?? /^how (?:much|many) (?:weight|kgs?|kilos?|fat)? ?(?:can|should|could|will|do) i (?:safely )?(lose|gain|drop|put on)(?: safely| healthily)?(?: in| per| every| each)? (?:a|one|1|the)? ?(month|week)(?: safely| healthily| with (?:my|this) plan)?$/.exec(t), up = m && /gain|put on/.test(m[1]);
  if (!m || !pace || pace.kgPerWeek.length !== 2 || up !== (pace.direction === 'gain')) return null;
  const [lo, hi] = pace.kgPerWeek, month = (n: number) => (Math.round(n * 30.4 / 7 * 10) / 10).toFixed(1);
  return `Your plan aims for ${lo} to ${hi} kg a week${m[2] === 'month' ? `. That makes about ${month(lo)} to ${month(hi)} kg in a month` : `, or about ${month(lo)} to ${month(hi)} kg in a month`}.

${up ? 'Faster mostly adds fat, not more muscle.' : 'Faster is not better. In a study of athletes who lifted while losing weight, those who lost more slowly gained some muscle, and those who lost faster did not.'}

- **Compare 7-day averages,** not single days: water moves the scale more than fat does.
- **Slower than ${lo} kg a week for 3 weeks?** Tell me, and we look at your meals first.${up ? '' : `
- **Faster than ${hi} kg a week after the first two weeks?** Eat a little more, and see a doctor if you did not intend it.`}${up ? '' : '\n\n*Source: Garthe, International Journal of Sport Nutrition and Exercise Metabolism, 2011.*'}`;
}

const VAGUE = /^(?:is (?:it|this|that) (?:good|ok|okay|bad|safe|healthy|fine|worth it)(?: for me)?|should i (?:take|eat|do|buy|try) (?:it|this|that)|does (?:it|this|that) work)$/;
const SKILL_ASK = /^(?:(?:will|can|could|may|should) i (?:ever |really |still )?(?:get|do|learn|reach|achieve|start|train(?: for)?)|how (?:do|can|to|should|long (?:does it take|will it take|until|before|to))(?: i| me)?(?: to)?(?: ever)?(?: (?:get|do|learn|reach|achieve|start|train(?: for)?))?|when (?:can|will|should) i (?:get|do|learn|start|be able to do)|teach me|i (?:want|would like) to (?:learn|do|get)) (?:my first |a |an |the )?(muscle ?-?ups?|handstands?(?: push-?ups?)?|front lever|planche|pistol squats?)(?: (?:at|with) (?:\d{2,3} ?(?:kg|kgs|kilos?)|my weight))?$/;
/** The way to a calisthenics skill (new-user walk 2026-12-29: the AI sent a beginner on light training to a band muscle-up the same
 * day). Steps: the app's own calisthenics levels and the ladders of Handbook chapter 68. */
export function skillAnswer(t: string, p: Them): string | null {
  const said = SKILL_ASK.exec(t)?.[1];
  if (!said) return null;
  const [name, steps] = /muscle/.test(said) ? ['muscle-up', ['**Now:** rows and slow lowering from the bar, until 5 to 10 strict pull-ups are easy to repeat.', '**With them:** push-ups, then dips on parallel bars. The second half of a muscle-up is a dip.', '**Then:** weighted pull-ups and dips, and only after that the turn over the bar, low and slow.']]
    : /front/.test(said) ? ['front lever', ['**Now:** rows and hollow holds, then strict pull-ups.', '**Then:** hanging leg raises and weighted pull-ups.', '**After that:** the tuck front lever, then the advanced tuck.']]
    : /planche/.test(said) ? ['planche', ['**Now:** clean push-ups and a support hold with straight arms.', '**Then:** dips, decline push-ups and archer push-ups.', '**After that:** the pseudo-planche push-up, with wrists that never hurt.']]
    : /pistol/.test(said) ? ['pistol squat', ['**Now:** slow squats and split squats, both sides the same.', '**Then:** the assisted pistol squat, holding on to something.', '**After that:** the full one, only as deep as your knee stays free of pain.']]
    : ['handstand', ['**Now:** push-ups and the pike push-up.', '**Then:** the elevated pike push-up.', '**After that:** the handstand hold against a wall, a few seconds at a time.']];
  const wait = p.hold ?? p.health ? '\n\n**Not today, though.** You told me about your health, so ask your doctor first whether you may train hard. Until then your plan stays as it is.' : p.injured ? '\n\n**Not while your injury is there.** This loads the joints hard, so get it healed first.' : '';
  return `Yes, it is possible, and strength decides it, not only your weight. But it comes late: skip no step on the way to a ${name}.

${(steps as string[]).map((s) => `- ${s}`).join('\n')}

You do not need to add anything yourself: pick Calisthenics as a goal, and your plan moves you up when you pass the test of each level. How long it takes, no study can tell. For most people it is a long road, not a matter of weeks.${wait}

*Source: the app's own calisthenics levels. The order is coaching practice, not a proven one.*`;
}
/** A saved answer to a whole message, or null. Words from this file only; the figures are theirs or the source's. */
/** "What did I just tell you about my mornings?": their own words, and what they let the coach remember. */
export function recallAnswer(message: string, before: string[], facts: string[]): string | null {
  if (!/^(?:do you (?:still )?(?:remember|know) )?what (?:did i|have i|i)(?: just| already)? (?:tell|told|say|said|mention|mentioned|write|written|wrote)(?: (?:to )?you)?\b/.test(bare(message)) || message.length > 120) return null;
  const about = (bare(message).split(/\babout\b/)[1]?.match(/[a-z]{4,}/g) ?? []).map((w) => w.replace(/s$/, '')), hit = (x: string) => about.some((w) => x.toLowerCase().includes(w));
  const said = before.filter((b) => b.length < 300), told = said.find(hit) ?? said[0], kept = facts.filter((f) => !about.length || hit(f) || told === undefined || !hit(told)).slice(0, 3);
  if (!told && !kept.length) return 'You have not told me anything in this chat yet. Tell me now, and I use it in my answers.';
  return `${told ? `Your words were: "${told.trim()}"` : 'In this chat you have not said anything about it yet.'}${kept.length ? `\n\nAnd this I have saved about you:\n${kept.map((f) => `- ${f}`).join('\n')}` : ''}\n\nIs any of it different now? Then tell me, and I go by that.`;
}

export function savedAnswer(message: string, before: string[], p: Them): string | null {
  const never = unplannedFood(message, before, p);
  if (never) return never;
  const skill = skillAnswer(bare(message), p);
  if (skill) return skill;
  const t = bare(message), raw = message.toLowerCase().replace(/[\s!.,?🙏🙂😊👍]+$/u, '').trim(), name = p.firstName ? `, ${p.firstName}` : '';
  if (/^(?:ok(?:ay)? |great |cool |nice )?(?:thanks?|thank you|thx|ty|shukriya|dhanyavaad)(?: (?:coach|bro|so much|a lot|again|buddy|for (?:your|the|all(?: the| your)?) (?:help|support)))*(?:[,.! ]+(?:you(?: are|'re)|this is|it is) (?:really |so |very )?(?:helping(?: me)?|helpful|great|the best)(?: (?:me|a lot|so much))*)?$/.test(raw)) {
    return p.session && p.logged === false ? `You're welcome${name}. Enjoy today's session, and tell me afterwards how it went.` : `You're welcome${name}. I am here when you need me.`;
  }
  if (!p.newChat && /^(?:(?:ok(?:ay)?|fine|sure|alright)[., !]+)?(?:hi+|hey+|hello+|namaste)(?: (?:coach|there|bro))*$/.test(raw)) return 'Hi! What can I help you with: training, food or recovery?';
  if (/^(?:please |can you |could you )?(?:write|make|create|generate|fix|debug|give me|solve|translate)\b.*\b(?:python|java(?:script)?|html|css|sql|c\+\+|code|program|essay|poem|story|song|lyrics|homework|maths?|equation|cover letter|resume|cv)\b/.test(raw) && !/\b(?:workouts?|training|gym|exercis\w*|diet|meals?|food|protein)\b/.test(raw)) return 'That is outside what I can help with. I am here for your training, food and recovery, so ask me anything about those.';
  if (/^(?:who|what) are you$|^(?:are you|is this) (?:an? )?(?:real|human|person|bot|robot|ai|machine)(?: (?:person|human|coach|trainer))?(?: or (?:an? )?(?:real |human )?(?:bot|robot|ai|human|person))?$|^am i (?:talking|chatting) (?:to|with) (?:an? )?(?:real |human )?(?:person|human|bot|robot|ai)$/.test(t)) {
    return 'I am Levlofit AI, the coach in this app: a computer program, not a person. I know what you entered here, such as your plan, your logs and what you let me remember, and I use it to help with your training, food and recovery. I can make mistakes, and I am no doctor.';
  }
  if (/^(?:can|should|how can|how do|why (?:should|would|do)) i (?:trust|believe|listen to) (?:you|your answers?|this|the app)$|^are (?:you|your answers) (?:always )?(?:right|correct|reliable|accurate)$|^how (?:accurate|reliable) (?:are you|are your answers|is this)$/.test(t)) {
    return `Trust, but check. This is what stands behind my answers:

- **Food figures** come from food databases, never from a guess. If a food is not in there, I say so.
- **Your sessions and targets** come from your plan in the app.
- **General advice:** where I name a source, you can look it up. Without one, take it as a coach's advice, not as proof.

I can still be wrong. If something sounds off, ask me where it comes from. For pain, illness or medicines, ask a doctor, not me.`;
  }
  if (/^(?:what do you|what does (?:the|this) app|what all do you) (?:know|remember|store)(?: about me)?$/.test(t)) {
    return 'What you entered in the app: your profile and plan, your logs and check-ins, your food settings, and the facts you let me remember. To see or change those facts, open the menu in this chat and tap **Memory**. I do not know anything about you from outside this app.';
  }
  if (/^(?:please |can you |how (?:do|can) i |i want to )?(?:delete|remove|erase|wipe) (?:all )?(?:of )?(?:my )?(?:data|account|profile|information)$/.test(t)) {
    return 'I cannot do that from the chat. Open the **More** tab and tap **Delete account** at the bottom. That is final, so save anything you want to keep first. To remove only what I remember about you, open the menu in this chat and tap **Memory**.';
  }
  if (!before.length && VAGUE.test(t)) return 'What do you mean: a food, a drink, an exercise or a supplement? Tell me its name and what you hope it does for you, and I will tell you what is known about it.';
  const plainName = VAGUE.test(bare(before[0] ?? '')) && t.split(' ').length < 4 ? commonAnswer(`is ${t.replace(/^(?:the|a|an) /, '')} good for weight loss`, p) : null;
  if (plainName) return plainName;
  if (/^i(?:'ve| have)? ?(?:just )?(?:finished|completed|done with|did) (?:my |the |today'?s )?(?:work-?out|session|training|gym)(?: (?:now|today|already))?(?:[,.! ]+(?:and )?(?:it|that) (?:felt|was|went) (?:so |really |very )?(?:great|good|amazing|awesome|nice|well|easy|fun))?$/.test(raw)) {
    return `Well done${name}!${p.logged === false ? ' If it is not in your log yet, open the **Today** tab and tap **Log as done**, so it counts.' : ''}

Now have a meal with protein in the next few hours, drink when you are thirsty, and sleep well tonight. That is all the recovery needs.

Was any exercise too easy or too hard? Tell me, and I will tell you what to do with it next time.`;
  }
  if (/^i (?:did|got|managed|lifted|made|could do) (?:one|two|three|\d+|a few|some)? ?more (?:reps?|kgs?|kilos?|weight|sets?)(?: (?:than|this|today|on)\b[a-z ]{0,40})?$/.test(raw)) {
    return `That is real progress${name}. More reps with the same weight means you got stronger, and it shows here long before it shows in the mirror.

- **Log it,** so you know what to beat next time.
- **Next time:** try for the same reps in every set. When you reach the top of the range in all of them, add a little weight and start again at the bottom of the range.`;
  }
  if (/^i (?:am |'m |feel |am feeling |'m feeling )?(?:so |very |really |bit |a bit )?(?:feel )?(?:guilty|bad|ashamed|like a failure)(?: about (?:it|that|this|missing it|skipping it))?$/.test(t) && /\b(?:missed|skipped|miss|skip)\b/i.test(before[0] ?? '')) {
    return 'You do not need to. Everyone who trains for years misses sessions, and one of them changes nothing you would notice. What counts is the next one.\n\nSo no punishment: no extra sets, no smaller meals. Turn up for your next planned session and do it as it is written.';
  }
  if (/\b(?:bored (?:of|with|by)|sick of|tired of) (?:my |the |these |this )?(?:same )?(?:work-?outs?|exercises|routine|training|sessions?|plan)\b/.test(t) && !/\b(?:pain|hurts?|life)\b/.test(t) && t.length < 100) {
    if (/\bdifferent\b/.test(t)) return 'It changes as you change. When you reach the top of your reps, the move gets heavier or harder, and at a new level you get new moves. So every session has a number to beat.\n\nStill bored of one exercise? On a training day write "swap" and its name here, and I show you what fits in its place. The big moves stay, because your progress is easiest to see on them.\n\n**What bored you last time:** the exercises, the length or training alone? Tell me, and I use it.';
    return `Yes, we can. Keep the big moves, because your progress on them is easiest to see, and change one or two of the smaller ones for others that train the same muscles.

**Which exercise bores you most?** On a training day, write "swap" and its name here, and I show you what fits in its place.

If it is not the exercises but the length or the days, tell me that instead. I can change both in your plan.`;
  }
  if (/^(?:so )?(?:are )?(?:crunches|sit-?ups|ab exercises|abs exercises)(?: are)? (?:useless|a waste|pointless|not needed)$|^(?:so )?should i (?:stop|skip) (?:doing )?(?:crunches|sit-?ups)$/.test(t)) {
    return 'Not useless, they just have another job. Crunches make your middle stronger, but they do not take the fat off on top of it.\n\nSo keep the ab exercise your plan has and do not add more for fat loss. A walk or your next strength session does more for that.\n\n*Source: Vispute, Journal of Strength and Conditioning Research, 2011.*';
  }
  if (/\bkettle\b/i.test(before.slice(0, 2).join(' ')) && /^can i (?:make|cook|boil|heat|warm)(?: up)? (?:dal|rice|milk|soup|maggi|noodles|eggs?|pasta|khichdi|vegetables|oats)(?: (?:in (?:it|the kettle|a kettle|my kettle)|too|also))?$/.test(t)) {
    return `Not in a plain electric kettle. It is made for water only: food burns onto the heating plate, foams over, and is hard to clean out.

- **What works:** boil water in it and pour that over dry oats, poha or soya chunks in a bowl with a lid.
- **For dal or rice** you need a multi-purpose cooking kettle or a small rice cooker. Its manual gives the water and time.

If you have one of those, tell me, and I will count it in when I plan your meals.`;
  }
  if (p.days && /^(?:and )?how (?:many|often)(?: days| times)?(?: (?:a|per|in a|every|each) week)?(?: (?:should|do|must) i (?:train|exercise|work ?out|lift|go))?(?: (?:a|per|in a|every|each) week)?$/.test(t) && /\b(?:train\w*|strength|gym|weights?|exercis\w*|work-?outs?|lift\w*)\b/i.test(`${message} ${before[0] ?? ''}`)) {
    return `Your plan has ${p.days} training ${p.days === 1 ? 'day' : 'days'} a week. It comes from the days and the time you gave me, so start with that.

For health, the World Health Organization advises adults to train their muscles on at least 2 days a week, with 150 minutes of brisk walking or similar spread over the week. If your number does not fit your life, tell me how many days you can really do, and I will change the plan.

*Source: World Health Organization, physical activity guidelines, 2020.*`;
  }
  if (/^i (?:only |just |mostly )?feel (?:it|this|that) (?:only |just |mostly |more )?in my (?:lower )?back(?:,? (?:and )?not (?:in )?(?:my |the )?(?:hamstrings?|glutes?|legs?|lats?))?$/.test(t) && /\b(?:dead ?lifts?|rdls?|squats?|rows?|good mornings?|hinge)\b/i.test(before[0] ?? '')) {
    return `Then your back is doing work that your hips and legs should do. Take clearly less weight for two or three sessions and fix the movement first.

- **Hips first:** push them straight back. If you bend forward instead, the load goes to your back.
- **Weight close:** let it slide down along your legs. The further away it is, the more your back has to hold.
- **Stop earlier:** go down only as far as your back stays straight.
- **Film one set** from the side and compare it with the movement in the app.

Tired back muscles can feel warm or worked. A sharp pain, or one that is still there the next day or runs into your leg, is something else: leave the exercise out and see a doctor.`;
  }
  if (/^(?:my )?(?:body ?)?weight (?:is |has |does |just )*(?:not|n't|isn't|hasn't|doesn't|won't|kam nahi|stuck|stopped)\b[a-z ]*(?:(?:going|go|moving|moved|change|changing|budge|budging|dropping|coming) ?(?:down)?|ho raha|for \d weeks?|stuck)?(?: (?:hai|for (?:\d|two|three|four) weeks))?[.,?! ]*(?:kya karu|kya karun|kya karna chahiye|what (?:should|can|do) i do|what now|why|help)?$|^i(?:'m| am) not losing (?:any )?weight[.,?! ]*(?:what (?:should|can|do) i do|why|help)?$/.test(t) && p.pace?.direction !== 'gain') {
    return `First check if it is a real standstill. Water, salt and a late meal hide fat loss for days, so compare your 7-day average with the one from two or three weeks ago, not single mornings.

**If the average has not moved for two weeks or more, change one thing:**
1. **Count what slips through:** log everything for 7 days, also oil, chai with sugar, snacks and weekends. One teaspoon of oil is already 44 kcal.
2. **If the log is right,** walk a little more every day, for example 10 minutes after two of your meals.
3. **Only then eat a little less.** Ask me for a new calorie target, and I check that it is not too low for you.

Give each change two weeks. Keep your protein and your strength sessions as they are, so that what you lose is fat. If you gain or lose weight fast without a reason, see a doctor.

*Source: Levlofit Handbook, monthly reviews; International Society of Sports Nutrition, diets and body composition, 2017.*`;
  }
  if (/^how fast (?:should|do|must|can) i (?:go|run|jog|walk|cycle)(?: then| today)?$/.test(t)) {
    return `Slow enough to talk. On an easy run or walk you can speak in whole sentences, but you could not sing. If you have to gasp between words, slow down or walk for a minute.

That is no lazy pace: it is what counts as moderate activity, and you can add a few minutes each week. You need no number on a watch for it.

*Source: NHS, physical activity guidelines.*`;
  }
  if (p.review && /^how (?:am i doing|is my progress|did i do|have i done|have i been doing)(?: (?:this|the last|last|in the last|over the last) (?:month|4 weeks|four weeks|few weeks))?(?: so far)?$|^(?:show me )?my (?:monthly )?progress(?: this month)?$/.test(t)) return p.review(false);
  if (p.review && /^what (?:should|can|do) i (?:improve|fix|work on|change)(?: first| next| now)*$/.test(t)) return p.review(true);
  const doctorLeads = p.conditions.some((c) => DOCTOR_LEADS.test(c));
  // Signs, heart or kidney disease and pregnancy come first (Riebe 2015); a question that names diabetes gets the answer written for it (common-answers.ts, Kanaley 2022).
  if (p.conditions.some((c) => /diabetes|hypertension|blood_pressure/.test(c)) && /^(?:i have (?:diabetes|high bp|bp|hypertension|sugar|high blood pressure)[.,!]? (?:so )?)?(?:what|which)(?: kind of| type of)? (?:exercises?|training|work-?outs?|activity) (?:is|are|should i do|can i do)(?: (?:good|best|safe|right))?(?: for (?:me|it|that|diabetes|bp))?$/.test(t) && (doctorLeads || !/\bdiabetes\b/.test(t) || /\bactivity\b/.test(t))) {
    if (doctorLeads) return `Ask your doctor first which training is safe for you, and how hard it may be. I cannot set that for you.

- **Until then:** no hard sessions, and none at all if you have had chest pain, fainting or unusual breathlessness.
- **Stop and get help at once** with chest pain, trouble breathing or fainting.

*Source: Riebe, Medicine and Science in Sports and Exercise, 2015; American College of Obstetricians and Gynecologists, 2020.*`;
    return `Both kinds help: brisk walking and strength training. For people living with diabetes or high blood pressure the World Health Organization advises about the same as for everyone:

- **Walking, cycling or similar:** 150 to 300 minutes a week, for example 30 minutes on 5 days. You should still be able to talk.
- **Strength training:** at least 2 days a week for all big muscles. Your plan covers this.
- **Less sitting:** stand up and move a little whenever you can.

**Ask your doctor first** which intensity is right for you, and, if you take insulin or tablets that can cause low sugar, what to eat and check around training. Breathe out as you lift and do not hold your breath. Stop and get help if you feel chest pain, faintness or unusual breathlessness.

*Source: World Health Organization, physical activity guidelines, 2020.*`;
  }
  if (/^(?:what (?:would|should|can|do) i eat (?:in|during|within) (?:the|those|these|my) (?:8 hours?|eating (?:window|hours)|window)|what to eat in (?:the|those) (?:8 hours|window))$/.test(t) && !p.health) {
    return `The same food as on any other day, in fewer meals. Your calories and your protein target do not change because the window is short.

- **First meal:** a full plate with a protein food, not only fruit or tea.
- **In between:** a snack with protein, such as ${['curd', 'roasted chana', 'nuts'].filter((f) => !p.avoids(f)).slice(0, 2).join(' or ') || 'roasted chana'}.
- **Last meal:** another full plate, before your hours end.

Ask me for a full day of food, and put those meals inside your hours. If you cannot reach your protein in the time, make the window longer.`;
  }
  if (p.newChat && /^(?:hi+|hey+|hello+|namaste|good (?:morning|afternoon|evening))(?: (?:coach|there|bro|levlofit))*$/.test(raw)) {
    const hi = `Hi${p.firstName ? ` ${p.firstName}` : ''}!`;
    return p.logged ? `${hi} Today's session is in your log, well done. What can I help with: food, recovery or your next session?`
      : p.session ? `${hi} You have a session planned for today. Shall we go through it, or is it about food?` : `${hi} What can I help you with today: training, food or recovery?`;
  }
  const common = commonAnswer(message, p, before[0]);
  if (common) return common;
  const term = glossaryAnswer(message);
  if (term) return term;
  // The rest is general advice for healthy adults: with a health matter the AI answers, with the doctor line.
  const creatine = SUPPLEMENTS.find((s) => s.id === 'creatine');
  const asked = /^(?:(?:should|can|do) i (?:need to )?(?:take|use|start|try|need) creatine|is creatine (?:good|worth it|useful|necessary)(?: for me)?|(?:how much|when should i take|how (?:do|should) i (?:take|use)) creatine(?: (?:should|do) i take)?(?: (?:a|per) day| daily)?(?: and when)?|creatine dose)$/;
  // "I skipped creatine for 2 weeks": the AI had the stores back at the start after two weeks (live v105); it takes 4 to 6.
  // A reason for stopping that is not plainly harmless, a problem they had, or a doctor's word: the doctor first ("my creatinine was high").
  if (creatine && t.length < 160 && /\bcreatine\b/.test(t) && !/\b(?:hair|weight|bloat\w*|taste)\b/.test(t) && (
    /\b(?:doctor|doc|physician|nephrologist|urologist)\b[^.?!]*\b(?:told|said|says|asked|advised|stopped)\b[^.?!]*\b(?:stop\w*|not|avoid|off|no|creatine)\b/.test(t)
    || /\bi (?:got|had|have|get|noticed|felt|developed) (?:\w+ ){0,3}(?:side effects?|(?:kidney|urine) \w+|creatinine)\b/.test(t)
    || /\b(?:stopped|skipped|quit|paused|been off|was off)\b/.test(t) && (/\b(?:creatinine|kidneys?|urine|report|blood tests?)\b/.test(t)
      || /\b(?:because|due to|as my|since my|after (?:my|a|an|the)|cause|coz)\b/.test(t) && !/\b(?:travel\w*|trip|holidays?|vacation|exams?|forgot\w*|ran out|finished|money|cost|expensive|budget|busy|lazy|work|hostel|mov(?:ed|ing)|wedding|festival|out|away|time|late|break)\b/.test(t)))) {
    return `Please ask your doctor before you take creatine again, and tell them why you stopped and how much you took. Do not take it until then: you lose nothing by waiting, because creatine is optional.`;
  }
  if (creatine && t.length < 110 && /\bcreatine\b/.test(t) && /\b(?:skipped|missed|forgot|stopped|(?:not|n't) (?:taken|take|had)|been off|was off|ran out)\b/.test(t) && /\b(?:days?|weeks?|months?|yesterday|today|again|restart|resume|double|extra)\b/.test(t)
    && !/\b(?:why|happens?|effects?|pain|hair|kidneys?|cramps?|bloat\w*|weight|doctor|sick|ill|lose|lost|work-?outs?|training|session|gym|protein|whey)\b/.test(t)) {
    if (p.health) return `Ask your doctor before you start it again. With your health in mind I will not tell you to take a supplement on my own, and you lose nothing by waiting: creatine is optional.\n\n*Source: ${creatine.sources[0]}.*`;
    return `A gap does no harm. If you want to go on, just take your usual 3 to 5 g a day again. No double dose and no loading phase needed.

- **After a few days or two weeks,** part of what you built up is still there: it takes about 4 to 6 weeks without it until the stores in your muscles are back where they began.
- **After a longer break,** 3 g a day fills them again in about four weeks.
- **So you do not forget:** take it with the same meal every day. The time of day does not matter.

It stays optional. Training, food and sleep do most of the work.

*Source: ${creatine.sources[0]}.*`;
  }
  if (p.health && creatine && /^(?:should|can|do|is)\b/.test(t) && asked.test(t)) {
    return `Ask your doctor first. With your health in mind I will not tell you to start a supplement on my own, and you lose nothing by waiting: creatine is optional, and training, food and sleep do most of the work.

If your doctor agrees, the usual amount is 3 to 5 g of plain creatine monohydrate a day, at any time. Tell them about every medicine you take.

*Source: ${creatine.sources[0]}.*`;
  }
  const pace = paceAnswer(t, p.pace);
  if (pace) return p.health ? `${pace}\n\nWith your health in mind, ask your doctor whether this pace suits you.` : pace;
  if (p.health) return null;
  // The two numbers of the plan, asked for as such: no AI needed to read them out. Never with a health matter: that is for their doctor.
  if (p.kcal && /^(?:so )?(?:how many|how much) (?:calories|kcal|calorie) (?:should|do|must|can|shall) i (?:eat|need|have|take|get)(?: to (?:eat|have|lose weight|lose fat|gain weight|gain muscle|build muscle))?(?: (?:a|per|every|each|in a) day| daily| today)?$|^(?:what(?: is|'s) )?my (?:daily )?(?:calorie|kcal|energy) (?:target|goal|limit)$/.test(t)) return `Your plan is ${p.kcal.toLocaleString('en-US')} kcal a day${p.proteinG ? `, with ${p.proteinG} g of protein` : ''}. The meals in your Food tab add up to about that, so you do not have to count.

It is an estimate from your age, height, weight, training and goal. Weigh in a few times a week: the trend shows whether it fits you, and I adjust the plan from it.`;
  if (creatine && !p.supplements.some((s) => /creatine/i.test(s)) && (asked.test(t) || /^how much(?: and when)?(?: should i take(?: it)?)?(?: and when)?$/.test(t) && asked.test(bare(before[0] ?? '')))) {
    return `${asked.test(t) ? `${/^(?:should|can|do|is)/.test(t) ? 'You can, but you do not have to: training, food and sleep come first. ' : ''}Creatine monohydrate is the best-studied supplement for strength and power. It gives you more reps in hard sets and, over weeks, more strength and muscle when you train.` : 'If you decide to take it, a small amount every day is all it needs:'}

- **How much:** 3 to 5 g a day. A loading phase is optional.
- **When:** every day, training or not, at any time. With a meal is easy to remember.
- **What to expect:** 1 to 2 kg of extra water weight in the first weeks is normal.
- **What to buy:** plain creatine monohydrate from a tested brand.

${SUPPLEMENT_SAFETY_LINE}

*Source: ${creatine.sources[0]}.*`;
  }
  // "n wat to eat aftr", right after today's session.
  const plain = bare(spelled(message)).replace(/^n /, ''), last = before[0] ?? '';
  const lead = plain.replace(/^(?:the |my |our |today's )*(?:mess|hostel|canteen)(?: (?:lunch|dinner|breakfast|food))? (?:was|is|had) (?:only |just )?[a-z, ]{3,40}\. /, ''), which = /^which (?:one|of (?:these|them|those))(?: is (?:best|good|better))?(?: (?:to eat|to have))? (before|after) (?:the |my )?(?:gym|work-?outs?|training|session)$/.exec(plain)?.[1] as 'before' | 'after' | undefined;
  const around = which ?? aroundTraining(lead) ?? (/^after(?: (?:it|that|the gym|my workout|training))?$/.test(plain) && aroundTraining(bare(last)) === 'before' || /^what (?:to|should i|can i|do i) eat after(?: (?:it|that))?$/.test(plain) && (isOwnSession(spelled(last)) || aroundTraining(bare(last)) === 'before') ? 'after' : null);
  if (around) {
    const first = around === 'before';
    const fits = (first ? BEFORE : p.noStove ? AFTER_NO_STOVE : AFTER).filter((x) => x.split(' + ').every((f) => !p.avoids(f))).slice(0, 3);
    if (fits.length < 2) return null;
    const table = `| Option | Foods |\n|---|---|\n${fits.map((x, i) => `| Option ${i + 1} | ${x} |`).join('\n')}`;
    // At 6 in the morning nobody has eaten a meal a few hours before.
    const early = /\b(?:morning|early|subah|[4-7](?:[:.]\d\d)? ?a\.?m)\b/i.test(message);
    return first ? `${early ? 'That early there is no time for a full meal, so have a light snack, or train first and have breakfast after.' : 'Go for what sits well with you: a normal meal with protein and carbohydrate a few hours before, or a light snack closer to it.'}

**Snacks for closer to the session:**
${table}

No exact timing is proven, so try it and see. A large, fatty or very high-fibre meal right before training can feel uncomfortable. If you train better on an empty stomach, eat afterwards; if you feel weak or light-headed, have something small first.`
      : `Have a meal with protein and carbohydrate within the next few hours. There is no rush, and you need no shake before you leave the gym. If your next planned meal is close, that is your after-training meal.

**Or one of these:**
${table}

What you ate before training counts as well.`;
  }
  if (p.waterMl && /^how much water (?:should|do|must) i (?:drink|need|have)(?: to drink)?(?: (?:a|per|every|each) day| daily| today| in a day| (?:on|for|during) (?:my |a |the )?(?:running|training|gym|work-?out|hot|rest)(?: days?| sessions?)?| when i (?:train|run|work out|exercise)| (?:after|before|during|while) (?:my |the |a )?(?:exercis\w*|training|gym|work-?outs?|running|a run|sessions?))?$|^(?:when|can|should) (?:should |do |must )?i drink water (?:after|before|during|while|in|at) (?:my |the |a )?(?:exercis\w*|training|gym|work-?outs?|running|a run|sessions?)$|^(?:what is|what's) my water (?:target|goal)$/.test(t)) {
    return `${/\b(?:after|before|during|while) (?:my |the |a )?(?:exercis|training|gym|work|run|session)/.test(t) ? 'Before, during and after: drink whenever you are thirsty, in small sips while you train. You do not have to wait after a session. ' : ''}Your water goal in the app is ${p.waterMl.toLocaleString('en-US')} ml a day. Treat it as a reminder, not a rule: no single number fits everyone.

- Drink across the day. ${p.avoids('milk') || p.avoids('curd') ? 'Tea, coffee and dal' : 'Tea, coffee, milk, dal and curd'} count too.
- Drink more in the heat and around longer or harder sessions.
- Pale yellow urine suggests you are drinking enough; if it stays dark, drink more.
- More is not always safer, so do not force it.`;
  }
  return null;
}

/** "How do my goals fit together?": the plan's own finding, never general advice to pick one goal. Null without shared goals. */
export function goalsAnswer(message: string, review: unknown): string | null {
  if (message.length > 120 || !/\bgoals\b/i.test(message) || !/\b(?:together|same (?:session|workout|day|time)s?|separate (?:day|session)s?|day for each|at once)\b/i.test(message)) return null;
  const f = (Array.isArray(review) ? review : []).find((x) => x?.id === 'goals_together') as { title?: string; why?: string; source?: string } | undefined;
  return f?.title && f.why ? `**${f.title}.** ${f.why}\n\n*Source: ${f.source}.*` : null;
}
