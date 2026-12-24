// Questions the coach answers without the AI (owner decision 2026-12-24): the free AI limit is shared by everyone, and
// for these the app's own data already holds the whole answer. Nothing is guessed: the WHOLE message has to be one known
// question. One word more ("... and why?", "... for weight loss") and it goes to the AI as before.
// Nobody's AI answer is ever kept for someone else: the saved answers below are written by hand from checked sources.
import { SUPPLEMENTS } from './coach-context.ts';
import { onlyFoods } from './food-facts.ts';
import { SUPPLEMENT_SAFETY_LINE } from './red-flags.ts';
import { isOwnSession, spelled } from './session-table.ts';

/** `about`: the question in full words, for a follow-up like "and paneer?". `wants`: what a complete answer has. */
export type Simple = { kind: 'session' | 'figures' | 'sum' | 'why' | 'which'; about: string; wants: RegExp };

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
  const meal = /^(?:is|are|will) (.+?)(?: (?:from|in|at) (?:the |my )?(?:mess|canteen|hostel))?(?: be)?(?: (?:at|for) (?:breakfast|lunch|dinner))? enough protein(?: (?:at|for) (?:breakfast|lunch|dinner|one meal))?(?: for me)?$/.exec(t);
  if (meal && onlyFoods(meal[1])) return { kind: 'sum', about: message, wants: /That is enough for one meal|this meal is about \d+ g short/ };
  const add = /^if i add (.+?) to (?:that|it|this|my day),? how much protein (?:do i have|will i have|is (?:that|it))(?: (?:in total|then|now|total))*$/.exec(t);
  if (add && onlyFoods(add[1])) return { kind: 'sum', about: message, wants: /then comes to about \d/ };
  if (/^which (?:one |food |meal |of (?:these|them|those) )?has the (?:most|highest) protein$/.test(t)) return { kind: 'which', about: message, wants: /^The most protein in/m };
  if (/^why (?:is|are) my protein (?:target |goal )?(?:so |that |this )?(?:high|much|big)$|^how (?:did|do|have) you (?:work(?:ed)? out|calculated?|got|get|decided?|set) my protein(?: target| goal)?$/.test(t)) return { kind: 'why', about: message, wants: /^Your target is \d/m };
  if (/^how (?:did|do|have) you (?:work(?:ed)? out|calculated?|got|get|decided?|set) my (?:calories|calorie (?:target|goal)|kcal|energy target)$/.test(t)) return { kind: 'why', about: message, wants: /^It takes three steps/m };
  return null;
}

export type Them = {
  firstName: string | null; newChat: boolean;
  session: boolean | null; // today has a session; null when the app sent none and it is not known
  logged: boolean | null; waterMl: number | null;
  health: boolean; // a saved condition, pregnancy or a medical hold
  supplements: string[];
  noStove: boolean; avoids: (food: string) => boolean; // avoids: their diet, allergies, and what they told the coach about a food
};

// Food around training. The first three that fit them; every figure is added by the food writer (buildFood).
const BEFORE = ['1 banana + 200 ml milk', '1 banana + 150 g curd', '1 banana + 30 g roasted chana', '1 banana + 20 g almonds'];
const AFTER = ['150 g cooked chicken breast + 150 g cooked rice', '3 boiled eggs + 2 rotis', '100 g paneer + 2 rotis', '150 ml cooked dal + 150 g cooked rice + 100 g curd', '150 g firm tofu + 2 rotis', '150 g boiled rajma + 150 g cooked rice'];
const AFTER_NO_STOVE = ['200 g curd + 1 banana + 30 g roasted chana', '300 ml milk + 1 banana + 20 g almonds', '100 g paneer + 1 apple', '60 g roasted chana + 1 banana'];
const AROUND = /^what (?:should|can|do|could) i (?:eat|have) (before|after) (?:my |the |a )?(?:work-?outs?|gym|training|sessions?|exercis\w+)(?: sessions?)?(?: today)?$|^(pre|post)[- ]?work-?out (?:meals?|foods?|snacks?)(?: ideas?)?$/;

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
  // The rest is general advice for healthy adults: with a health matter the AI answers, with the doctor line.
  if (p.health) return null;
  const creatine = SUPPLEMENTS.find((s) => s.id === 'creatine');
  const asked = /^(?:(?:should|can|do) i (?:need to )?(?:take|use|start|try|need) creatine|is creatine (?:good|worth it|useful|necessary)(?: for me)?|(?:how much|when should i take|how (?:do|should) i (?:take|use)) creatine(?: (?:should|do) i take)?(?: (?:a|per) day| daily)?(?: and when)?|creatine dose)$/;
  if (creatine && !p.supplements.some((s) => /creatine/i.test(s)) && (asked.test(t) || /^how much(?: and when)?(?: should i take(?: it)?)?(?: and when)?$/.test(t) && asked.test(bare(before[0] ?? '')))) {
    return `${/^(?:should|can|do|is)/.test(t) ? 'You can, but you do not have to: training, food and sleep come first. ' : ''}Creatine monohydrate is the best-studied supplement for strength and power. It gives you more reps in hard sets and, over weeks, more strength and muscle when you train.

- **How much:** 3 to 5 g a day. A loading phase is optional.
- **When:** every day, training or not, at any time. With a meal is easy to remember.
- **What to expect:** 1 to 2 kg of extra water weight in the first weeks is normal.
- **What to buy:** plain creatine monohydrate from a tested brand.

${SUPPLEMENT_SAFETY_LINE}

*Source: ${creatine.sources[0]}.*`;
  }
  const around = AROUND.exec(t) ?? (/^after(?: (?:it|that|the gym|my workout|training))?$/.test(t) && AROUND.exec(bare(before[0] ?? ''))?.slice(1).some((x) => x === 'before' || x === 'pre') ? ['', 'after'] : null);
  if (around) {
    const first = around[1] === 'before' || around[2] === 'pre';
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
  if (p.waterMl && /^how much water (?:should|do|must) i (?:drink|need|have)(?: to drink)?(?: (?:a|per|every|each) day| daily| today| in a day)?$|^(?:what is|what's) my water (?:target|goal)$/.test(t)) {
    return `Your water goal in the app is ${p.waterMl.toLocaleString('en-US')} ml a day. Treat it as a reminder, not a rule: no single number fits everyone.

- Drink across the day. Tea, coffee, milk, dal and curd count too.
- Drink more in the heat and around longer or harder sessions.
- Pale yellow urine suggests you are drinking enough; if it stays dark, drink more.
- More is not always safer, so do not force it.`;
  }
  return null;
}
