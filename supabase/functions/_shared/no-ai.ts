// Questions the coach answers without the AI (owner decision 2026-12-24): the free AI limit is shared by everyone, and
// for these the app's own data already holds the whole answer. Nothing is guessed: the WHOLE message has to be one known
// question. One word more ("... and why?", "... for weight loss") and it goes to the AI as before.
// Nobody's AI answer is ever kept for someone else: the saved answers below are written by hand from checked sources.
import { commonAnswer } from './common-answers.ts';
import { SUPPLEMENTS } from './coach-context.ts';
import { onlyFoods, readPlate } from './food-facts.ts';
import { SUPPLEMENT_SAFETY_LINE } from './red-flags.ts';
import { isOwnSession, spelled } from './session-table.ts';

/** `about`: the question in full words, for a follow-up like "and paneer?". `wants`: what a complete answer has. */
export type Simple = { kind: 'session' | 'figures' | 'sum' | 'why' | 'which' | 'meal' | 'gap'; about: string; wants: RegExp; slot?: string };

/** The question without a greeting before it or a thank you after it. */
export const bare = (message: string) => message.toLowerCase().replace(/[’‘]/g, "'").replace(/\s+/g, ' ').trim()
  .replace(/^(?:(?:hi|hey|hello|namaste|ok|okay|so|and|also|now|then|well|coach|bro|please|pls|plz|actually)[\s,!.]+)+/, '')
  .replace(/^(?:can|could|will|would) you (?:please )?(?=(?:tell|show|give) me\b)/, '').replace(/^(?:tell|give) me (?:please )?/, '')
  .replace(/(?:[\s,.!?]+(?:please|pls|plz|thanks|thank you|bro|coach|yaar))*[\s?.!]*$/, '');

const N = '(?:protein|proteins|calories|calorie|kcal)';
const NUTRIENTS = `${N}(?:(?:,| and| &) ${N})?`;
// "how much protein is there in", "calories in", "what is the protein content of"
const FIGURES = new RegExp(`^(?:how (?:much|many) ${NUTRIENTS} (?:is |are |does |do )?(?:there )?(?:in )?|(?:what(?:'s| is| are) the )?${NUTRIENTS}(?: content| value)? (?:in|of) )(.+?)(?: (?:have|has|contain|contains|give|gives|got))?$`);
const FOLLOW = /^(?:and |what about |how about |or )+(.+)$/;
const THAT = new RegExp(`^how (?:much|many) ${NUTRIENTS} (?:is|are|does|do) (?:there )?(?:in )?(?:that|this|it|that meal|this meal)(?: (?:have|has))?(?: in total)?$`);

