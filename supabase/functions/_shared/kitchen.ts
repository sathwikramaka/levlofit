// What a person can cook with, for people without a stove or induction (hostel and PG rooms: a kettle, a blender, nothing).
// The same rules as the meal planner in the app (app/lib/diet_plan.dart, equipmentOf and _makeWith); a test compares the
// two. Someone who can cook on a stove or induction has no Kitchen here, and nothing changes for them.
export type Kitchen = { have: Set<string>; mess: string[]; assumed: boolean }; // assumed: the saved stove is only the app's preset

const TOOLS: [string, RegExp][] = [
  ['multi_kettle', /\b(?:multi[\s-]?(?:purpose|cook\w*|use)?[\s-]*(?:electric )?(?:kettles?|cookers?)|rice cookers?|electric cookers?|egg boilers?)\b/gi],
  ['kettle', /\bkettles?\b/gi], ['microwave', /\bmicrowaves?(?: oven)?\b/gi], ['blender', /\b(?:blenders?|mixers?|mixie|grinders?)\b/gi],
  ['induction', /\b(?:inductions?|hot ?plates?|electric stoves?)\b/gi], ['pressure_cooker', /\bpressure cookers?\b/gi],
  ['stove', /\b(?:(?:gas )?stoves?|burners?|chul+ha|lpg|gas connection)\b/gi], ['fridge', /\b(?:fridges?|refrigerators?)\b/gi],
];
/** Tools named in [s]; each word counts once, so a "multi-purpose kettle" is no plain kettle. */
function toolsIn(s: string): string[] {
  return TOOLS.flatMap(([k, re]) => { const next = s.replace(re, ' '), hit = next !== s; s = next; return hit ? [k] : []; });
}
const HEAT = ['stove', 'induction', 'pressure_cooker'];
const HOSTEL = /\b(?:hostel\w*|pg|paying guest|dorm\w*)\b/i;
const SHARED = /\b(?:hostel|pg|dorm|shared|common|community)(?:'s)? kitchen\b/i; // a kitchen they can use has a stove
const NOT_THERE = /\b(?:no|without|(?:do|does)(?: not|n'?t) (?:have|own|get)|have(?: not|n'?t)(?: got)?|(?:can(?:not| not|'?t)) use|not allowed to use)\b[^,.;?!]*|[^,.;?!]*\b(?:(?:is|are)(?: not|n'?t) allowed|banned|nahi(?:n)?(?: hai| he)?)\b/gi;
const NO_COOKING = /\b(?:no (?:kitchen|cooking)|(?:can(?:not| not|'?t)) cook (?:in|at|here)|nothing to cook (?:with|on)|cooking (?:is not|isn'?t) allowed)\b/i;

/** [said]: their confirmed facts and own messages, oldest first. Null when they can cook on a stove or induction. */
export function kitchenOf(d: Record<string, unknown> | null, said: string[]): Kitchen | null {
  const list = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);
  const saved = list(d?.kitchen_equipment), mess = [...list(d?.mess_meals)];
  const have = new Set(saved.length ? saved.filter((x) => x !== 'none') : d?.kitchen === 'no_stove' ? [] : d?.kitchen === 'stove_only' ? ['stove'] : ['stove', 'pressure_cooker']);
  const drop = () => HEAT.forEach((k) => have.delete(k));
  // Onboarding had the stove and the pressure cooker selected before anyone touched it. In a hostel, or eating from a mess,
  // that is no answer (owner decision 2026-12-23: no stove unless they say they have one).
  const preset = have.has('stove') && have.has('pressure_cooker') && !have.has('induction');
  let assumed = false, told = false;
  if (preset && (mess.length || said.some((x) => HOSTEL.test(x)) && !said.some((x) => SHARED.test(x)))) (drop(), assumed = true);
  toolsIn(typeof d?.kitchen_other === 'string' ? d.kitchen_other : '').forEach((k) => have.add(k));
  for (const s of said.flatMap((x) => x.replace(/’/g, "'").split(/[.?!\n;]+|\bbut\b/i))) {
    const gone = (s.match(NOT_THERE) ?? []).flatMap(toolsIn), named = toolsIn(s.replace(NOT_THERE, ' '));
    if (NO_COOKING.test(s) || gone.some((k) => k === 'stove')) (drop(), told = true);
    gone.forEach((k) => have.delete(k));
    // "Lunch and dinner come from the mess".
    if (/\b(?:mess|canteen|tiffin|dabba)\b/i.test(s) && !/\b(?:no|not|skip\w*|closed|without)\b|n't\b/i.test(s)) for (const m of ['breakfast', 'lunch', 'snack', 'dinner']) if (!mess.includes(m) && new RegExp(`\\b${m}s?\\b`, 'i').test(s)) mess.push(m);
    // "Mess food only": every meal, unless they are getting away from it.
    if (!mess.length && /\b(?:mess|canteen|tiffin|dabba)\b/i.test(s) && !named.length && !/\b(?:no|not|bad|avoid|hate|stop\w*|quit|left|instead|oily|skip\w*|closed|without)\b|n't\b/i.test(s)) mess.push('breakfast', 'lunch', 'snack', 'dinner');
    const owns = /\b(?:have|has|got|bought|own|owns|hai|there(?:'s| is)|(?:i|we) can cook (?:on|with))\b/i.test(s) && !/\b(?:if|should|can|could|do|must) (?:i|we)\b/i.test(s);
    if (named.length && (owns || /\bwith\b/i.test(s)) && (/\b(?:only|sirf|bas)\b/i.test(s) && !/\bnot only\b/i.test(s) || /\bjust (?:have )?(?:an?|the|my)\b/i.test(s))) (have.clear(), told = true);
    // A stove counts only when they say they have one; "in the kettle" is enough for a kettle.
    for (const t of named) if (owns || !HEAT.includes(t)) have.add(t);
  }
  return have.has('stove') || have.has('induction') ? null : { have, mess, assumed: assumed && !told };
}

const WAYS: [RegExp, string[]][] = [ // any one of the tools is enough; [] needs none
  [/^(?:milk|unsweetened soya milk|curd|hung curd|paneer|firm tofu|peanut butter|slices? of (?:whole wheat )?bread|roasted chana|peanuts|almonds|cashews|walnuts|pistachios|sunflower|sesame|dry oats|muesli|corn flakes|carrot|cucumber|tomato|banana|apple|orange|guava|papaya|mango|ripe jackfruit|dates)/, []],
  [/^(?:dry soya chunks|dry poha)/, ['kettle', 'multi_kettle', 'microwave']],
  [/^(?:cooked (?:brown )?rice|raw rice|cooked quinoa)/, ['multi_kettle', 'microwave']],
  [/^(?:(?:cooked|dry) (?:moong|masoor) dal|boiled egg)/, ['multi_kettle']],
  [/^moong sprouts/, ['multi_kettle', 'microwave']], // the coach's are steamed
  [/^(?:boiled potato|sweet potato|green peas|mushrooms|spinach|cabbage|cauliflower|okra)/, ['microwave']],
];
/** Whether a food of the coach's list can be made with [have], without a stove or induction. */
export function makeable(name: string, have: Set<string>): boolean {
  const way = WAYS.find(([re]) => re.test(name))?.[1];
  return !!way && (!way.length || way.some((k) => have.has(k)));
}

/** Ways of cooking that need a pan, a flame or an oven. */
export const ON_HEAT = /\b(?:stoves?|tawa|kadhai|woks?|(?:frying |sauce|non-stick |hot )?pans?|ovens?|air[- ]?fr\w*|pressure[- ]?cook\w*|(?:stir|deep|pan|shallow)?[- ]?(?:fry|fries|fried|frying)|saut[eé]\w*|grill\w*|bak(?:e|ed|ing)|roast(?:ing| (?:it|the|them|for|until|with))|simmer\w*|temper(?:ing|ed)|tadka|toast(?:ed|ing)?|bhurji|omelett?es?|scrambled?|tikka|(?:low|medium|high) (?:heat|flame))\b/i;
const DISH_OK = /\b(?:salad|lemon|lime|onion|chutney|pickle|salt|masala|spices?|jeera|cumin|pepper|mint|coriander|water|tea|chai|coffee|lassi|chaas|buttermilk|chia|flax\w*|sattu|makhana|murmura|puffed rice|bhel|bread|peanut butter|honey|jaggery|fruits?|berries|grapes|watermelon|melon|pear|pomegranate|kiwi|pineapple|raisins|tofu|nuts|seeds|coconut|(?:almond|soya?|oat) milk|powder|whey|raita|cinnamon|cocoa)\b/i;
/** Whether something the food data does not know ("mixed salad", "vegetable curry") needs no stove. */
export function dishFits(dish: string, have: Set<string>): boolean {
  if (ON_HEAT.test(dish)) return false;
  if (/\b(?:smoothies?|milkshakes?|shakes?)\b/i.test(dish)) return have.has('blender') || /protein/i.test(dish);
  return DISH_OK.test(dish) || have.has('microwave') && /\b(?:vegetables?|veggies|beans|broccoli)\b/i.test(dish);
}

const NAMES: Record<string, string> = { kettle: 'electric kettle', multi_kettle: 'multi-purpose kettle', blender: 'blender', microwave: 'microwave', fridge: 'refrigerator' };
const kit = (k: Kitchen) => { const x = [...k.have].filter((t) => NAMES[t] && t !== 'fridge').map((t) => NAMES[t]); return x.length > 1 ? `${x.slice(0, -1).join(', ')} and ${x[x.length - 1]}` : x[0] ?? ''; };
const homeFoods = (h: Set<string>) => ['oats (stirred into boiling water, or soaked overnight)', 'milk', 'curd', 'plain paneer', 'roasted chana', 'peanuts and nuts', 'muesli', 'fruit', 'cucumber, tomato and carrot salad',
  ...(h.has('kettle') || h.has('multi_kettle') || h.has('microwave') ? ['soya chunks and poha soaked in boiling water'] : []), ...(h.has('multi_kettle') ? ['boiled eggs, rice, moong or masoor dal in the multi-purpose kettle'] : []),
  ...(h.has('microwave') ? ['rice and vegetables in the microwave'] : []), ...(h.has('blender') ? ['smoothies'] : [])];

/** The rule sent with a food question. */
export const kitchenRule = (k: Kitchen) => `KITCHEN (this goes before every other food idea): they have ${kit(k) ? `only: ${kit(k)}` : 'no cooking equipment'}. No stove, pan, oven or pressure cooker. What they can make: ${homeFoods(k.have).join('; ')} (keep to their diet, allergies and dislikes). Suggest nothing else for a meal they make, and no frying, roasting, grilling, simmering or tempering: no roti, no curry${k.have.has('multi_kettle') ? '' : ', no dal, no boiled eggs'}, no chicken. If they ask to cook something that needs a stove, say it does and give the closest food they can make.${k.mess.length ? ` Their ${k.mess.join(', ')} ${k.mess.length > 1 ? 'come' : 'comes'} from the mess: there, name what to pick from a normal mess meal (dal, rice, roti, sabzi, curd).` : ''}`;

/** How to make the foods of a table, in fixed words (the app's prepNote). [names]: foods made at home. [before]: the last answer, whose tips are not said again. */
export function howTo(names: string[], k: Kitchen, dairy = true, before = '', oneMeal = false): string {
  const has = (re: RegExp) => names.some((n) => re.test(n)), hot = k.have.has('kettle') || k.have.has('multi_kettle');
  const fresh = [[/^milk/, 'milk'], [/^(?:hung )?curd/, 'curd'], [/^firm tofu/, 'tofu'], [/^paneer/, 'paneer']].filter(([re]) => has(re as RegExp)).map(([, n]) => n as string);
  const tips = [
    has(/^dry oats/) && (hot || k.have.has('microwave') ? `Oats: stir into just-boiled water${dairy && (k.have.has('multi_kettle') || k.have.has('microwave')) ? ' or hot milk' : ''} and cover for 3 to 4 minutes.` : `Oats: soak overnight in ${dairy ? 'milk, curd or ' : ''}water in a covered bowl and eat them cold.`),
    has(/^dry soya chunks/) && 'Soya chunks: soak in boiling water for 10 minutes, squeeze the water out, then add salt, lemon and masala.',
    has(/^dry poha/) && (hot ? 'Poha: cover with just-boiled water for 3 to 4 minutes, drain, then add lemon, salt and onion.' : 'Poha: rinse, add a little water and microwave covered for about 2 minutes.'),
    has(/^(?:cooked (?:brown )?rice|cooked (?:moong|masoor) dal|boiled egg)/) && k.have.has('multi_kettle') && 'Rice, dal and eggs: cook them in the multi-purpose kettle; its manual gives the water and time.',
    has(/^(?:cooked (?:brown )?rice|boiled potato|sweet potato|green peas|mushrooms|spinach|cabbage|cauliflower|okra)/) && k.have.has('microwave') && !k.have.has('multi_kettle') && 'Rice and vegetables: microwave covered with a little water, and stir halfway.',
    has(/^milk/) && has(/^(?:banana|apple|mango|papaya)/) && k.have.has('blender') && 'Blend the milk and fruit into a smoothie.',
    has(/^(?:milk|curd|hung curd|paneer|firm tofu)/) && !k.have.has('fridge') && `Without a fridge, buy ${fresh.length > 1 ? `${fresh.slice(0, -1).join(', ')} and ${fresh.at(-1)}` : fresh[0]} on the day you eat ${fresh.length > 1 ? 'them' : 'it'}.`,
  ].filter((x) => x && !before.includes(x));
  // One meal gets a last step, so the AI's own steps, with food the table never counted, are not needed (live v90, 2026-12-24).
  if (oneMeal && names.length > 1 && !tips.some((t) => /^(?:Blend|Rice)/.test(String(t)))) tips.push('Then put everything together in a bowl and mix.');
  return tips.length ? `**How to make it:** ${tips.join(' ')}` : '';
}
export const ASSUMED = 'I planned this without a stove, because hostel and PG rooms rarely have one. If you do have one, tell me.';

/** Eating out or from the mess: what a kitchen there cooks is fine. */
const EATS_OUT = /\b(?:mess|canteen|tiffin|dabba|restaurants?|hotels?|dhaba|cafe|order(?:ing|ed)?|swiggy|zomato|deliver\w*|eat(?:ing)? out|outside|weddings?|part(?:y|ies)|street food|(?:go\w*|visit\w*|back) home|home[- ]cooked|(?:ready|pre)[- ]?(?:made|cooked)|buy|bought)\b/i;
/** Asked about food they do not make: "what should I pick in the mess?", not "mess lunch, dinner with my kettle". */
export const eatsOut = (message: string) => EATS_OUT.test(message) && !toolsIn(message).length && !/\b(?:make|cook|room|recipe|plan (?:my|a|the)|full day|whole day)\b/i.test(message);
const NOT_THIS = /\b(?:no|not|never|without|skip|avoid|instead of|rather than|needs|need(?! to\b)|requires?|unless|if you (?:get|have|buy))\b|n['’]t\b/i;
const COOKED = /\b(?:rotis?|chapat\w+|parathas?|phulkas?|idlis?|dosas?|upma|khichdi|chillas?|cheelas?|rajma|chole|chicken|fish|mutton|curr(?:y(?! leaves| powder)|ies)|sabzi|pulao|biryani|kheer|halwa|pasta|noodles|daliya|dalia|besan|(?:toor|chana|urad|cooked) dal)\b/i;
/** The words of an answer without steps and foods that need a stove. What they ate, the mess, and "no stove needed" stay. */
/** "Soak the soya chunks and poha overnight" (live v91): minutes in hot water do it. Oats, dal, chana and rajma keep their night. */
export const withSoakTimes = (reply: string) => (!/\bovernight\b/i.test(reply) ? reply : reply.split('\n').map((l) => (/^\s*\|/.test(l) ? l : l.split(/(?<=[.!?][*_)]*)\s+(?![a-z])/).map((s) => {
  const soya = /\bsoya?\b(?! milk)/i.test(s), poha = /\bpoha\b/i.test(s);
  if (!soya && !poha || !/\bovernight\b/i.test(s) || !/\bsoak\w*/i.test(s) || /\b(?:oats?|dals?|chana|chickpeas?|rajma|beans?|lentils?|moong|almonds?|no need|not|never)\b|n['’]t\b/i.test(s)) return s;
  const mark = /^(?:\s*(?:[-*•]|\d+[.)])\s+)?(?:\*\*[^*]+\*\*:?\s*(?:[–—:-]\s*)?)?/.exec(s)![0].replace(/\*\*[^*]*\bovernight\b[^*]*\*\*:?\s*(?:[–—:-]\s*)?/i, '');
  return `${mark}${[soya && 'Soya chunks need only 10 minutes in boiling water', poha && `${soya ? 'poha' : 'Poha needs'} 3 to 4 minutes${soya ? '' : ' in just-boiled water'}`].filter(Boolean).join(' and ')}, so nothing has to soak overnight.`;
}).join(' '))).join('\n'));

export function withinKitchen(reply: string, k: Kitchen, message: string): string {
  // Soya chunks only soften in hot water.
  reply = reply.replace(/\b(soya? chunks?\b[^.|\n]{0,40}\bin )(?:cold|room-temperature|plain) water\b/gi, '$1hot water');
  if (eatsOut(message)) return reply;
  // The code wrote how to make it: the AI's own steps ("150 g of rice" raw beside 150 g cooked) are a second answer.
  if (/^\*\*How to make it:\*\* \S/m.test(reply)) reply = reply.replace(/^\W*(?:how to (?:make|prepare|cook|assemble|put)\b[^\n:|(]{0,40}|method|preparation|assembly|steps|instructions)(?:\s*\([^)\n]*\))?\W*\n(?:\s*(?:[-*•]|\d+[.)])\s.*(?:\n|$)|\s*\n(?=\s*(?:[-*•]|\d+[.)])\s))+/gim, '');
  // Soya chunks need the app's 10 minutes, whatever the AI says (live v90, 2026-12-24: 5).
  reply = reply.split('\n').map((l, i, all) => (/^\s*\|/.test(l) || !/\b(?:soak\w*|sit|stand|rest|cover\w*|rehydrat\w*)\b/i.test(l) || !/\bsoya?\b/i.test(l) && !/\bsoya?\b/i.test(all[i - 1] ?? '') && !/\bsoya?\b/i.test(all[i - 2] ?? '') || /\b(?:poha|oats)\b/i.test(l) ? l : l.replace(/\b[1-9](?:\s*(?:[-\u2010-\u2014]|to)\s*\d{1,2})?(\s*)min(?:utes?)?\b/gi, '10$1minutes'))).join('\n');
  const h = k.have, mess = k.mess.length ? new RegExp(`\\b(?:${k.mess.join('|')})\\b`, 'i') : null;
  // A plain kettle is for water only: "just warm the dal in the kettle" (test bank 2026-12-23).
  const inKettle = (s: string) => !h.has('multi_kettle') && /\b(?:warm|heat|reheat|cook|boil|simmer|make)\b(?! (?:\w+ ){0,3}water\b)[^.]*\b(?:in|inside) (?:the|your|a|an) (?:electric )?kettle\b/i.test(s) && !/\b(?:not|never|no|cannot)\b|n['’]t\b/i.test(s);
  // Boiling water softens soya chunks and poha; it does not cook dried pulses, and half-cooked beans make people ill (test bank 2026-12-24).
  const soaked = (s: string) => /\b(?:chickpeas?|rajma|(?:kidney |black |dried )?beans?|lentils?|(?<!roasted )chana)\b/i.test(s) && /\b(?:soak\w*|steep\w*|cover\w*|pour\w*)\b[^.]*\b(?:boil(?:ing|ed)|hot) water\b/i.test(s) && !/\b(?:not|never|cannot|canned|tinned)\b|n['’]t\b/i.test(s);
  // Canned pulses are cooked already, but "heat for a minute" is no step for a kettle: the code says how (live v90, 2026-12-24).
  const CAN = /\b(?:canned|tinned|cans? of|tins? of|ready-to-eat)\b/i, PULSE = /\b(?:dals?|lentils?|beans?|chickpeas?|rajma|chole|chana)\b/i, own = h.has('multi_kettle') || h.has('microwave');
  const canned = !own && reply.split('\n').some((l) => !/^\s*\|/.test(l) && CAN.test(l) && PULSE.test(l) && !/\b(?:avoid|not|never|no)\b|n['’]t\b/i.test(l));
  const wrong = (s: string) => canned && /\b(?:heat|warm|reheat|simmer|boil)\w*\b[^.]*\b(?:a|one|two|few|\d+)(?:[-\u2013]\d+)? ?min/i.test(s) && !/\b(?:oats|soya?|poha)\b/i.test(s) || !(canned && CAN.test(s) && PULSE.test(s)) && soaked(s) || inKettle(s) || ((ON_HEAT.test(s) || COOKED.test(s) || !h.has('multi_kettle') && /\b(?:dals?|lentils?|(?:boiled |hard-boiled |\d )eggs?)\b/i.test(s) || !h.has('multi_kettle') && !h.has('microwave') && /\b(?:rice(?! (?:flakes|cakes?))|quinoa|potato(?:es)?)\b/i.test(s) && !/\b(?:puffed|flattened) rice\b/i.test(s) || !h.has('blender') && /\b(?:blend(?:er|ed|ing)?|smoothies?)\b/i.test(s) || !h.has('microwave') && /\bmicrowav\w*/i.test(s))
    || /\bin a (?:pot|pan|saucepan)\b/i.test(s) || /\bavoid suggesting\b/i.test(s)) // its own instructions, read out
    && !(NOT_THIS.test(s) && !/\bavoid suggesting\b/i.test(s)) && !EATS_OUT.test(!h.has('microwave') && /microwav/i.test(s) ? s.replace(/\b(?:ready|pre)[- ]?(?:made|cooked)\b/gi, '') : s) && !mess?.test(s) && !/\byou (?:had|ate|logged|have logged)\b/i.test(s);
  if (!h.has('multi_kettle') && !h.has('microwave')) reply = reply.replace(/\bhot milk\b/gi, 'milk');
  if (!h.has('multi_kettle')) reply = reply.split('\n').map((line) => (/^\s*\|.*\bmilk\b/i.test(line) ? line.replace(/\| *(?:boil|heat|warm)\w*(?: it| the milk| milk)? in (?:the |a |your )?(?:electric )?kettle\b[^|]*/i, '| Cold, or warmed outside the kettle: it is for water only ') : line)).join('\n');
  let cut = false;
  const lines = reply.split('\n').flatMap((line) => {
    if (/^\s*\|/.test(line)) return [line];
    const mark = /^\s*(?:(?:[-*•>]|\d+[.)]|#+)\s+)?/.exec(line)![0], all = line.slice(mark.length).split(/(?<=[.!?][*_)]*)\s+(?![a-z])/), kept = all.filter((s) => !wrong(s)), left = kept.join(' ');
    if (kept.length === all.length) return [line];
    cut = true;
    return /[a-z]{3}/i.test(left.replace(/\*\*[^*]*:?\*\*:?/g, '')) ? [mark + left] : [];
  });
  const cans = (t: string) => (!t.split('\n').some((l) => !/^\s*\|/.test(l) && CAN.test(l) && PULSE.test(l)) || !canned ? '' : `\n\n**Canned lentils or beans:** they are cooked already. Empty the can into a sieve or bowl, never heat it closed, and rinse with drinking water. ${h.has('kettle') ? 'Pour just-boiled water from the kettle over them, wait 2 to 3 minutes and drain. ' : ''}Add salt, lemon and masala, and eat them the same day.`);
  if (!cut) return reply + cans(reply);
  // A heading whose lines went goes too, and steps are numbered again.
  const title = (x: string) => /^\s*(?:#+\s|\*\*[^*]+\*\*:?\s*$)|:[*_\s]*$/.test(x) && !/^\s*\|/.test(x);
  const kept = lines.filter((x, n) => { const next = lines.slice(n + 1).find((y) => y.trim()); return !title(x) || next !== undefined && !title(next); });
  let step = 0;
  const text = kept.map((x) => (/^\d+[.)]\s/.test(x) ? x.replace(/^\d+/, String(++step)) : (/^\s*$|^\s+/.test(x) || (step = 0), x))).join('\n').replace(/\n{3,}/g, '\n\n').trim();
  return (text.match(/[a-z]{2,}/gi) ?? []).length > 5 ? text + cans(text) : `That needs a stove. ${kit(k) ? `With your ${kit(k)}` : 'Without cooking'} you can have ${homeFoods(h).slice(0, 5).join(', ')}. Tell me which meal you want, and I will write it with amounts.`;
}