/** The figures question in full, also behind "and paneer?" after one. */
function figures(message: string, before: string[]): string | null {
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
const SESSION_WORDS = new Set("what what's whats is are my the show me which should do i in for at of to workout workouts session sessions training train exercise exercises gym run today today's todays tomorrow tomorrow's tomorrows this week plan schedule have will on moves aaj ka kal mera kya hai see".split(' '));

// "What can I make for dinner in 10 minutes?", "just give me a breakfast with 30 g protein", "and a snack for the evening?".
const SLOT = '(?<slot>breakfast|lunch|dinner|supper|(?:(?:evening|afternoon|morning|mid-?morning) )?snacks?)', KIND = '(?:(?:a|an|my|some|one|the|quick|easy|simple|good|nice|healthy|light|high|high-protein|protein|protein-rich|fast) )*';
const WHEN = '(?: (?:today|tonight|now|then|in \\d+ min(?:ute)?s?|for (?:the |this )?(?:evening|today|tonight)|with (?:about |at least )?\\d+ ?g (?:of )?protein|with (?:eggs?|paneer|chicken|curd|soya chunks|dal)|ideas?|options?))*';
const MEAL_ASK = new RegExp(`^(?:(?:what|which) (?:can|should|could|shall|do) i (?:eat|have|make|cook|prepare) (?:for|as) |what(?:'s| is) |(?:just )?(?:(?:give|suggest|show|get)(?: me)?|suggest|plan|make(?: me)?) )?${KIND}${SLOT}${WHEN}$`);
// "How do I get more protein in my hostel room?": the foods that fit them, from the food data.
const GAP_ASK = /^how (?:do|can|should|to) (?:i )?(?:get|eat|add|reach|hit|increase|raise|meet|complete) (?:more |enough |my |all my )*(?:daily )?protein(?: intake| target| goal| needs?)?(?: (?:in|from) (?:my |a |the )?(?:hostel|pg|room|hostel room|pg room|kitchen|food)| (?:every|each|a|per) day| daily| from food(?: only)?| today)*$/;
function mealAsk(t: string, before: string[]): string | null {
  if (/^(?:aur )?(?:raat|dinner) (?:ko|me|mein|ke liye)(?: kya (?:khau|khaun|khaaun|khana))?$/.test(t) && (/khau|khaun|khana/.test(t) || /\b(?:khau|khaun|khana|eat|food|diet|meal)\b/i.test(before[0] ?? ''))) return 'dinner';
  const slot = MEAL_ASK.exec(t)?.groups?.slot;
  // "ok and what about dinner?" in talk of food.
  const also = new RegExp(`^(?:what|how) about (?:the |my )?${SLOT}$`).exec(t)?.groups?.slot;
  if (also) return /\b(?:breakfast|lunch|dinner|snack|food|eat(?:ing)?|meals?|diet)\b/i.test(before[0] ?? '') ? /snack/.test(also) ? 'snack' : also === 'supper' ? 'dinner' : also : null;
  // "dinner?" and "my lunch" alone may ask for anything; "a snack for the evening" asks for one.
  return !slot || new RegExp(`^(?:the |my )?${SLOT}$`).test(t) || /\bmy\b/.test(t) && !/^plan/.test(t) ? null : /snack/.test(slot) ? 'snack' : slot === 'supper' ? 'dinner' : slot;
}

export const MESS_ASK = /^what (?:should|can|do|could) i (?:pick|eat|take|choose|have|get) (?:from|at|in) (?:the |my |our )?(?:hostel |college |office )?(?:mess|canteen)(?: (?:at|for) (?:lunch|dinner))?$/;
/** The food they want something else for: "Paneer is too costly for me. What can I use instead?", "what can I eat instead of paneer?". */
export function instead(message: string): string | null {
  const t = bare(message);
  const food = /^(?:the )?([a-z ]{3,24}?) (?:is|are)(?: (?:too|so|very|really|getting))* (?:costly|expensive|pricey|boring)(?: (?:for me|here|now|these days))*[.!,]? (?:so )?(?:what|which food) (?:can|should|do) i (?:use|eat|have|take|buy) (?:instead|in its place)$/.exec(t)?.[1]
    ?? /^(?:what|which food) (?:can|should|do) i (?:use|eat|have|take) (?:instead of|in place of) ([a-z ]{3,24})$/.exec(t)?.[1];
  return food && onlyFoods(food) ? food : null;
}

/** One known question, or null. [before]: what they said before, newest first. */
export function simpleQuestion(message: string, before: string[] = []): Simple | null {
  if (message.length > 300 || /\n/.test(message.trim())) return null;
  const t = bare(message), typo = bare(spelled(message));
  if (!/^(?:is|are|should|do|will|have|can)\b/.test(typo) && typo.split(/[\s,]+/).every((w) => SESSION_WORDS.has(w)) && isOwnSession(spelled(message))) return { kind: 'session', about: message, wants: /^\*\*[^\n]*(?:session: |week in the app)[\s\S]*\n\|.*\|/m };
  const about = figures(message, before);
  if (about) return { kind: 'figures', about, wants: /\b(?:has|have) about \d[^\n]*\bprotein\b/ };
  if (THAT.test(t)) return { kind: 'figures', about: message, wants: /^(?:That|This|The|Together|In that|Your)[^\n]* (?:has|have|is|comes to) about \d[^\n]*\bprotein\b/m };
  // "I ate 2 rotis with dal and 100 g paneer. How much protein am I short?"
  const ate = /^i (?:ate|had|have eaten|have had|'ve had|'ve eaten) (.+?)(?: (?:today|so far|till now|until now))*[.,!]? (?:so |and )?how much (?:more )?protein (?:am i short|is left|do i (?:still )?need|is (?:that|it|this)|did i (?:get|eat|have)|have i (?:had|eaten|got)|is missing)(?: (?:today|now|so far|still|in total))*$/.exec(t);
  if (ate && onlyFoods(ate[1])) return { kind: 'sum', about: message, wants: /\b(?:Together that is about|is left|(?:has|have) about \d)/ };
  const plate = readPlate(message);
  if (plate) return { kind: 'sum', about: message, wants: plate.verdict ? /That is enough for one meal|this meal is about \d+ g short/ : /\bhas about \d|\bhave about \d/ };
  const slot = mealAsk(bare(spelled(message).replace(/^.{0,80}\b(?:hostel|pg|kettle|stove)\b[^.?!]*[.!]\s+/i, '')), before);
  if (slot) return { kind: 'meal', slot, about: message, wants: /^- .*about \d[^]*^- .*about \d/m };
  const same = /^how much of (?:that|this|it|those|them|these) (?:equals|is equal to|matches|has the same protein as|is the same as|replaces) (.+?)(?: in protein| for protein)?$/.exec(t);
  if (same && /protein/.test(t) && onlyFoods(same[1])) return { kind: 'which', about: message, wants: /For the same protein you need about/ };
  if (/^what (?:can|should|do) i (?:eat|have|add|take) (?:now |next |today |tonight )*(?:to )?(?:close|cover|fill|make up|finish)(?: (?:it|that|the gap|the rest|this gap))?(?: (?:now|today|tonight))*$/.test(typo)) return { kind: 'gap', about: message, wants: /^About \d+ g of protein is left today/m };
  // "I don't want whey or any protein powder. How do I reach my protein?", "I live in a hostel, mess food only, dal chawal and sabzi. How to get protein?"
  const [, lead, ask] = /^([^.?!]{3,120})[.!] +([^.?!]+)[?!. ]*$/.exec(message.trim()) ?? [];
  if (ask && GAP_ASK.test(bare(ask)) && (/^i (?:do not|don['’]?t) (?:want|like|take|use)(?: to (?:take|use|buy))? (?:any )?(?:whey|protein|powders?|supplements?|or|any| )+$/i.test(lead) || /^i (?:live|stay|am) in (?:a |the |my )?(?:hostel|pg)\b[a-z, ]*$/i.test(lead))) return { kind: 'gap', about: message, wants: /^\*\*Protein foods that fit you/m };
  if (GAP_ASK.test(typo)) return { kind: 'gap', about: message, wants: /^\*\*Protein foods that fit you/m };
  const add = /^if i add (.+?) to (?:that|it|this|my day),? how much protein (?:do i have|will i have|is (?:that|it))(?: (?:in total|then|now|total))*$/.exec(t);
  if (add && onlyFoods(add[1])) return { kind: 'sum', about: message, wants: /then comes to about \d/ };
  if (/^which (?:one |food |meal |of (?:these|them|those) )?has the (?:most|highest) protein$/.test(t)) return { kind: 'which', about: message, wants: /^The most protein in/m };
  if (MESS_ASK.test(typo)) return { kind: 'gap', about: message, wants: /^Build the plate around protein first/ };
  // "Paneer is too costly for me. What can I use instead?"
  if (instead(message)) return { kind: 'gap', about: message, wants: /^For the protein in \d/m };
  if (/^why (?:is|are) my protein (?:target |goal )?(?:so |that |this )?(?:high|much|big)$|^how (?:did|do|have) you (?:work(?:ed)? out|calculated?|got|get|decided?|set) my protein(?: target| goal)?$/.test(t)) return { kind: 'why', about: message, wants: /^Your target is \d/m };
  if (/^how (?:did|do|have) you (?:work(?:ed)? out|calculated?|got|get|decided?|set) my (?:calories|calorie (?:target|goal)|kcal|energy target)$/.test(t)) return { kind: 'why', about: message, wants: /^It takes three steps/m };
  return null;
}

export type Them = {
  firstName: string | null; newChat: boolean;
  session: boolean | null; // today has a session; null when the app sent none and it is not known
  logged: boolean | null; waterMl: number | null;
  health: boolean; // a saved condition, pregnancy or a medical hold
  conditions: string[];
  names: (text: string) => boolean; // the text names a food they must not eat
  pace: { direction: string; kgPerWeek: number[] } | null; // the plan's weekly weight aim
  supplements: string[];
  noStove: boolean; avoids: (food: string) => boolean; // avoids: their diet, allergies, and what they told the coach about a food
};

// Food around training. The first three that fit them; every figure is added by the food writer (buildFood).
const BEFORE = ['1 banana + 200 ml milk', '1 banana + 150 g curd', '1 banana + 30 g roasted chana', '1 banana + 20 g almonds'];
const AFTER = ['150 g cooked chicken breast + 150 g cooked rice', '3 boiled eggs + 2 rotis', '100 g paneer + 2 rotis', '150 ml cooked dal + 150 g cooked rice + 100 g curd', '150 g firm tofu + 2 rotis', '150 g boiled rajma + 150 g cooked rice'];
const AFTER_NO_STOVE = ['200 g curd + 1 banana + 30 g roasted chana', '300 ml milk + 1 banana + 20 g almonds', '100 g paneer + 1 apple', '60 g roasted chana + 1 banana'];
const AROUND = /^what (?:should|can|do|could) i (?:eat|have) (before|after) (?:my |the |a )?(?:work-?outs?|gym|training|sessions?|exercis\w+)(?: sessions?)?(?: today)?$|^(pre|post)[- ]?work-?out (?:meals?|foods?|snacks?)(?: ideas?)?$/;

// "What snack should I have one hour before the gym today?" went to the AI, which made up a window for it (live v95).
const FOOD_WORDS = new Set("what what's which whats should can do could would i me my eat have take a an the good best ideal quick light small meal meals food foods snack snacks something is are to for in at on it of be idea ideas give suggest just right hour hours hr hrs minutes minute mins min half one two an before after pre post about around gym workout workouts work out training session sessions train lifting exercise exercising today tonight tomorrow morning evening my go going hit lift need fuel empty stomach without having eating i'm am pm 1 2 3 15 20 30 45 60 90".split(' '));
/** 'before' or 'after' when the whole message asks what to eat around training, else null. */
function aroundTraining(t: string): 'before' | 'after' | null {
  const said = AROUND.exec(t);
  if (said) return said[1] === 'before' || said[2] === 'pre' ? 'before' : 'after';
  const when = [...t.matchAll(/\b(before|after|pre|post)\b/g)].map((m) => (/before|pre/.test(m[1]) ? 'before' as const : 'after' as const));
  return new Set(when).size === 1 && /\b(?:eat|have|snacks?|meals?|foods?|fuel)\b/.test(t) && /\b(?:what|which|give|suggest|ideas?|good|best|should i eat|do i need to eat)\b/.test(t) && /\b(?:gym|work ?-?outs?|training|sessions?|train|lift(?:ing)?|exercis\w+)\b/.test(t)
    && t.replace(/-/g, ' ').split(/[\s,?.!]+/).filter(Boolean).every((w) => FOOD_WORDS.has(w) || /^\d{1,2}(?::\d\d)?(?:am|pm)?$/.test(w)) ? when[0] : null;
}
/** "How much weight can I lose in a month safely?": the plan's own pace, by code. The AI called the slow end "too fast". */
function paceAnswer(t: string, pace: Them['pace']): string | null {
  const m = /^how (?:much|many) (?:weight|kgs?|kilos?|fat)? ?(?:can|should|could|will|do) i (?:safely )?(lose|gain|drop|put on)(?: safely| healthily)?(?: in| per| every| each)? (?:a|one|1|the)? ?(month|week)(?: safely| healthily| with (?:my|this) plan)?$/.exec(t), up = m && /gain|put on/.test(m[1]);
  if (!m || !pace || pace.kgPerWeek.length !== 2 || up !== (pace.direction === 'gain')) return null;
  const [lo, hi] = pace.kgPerWeek, month = (n: number) => (Math.round(n * 30.4 / 7 * 10) / 10).toFixed(1);
  return `Your plan aims for ${lo} to ${hi} kg a week${m[2] === 'month' ? `. That makes about ${month(lo)} to ${month(hi)} kg in a month` : `, or about ${month(lo)} to ${month(hi)} kg in a month`}.

${up ? 'Faster mostly adds fat, not more muscle.' : 'Faster is not better. In a study of athletes who lifted while losing weight, those who lost more slowly gained some muscle, and those who lost faster did not.'}

- **Compare 7-day averages,** not single days: water moves the scale more than fat does.
- **Slower than ${lo} kg a week for 3 weeks?** Tell me, and we look at your meals first.${up ? '' : `
- **Faster than ${hi} kg a week after the first two weeks?** Eat a little more, and see a doctor if you did not intend it.`}${up ? '' : '\n\n*Source: Garthe, International Journal of Sport Nutrition and Exercise Metabolism, 2011.*'}`;
}

/** A saved answer to a whole message, or null. Words from this file only; the figures are theirs or the source's. */
export function savedAnswer(message: string, before: string[], p: Them): string | null {
  const t = bare(message), raw = message.toLowerCase().replace(/[\s!.,?🙏🙂😊👍]+$/u, '').trim(), name = p.firstName ? `, ${p.firstName}` : '';
  if (/^(?:ok(?:ay)? |great |cool |nice )?(?:thanks?|thank you|thx|ty|shukriya|dhanyavaad)(?: (?:coach|bro|so much|a lot|again|buddy))*$/.test(raw)) {
    return p.session && p.logged === false ? `You're welcome${name}. Enjoy today's session, and tell me afterwards how it went.` : `You're welcome${name}. I am here when you need me.`;
  }
  if (p.newChat && /^(?:hi+|hey+|hello+|namaste|good (?:morning|afternoon|evening))(?: (?:coach|there|bro|levlofit))*$/.test(raw)) {
    const hi = `Hi${p.firstName ? ` ${p.firstName}` : ''}!`;
    return p.logged ? `${hi} Today's session is in your log, well done. What can I help with: food, recovery or your next session?`
      : p.session ? `${hi} You have a session planned for today. Shall we go through it, or is it about food?` : `${hi} What can I help you with today: training, food or recovery?`;
  }
  const common = commonAnswer(message, p, before[0]);
  if (common) return common;
  // The rest is general advice for healthy adults: with a health matter the AI answers, with the doctor line.
  const creatine = SUPPLEMENTS.find((s) => s.id === 'creatine');
  const asked = /^(?:(?:should|can|do) i (?:need to )?(?:take|use|start|try|need) creatine|is creatine (?:good|worth it|useful|necessary)(?: for me)?|(?:how much|when should i take|how (?:do|should) i (?:take|use)) creatine(?: (?:should|do) i take)?(?: (?:a|per) day| daily)?(?: and when)?|creatine dose)$/;
  if (p.health && creatine && /^(?:should|can|do|is)\b/.test(t) && asked.test(t)) {
    return `Ask your doctor first. With your health in mind I will not tell you to start a supplement on my own, and you lose nothing by waiting: creatine is optional, and training, food and sleep do most of the work.

If your doctor agrees, the usual amount is 3 to 5 g of plain creatine monohydrate a day, at any time. Tell them about every medicine you take.

*Source: ${creatine.sources[0]}.*`;
  }
  if (p.health) return null;
  const pace = paceAnswer(t, p.pace);
  if (pace) return pace;
  if (creatine && !p.supplements.some((s) => /creatine/i.test(s)) && (asked.test(t) || /^how much(?: and when)?(?: should i take(?: it)?)?(?: and when)?$/.test(t) && asked.test(bare(before[0] ?? '')))) {
    return `${/^(?:should|can|do|is)/.test(t) ? 'You can, but you do not have to: training, food and sleep come first. ' : ''}Creatine monohydrate is the best-studied supplement for strength and power. It gives you more reps in hard sets and, over weeks, more strength and muscle when you train.

- **How much:** 3 to 5 g a day. A loading phase is optional.
- **When:** every day, training or not, at any time. With a meal is easy to remember.
- **What to expect:** 1 to 2 kg of extra water weight in the first weeks is normal.
- **What to buy:** plain creatine monohydrate from a tested brand.

${SUPPLEMENT_SAFETY_LINE}

*Source: ${creatine.sources[0]}.*`;
  }
  // "n wat to eat aftr", right after today's session.
  const plain = bare(spelled(message)).replace(/^n /, ''), last = before[0] ?? '';
  const around = aroundTraining(plain) ?? (/^after(?: (?:it|that|the gym|my workout|training))?$/.test(plain) && aroundTraining(bare(last)) === 'before' || /^what (?:to|should i|can i|do i) eat after(?: (?:it|that))?$/.test(plain) && (isOwnSession(spelled(last)) || aroundTraining(bare(last)) === 'before') ? 'after' : null);
  if (around) {
    const first = around === 'before';
    const fits = (first ? BEFORE : p.noStove ? AFTER_NO_STOVE : AFTER).filter((x) => x.split(' + ').every((f) => !p.avoids(f))).slice(0, 3);
    if (fits.length < 2) return null;
    const table = `| Option | Foods |\n|---|---|\n${fits.map((x, i) => `| Option ${i + 1} | ${x} |`).join('\n')}`;
    return first ? `Go for what sits well with you: a normal meal with protein and carbohydrate a few hours before, or a light snack closer to it.

**Snacks for closer to the session:**
${table}

No exact timing is proven, so try it and see. A large, fatty or very high-fibre meal right before training can feel uncomfortable. If you train better on an empty stomach, eat afterwards; if you feel weak or light-headed, have something small first.`
      : `Have a meal with protein and carbohydrate within the next few hours. There is no rush, and you need no shake before you leave the gym. If your next planned meal is close, that is your after-training meal.

**Or one of these:**
${table}

What you ate before training counts as well.`;
  }
  if (p.waterMl && /^how much water (?:should|do|must) i (?:drink|need|have)(?: to drink)?(?: (?:a|per|every|each) day| daily| today| in a day| (?:on|for|during) (?:my |a |the )?(?:running|training|gym|work-?out|hot|rest)(?: days?| sessions?)?| when i (?:train|run|work out|exercise))?$|^(?:what is|what's) my water (?:target|goal)$/.test(t)) {
    return `Your water goal in the app is ${p.waterMl.toLocaleString('en-US')} ml a day. Treat it as a reminder, not a rule: no single number fits everyone.

- Drink across the day. ${p.avoids('milk') || p.avoids('curd') ? 'Tea, coffee and dal' : 'Tea, coffee, milk, dal and curd'} count too.
- Drink more in the heat and around longer or harder sessions.
- Pale yellow urine suggests you are drinking enough; if it stays dark, drink more.
- More is not always safer, so do not force it.`;
  }
  return null;
}
