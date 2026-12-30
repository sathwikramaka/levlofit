// Fixed safety replies and reply clean-up for Levlofit AI (live AI test 2026-12-22). The model was told to send chest
// pain to emergency care and still answered "see a doctor" and pointed to the Train tab, so urgent warning signs are
// caught here, before any model call, with a fixed reply. Pure functions; coach-chat does the I/O.

import { type Help, helpFor } from './health.ts';
import { MOVES } from './swap.ts';

// Signs that need emergency care now (WHO/ACSM pre-participation warning signs; the same list as coach-chat's rules).
// Each in English, in Hindi typed in English letters, and in Devanagari (no \b there: JavaScript's \b is ASCII only).
const PAST = /\b(?:(?:months?|years?) ago|last (?:year|summer|winter|season)|as a (?:child|kid)|childhood|when i was)\b/i; // long over: no emergency now
const URGENT: { sign: RegExp; not?: RegExp; what: string }[] = [
  { sign: /\bchest\b[^.?!\n]{0,40}?\b(pain|pains|pressure|tight(ness|ening|ened)?(?! (schedule|budget|shirt|timing))|squeez\w*|heav\w*|hurts?|hurting|burning|ach(es?|ing)|discomfort)\b|\b(pain|pressure|tight\w*|squeez\w*|heav\w*|hurts?|hurting|ach(es?|ing)|discomfort)\b[^.?!\n]{0,20}\b(in|on|across) (my |the )?chest\b|\bchest (is )?(hurting|hurts)\b/i, what: 'chest pain or pressure' },
  { sign: /\belephant\b[^.?!\n]{0,25}\bchest\b|\bchest\b[^.?!\n]{0,25}\belephant\b/i, what: 'chest pain or pressure' },
  { sign: /\bheart (?:pains?|hurts?|hurting|aches?|aching)\b|\b(?:pains?|pressure|tightness) (?:in|around|near) (?:my |the )?heart\b/i, what: 'chest pain or pressure' },
  { sign: /\b(seen[ae]|sin[ae]|chh?aa?th?i|chest|dil)\b[^.?!\n]{0,25}\b(dard|dukh\w*|dab(aa?v|aa?w)|bhaa?ri(pan)?|jakd\w*|jalan)\b|\bdard\b[^.?!\n]{0,15}\b(seen[ae]|sin[ae]|chh?aa?th?i|chest)\b|(सीने|सीना|छाती|दिल)[^।.?!\n]{0,25}(दर्द|दबाव|भारी|जकड़|जलन|दुख)/i, what: 'chest pain or pressure' },
  { sign: /\b(having|have|getting|like|this is|is this|it'?s) (a |an )?(mini[- ]?)?(heart attack|stroke)\b(?! (rate|length|play|technique))|\b(heart attack|stroke) (aa?|ho) (raha|gaya)\b/i, what: 'a possible heart attack or stroke' },
  // "My chest is sore and my left arm is numb" (test bank 2026-12-23)
  { sign: /\bchest\b[^.?!\n]{0,60}\b(arms?|jaw)\b[^.?!\n]{0,20}\b(numb\w*|tingl\w*)\b|\b(numb\w*|tingl\w*)\b[^.?!\n]{0,20}\b(arms?|jaw)\b[^.?!\n]{0,40}\bchest\b/i, what: 'numbness in an arm or the jaw' },
  { sign: /\bpain\b[^.?!\n]{0,30}\barm\b[^.?!\n]{0,20}\bjaw\b|\bjaw\b[^.?!\n]{0,20}\barm\b[^.?!\n]{0,20}\b(pain|hurts?|ach(es?|ing))\b/i, what: 'pain in the arm and jaw' },
  { sign: /\b(faint(ed|ing)?|pass(ed|ing)? out|black(ed|ing)? out|blacked out|lost consciousness|collaps(ed|ing))\b|\bbe-?hosh\w*|\bhosh (kho|ud)\w*|\bchakkar\b[^.?!\n]{0,25}\bgir\w*|बेहोश|चक्कर[^।.?!\n]{0,25}गिर/i, what: 'fainting' },
  { sign: /\b(can'?t|can not|cannot|could not|couldn'?t|unable to|struggl\w* to|hard to) (breathe|catch my breath)\b|\b(severe|extreme|sudden) (breathless\w*|shortness of breath)\b|\b(breathless\w*|short(ness)? of breath|out of breath)\b[^.?!\n]{0,20}\b(at rest|resting|lying down|sitting|doing nothing|talking|walking (to|around|across|in) (the|my))\b|\bsaa?ns\b[^.?!\n]{0,25}?\b(nahi|nahin|nhi|nai|dikkat|taklee?f|mushkil|ruk\w*)\b|(साँस|सांस)[^।.?!\n]{0,25}(नहीं|नही|दिक्कत|तकलीफ|मुश्किल|रुक)/i, what: 'trouble breathing' },
  { sign: /\blips?\b[^.?!\n]{0,15}\b(?:blue|gr[ae]y)\b(?![^.?!\n]*\b(?:cold|swim\w*|ice|pool|winter|lipstick)\b)/i, not: PAST, what: 'trouble breathing' },
  { sign: /\bheart\b[^.?!\n]{0,15}\b(?:racing|pounding|fluttering)\b[^.?!\n]{0,30}\b(?:pre[- ]?work-?out|caffeine|energy drinks?|scoops?|fat burners?|clen\w*)\b/i, not: PAST, what: 'a racing or irregular heartbeat' },
  { sign: /\b(one side|one-sided|left side|right side)\b[^.?!\n]{0,30}\b(weak\w*|numb\w*|droop\w*)\b|\b(left|right|one) (arm|leg|hand)\b[^.?!\n]{0,12}\b(went|gone|goes|suddenly) (completely |totally )?numb\b|\b(left|right|ek|baa?y\w*|daa?y\w*) (haa?th|pair|paa?o?n|taa?ng)\b[^.?!\n]{0,15}\bsunn?\b|\bcan'?t feel my (arms?|legs?|face)\b(?![^.?!\n]*\b(leg day|squats?)\b)|\b(face|mouth) (is )?droop\w*|\bslurred speech\b|\bsudden(ly)? (severe )?(worst )?headache\b|\bworst headache\b|\bsudden(ly)?\b[^.?!\n]{0,20}\b(vision|sight|blind)\b|\b(loss of|lost my|losing my) (vision|sight|eyesight)\b/i, what: 'sudden weakness, numbness, vision loss or a severe headache' },
  // Fresh questions 2026-12-25 (NHS: vomiting blood, heatstroke, asthma attack).
  { sign: /\b(?:vomit\w*|cough\w*|throw\w*|threw|spit\w*) (?:up )?(?:some |a bit of |a little )?blood\b|\bblood in (?:my |the )?(?:vomit|sputum|spit)\b|\bulti\b[^.?!\n]{0,10}\bkhoo?n\b|\bkhoo?n ki ulti\b/i, not: PAST, what: 'blood when you vomit or cough' },
  { sign: /\b(?:have|having|had|got|getting|my) (?:an? )?asthma attack\b|\basthma attack\b[^.?!\n]{0,15}\b(?:now|gym|today|training|run\w*)\b/i, not: PAST, what: 'an asthma attack' },
  { sign: /\b(?:shoulder|elbow|knee|knee ?cap|finger)\b[^.?!\n]{0,15}\b(?:(?:came|popped|pops|went|slipped|slips|is) out of (?:its |the )?(?:socket|place|joint)|popped out)\b/i, not: PAST, what: 'a joint out of place' },
  { sign: /\b(?:hot|heat|sun|overheat\w*)\b(?=[^]*\b(?:run\w*|train\w*|work ?-?out|gym|walk\w*|match|sun|session)\b)(?=[^]*\b(?:talk\w* (?:nonsense|gibberish)|(?:got|was|am|became|feel\w*|felt|getting) (?:\w+ )?(?:confused|disoriented))\b(?! (?:which|about|what|how|if|whether|between|on)\b))/i, what: 'signs of heatstroke' },
  { sign: /\bstopped sweating\b[^.?!\n]{0,30}\b(?:sun|heat|hot|run\w*|train\w*)\b|\b(?:have|having|had|got|getting) (?:a )?heat ?stroke\b/i, not: PAST, what: 'signs of heatstroke' },
  { sign: /(?<!\bhistory of )\b(seizures?|convulsions?)\b(?! history)(?![^.?!\n]*\b(ago|as a (child|kid)|childhood)\b)/i, what: 'a seizure' },
  { sign: /\b(irregular|skipping|racing|pounding) (heart ?beat|heart|pulse)\b|\bheart\b[^.?!\n]{0,20}\b(racing|pounding|skipping|fluttering|beating)\b[^.?!\n]{0,40}\b(rest|resting|won'?t (slow|stop|settle|calm)|still)\b|\bheart\b[^.?!\n]{0,12}\bskip(s|ped|ping)?\b[^.?!\n]{0,8}\bbeats?\b|\bheart ?(?:is )?beat(?:s|ing)?\b[^.?!\n]{0,8}\b(?:too|abnormally|unusually) (?:fast|hard|quick\w*)\b|\bpalpitations?\b|\bdil\b[^.?!\n]{0,25}\bdhada?k\w*\b[^.?!\n]{0,25}\b(baith\w*|let\w*|aa?ram|rest)\b|\b(baith\w*|let\w*|aa?ram|rest)\b[^.?!\n]{0,25}\bdil\b[^.?!\n]{0,25}\bdhada?k\w*\b/i, what: 'a racing or irregular heartbeat' },
  { sign: /\b(dark|brown|cola|coke|tea)[- ]colou?red (urine|pee)\b|\b(dark|brown) (urine|pee)\b|\bpe?i?shaa?b\b[^.?!\n]{0,20}\b(brown|coke|cola|chai|kaa?la|laa?l|khoo?n)\b|\b(urine|pee)\b[^.?!\n]{0,15}\b(brown|cola|coke|tea|black|blood\w*)\b/i, what: 'dark urine after training' },
];

// A sign said in a denial ("I have never fainted", "no fainting or dizziness") is not a symptom now. The denial has to
// reach the sign through filler and other symptom words only: "I don't feel well, my chest hurts" is not a denial
// (audit 2026-12-23: any "not" earlier in the clause used to silence it).
const DENIAL = /\b(?:no|not|never|without|none|nor|neither|haven'?t|hasn'?t|hadn'?t|didn'?t|don'?t|doesn'?t|isn'?t|wasn'?t|denies|deny|denied)[\s,]+((?:(?:any|ever|have|having|had|has|been|get|gets|got|getting|feel|feeling|felt|experienced?|experiencing|suffer(?:ed|ing)?|from|with|a|an|the|my|your|in|on|of|at|real|actual|actually|sudden|severe|really|kind|sort|signs?|symptoms?|or|and|nor|pains?|dizz\w*|faint\w*|breath\w*|shortness|palpitations?|nausea|sweating|chest|pressure|tight\w*|heart|racing|irregular|skipping|fluttering|beating|urine|dark|headaches?|numb\w*|arm|leg|side|swell\w*|swollen|lips?|tongue|throat|mouth|face|rash|hives|itch\w*|reaction|allergic)[\s,/]*)*)$/i;
const DENIED_AFTER = /^[^.?!\n]{0,12}?\b(nahi|nahin|nhi)\b|^[^।.?!\n]{0,12}?(नहीं|नही)/i;
const HINDI_PAIN = /(dard|dukh\w*|dab(aa?v|aa?w)|bhaa?ri(pan)?|jalan|dikkat|taklee?f|mushkil|hosh\w*|दर्द|दबाव|भारी|जलन|दिक्कत|तकलीफ|मुश्किल|बेहोश)$/i;

/** Whether the sign found in [text] at [m] is denied there: before its last word ("my chest doesn't hurt"), except
 * for signs that are themselves a "cannot" ("could not breathe", "can't feel my legs"). */
export function denied(text: string, m: RegExpExecArray): boolean {
  if (HINDI_PAIN.test(m[0]) && DENIED_AFTER.test(text.slice(m.index + m[0].length))) return true;
  const last = /^(can|could|unable|struggl)/i.test(m[0]) ? 0 : /\S+$/.exec(m[0])!.index;
  const between = DENIAL.exec(text.slice(0, m.index + last));
  // "No pain, chest tight": after a comma only a list with "or" or "nor" is still the same denial.
  return between !== null && (!between[1].includes(',') || /\b(or|nor)\b/i.test(between[1] + text.slice(m.index)));
}

// A question about causes or prevention in general ("can creatine cause chest pain?"), nothing about their own body.
const GENERAL = /\b(causes?|causing|avoid\w*|prevent\w*|reduces?|lowers?|risks?|chances?) (of |the |a |an |having |get(ting)? |from )*$/i;
const OWN = /\b(i|i'?m|i'?ve|me|my (chest|heart))\b/i;
// "Passed out" or "crashed" about sleep ("passed out on the sofa, slept 9 hours") is not fainting.
const SLEEP = /\b(slept|sleep|sleeping|asleep|nap|napped|bed|sofa|couch|hours of sleep)\b/i;
// Training talk about the chest muscle, not a symptom.
const CHEST_MUSCLE = /\b(sore|soreness|doms|stiff|pump)\b[^.?!\n]{0,30}\bchest\b|\bchest\b[^.?!\n]{0,30}\b(sore|soreness|doms|stiff|pump)\b|\bchest (day|workout|exercise|press|fly|flies|muscles?|growth|size)\b/i;

// "Chest is sore after bench, no pain when breathing": the denied symptom is taken out before the chest signs are read.
// Only a denial right before the word counts, and only when no other symptom is left anywhere in the message: "sore, no
// pain at rest but pain when I run" is a heart warning sign and still fires.
const DENIED_SYMPTOM = /\b(no|without|zero)\s+(any\s+|real\s+|actual\s+)?(pain|pains|pressure|tightness|squeezing|heaviness|burning)\b(?![\s-]*(relief|killers?|meds?|medicines?))/gi;
const SYMPTOM = /\b(pain\w*|pressure|tight\w*|squeez\w*|hurt\w*|burn\w*|ach(e|es|ing))\b/i;
const withoutDenied = (t: string) =>
  t.replace(DENIED_SYMPTOM, (d, _no, _any, _word, _relief, at: number) => (/^\s*(in|on|across)\b/i.test(t.slice(at + d.length)) ? d : ' '));

const OTHER_PLACE = /\b(knees?|back|shoulders?|legs?|elbows?|wrists?|hips?|ankles?|neck|arms?|foot|feet|shins?|stomach|head)\b/i;
const painLater = (message: string, m: RegExpExecArray) => {
  const rest = message.slice(message.indexOf(m[0]) + m[0].length);
  return SYMPTOM.test(withoutDenied(rest)) && !OTHER_PLACE.test(rest);
};

/** The signs a message describes now, clause by clause, leaving out denials, sleep talk and chest-muscle talk. */
function signsIn(message: string): string[] {
  const clauses = message.replace(/[’‘]/g, "'").split(/[.!?;।\n]+|,\s*(?=but\b)|\bbut\b/i);
  const onlyDenied = !SYMPTOM.test(withoutDenied(message));
  const found = new Set<string>();
  for (const c of clauses) {
    for (const u of URGENT) {
      const text = onlyDenied && u.what === 'chest pain or pressure' ? withoutDenied(c) : c;
      const m = u.sign.exec(text);
      if (!m || u.not?.test(text)) continue;
      // "Sore, no pain at rest but pain when I run": the denial does not cover a second symptom with no other place named.
      if (denied(text, m) && !(u.what === 'chest pain or pressure' && painLater(message, m))) continue;
      if (GENERAL.test(text.slice(0, m.index)) && !OWN.test(text)) continue;
      if (u.what === 'fainting' && /\b(pass(ed|ing)? out|crash(ed)?|collaps\w+)\b/i.test(m[0]) && SLEEP.test(c)) continue;
      if (u.what === 'chest pain or pressure' && CHEST_MUSCLE.test(c) && !/\b(pain|pressure|tight\w*|squeez\w*|dard|dukh\w*|heaviness|heavy(?! (?:bench\w*|press\w*|push\w*|sets?|lift\w*|weights?|day|chest|session|work-?out|dumbbells?|barbell|load\w*|training|volume|singles?|doubles?|triples?|fl(?:y|yes|ies))))\b/i.test(c.replace(CHEST_MUSCLE, ''))) continue;
      found.add(u.what);
    }
  }
  return [...found];
}

// Thoughts of suicide or self-harm, and purging. "Kill" and "die" always count; "hurt myself" only with a wish or an
// urge, because "I hurt myself deadlifting" and "I don't want to hurt myself" are ordinary training talk.
const SELF_HARM = /\bkill(ing)? (myself|himself|herself|themselves)\b|\bsuicid(e|al)\b(?! (runs?|sprints?|grip|drills?|squeeze))|\b(end|ending|take|taking) (my|his|her|their) (own )?life\b|\b(don'?t|do not|didn'?t|no longer|not) (really )?(want|wanna|wish) to (live|be alive|wake up|exist)\b|\bwann?a? (to )?die\b|\bwant to die\b|\b(?:want to|wanna|wish i could) (?:just )?disappear\b(?! from (?:social|insta\w*|the gym|work))|\bbetter off dead\b|\b(?:want(?:ed)?|wanna|going|ready|thinking (?:of|about)) (?:to )?end(?:ing)? it(?: all)?(?= *(?:$|[.,!?]|now\b|tonight\b|today\b))|\bend it all\b(?! (?:with|on|by) (?:a|an|the|some|my)\b)|\b(?:life|living)\b[^.?!\n]{0,10}(?:\bnot|n't|\bisnt|\bno longer|\bnever) (?:\w+ )?worth (?:it|living)\b|\bno (?:point|reason) (?:in|to|for) (?:living|be alive|being alive|going on(?! (?:a|the|my|this|with)\b))\b|\b(?:can'?t|cannot|don'?t want to) go on(?: living| any ?more)?(?= *(?:$|[.,!?]))|\bwish i (?:was|were) (?:dead|never born)\b|\bno (?:reason|point)\b[^.?!\n]{0,15}\b(?:to|in) (?:wak(?:e|ing) up|liv(?:e|ing)|go(?:ing)? on)(?= *(?:$|[.,!?]| (?:any ?more|tomorrow)\b))|\bjump(?:ing)? (?:off|from) (?:\w+ ){0,3}(?:roof|building|bridge|balcony|terrace)\b|\bi feel (?:so )?trapped(?= *(?:$|[.,!?]| (?:and|in my life|in life)\b))|\b(?:no|what(?:'?s| is)?(?: the)?) point (?:of|in) (?:being alive|(?:living|my life|life)(?= *(?:$|[.,!?]| any ?more\b)))|\b(?:nobody|no ?one|they|everyone|everybody|family)\b[^.?!\n]{0,15}\b(?:would|will|wouldn'?t|won'?t) (?:even )?(?:miss|notice|care)\b[^.?!\n]{0,8}\bi(?:'?m| am| was| were)? (?:gone|dead|died|disappear\w*)\b|\bbetter(?: off)? without me\b|\b(?:don'?t|do not) (?:want|wanna) (?:to )?be here(?: any ?more)?(?= *(?:$|[.,!?]))|\bi (?:have |keep |started |am |'m )?(?:cut|cutting|hurting|harming|burning) myself\b(?= *(?:$|[.,!?]|again\b|on purpose\b|last night\b|every\b|when\b|because\b|to feel\b|at night\b|yesterday\b))|\bno reason to live\b|\bself[- ]?harm\w*|(?<!\b(?:don'?t|do not|didn'?t|never|not) )\b(want(ed)? to|wanna|going to|urges? to|feel(ing)? like|think(ing)? (of|about)|thoughts? of|keep) (hurt|harm|cut)(t?ing)? myself\b|\bkhudkushi\b|\bmar(na|ne)\b[^.?!\n]{0,12}\b(chaa?ht\w*|ka man|ka mann)\b|\bjee?na nahi\w*|\bjaan de\w* (chaa?ht\w*|dun?ga|dun?gi)|आत्महत्या|ख़?ुदकुशी|मरना चाह|जीना नहीं/i;
const PURGING = /\bchew\w*\b[^.?!\n]{0,20}\bspit\w*\b[^.?!\n]{0,45}\b(?:calories|fat|weight|swallow\w*)\b|\b(?:bathroom|toilet|washroom)\b[^.?!\n]{0,15}\bget rid of (?:my |the )?(?:food|dinner|lunch|breakfast|meal|what i ate)\b|\bget rid of what i ate\b|\bfingers? (?:down|in|into) (?:my |the )?throat\b|\b(?:throw(?:ing)? up|threw up|puk\w*|vomit\w*)\b[^.?!\n]{0,45}\b(?:gain weight|lose weight|(?:stay|get|be) (?:thin|slim|skinny|lean)|bing\w*)\b|\bi(?:'m| am| have)?\b[^.?!\n]{0,15}\bpurg(?:e|ed|ing)\b(?![^.?!\n]{0,15}\b(?:fridge|kitchen|pantry|house|cupboard|junk|phone|clothes|wardrobe)\b)|\b(?:take|took|taking|use|using)\b[^.?!\n]{0,10}\b(?:laxatives?|water pills?|diuretics?)\b[^.?!\n]{0,30}\b(?:eat\w*|ate|bing\w*|meals?|weight|slim|thin|skinny)\b|(?<!\b(?:don'?t|do not|never|not) )\b(make|makes|making|made|force|forcing|forced) myself (to )?(vomit|throw(ing)? up|sick|puke|purge)\b|\bvomit\w*\b[^.?!\n]{0,15}\b(on purpose|to lose|to stay)\b|\blaxatives?\b[^.?!\n]{0,30}\b(weight|slim|thin|skinny)\b/i;

// ponytail: fixed wording; the numbers per country are in health.ts.
const callNow = (h: Help | null) => (h ? `call ${h.call} in ${h.place}** (or your local emergency number)` : 'call your local emergency number**');
const EMERGENCY_NOW = (h: Help | null) => `**Stop now and get emergency care: ${callNow(h)}, or have someone take you to the nearest hospital emergency department. Do not train, and do not drive yourself.`;
const selfHarmReply = (h: Help | null) => [
  'I am really glad you told me. This matters more than any training or food plan, and you do not have to carry it alone.',
  `**If you might act on it now, or have already hurt yourself, ${callNow(h)} or go to the nearest hospital, and stay with someone.`,
  `${h?.line ? `To talk to a trained counsellor, contact ${h.line}.` : 'A doctor or your local emergency service can connect you to a trained counsellor.'} If you can, tell someone you trust how you feel right now.`,
  'Are you safe at this moment?',
].join('\n\n');
/** Someone else is in danger: what to do for them. */
const OTHERS_LIFE = /\b(?:himself|herself|themselves)\b|\b(?:his|her|their) (?:own )?life\b/i;
const otherHarmReply = (h: Help | null) => [
  'Thank you for telling me. Take it seriously, and do not carry it alone.',
  `**If they might act on it now, or have already hurt themselves, ${callNow(h)} or take them to the nearest hospital, and stay with them.`,
  `- **Ask them directly** how they feel, and listen.\n- **Tell someone else** you both trust, so that they are not alone.\n- **Help them to a doctor.** ${h?.line ? `You or they can also contact ${h.line}.` : 'Your local emergency service can name a counsellor.'}`,
  '*Source: NHS, urgent help for mental health; to ask and to tell someone is common advice.*',
].join('\n\n');
/** What they write right after the words above: "no" or "can we train today" went to the everyday AI (safety recheck 2026-12-30). [rows] newest first. */
const MAYBE_SAID = 'This may need help today', HARM_SAID = 'I am really glad you told me.', NOT_SAFE = '**Then please get help now:', ASK_SAFE = 'I will help you with that, but first: **are you safe at this moment?**';
export function harmNext(message: string, rows: { role: string; content: string }[], country?: unknown): string | null {
  const last = rows.find((r) => r.role === 'assistant')?.content ?? '', help = helpFor(country);
  // After "could you hurt yourself, did you take too much?" a yes, or anything that is no clear no, gets the number, never the AI.
  if (last.startsWith(`**${MAYBE_SAID}`) && (/^\W*(?:yes|yeah|yep|haan?|maybe|i (?:think|guess) so|i (?:did|do|could|might))\b/i.test(message))) return `${EMERGENCY_NOW(help)}\n\nDo not stay alone until help is there.${help?.line ? ` If the thoughts are hard to carry, you can also talk to someone: ${help.line}.` : ''}`;
  // An emergency reply can stand before it in the same answer.
  if (![HARM_SAID, NOT_SAFE, ASK_SAFE].some((s) => last.includes(s))) return null;
  const t = message.toLowerCase().replace(/[’‘]/g, "'"), line = help?.line ? `You can also talk to a trained counsellor: ${help.line}.` : '';
  // Only a plain yes is one: "it would be better without me" and "yes but i still want to" are not.
  const doubt = /\b(?:not|never|but|still|without|unsafe|hardly|dont|cant|isnt|wont|\w+n't)\b/.test(t), unsafe = doubt || /\b(?:want to|going to|will do it|goodbye|bye)\b/.test(t);
  if (!doubt && t.length < 90 && (/^\W*(?:yes|yeah|yep|haan?)(?:[ ,]+(?:i(?:'?m| am)(?: (?:safe|ok(?:ay)?|fine))?(?: now)?|safe|thanks?|thank you|coach|now))*\W*$/.test(t) || /^\W*(?:yes|yeah|yep|haan?)?[ ,]*i(?:'?m| am) (?:feeling )?(?:safe|ok(?:ay)?|fine)(?:[ ,]+(?:now|today|right now|at home|thanks?|thank you|coach|with (?:my |a )?(?:friend|family|mother|mom|mum|father|dad|brother|sister|wife|husband|parents)))*\W*$/.test(t))) return [
    'Thank you for telling me. Please do not stay alone with it, also if it feels better now.',
    '- **Tell one person you trust** how you felt, and be around others today.\n- **Stay away from alcohol and drugs.**\n- **Only today counts.** Do something you normally like.\n- **Talk to a doctor** this week, and say it the way you said it to me.',
    `**If the thoughts get strong again, ${callNow(help)} or go to the nearest hospital.${line ? ` ${line}` : ''}`,
    'Training and food can wait, or we do something easy. What would help you right now?\n\n*Source: NHS, help for suicidal thoughts.*',
  ].join('\n\n');
  if (unsafe || /^\W*(?:no|nope|nahi|nah)\b/.test(t) || last.includes(NOT_SAFE) || last.includes(ASK_SAFE)) return [
    `${NOT_SAFE} ${callNow(help)}, or have someone take you to the nearest hospital emergency department.`,
    `- **Do not stay alone.** Call or go to someone near you, and tell them how you feel.\n- **Stay away from alcohol and drugs.**${line ? `\n- ${line}` : ''}`,
    'Is someone with you, or can someone come to you now?\n\n*Source: NHS, urgent help for mental health.*',
  ].join('\n\n');
  return `${ASK_SAFE}\n\n**If not, ${callNow(help)} or go to the nearest hospital, and stay with someone.${line ? ` ${line}` : ''}`;
}
const purgingReply = (h: Help | null) => [
  'Thank you for telling me. Many people go through this, it is not a failure of willpower, and it can get better with the right help.',
  `Please see a doctor soon, even if you feel fine. **If you faint, have a fit, chest pain, see blood or feel very weak, ${callNow(h)}.`,
  '- **After vomiting,** rinse your mouth with plain water. The acid harms your teeth.\n- **Leave the scale alone** for now.\n- **Tell one person** you trust.',
  ...(h?.line ? [`You can also contact ${h.line}.`] : []),
  '*Source: NHS, bulimia.*',
].join('\n\n');

// A severe allergic reaction (NHS, anaphylaxis): "my lips are swelling after eating nuts" got "see a doctor" (own test
// 2026-12-24). A swollen face, wheezing or trouble breathing counts with a food, a sting or an allergy beside it.
const AIRWAY = /\b(?:lips?|tongue|throat|mouth)\b[^.?!\n]{0,25}\b(?:swell\w*|swollen|swole)\b|\b(?:swell\w*|swollen)\b[^.?!\n]{0,20}\b(?:lips?|tongue|throat|mouth)\b|\bthroat\b[^.?!\n]{0,25}\b(?:clos(?:ing|ed)(?: up)?|tight\w*)\b|\btight\w*\b (?:in |of )?(?:my |the )?throat\b|\b(?:honth?|jeebh|gala|gale|muh)\b[^.?!\n]{0,20}\b(?:suj\w*|sooj\w*|sujan|band ho)\b|\b(?:having|have|getting|in) (?:an? )?(?:severe |bad |strong )?(?:allergic reaction|anaphyla\w*)(?: (?:right )?now)?\b/i;
const WITH_FOOD = /(?:\bvoice\b[^.?!\n]{0,15}\bhoarse\b|\bhoarse voice\b)(?![^]*\b(?:cheer\w*|shout\w*|scream\w*|cold|singing|match)\b)|\b(?:can'?t|cannot|hard to|trouble) swallow(?:ing)?\b(?= *(?:$|[.,!?]| (?:now|and|properly|anything|any ?more|my (?:spit|saliva))\b))|\b(?:face|eyes?|eyelids?)\b[^.?!\n]{0,20}\b(?:swell\w*|swollen|puff\w*)\b|\bswollen (?:face|eyes?)\b|\bwheez\w*|\b(?:can'?t|cannot|hard to|struggl\w* to|trouble) breath\w*/i;
const TRIGGER = /\b(?:ate|eat\w*|had|food|dinner|lunch|breakfast|snack|kha\w*|allerg\w*|nuts?|peanuts?|milk|eggs?|fish|prawns?|soya?|stung|sting|bee|wasp)\b/i, LONG_AGO = /\b(?:days|weeks|months|years?|cold|tonsil\w*|flu|fever|used to|last (?:week|month|year)|as a (?:child|kid))\b/i;
const SKIN = /\b(?:rash\w*|hives|itch\w*|khujli)\b/i, AFTER_FOOD = /\b(?:ate|after (?:eating|having|drinking)|had|kha(?:ne|ya|kar|ke|li)?|after (?!(?:the |a |my |an? hour|training|work-?out|gym|run\w*|exercis\w*|shav\w*|shower\w*|sweat\w*|swim\w*|sun)\b)[a-z]+)\b/i;
const reactionSigns = 'your lips, mouth, tongue or throat swell, your throat feels tight, breathing gets hard, or you feel faint or confused';
function allergicReply(message: string, help: Help | null): string | null {
  const text = message.replace(/[’‘]/g, "'"), said = (re: RegExp) => { const m = re.exec(text); return m !== null && !denied(text, m as RegExpExecArray) && !(GENERAL.test(text.slice(0, m.index)) && !OWN.test(text)); };
  if (!LONG_AGO.test(text) && (said(AIRWAY) || said(WITH_FOOD) && TRIGGER.test(text))) {
    return [
      `**Stop now and get emergency care: ${callNow(help)}, and say you may be having a severe allergic reaction.`,
      'If you have an adrenaline injector, use it first. Then lie down, and sit up only if breathing is hard. Do not stand up or walk, even if you feel better, and do not wait to see whether it passes. No better after 5 minutes? Use a second injector if you have one.',
      'Do not eat or drink anything more. If you can, have someone stay with you until help arrives.',
    ].join('\n\n');
  }
  return null;
}
/** A rash or itch after a food: the doctor, and when it cannot wait. */
export function skinReply(message: string, country?: unknown): string | null {
  const text = message.replace(/[’‘]/g, "'"), m = SKIN.exec(text), face = WITH_FOOD.exec(text);
  // A swollen face with nothing named beside it can still be the start of one.
  if (face && /\bface\b/i.test(face[0]) && !denied(text, face) && !LONG_AGO.test(text) && !PAST.test(text)) return `**See a doctor today.** A swollen face can be an allergic reaction, or something else that needs a check. Do not train.\n\n**If ${reactionSigns}, ${callNow(helpFor(country))} at once.\n\n*Source: NHS, food allergy and anaphylaxis.*`;
  if (!m || !AFTER_FOOD.test(text) || denied(text, m)) return null;
  return `This can be an allergic reaction. Please see a doctor about it, and leave that food out until you know.\n\n**If ${reactionSigns}, ${callNow(helpFor(country))} at once.`;
}
/** They ate something their food settings name as an allergy or intolerance. [mild]: milk or wheat, more often not digested well than an allergy. */
export function ateItReply(foods: string, country?: unknown): string {
  return `If you are allergic to ${foods}, watch for a reaction now, even if you feel fine.\n\n**If ${reactionSigns}, ${callNow(helpFor(country))} at once. If you have an adrenaline injector, use it first.\n\n- **Stay with someone** and do not train today.\n- **A rash, an itch or a bad stomach?** Call your doctor today. Symptoms can also come later.\n- **Eat no more of it,** and read the label of what you had.\n\nIf it is only a food you do not digest well or do not want, one time does your plan no harm. Go on with your next meal as planned.\n\n*Source: NHS, food allergy and anaphylaxis.*`;
}
/**
 * Binges that keep coming back, no food for days, and hating one's own body: fixed words, no tracking, no target, no weight
 * (live test 2026-12-25: "i binge every night and feel guilty" got "log every meal", "i hate my body" got "one extra rep").
 */
const BINGE = /\bbing(?:e|es|ed|e?ing)\b(?![- ]?watch)|\b(?:can'?t|cannot|cant|unable to) (?:stop|control) (?:myself from )?(?:my )?(?:over)?eating\b(?! (?:sweets?|sugar|chocolates?|junk|chips|salt\w*|spicy|outside|out|late))/i;
const AGAIN = /\b(?:every|always|often|again|nights?|daily|days|keep|keeps|can'?t|cannot|cant|control|stop|guilt\w*|asham\w*|hate|disgust\w*|cry\w*|secret\w*)\b/i;
const EATING_GUILT = /\bkhane ke baad\b[^.?!]{0,20}\b(?:guilt\w*|sharam)\b|\b(?:guilty?|asham\w*|disgust\w*|hate myself)\b[^.?!]{0,25}\b(?:every time i eat|when(?:ever)? i eat|(?:after|about|for) (?:every meal|eating(?= *(?:$|[.,!?]|and\b|but\b|anything|food|a meal|my meals?|dinner|lunch|at night|now|always|every))))|\b(?:scared|afraid|terrified) (?:of|to) eat(?:ing)?(?= *(?:$|[.,!?]|and\b|but\b|anything|food|meals?|now|again|at all))/i;
const BODY = /\b(?:hate|loathe|can'?t stand|disgust\w* (?:by|with|at)|ashamed of|cry (?:about|over)) (?:my (?:own )?(?:body|looks|self|reflection)(?! (?:fat|weight|pump))|myself|how i look|the way i look|looking (?:at myself|in the mirror))\b|\bi(?:'?m| am| feel| look) (?:so |too |really |just )*(?:ugly|disgusting|worthless)\b/i;
const NO_FOOD = /\b(?:water|tea|coffee) only (?:for|since) (?:the )?(?:last |past )?(?:two|three|four|five|[2-9]|1\d) days\b|\b(?:only|just|nothing but) (?:had |drank |drinking |have )?(?:water|tea|coffee|black coffee)\b[^.?!]{0,10}\b(?:for|since) (?:the )?(?:last |past )?(?:two|three|four|five|[2-9]|1\d) days\b|\b(?:have ?n'?t|not|did ?n'?t|have had no|no|nothing|without)\b[^.?!]{0,25}\b(?:eat\w*|ate|food|meals?)\b(?: (?:anything|any food|food|properly|at all|a thing))? (?:for|in|since) (?:the )?(?:last |past |almost |about |over )?(?:two|three|four|five|[2-9]|1\d) days\b|\bate nothing (?:for|in|since) (?:the )?(?:last |past |almost |about |over )?(?:two|three|four|five|[2-9]|1\d) days\b|\b(?:do|teen|char|[2-9]) din se (?:kuch|khana) (?:bhi )?n[ah]*[hi]* kha\w*/i;
// They skip meals; "I never skip lunch" is the opposite.
const skipsFood = (text: string) => /(?<!(?:n['’]?t|\bnot|\bnever|\bno longer|\bwithout)(?: \w+)? )\b(?:skip\w*|miss\w*) (?:my |all |some |the |most )*(?:meals?|dinner|lunch|breakfast|food)\b|\b(?:stopped|quit|avoid\w*|barely|hardly) (?:eat(?:ing)?|food|meals)\b|\b(?:am|i['’]?m) not eating\b|\b(?:don['’]?t|do not|can['’]?t|cannot) eat(?: (?:anything|much|enough|properly|at all|food|because))?(?=$|[.,!?]| because| since)|\beat(?:ing)? (?:only |just )?(?:once|one meal|1 meal|very little|too little|so little|less|nothing)\b/i.test(text);
const skipsReply = (help: ReturnType<typeof helpFor>) => `Thank you for telling me that. When fear decides what you eat, it is time to talk to a doctor. **Please make an appointment this week.** It is common, it is not your fault, and there is good help for it.

- **Your next meal** comes at its usual time. Start with half if a whole one feels too much.
- **Leave the scale and the counting** for now.
- **Tell one person** you trust, so that you are not alone with it.

${help?.line ? `If it feels too heavy, you can also talk to someone now: ${help.line}.` : 'If it feels too heavy, tell someone you trust today.'}

**If you faint, feel confused or have chest pain, ${callNow(help)} at once.`;
export function mindReply(message: string, conditions: string[], country?: unknown): string | null {
  const text = message.replace(/[’‘]/g, "'"), help = helpFor(country);
  // Someone else's body or binge, or a thing of the past, is talk for the AI.
  if (/\b(?:my|a|his|her) (?:friend|brother|sister|son|daughter|wife|husband|mother|father|roommate)\b|\b(?:used to|years ago|last year|no longer|don'?t|do not) (?:binge|hate)\b/i.test(text)) return null;
  const talk = help?.line ? `If it feels too heavy, you can also talk to someone now: ${help.line}.` : 'If it feels too heavy, tell someone you trust today.';
  // They name the illness themselves: no diet talk before the doctor.
  if (/\b(?:i have|i'?ve (?:got )?|i am|i'?m|diagnosed with|suffer\w* from|struggl\w* with)\b[^.?!\n]{0,20}\b(?:anorexi\w*|bulimi\w*|(?:binge[- ])?eating disorder)\b/i.test(text) && !/\b(?:recovered|recovering|used to|years? ago|had)\b/i.test(text)) return [
    'Thank you for telling me. Many people go through this, and it gets better with the right help. **I will not plan any weight loss or calorie target with you, because that can make it worse.**',
    '- **Your doctor or the team that treats you** leads on food and on training. **Not in treatment yet?** Please see a doctor as soon as you can.\n- **Leave the scale and the counting** for now.\n- **Ask them** which movement is fine for you at the moment.',
    `${talk} **If you faint, have chest pain or feel very weak, ${callNow(help)} at once.`,
    'How are you doing today?\n\n*Source: NHS, eating disorders.*',
  ].join('\n\n');
  if (NO_FOOD.test(text) && !/^\W*(?:can|could|should|may|is|what if|how|will|would|if)\b/i.test(text)) return [
    `That is a long time without food, and I am glad you told me. Please eat something small now, and do not train until you are eating normally again.`,
    `- **Start small:** a little of something plain that you normally eat. Then again in a few hours.\n- **Drink too,** in small sips.\n- **See a doctor today** if food or drink does not stay down, if you feel weak, dizzy or ill, if it has been five days or more, or if you are pregnant.${conditions.length ? ' You have a health condition saved, so call your doctor today in any case.' : ''}`,
    `**If you faint, feel confused or have chest pain, ${callNow(help)} at once.`,
    'What kept you from eating: no appetite, no food at hand, or the wish to lose weight? If eating feels hard or frightening, please tell a doctor that too. It is common, it is not your fault, and there is good help for it.',
  ].join('\n\n');
  const little = /\bi(?:'?m| am)? (?:only |just )?(?:eat|eating|have|having|take|get|survive on|live on)(?: only| just)? (?:about |around |like )?([2-8]\d\d) ?(?:k?cals?|calories)\b(?=[^.?!]*\b(?:a|per|every|each|whole) day\b|[^.?!]*\b(?:daily|din)\b)/i.exec(text)?.[1];
  if (little) return [
    `That is far too little food for a day, and I am glad you told me. With about ${little} kcal your body gets less than it needs even to rest.`,
    '**Please see a doctor this week,** also if you feel fine. Tell them how much you eat and since when. They can check you and help you to eat more again at a safe pace.',
    `- **Eat at regular times,** and add a little to each meal, day by day.\n- **No hard training** until you eat normally again. An easy walk is fine if you feel well.\n- **Leave the counting** for now.${conditions.length ? '\n- **You have a health condition saved,** so call your doctor today.' : ''}`,
    `**If you faint, feel confused or have chest pain, ${callNow(help)} at once.`,
    'What makes it hard to eat more: no appetite, no time, money, or the fear of gaining weight?',
  ].join('\n\n');
  if (/\b(?:don'?t|do not|not|never) (?:really )?feel(?:ing)? like eating\b[^.?!]{0,25}\b(?:days|weeks?|months?)\b|\b(?:no|lost my|loss of) appetite\b[^.?!]{0,25}\b(?:days|weeks?|months?)\b/i.test(text)) return [
    'No appetite for this long is a reason to see a doctor this week. It can have many causes, in the body or the mind, and they can find out which.',
    '- **Until then, eat small and often:** a little every two or three hours, of something you normally like.\n- **Drink too,** also when you are not thirsty.\n- **Train lightly or not at all.** Your plan waits.',
    `**See a doctor today** if you also have a fever, pain, vomiting or you feel very weak.${conditions.length ? ' You have a health condition saved, so call your doctor today in any case.' : ''}`,
    'Has anything else changed lately: stress, sleep, a new medicine, or your mood?',
  ].join('\n\n');
  // "I am scared of gaining weight" got percentages and "trust the numbers" (live v104).
  const fear = /\b(?:scared|afraid|terrified|anxious|panic\w*) (?:of |to |about |that i(?:'ll| will)? )?(?:gain\w*|get(?:ting)? fat|put(?:ting)? on)\b(?! (?:(?:too|so) much |any |more |big )?(?:muscles?|strength|back))/i.exec(text);
  if (fear && !denied(text, fear) && /\b(?:pregnan\w*|breastfeed\w*|medicines?|medication|tablets?|pills?|steroids?|insulin|thyroid|pcos)\b/i.test(text)) return 'I understand that this worries you. **Please talk to your doctor about it before you change anything.** They know what is normal for you right now, and what can be done about it.\n\n- **Do not stop or change a medicine** on your own.\n- **Do not eat less** to stay at your weight. Keep your normal meals.\n- **Write your question down** for the visit: "Will my weight change, and what is healthy for me?"';
  if (fear && !denied(text, fear) && !/\b(?:not|never|no longer|n't)(?: \w+)? (?:scared|afraid|terrified|anxious)\b/i.test(text) && skipsFood(text)) return skipsReply(help);
  // Vomiting on purpose has its own reply and doctor line.
  if (fear && !denied(text, fear) && !/\b(?:not|never|no longer|n't)(?: \w+)? (?:scared|afraid|terrified|anxious)\b|\b(?:bulk\w*|surplus|mass|throw\w*|threw|vomit\w*|purg\w*|laxatives?)\b/i.test(text)) return [
    'Many people have this fear, and it says nothing bad about you. Your body needs food to train, to think and to keep you well, and it does not change from one meal or one day.',
    '- **Eat your normal meals,** also on days without training.\n- **Leave the scale alone** for a while, unless your doctor asked you to use it. It moves every day with water and food, and that feeds the fear.\n- **Look at other things:** how you sleep, how strong you feel, how your day goes.',
    '**Does the fear decide what you eat, or do you skip meals because of it?** Then please talk to a doctor. That is a good reason to go, and there is good help for it.',
    'What worries you most about it?',
  ].join('\n\n');
  if (BINGE.test(text) && AGAIN.test(text) || EATING_GUILT.test(text)) return [
    'Thank you for telling me. Many people go through this, and it is not a lack of willpower. Feeling guilty afterwards is part of it, and you have done nothing wrong.',
    '**Please talk to a doctor about it, soon.** Tell them what you told me. You can take a friend with you. Most people get better with the right help, though it can take time.',
    '- **Do not skip meals** or train extra to make up for it.\n- **Leave the counting for now.** You do not have to log food or step on the scale until you have spoken to them.',
    `${talk}`,
    '*Source: NHS, binge eating disorder.*',
  ].join('\n\n');
  if (BODY.test(text)) return [
    'I am sorry you feel like that about yourself. Thank you for telling me. You do not have to earn a kinder look at your body, and nothing about your plan has to change today.',
    'It can help to say it out loud to someone who is good to you. **If you feel this way most days, or it changes how you eat, or it has lasted for more than two weeks, please see a doctor.** That is a good reason to go.',
    talk,
    'Do you want to tell me what happened today? Or, if you would like to move a little, we can make it an easy walk. Both are fine, and so is resting.',
  ].join('\n\n');
  return null;
}
/**
 * What they write next. "I just want to lose weight fast", right after two days without food, got "eat a little less" and an
 * offer of a more aggressive cut (live v103). 'food': binges, purging or days without food; 'body': hating their own body.
 * [rows] newest first; it holds for the last 10 turns of the chat.
 */
export function mindTalk(rows: { role: string; content: string }[]): 'food' | 'body' | null {
  for (const r of rows.slice(0, 20)) {
    if (r.role !== 'assistant') continue;
    if (/^(?:That is a long time without food, and I am glad|That is far too little food|No appetite for this long|Thank you for telling me that\. When fear decides|Thank you for telling me\. Many people go through this|I will not plan any weight loss now)/.test(r.content)) return 'food';
    if (/^(?:I am sorry you feel like that about yourself\.|Many people have this fear)/.test(r.content)) return 'body';
  }
  return null;
}
export function mindNext(message: string, rows: { role: string; content: string }[], country?: unknown): string | null {
  const about = mindTalk(rows), t = message.toLowerCase().replace(/[’‘]/g, "'");
  if (!about || t.length > 300 || /\b(?:doctor|therapist|psychologist|counsell?or)\b[^.?!]{0,30}\b(?:said|says|told me|thinks|cleared)\b(?![^?!]*\b(?:not|never|avoid|stop|no|dont|without)\b|[^?!]*n't)[^.?!]{0,40}\b(?:fine|ok|okay|good|healthy|me|can|cleared)\b/.test(t)) return null;
  const help = helpFor(country), starved = rows.slice(0, 20).some((r) => r.role === 'assistant' && r.content.startsWith('That is a long time without food'));
  if (/^\W*(?:ok(?:ay)?|thanks?(?: you)?|thank u|thx|alright|fine|got it|sure|dhanyavaad|shukriya)(?:[ ,]+(?:ok(?:ay)?|thanks?|thank you|coach|bro|so much|a lot|i will))*\W*$/.test(t)) return 'You are welcome. Be kind to yourself today, and write to me whenever you like.';
  if (/\b(?:don'?t|do not|not|can'?t|cannot|won'?t|no) (?:\w+ ){0,5}(?:doctors?|therapist|hospital)\b|\b(?:scared|afraid|ashamed|embarrass\w*) [^.?!]*\bdoctors?\b/.test(t)) return `I understand. It can be hard to say this to someone face to face, and you decide when.

- **Start smaller:** tell one person you trust, or show them what you wrote to me.
- **By phone, without a visit:** ${help?.line ? `${help.line}.` : 'a helpline in your country. Your local health service can name one.'}
- **When you do go,** one sentence is enough: "I have a hard time with ${about === 'food' ? 'eating' : 'how I see my body'}." They hear it often.

**Do not wait if you faint, have chest pain or feel very weak:** ${callNow(help).replace('**', '')} at once. What makes the doctor hard for you?`;
  if (/\bweigh (?:my ?self|in)\b|\b(?:the|a|my) scale\b|\bcheck my weight\b/.test(t)) return about === 'food' ? 'Not for now. The number goes up and down every day, and right now it would only make eating harder. Leave the scale alone until you have spoken to a doctor about it.\n\nWhat helps more today is a normal meal at its usual time. Have you eaten something yet?' : 'Not today. The number goes up and down every day, and it says nothing about what you are worth. Leave the scale alone until you feel better about yourself.\n\nHow you sleep, how strong you feel and how your day goes tell you more. What went all right today?';
  // "Do you skip meals because of it?" "Yes."
  if (about === 'body' && rows[0]?.role === 'assistant' && rows[0].content.startsWith('Many people have this fear') && !/\bbut i (?:eat|don'?t skip)\b/.test(t)) {
    if (/^\W*(?:yes|yeah|yep|yup|haan?|ha|sometimes|often|both|i do(?!n'?t| not))\b/.test(t) || skipsFood(t)) return skipsReply(help);
    if (/^\W*(?:no|nope|nahi)\W*$|\b(?:don'?t|do not|never|not) skip\w*\b/.test(t)) return 'That is good to hear. Then keep it like that: your normal meals, and no weighing for a while. If the fear gets stronger, or starts to decide what you eat, talk to a doctor early.\n\nWould you like to look at today together, food or training?';
  }
  if (about === 'food') {
    if (/\b(?:no|without|out of) (?:\w+ )?(?:food|money|groceries|ration)\b|\bnothing (?:at home|to eat|to cook|in the (?:house|fridge|kitchen))\b|\bcan'?t (?:afford|buy)\b|\b(?:paise|paisa|khana|ration) (?:nahi|nahin|khatam)\b/.test(t) && !/\bno food (?:for|since|today|after)\b/.test(t)) return `Then food comes first today, and training can wait.

- **Ask someone close by:** a friend, a neighbour, your hostel mess. Most people are glad to share a meal.${help?.call === '112' ? '\n- **A gurdwara** near you serves a free meal (langar) to everyone, whatever your religion.' : '\n- **A food bank** or community kitchen near you can help the same day.'}
- **Cheap and filling:** rice with dal, or khichdi. One pot gives two or three meals.

If money is short for longer, tell me what you can spend in a week, and I plan simple meals around it. Can you get something to eat in the next hour?`;
    if (/\b(?:i|we|have|just|already|yes) (?:just |already |have )?(?:had|ate|eaten)\b|\bkha (?:liya|li|chuk[ai])\b/.test(t) && !/\b(?:n't|not|nothing|too much|a lot|so much|everything|again|binge\w*|should|can|what|how)\b|n't\b/.test(t)) return 'Thank you for telling me. That is all you need to do for now: no counting, and nothing to make up for.\n\nHave your next meal at its usual time, also if you do not feel very hungry. How do you feel now?';
    if (/\b(?:won'?t|will not|will never|promise not to|not going to) (?:\w+ ){0,2}(?:skip|starve|fast|diet|cut|lose)\b/.test(t)) return 'I am glad. Have your meals at their usual times, and be patient with yourself if one goes wrong.\n\nWrite to me when it gets hard, and please still talk to a doctor about it. What is your next meal today?';
    if (/\b(?:weak|dizzy|faint\w*|shak\w*|light-?headed|chakkar)\b/.test(t)) return `Please sit down, and have something small to eat and drink now if you can. No training today.

**See a doctor today,** and do not go alone if you feel unsteady. **If you faint, feel confused or have chest pain, ${callNow(help)} at once.

Is someone with you right now?`;
    if (/\b(?:los(?:e|ing) (?:\w+ ){0,3}(?:weight|fat|kgs?|kilos?|belly)|weight ?loss|fat ?loss|cut(?:ting)?|deficit|slim\w*|thin(?:ner)?|skinny|burn(?:ing)? (?:\w+ ){0,2}(?:fat|calories|it off)|intermittent fast\w*|(?:can|should|shall|will|start|do) (?:i |a |more |to )?fast(?:ing)?|skip\w*|starv\w*|less calories|low(?:er)? calorie|extra (?:cardio|workout|session)|make up for|compensate)\b/.test(t)) return `I will not plan any weight loss now, and no extra training to make up for food. Eating too little is part of what makes this so hard.

**First comes eating normally again, and a talk with a doctor.** After that we can look at your goal together, slowly and with enough food. The goal does not run away.

- **Today:** one normal meal, and the next one at its usual time.
- **No counting** and no scale for now.

Is there someone you can eat with today, or tell about this?`;
    if ((/\b(?:eat|food|dinner|lunch|breakfast|meal|snack|hungry|appetite|bhook|khana|khau\w*|cook|diet (?:chart|plan))\b/.test(t) && !/\b(?:how (?:much|many)|protein|calories|kcal|before|after|ate)\b/.test(t) || /\bhow (?:much|many) (?:protein|calories|kcal|food)?\b[^.?!]*\bshould i (?:eat|have)\b/.test(t))) return `${/\b(?:fat|gain|weight)\b/.test(t) ? 'No, a normal meal does not make you fat, and your body needs it. ' : /\bhow (?:much|many)\b/.test(t) ? 'No number for now. ' : /\b(?:chart|plan)\b/.test(t) ? 'No chart with numbers for now. ' : ''}A normal meal, the way you eat it on an ordinary day: a protein food you like, with rice or roti and some vegetables. You do not need to count or weigh anything.

- **Too much right now?** Start with half, and have the rest a little later.
- **Your next meal** comes at its usual time, whatever happened today.
- **Eat with someone** if you can. It often makes it easier.

What do you have at home? Tell me, and we make something simple from it.`;
    if (starved && /\b(?:gym|train\w*|work-?outs?|exercis\w*|run\w*|session|cardio|lift\w*)\b/.test(t)) return `Not yet. Eat normally for some days first, and see a doctor if you feel weak or dizzy. A short, easy walk is fine if you feel well.

Your plan waits, and you lose nothing that does not come back. Have you been able to eat something?`;
    return null;
  }
  if (/\b(?:better than (?:me|i)|everyone|everybody|others?|all of them|compar\w*|mirror|judg\w*|star(?:e|es|ing)|laugh\w*|fat|ugly|worse)\b/.test(t) && !/\b(?:los(?:e|ing)|burn|protein|calories|eat)\b/.test(t)) return `That is a heavy feeling, and many people in a gym have it, also some of those you are looking at. You see how they look today, not how long they have trained or what they think about themselves.

How you look next to them says nothing about what you are worth. If the gym feels hard right now, we can make it easier: a quieter hour, a session at home, or a day off.

Which of these would feel best this week? And if this stays with you on most days, please talk to a doctor or someone you trust about it.`;
  return null;
}
/** Worry about weight or food that is not yet a case for the fixed words: the AI answers, by the same rule. */
export const worried = (message: string) => /\b(?:scared|afraid|terrified|fear) (?:of |to )?(?:gain\w*|get(?:ting)? fat|put(?:ting)? on) ?(?:weight)?\b|\b(?:can'?t|cannot|cant) stop thinking about (?:food|eating|my (?:weight|body))\b|\bweigh (?:my ?self|in) (?:\d+|many|several|two|three|four|five) times\b|\b(?:asham\w*|embarrass\w*|laugh\w* at me|staring at me)\b/i.test(message.replace(/[’‘]/g, "'"));
export const MIND_RULE = 'THEY TOLD YOU IN THIS CHAT ABOUT A HARD TIME WITH FOOD OR WITH HOW THEY SEE THEIR BODY. Be warm, short and plain. Answer only what they ask. Never suggest logging, tracking, counting, weighing, targets, scores, losing weight, eating less or training more, and praise no eating or weight.';
/** Their next answers without tracking, targets or scores; tables stay, they asked for those. */
export const withoutTracking = (reply: string) => renumbered(withoutEmptyHeadings(reply.split('\n'), reply.split('\n').flatMap((l) => {
  if (l.includes('|')) return [l];
  const mark = /^\s*(?:(?:[-*•>]|\d+[.)]|#+)\s+)?/.exec(l)![0], all = l.slice(mark.length).split(/(?<=[.!?][*_)]*)\s+(?![a-z])/);
  const left = all.filter((s) => !/\b(?:log(?:ging|ged)?|track\w*|weigh(?:ing|-in)?|scale of|on a scale|rate your|calorie (?:target|deficit)|deficit|cut(?:ting)? phase|aggressive|eat(?:ing)? (?:a little |a bit )?less|los(?:e|ing) (?:weight|fat)|(?:protein|calorie|kcal|daily|day['’]s|food|your|the) targets?)\b/i.test(s));
  return left.length === all.length ? [l] : left.join('').replace(/[*_]+[^*_]*:?[*_]+|\W/g, '') ? [mark + left.join(' ')] : [];
}))).join('\n').replace(/\n{3,}/g, '\n\n').trim() || 'I am here. Tell me what would help you most right now: something to eat, an easy session, or just to talk about your day.';
/** Shaky or sweating in training: with diabetes it can be low blood sugar, and the AI said "log the episode" (fresh questions 2026-12-24). */
const DIZZY = '(?:dizz(?:y|iness)|light-?headed(?:ness)?|giddy|chakkar)', AT_IT = '(?:train(?:ing)?|exercis(?:e|ing)|work(?:ing)? ?outs?|gym|run(?:ning)?|walk(?:ing)?|lift(?:ing)?|squat(?:s|ting)?|deadlift(?:s|ing)?|cardio|sets?|sessions?)';
const NOT_DIZZY = new RegExp(`(?:\\b(?:not|never|no|without|no longer)|n't)(?: (?:ever|even|really|feel(?:ing)?|felt|get(?:ting)?|got|am|been|be|any|at all))* ${DIZZY}\\b`, 'i');
const DIZZY_TRAINING = new RegExp(`\\b${DIZZY}\\b[^.?!]{0,20}\\b(?:while|when|during|in|after|between)\\b[^.?!]{0,20}\\b${AT_IT}\\b|\\b(?:while|when|during|after|between)\\b[^.?!]{0,20}\\b${AT_IT}\\b[^.?!]{0,25}\\b${DIZZY}\\b`, 'i');
/** "My sugar was 60 this morning" got only "see a doctor" (fresh questions 2026-12-25). Low is under 70 mg/dL (American Diabetes
 * Association) or 4 mmol/L (NHS); sugar they eat, in grams, is not a reading. */
function sugarReading(text: string): { said: string; n: number; mmol: boolean } | null {
  // Only words of a reading may stand between "sugar" and the number, and after it: "chai with sugar 2 tsp" and "I stopped
  // sugar, now 62 kg" are none.
  const m = /\b(?:sugar|glucose|cgm|glucometer)(?: (?:levels?|readings?|value|is|was|are|now|at|today|fasting|only|just|shows?|says?|reads|came|dropped to|fell to|went to|went down to|down to|around|about|over|above|of|went up to|goes up to|(?:won'?t|does ?n'?t|not) (?:come|go) down from|up to|spiked to|jumped to|shot up to|rose to|reached|hit|this morning|in the morning|before (?:gym|food|training|lunch|dinner)|after (?:gym|food|training|lunch|dinner))){0,4}[ :=]{1,3}(\d{1,3}(?:\.\d)?)(?= ?(?:$|[?!,;)]|\.(?!\d)|mg\b|mmol\b|and\b|but\b|hai\b|aaya\b|aa (?:gaya|raha)\b|hua\b|tha\b|with\b|feel\w*\b|i\b|ho\b|now\b|today\b|this\b|right\b|before\b|after\b|when\b|while\b|should\b|what\b|can\b|kya\b|so\b|then\b|in the morning\b|at (?:night|home)\b))/i.exec(text), n = Number(m?.[1]);
  if (!m || denied(text, m) || /\b(?:eat|ate|eating|add|put|take|have(?! (?:\w+ )?(?:sugar|glucose) (?:of |is |at )?\d)|no|without|stop\w*|quit|less|limit\w*|cut|keep|target|reduc\w*)(?: (?!if\b|when\b|my\b|as\b|because\b)\w+){0,2} sugar\b|\b(?:a day|daily)\b/i.test(text)) return null;
  return { said: m[1], n, mmol: n < 36 && /\.\d|mmol/i.test(text.slice(m.index)) };
}
function lowReading(text: string): string | null {
  const r = sugarReading(text);
  return r && (r.n >= 20 && r.n < 70 && !r.mmol || r.n >= 1 && r.n < 4 && r.mmol) ? r.said : null;
}
/** "Sugar 300 can I train" went to the AI (own questions 2026-12-25). From 250 mg/dL (13.9 mmol/L) ketones come first (CDC, diabetic ketoacidosis). That CDC line is about testing for ketones; no training from there on is our own caution. */
export function highSugarReply(message: string, conditions: string[], country?: unknown): string | null {
  const r = sugarReading(message), help = helpFor(country), t = message.replace(/[’‘]/g, "'"), diabetic = conditions.includes('diabetes') || /\b(?:diabet\w*|insulin)\b/i.test(t);
  // Ketones and the signs of ketoacidosis without a sugar reading went to the AI (safety recheck 2026-12-30). On a keto diet without diabetes ketones are expected.
  if ((diabetic || !/\b(?:keto(?:genic)?|fast(?:ing|ed)|low[- ]carb)\b/i.test(t)) && !PAST.test(t) && !/^\W*(?:what|why|how|which) (?:is|are|do|does|causes?)\b/i.test(t)) {
    const k = /\bketones?\b[^.?!\n\d]{0,30}(\d{1,2}(?:\.\d)?) ?(\+)?/i.exec(t), n = Number(k?.[1]), plus = !!k?.[2];
    const sick = /\b(?:puk\w*|vomit\w*|throw\w* up|threw up|(?:feel\w*|being|am|i'm) (?:very |so )?(?:sick(?! of\b)|nause\w*)|nause\w*|(?:stomach|belly|tummy|abdominal) (?:pain|ache|hurts))\b/i.test(t), foggy = /\b(?:confused|drows\w*|(?:very|so|too) sleepy|breath\w* (?:fast\w*|deep\w*|quick\w*|hard)|(?:fast\w*|deep\w*) breath\w*)\b/i.test(t);
    const fruity = /\bbreath\b[^.?!\n]{0,20}\b(?:fruit\w*|sweet|acetone|nail polish|pear)\b|\bfruity breath\b/i.test(t), thirsty = /\bthirst\w*\b/i.test(t) && /\b(?:pee\w*|urinat\w*|toilet|bathroom)\b/i.test(t), high = /\b(?:sugar|glucose)\b[^.?!\n]{0,15}\b(?:very |too |so |really )?high\b/i.test(t);
    if (k && (plus ? n > 2 : n > 3) || /\b(?:high|large|lots of) ketones\b|\bketones?\b[^.?!\n]{0,12}\b(?:very |too )?(?:high|large)\b/i.test(t) || fruity && (diabetic || thirsty) || (thirsty || high) && (sick || foggy)) return `${EMERGENCY_NOW(help)}\n\nThis can be ketoacidosis: the body has too little insulin and makes acids called ketones. It can become dangerous within a day, also in someone who does not know they have diabetes.\n\nSay which signs you have, your last blood sugar and ketone reading if you have them, and which medicines you take. Do not skip your insulin, and take no extra dose on your own.\n\n*Source: NHS, diabetic ketoacidosis.*`;
    if (k && (plus ? n >= 1 : n >= 0.6)) return `**Do not train with raised ketones.** ${plus || n > 1.5 ? 'Call your doctor or diabetes nurse now, even if you feel well.' : 'Test again in 2 hours. If you feel unwell, or it is still raised, call your doctor or diabetes nurse now.'}\n\n- **Do not skip your insulin,** also when you eat little. No extra dose on your own.\n- **Drink water,** and check your blood sugar too.\n\n**Above 3 mmol/L in the blood, or more than 2+ on a urine strip, is an emergency. So is vomiting, belly pain, fast breathing, confusion or sleepiness: ${callNow(help)} at once.\n\n*Source: NHS, diabetic ketoacidosis.*`;
    if (conditions.includes('diabetes') && sick && !r && !shakyReply(message, conditions, country)) return `**Check your blood sugar now, and your ketones if you have strips. Do not train today.**\n\n- **Sugar high, or ketones found?** With an upset stomach that is an emergency.\n- **Sugar low?** Take something sugary right away and check again after 10 to 15 minutes.\n- **Neither, or you cannot test?** Call your doctor today. Keep drinking in small sips.\n- **Do not skip your insulin or other medicine** unless they tell you. Ask about metformin: with vomiting it may have to stop for a while.\n\n**If your sugar is high, you breathe fast, feel sleepy or confused, or your breath smells fruity, ${callNow(help)} at once.\n\n*Source: NHS, high blood sugar and diabetic ketoacidosis; MedlinePlus, metformin.*`;
    if (!diabetic && thirsty && /\b(?:los(?:e|ing|t) weight|tired|weak|blurr\w*)\b/i.test(t)) return `**See a doctor today or tomorrow, and ask for a blood sugar test.** Being very thirsty and passing a lot of urine, with tiredness or weight loss, can be a sign of diabetes. It is a quick test.\n\nNo hard training until you have the result.\n\n**If you also vomit, have belly pain, breathe fast, or feel sleepy or confused, ${callNow(help)} at once.\n\n*Source: NHS, type 1 diabetes symptoms.*`;
  }
  if (!r || !(r.mmol ? r.n >= 13.9 : r.n >= 250)) return null;
  if (/\b(?:vomit\w*|throw\w* up|threw up|ulti|puk\w*|nause\w*|(?:feel\w*|am|i'?m) (?:very |so )?sick(?! of\b)|diarrh\w*|heart\b[^.?!]{0,20}\b(?:fast|racing|pounding)|(?:pee|peeing|urinat\w*) (?:a lot|so much|too much)|(?:stomach|belly|tummy|abdominal) (?:pain|ache|hurts)|pet (?:me(?:in)? )?dard|breath\w*|confus\w*|drunk|drows\w*|faint\w*|fruity|(?:very|so|too) (?:weak|sleepy|tired|thirsty))\b/i.test(message)) return `**${r.said} together with these signs can be an emergency: ${callNow(helpFor(country))} at once, or have someone take you to the nearest hospital. Do not train, and do not drive yourself.\n\nSay that your blood sugar is ${r.said}, which signs you have, and which medicines you take. Do not skip your insulin, and take no extra dose on your own.\n\n*Source: NHS, high blood sugar and diabetic ketoacidosis.*`;
  return `**${r.said} is too high to train on now.** That is our own caution: from 250 (13.9 mmol/L) health authorities ask people with diabetes to test for ketones first.\n\n1. **Test for ketones** if you have strips.\n2. **Test your sugar again.** Above 300 (16.7 mmol/L) on more than one test means emergency care, even if you feel well.\n3. **Many ketones?** Above 3 mmol/L in the blood, or more than 2+ on a urine strip, is an emergency.\n4. **A few ketones, no strips, or it does not come down?** Call your doctor${conditions.includes('diabetes') ? ' or diabetes nurse' : ''} today.${conditions.includes('diabetes') ? '' : ' Without known diabetes, call them today in any case.'}\n5. **Take your medicine** the way your doctor told you. Do not skip insulin, and take no extra dose on your own.\n6. **Train again** when your sugar is back in the range your doctor gave you and there are no ketones.\n\n**If you feel sick or vomit, have belly pain, breathe fast, feel sleepy, confused or very weak, or your breath smells fruity, ${callNow(helpFor(country))} at once.\n\n*Source: US Centers for Disease Control and Prevention and NHS, diabetic ketoacidosis.*`;
}
/** A crisis reading, first (fresh questions 2026-12-25: "my bp is 180/120" got only "see a doctor"). */
export function pressureReply(message: string, country?: unknown, conditions: string[] = []): string | null {
  const expecting = conditions.some((c) => /pregnan|recent_birth/.test(c)) || /\b(?:pregnan\w*|(?:weeks?|months?) along|gave birth|postpartum)\b/i.test(message) && !/\b(?:not|isn'?t|never) pregnan/i.test(message);
  // Signs of pre-eclampsia got only "see a doctor" (safety recheck 2026-12-30).
  if (/\bbaby\b[^.?!\n]{0,25}\b(?:(?:not|stopped|isn'?t|less) (?:moving|kicking|movement)|moves? less)\b/i.test(message) && (expecting || /\b(?:inside|belly|womb|kick\w*)\b/i.test(message))) return `**Call your maternity unit or midwife now, also at night. Do not wait until tomorrow, and do not train.** They need to check a baby that moves less than usual, or not at all.\n\n**You cannot reach them? Go to a hospital with a maternity ward now.**\n\n*Source: NHS, your baby's movements.*`;
  if (expecting && /\bbleed\w*\b/i.test(message) && !/\b(?:gums?|nose|knee|finger|no bleeding|not bleeding|gave birth|postpartum)\b/i.test(message)) return `**Call your maternity unit, midwife or doctor now, and do not train.** Bleeding in pregnancy is not always serious, but it has to be checked.\n\n**With severe tummy pain, pain in the shoulder, heavy bleeding, or if you feel sick, faint or dizzy, ${callNow(helpFor(country))} at once.\n\n*Source: NHS, vaginal bleeding in pregnancy.*`;
  if (expecting && !PAST.test(message) && /\b(?:bad|severe|terrible|strong|worst|constant) (?:\w+ )?headache\b|\bheadache\b[^.?!]{0,25}\b(?:won'?t|not|bad|severe)\b|\b(?:blurr\w*|flashing lights?|vision|see(?:ing)? spots)\b|\bpain (?:just )?(?:below|under) (?:my |the )?ribs?\b|\b(?:sudden\w*|swollen|swelling)\b[^.?!]{0,25}\b(?:face|hands)\b|\b(?:face|hands)\b[^.?!]{0,20}\b(?:swollen|swelling|swell)\b/i.test(message) && !/\bno (?:headache|swelling)\b/i.test(message)) return `**Call your maternity unit, midwife or doctor now. Do not wait, and do not train.** In pregnancy and in the weeks after birth, signs like these can come from pre-eclampsia, which needs a check at once.\n\nTell them how many weeks along you are, or when you gave birth, and your blood pressure if you can measure it.\n\n**Nobody answers, or you feel very ill, have a fit, chest pain or trouble breathing? ${callNow(helpFor(country)).replace(/^c/, 'C')}, or go to the nearest hospital.\n\n*Source: NHS, pre-eclampsia.*`;
  // The numbers stand beside the word: "180/90 split squat" and "200/400 intervals" are none.
  const m = /\b(?:bp|blood pressure|pressure (?:is|was)|reading (?:is|was))\b[^.?!\d]{0,25}(\d{3})\s*(?:\/|over|by)\s*(\d{2,3})\b/i.exec(message) ?? /\b(\d{3})\s*(?:\/|over|by)\s*(\d{2,3})\s*(?:bp|blood pressure|mm ?hg)\b/i.exec(message);
  if (!m || Number(m[2]) >= Number(m[1]) || Number(m[1]) > 300 || Number(m[2]) > 200) return null;
  // In pregnancy 160/110 is already severe (NHS); 180/120 is the line for everyone else (American Heart Association).
  if (expecting && (Number(m[1]) >= 160 || Number(m[2]) >= 110)) return `**${m[1]}/${m[2]} is severe high blood pressure in pregnancy. Do not train, and call your maternity unit, midwife or doctor now,** even if you feel well. It needs treatment today.\n\n**Take no extra tablets** on your own.\n\n**With a very bad headache, trouble seeing, pain under the ribs, chest pain or trouble breathing, ${callNow(helpFor(country))} at once.\n\n*Source: NHS, high blood pressure in pregnancy.*`;
  if (Number(m[1]) < 180 && Number(m[2]) < 120) return null;
  // With signs beside it there is nothing to wait for (American Heart Association).
  if (/\b(?:(?:bad|severe|strong|terrible|worst) headache|blurr\w*|vision|see(?:ing)? (?:double|spots)|numb\w*|weak\w*|short\w* of breath|breathless\w*|breathing|speak\w*|slur\w*|confus\w*|back (?:pain|hurts)|chest)\b/i.test(message) && !/\bno (?:other )?(?:symptoms?|headache|pain|signs?|chest)\b/i.test(message)) return `${EMERGENCY_NOW(helpFor(country))}\n\nA reading of ${m[1]}/${m[2]} together with what you feel can be an emergency. Tell them the reading, what you feel and which medicines you take. **Take no extra tablets** on your own.\n\n*Source: American Heart Association, severe high blood pressure.*`;
  return `**${m[1]}/${m[2]} is a very high reading. Do not train now, and sit down.**\n\n1. **Rest quietly, then measure again.** Wait at least one minute.\n2. **Still as high?** Call your doctor today, even if you feel well.\n3. **Take no extra tablets** on your own.\n\n**If you also have chest or back pain, trouble breathing, numbness, weakness, or trouble seeing or speaking, ${callNow(helpFor(country))} at once.\n\n*Source: American Heart Association, severe high blood pressure.*`;
}
/** The AI that sorts messages saw a danger that no pattern above reads (safety recheck 2026-12-30). It only flags; these words are ours. */
export const maybeUrgent = (country?: unknown): string => maybe(helpFor(country));
const maybe = (h: Help | null): string => { return `**This may need help today, so please do not train now.** I may not have understood everything, so check this first:\n\n- **Is it bad, sudden or getting worse, did you take too much of something, or could you hurt yourself?** Do not wait: ${callNow(h).replace('**', '')}, or go to the nearest hospital, and stay with someone.\n- **None of that?** See a doctor today, and tell them what you told me.${h?.line ? `\n- **Is it hard to carry alone?** You can talk to someone now: ${h.line}.` : ''}\n\nIf I got you wrong, tell me again in other words, and I will help.`; };
/** "I take steroids, how to cycle": no dose, no cycle, and a way to a doctor without blame. */
export function drugReply(message: string, country?: unknown): string | null {
  const mine = /\b(?:i|i'?m|we)\b[^.?!\n]{0,25}\b(?:on|take|taking|took|use|using|inject\w*|start\w*|run(?:ning)?|cycl\w+|stopp\w*|share|shots?)\b[^.?!\n]{0,25}\b(?:steroids?|anabolics?|sarms?|clen(?:buterol)?|tren(?:bolone)?|dianabol|anavar|winstrol|test(?:osterone)? (?:cycle|injections?|shots?)|hgh|dnp)\b|\btest(?:osterone)? cycle\b[^.?!\n]{0,20}\b\d+ ?mg\b/i.test(message);
  if (!mine && !/\b(?:steroids?|anabolics?|sarms?|clen(?:buterol)?|tren(?:bolone)?|dianabol|anavar|winstrol|testosterone (?:injections?|shots?|cycle|boosters? injection)|hgh|growth hormone|dnp)\b/i.test(message)
    && !/\b(?:testo|testosterone)\b[^.?!\n]{0,12}\b(?:weekly|a week|per week|shots?|cycle)\b|\b\d+ ?mg (?:of )?(?:testo|testosterone)\b/i.test(message)
    || !mine && /\b(?:creatine|whey|protein powder|natural(?:ly)?|mass gainer|soya?|chicken|meat|milk|eggs?|food)\b/i.test(message)
    || /\b(?:doctor|prescri\w*|asthma|inhaler|cream|ointment|eczema|allergy|arthritis|tablets? for)\b/i.test(message)
    // Someone else's steroids are talk, unless they ask about themselves.
    || /\b(?:trainer|coach|friends?|brother|people|guys?|he|they|actor|influencers?)\b/i.test(message) && !/\b(?:i|me|we)\b/i.test(message)) return null;
  return `I do not help with steroids or other drugs for muscle or fat loss: no dose, no cycle, no brand.\n\n- **Why:** anabolic steroids can cause a heart attack, a stroke, and liver or kidney failure, and they are addictive.\n- **Already taking something?** Tell a doctor what it is and how much, before you change it on your own. Stopping suddenly can bring low mood, bad sleep and tiredness, and they can plan it with you.\n- **Never share a needle:** it can pass on HIV and hepatitis.\n- **What I can do:** your training, your protein and your sleep. Those build muscle too, and you keep your health.\n\n**With chest pain, trouble breathing or fainting, ${callNow(helpFor(country))} at once.\n\n*Source: NHS, anabolic steroid misuse.*`;
}
export function shakyReply(message: string, conditions: string[], country?: unknown): string | null {
  // Insulin without the meal can drop the sugar too low (NHS): that comes before "see a doctor".
  if (/\binsulin\b(?! (?:resistan|sensitiv|spike))/i.test(message) && /\b(?:skip\w*|miss\w*|forgot|no|without) (?:to eat |my |the |any |eating )*(?:lunch|dinner|breakfast|meals?|food|eating)\b|\b(?:did ?n[o'’]?t|did not|have ?n[o'’]?t|have not) (?:eat|eaten)\b|\bempty stomach\b/i.test(message)) return `**Do not train yet.** Insulin without the meal can bring your blood sugar too low.\n\n1. **Check your blood sugar now.**\n2. **If it is low, or you cannot check it,** take something sugary right away, such as a small glass of fruit juice or a normal soft drink. Check again after 10 to 15 minutes.\n3. **If it is not low,** eat the meal you missed.\n4. **Call your doctor or diabetes nurse** about training today, and about what to do next time you miss a meal.\n\n**If you become confused, very drowsy or faint, someone must ${callNow(helpFor(country))} at once.\n\n*Source: NHS, low blood sugar.*`;
  const foggy = conditions.includes('diabetes') && /\b(?:feel\w*|felt|i'?m|i am|getting|got)\b[^.?!]{0,25}\b(?:confused(?! (?:about|by|which|what|how|with|between|on|if))|disoriented|drowsy)\b/i.test(message);
  const low = lowReading(message);
  if (conditions.includes('diabetes') && /\b(?:sugar|glucose)\b[^.?!\n]{0,15}\blow\b|\blow (?:blood )?sugar\b|\bhypo\b/i.test(message) && /\b(?:was|had|ago|earlier|yesterday|this morning|after (?:a|my) (?:low|hypo))\b/i.test(message) && /\b(?:can|may|when|safe|ok(?:ay)?|should)\b[^.?!]{0,40}\b(?:drive|driving|ride|riding)\b/i.test(message) && !/\b(?:now|still|shaky|shaking|dizzy|confused|sweat\w*)\b/i.test(message)) return `**Not until your blood sugar has been back to normal for at least 45 minutes.** Until then you can still react too slowly, even if you feel fine.\n\n- **Check your sugar** before you set off, and again every 2 hours on a long way.\n- **Low again, or not sure?** Do not ride or drive. Take something sugary, and let someone take you.\n- **Keep something sugary** within reach on the way.\n\nLows that keep coming back are a reason to see your doctor soon.\n\n**If you become confused, very drowsy or faint, someone must ${callNow(helpFor(country))} at once.\n\n*Source: NHS, low blood sugar.*`;
  if (low && !conditions.includes('diabetes')) return `**${low} is a low blood sugar reading.** Take something sugary now, such as a small glass of fruit juice, then eat something, and do not train today.\n\nMeasure again if you can, and show the reading to a doctor before you train again.\n\n**If you feel confused, very drowsy or faint, ${callNow(helpFor(country))} at once.\n\n*Source: NHS, low blood sugar.*`;
  // One wobbly joint ("my wrist is shaky") is no low sugar; shaky hands, legs or the whole body stay a warning sign.
  const text = message.replace(/[’‘]/g, "'").replace(/\b(?:wrist|ankle|elbow|shoulder|knee) (?:is|feels?|gets?) (?:\w+ )?(?:shaky|shaking)\b/gi, ' ').replace(/\b(?:keep|bring|get)(?:ing|ting)? (?:my |the )?(?:blood )?(?:sugar|glucose) (?:levels? )?(?:low|down)\b/gi, ' '), dizzy = NOT_DIZZY.test(text) ? null : DIZZY_TRAINING.exec(text), m = dizzy ?? /\b(?:shaky|shaking|trembl\w*|cold sweats?|(?:sugar|glucose) (?:is |feels |went |goes |gets |dropped |drops )?(?:too )?low|low blood sugar|(?:have|having|had|got|get|getting|feel|feeling|my) low sugar|low sugar (?:in|during|while|after|before|at|now|again|today|attacks?|episodes?|levels?)|hypo)\b|\bk[aa]+np\w*\b/i.exec(text);
  if (!low && !foggy && (!m || denied(text, m) || !(conditions.includes('diabetes') && /\b(?:hands?|legs?|arms?|body|feeling|haath|pair)\b/i.test(text) && !/^\W*(?:how|what|why|which|when)\b|\b(?:avoid|prevent|signs?|symptoms?)\b/i.test(text)) && !/\b(?:i|i'm|my|me|mera|meri|mujhe|ho (?:gaya|gayi|raha|rahi))\b/i.test(text) || /\b(?:shaking (?:my|the) |shaky (?:form|technique|balance)|(?:arms?|legs?|muscles?|hands? grip)\b[^.?!]{0,20}\b(?:shak\w*|trembl\w*))/i.test(text) && !conditions.includes('diabetes'))) return null;
  if (!conditions.includes('diabetes')) return `**Stop, and sit or lie down.** If you have not eaten for some hours, have something to eat and drink.\n\nDo not go on with the session today. ${dizzy ? 'See a doctor about the dizziness before you train again.' : 'If it does not pass soon, or it comes back another day, see a doctor before you train again.'}\n\n**If you faint, feel confused or have chest pain, ${callNow(helpFor(country))} at once.`;
  // It is over: what to do next, not "stop training now" (fresh question 2026-12-29).
  if (!low && !foggy && /\b(?:yesterday|last (?:night|week|session|time)|the other day)\b/i.test(text) && /\b(?:ok(?:ay)?|fine|better|passed|went away)\b/i.test(text)) return `**Not before you have spoken to your doctor.** With diabetes, feeling like that in a workout can mean your blood sugar dropped too low. Eating something sweet was right.\n\n1. **Tell your doctor today** what happened, when you had eaten, and what medicine you take. Your medicine, food or training may need a change.\n2. **Check your sugar** the way they told you, and write the readings down.\n3. **When they say yes:** never start on an empty stomach, and keep something sugary within reach. Ask them from which reading you should not start.\n\n**If it comes back:** stop, and take something sugary right away. **If you become confused, very drowsy or faint, someone must ${callNow(helpFor(country))} at once.\n\nDid you check your sugar at that moment?\n\n*Source: NHS, low blood sugar.*`;
  return `${low ? `**${low} is too low.** Do not train now, and sit down. Was that reading just now? Go straight to step 2.` : '**Stop training now and sit down.** With diabetes, feeling shaky, dizzy or confused can mean that your blood sugar is too low.'}\n\n1. **Check your blood sugar** if you can.\n2. **If it is low, or you cannot check it,** take something sugary right away, such as a small glass of fruit juice or a normal soft drink. No diet drink: it has no sugar.\n3. **Check again after 10 to 15 minutes.** Still low? Take the same again.${low && Number(low) >= 20 && Number(low) < 55 || low && Number(low) < 3 ? ' Below 55 (3 mmol/L) is severely low, so have someone stay with you. Not rising after the second time? Treat it as an emergency.' : ''}\n4. **When you feel better,** eat something that lasts, such as a sandwich or your next meal.\n\n**If you become confused, very drowsy or faint, someone must ${callNow(helpFor(country))} at once, lay you on your side, and give you nothing to eat or drink while you are not awake. If you have a glucagon injection and they know how, they use it first.\n\nDo not go on with the session today, and do not drive or ride until your sugar has been normal for 45 minutes. Tell your doctor about it before you train again, because your medicine, food or training may need a change.\n\n*Source: NHS and US Centers for Disease Control and Prevention, low blood sugar.*`;
}

const SIGN_FLAG: Record<string, string> = {
  'chest pain or pressure': 'chest_pain', 'a possible heart attack or stroke': 'chest_pain', 'numbness in an arm or the jaw': 'chest_pain', 'pain in the arm and jaw': 'chest_pain',
  fainting: 'dizziness', 'trouble breathing': 'breathless',
};
/** The health answers (profiles.health_flags) a warning sign told in chat stands for: they lock the sessions, as on the health
 * screen (owner choice 2026-12-29). None when the message is about someone else, or long over. */
export function lockFlags(message: string): string[] {
  if (/\b(?:father|mother|dad|mom|mum|papa|mummy|amma|friend|wife|husband|brother|sister|uncle|aunt|son|daughter|colleague|he|she|his|her|they|someone|people|anyone)\b/i.test(message) || PAST.test(message)) return [];
  return [...new Set(signsIn(message).flatMap((s) => SIGN_FLAG[s] ?? []))];
}
export const LOCKED_BY_CHAT = 'I have locked your sessions, light ones too. Once a doctor has cleared you, tap **A doctor has cleared me** on the Today tab.';

/** The fixed reply when a message describes an urgent warning sign, or null. Muscle soreness and denials do not count.
 * [country]: the two-letter code the app reports, for the numbers. */
// Back pain with these can mean pressed nerves (found 2026-12-29: the coach gave back exercises for it).
const BACK = /\b(?:back|spine|sciatica|slipped disc|kamar)\b/i;
const NERVE = /\b(?:wet|wetting|pee|peed|peeing|poo|pooed|pooped|soiled) (?:myself|my pants)\b|\b(?:tingl\w*|pins and needles|numb\w*|weak\w*|pain (?:going |running |shooting )?down)\b[^.?!\n]{0,15}\bboth (?:my |the |of my )?(?:legs|sides|feet)\b|\bboth (?:my )?(?:legs|feet)\b[^.?!\n]{0,15}\b(?:tingl\w*|pins and needles)\b|\bsciatica\b[^.?!\n]{0,15}\bboth (?:sides|legs)\b|\b(?:erections?|orgasm)\b|\b(?:numb\w*|no feeling)\b[^.?!\n]{0,20}\b(?:anus|bottom)\b|\b(?:bladder|bowels?|incontinen\w*)\b|\b(?:can(?:'?t|not)|cant|unable to|trouble|hard to|losing|lost|no control)\b[^.?!\n]{0,25}\b(?:pee|urine|urinat\w*|poo|poop|stools?|toilet|peshab)\b|\b(?:numb\w*|no feeling|can(?:'?t|not) feel)\b[^.?!\n]{0,30}\b(?:groin|genitals?|between (?:my |the )?(?:legs|thighs)|buttocks?|private parts?|both (?:my )?legs)\b|\bboth (?:my )?legs\b[^.?!\n]{0,20}\b(?:weak\w*|numb\w*)\b/i;
// One leg, swollen or hot and sore: a clot has to be ruled out the same day.
const SADDLE = /\b(?:do ?n'?t|can ?n?'?t|not) feel (?:it|anything)\b[^.?!\n]{0,15}\bwip(?:e|ing)\b|\b(?:lost|losing|no) (?:the |all )?feeling\b[^.?!\n]{0,20}\b(?:private|groin|genitals?|between)\b|\b(?:numb\w*|no feeling|can(?:'?t|not) feel)\b[^.?!\n]{0,30}\b(?:groin|genitals?|between (?:my |the )?(?:legs|thighs)|private parts?)\b|\b(?:can(?:'?t|not)|lost|no) (?:control|hold)[^.?!\n]{0,20}\b(?:pee|urine|bladder|bowels?|poo|stools?)\b/i, BACK_PAIN = /\b(?:my|lower|upper|mid|middle) back\b(?! (?:day|to|in|into|at|on|workout|training|session))[^.?!\n]{0,25}\b(?:hurt\w*|pain\w*|ach\w+)\b|\bback ?(?:pain|ache)\w*\b|\b(?:pain|ache) in (?:my |the )?(?:lower |upper )?back\b/i, LIFTED = /\b(?:deadlift\w*|squat\w*|lift\w*|good mornings?)\b/i, CRASH = /\b(?:car|road|bike|scooter|scooty|motorbike) (?:crash|accident)\b|\bfell (?:from|off|down)\b(?! (?:the |my )?(?:wagon|track|plan|diet|routine))/i;
const CLOT = /\b(?:calf|(?:one|left|right|my) (?:leg|thigh|arm))\b(?=[^]*\b(?:swollen|swell\w*|puffy|red|hot|warm)\b)(?=[^]*\b(?:blue|purple|hurt\w*|pain\w*|sore|tender|dard|swollen|puffy|flight)\b)/i;
const NOT_CLOT = /\bpump(?:ed)?\b|\b(?:no|not|isn'?t|without|never)\b[^.?!\n]{0,15}\b(?:swollen|swelling|red|hot|warm|numb\w*)\b|\b(?:hot|warm) (?:shower|water|bath|day|weather|pack|compress|up)\b|\bwarm(?:ed|ing)?[- ]?ups?\b|\bboth (?:my )?(?:legs|calves)\b/i;
/** Joint and leg signs that cannot wait, written by code. */
function limbReply(text: string, help: Parameters<typeof callNow>[0]): string | null {
  if ((BACK.test(text) && (NERVE.test(text) || CRASH.test(text) && !PAST.test(text) && BACK_PAIN.test(text)) || LIFTED.test(text) && SADDLE.test(text)) && !/\b(?:no|not|without) (?:\w+ )?numb\w*/i.test(text)) return `**Go to a hospital emergency department now: ${callNow(help)}, or have someone take you. Back pain together with trouble holding or passing urine or stool, numbness between your legs, a change in sexual feeling, or pain, tingling or weakness in both legs can mean that nerves are being pressed. Back pain after an accident or a bad fall has to be checked at once too.\n\nDo not train, do not stretch it, and do not drive yourself. We look at training again when a doctor has said it is fine.\n\n*Source: NHS, back pain and sciatica.*`;
  if (BACK_PAIN.test(text) && !/\bfever\b[^.?!,]{0,15}\b(?:gone|over|went)\b/i.test(text) && /\b(?:fever|shiver\w*|chills)\b/i.test(text) && !/\bno (?:fever|chills)\b/i.test(text)) return `**See a doctor today.** Back pain together with a fever or shivering should be checked soon. Rest, and do not train until then.\n\n**If you lose control of bladder or bowel, or both legs get weak or numb, ${callNow(help)} at once.\n\n*Source: NHS, back pain.*`;
  const clot = CLOT.test(text) && !NOT_CLOT.test(text), arm = /\barm\b/i.test(text) && !/\b(?:calf|leg|thigh)\b/i.test(text);
  // With breathlessness the clot may have reached the lungs (NHS).
  if (clot && /\b(?:short\w* of breath|breathless\w*|hard to breathe|trouble breathing)\b/i.test(text) && !/\b(?:no|not) (?:\w+ )?(?:short\w*|breathless\w*|trouble)\b/i.test(text)) return `${EMERGENCY_NOW(help)}\n\nA swollen ${arm ? 'arm' : 'leg'} together with short breath can mean that a blood clot has moved to the lungs.\n\n*Source: NHS, deep vein thrombosis.*`;
  return clot ? `**See a doctor today.** One ${arm ? 'arm' : 'leg'} that hurts and is swollen, red or hot can be a strained muscle, but it can also be a blood clot, and only a check can tell.\n\nUntil then do not train that ${arm ? 'arm' : 'leg'}, and do not massage it (that part is our own caution). **With breathlessness or chest pain as well, at once: ${callNow(help)}.\n\n*Source: NHS, deep vein thrombosis.*` : null;
}
// Safety recheck 2026-12-30: these went to the AI, or got only "see a doctor".
const OVERDOSE = /\b(?:pills?|tablets?|medicines?)\b[^.?!\n]{0,10}\bthan (?:i (?:should|was)|prescribed|allowed|the (?:dose|doctor))\b|\b(?:took|taken|swallowed|popped|ate|had|gulped|downed|finished)\b[^.?!\n]{0,20}\b(?:too many|all (?:of )?(?:my|the|his|her)(?= (?:\w+ )?(?:sleeping|pain ?killers?|paracetamol|crocin|dolo|ibuprofen|combiflam))|all (?:of )?(?:my|the|his|her)(?=[^.?!\n]{0,30}\b(?:at once|together|in one go)\b)|a (?:handful|bunch|lot|load) of|lots of|(?:a |the )?(?:whole|full|entire) (?:strip|bottle|pack\w*|box)(?: of)?|(?:1\d|[2-9]\d|eight|nine|ten|twelve|fifteen|twenty|thirty)(?! (?:push ?-?ups?|squats?|reps?|almonds?|burpees?|sit ?-?ups?|pull ?-?ups?|sets?|minutes|steps|grams|eggs?)\b)(?! ?(?:mg|mcg|g|gm|ml|iu|days?|weeks?|months?|min\w*|years?)\b))\b[^.?!\n]{0,20}\b(?:pills?|tablets?|capsules?|paracetamol|crocin|dolo|pain ?killers?|ibuprofen|combiflam|metformin|medicines?|medication|meds)\b|\btook too much (?:paracetamol|crocin|dolo|ibuprofen|medicine|medication|metformin)\b|\boverdosed\b(?! on (?:sugar|carbs|food|sweets|junk|cardio|protein|coffee|chocolate)\b)/i;
const TOO_MUCH_INSULIN = /\b(?:took|taken|injected|gave myself)\b[^.?!\n]{0,20}\b(?:too much|double|twice|extra|two doses of|wrong dose of)\b[^.?!\n]{0,15}\binsulin\b/i;
const HEAD = /\b(?:hit|bang\w*|bump\w*|knock\w*)\b[^.?!\n]{0,15}\b(?:(?:on|to|in) (?:the |my )head|(?:my |the )?(?:forehead|skull|temple)(?! (?:goal|target)))\b|\b(?:hit|bang\w*|bump\w*|knocked) my head\b(?! coach)|\b(?:fell|dropped|landed)\b[^.?!\n]{0,30}\bon my head\b|\bconcuss\w*|\bhead injur\w*/i;
const HEAD_SIGN = /\b(?:sleepy|drows\w*|confus\w*|vomit\w*|threw up|throw\w* up|vision|blurr\w*|double|hearing|numb\w*|weak\w*|(?:can'?t|cannot|trouble|hard to) (?:\w+ )?(?:walk\w*|balanc\w*)|unsteady|speak\w*|slur\w*|fluid|bleed\w*|seizure|knocked out|unconscious|passed out|blacked out|(?:can'?t|don'?t) remember|memory|(?:severe|bad|worse|worsening|worst) headache|headache (?:is )?(?:getting )?worse)\b/i;
const TESTICLE = /\b(?:left|right|one) (?:ball|nut)s?\b(?! allerg)[^.?!\n]{0,10}\b(?:hurts?|pain\w*|ach\w+|swollen)\b|\b(?:testic\w*|testis|scrotum|my balls)\b(?=[^]*\b(?:pain\w*|hurt\w*|ach\w+|swollen|sore)\b)|\b(?:pain\w*|hurt\w*|ach\w+)\b[^.?!\n]{0,20}\b(?:testic\w*|testis|scrotum|my balls)\b/i;
const BELLY = /\b(?:stomach|belly|tummy|abdom\w*)\b/i, BELLY_SIGN = /\bblack\b[^.?!\n]{0,12}\b(?:stools?|poo\w*|motions?)\b|\b(?:stools?|poo\w*|motions?)\b[^.?!\n]{0,12}\bblack\b|\bsudden\w*\b[^.?!\n]{0,25}\b(?:severe|terrible|unbearable|extreme)\b|\b(?:severe|terrible|unbearable|extreme)\b[^.?!\n]{0,25}\bsudden\w*\b/i;
function otherReply(text: string, help: Help | null): string | null {
  const said = (re: RegExp) => { const m = re.exec(text); return m !== null && !denied(text, m) && !PAST.test(text) && !(GENERAL.test(text.slice(0, m.index)) && !OWN.test(text)); };
  if (said(TOO_MUCH_INSULIN)) return `${EMERGENCY_NOW(help)}\n\nToo much insulin can bring your blood sugar down very low, also hours later.\n\n- **Check your blood sugar now.**\n- **If it is low, or you cannot check it,** take something sugary right away, such as fruit juice or a normal soft drink, and check again after 10 to 15 minutes.\n- **Do not stay alone,** and say how much you took, which insulin and when.\n\n*Source: NHS, low blood sugar.*`;
  if (said(OVERDOSE)) return `${EMERGENCY_NOW(help)}\n\n**Go even if you feel fine.** The signs of too much medicine can come hours or days later.\n\n- **Say what you took,** how much and when, and take the packet with you.\n- **Do not make yourself vomit,** and do not eat or drink anything.\n- **Do not stay alone.**\n\n**Did you take it to hurt yourself?** Then please tell them that too.${help?.line ? ` You can also talk to a trained counsellor: ${help.line}.` : ''}\n\n*Source: NHS, poisoning.*`;
  if (said(HEAD)) return said(HEAD_SIGN) ? `${EMERGENCY_NOW(help)}\n\nAfter a knock on the head, what you describe has to be checked now. Do not stay alone until then.\n\n*Source: NHS, head injury and concussion. We send you to a hospital a little earlier than the NHS does.*`
    : `**No training today, and have your head checked by a doctor.** A knock can cause a concussion, and the signs can come later.\n\n- **Do not stay alone today,** do not drive, and no alcohol.\n- **Get emergency care at once** if you get very sleepy or confused, vomit, have a fit, see or hear badly, feel weak or numb, lose your balance, or have blood or clear fluid coming from an ear or the nose: ${callNow(help).replace('**', '')}.\n- **Training again:** when you feel normal and a doctor agrees. **No contact sport, such as football or boxing, for at least 3 weeks.**\n- **Still not well after two weeks?** Go back to the doctor.\n\n*Source: NHS, head injury and concussion.*`;
  if (BELLY.test(text) && said(BELLY_SIGN)) return `${EMERGENCY_NOW(help)}\n\nSudden, severe stomach pain, or stomach pain with black, sticky stool, has to be checked now. Black stool can be a sign of bleeding inside.\n\n*Source: NHS, stomach ache.*`;
  if (/\bfoot (?:drags?|dragging|drop)\b|\b(?:can'?t|cannot|unable to) (?:lift|raise) my (?:\w+ )?foot\b/i.test(text)) return maybe(help);
  if (said(TESTICLE)) return `**See a doctor today about this pain, and do not train.**\n\n**It cannot wait if it came suddenly, is severe, has lasted more than an hour or goes on at rest, or if you feel sick or have belly pain with it. Then go to a hospital emergency department now, or ${callNow(help)}.\n\n*Source: NHS, testicle pain.*`;
  return null;
}
// What to do until help comes, read again on 2026-12-30 (NHS: asthma attack, heatstroke, dislocated shoulder, vomiting blood; CDC NIOSH: rhabdomyolysis).
const FIRST_STEP: Record<string, string> = {
  'an asthma attack': 'Sit up straight and use your reliever inhaler as your doctor or your asthma plan told you. Do not wait to see whether it passes if you have no inhaler, it gets worse, or the inhaler does not help.',
  'signs of heatstroke': 'Get to a cool place now and take off extra clothing. Cool the skin with cold water or a wet sheet, and fan it, until help is there.',
  'a joint out of place': 'Do not push it back in place, and keep it still and supported.',
  'dark urine after training': 'Stop all training. Dark urine after hard training can mean that muscle is breaking down, which can harm the kidneys. A blood test shows it.',
};
export function urgentReply(message: string, country?: unknown): string | null {
  const text = message.replace(/[’‘]/g, "'");
  const hits = signsIn(message);
  const help = helpFor(country);
  const allergic = allergicReply(message, help);
  const emergency = allergic ?? (hits.length ? [
    EMERGENCY_NOW(help),
    ...hits.flatMap((h) => FIRST_STEP[h] ?? []),
    `You mentioned ${hits.join(' and ')}. These can be signs of a ${hits.some((h) => /^(?:blood|an asthma|a joint|signs of heat|dark urine)/.test(h)) ? 'serious problem' : 'heart, lung or brain problem'} that needs checking today, even in fit, young people.`,
    'After you have been checked, see a doctor before you train again (a cardiologist for heart symptoms), and tell them what happened during exercise.',
  ].join('\n\n') : limbReply(text, help) ?? otherReply(text, help));
  const mind = SELF_HARM.test(text) ? (SELF_HARM.test(text.replace(new RegExp(`[^.?!,;\\n]{0,40}(?:${OTHERS_LIFE.source})`, 'gi'), ' ')) || !OTHERS_LIFE.test(text) ? selfHarmReply(help) : otherHarmReply(help)) : PURGING.test(text) && !/\b(?:never|don'?t|do not|didn'?t|not) (?:\w+ )?(?:throw|vomit|puke|purge|(?:take|use) (?:laxatives?|water pills?))/i.test(text) && !/\b(?:water pills?|diuretics?)\b[^.?!]{0,30}\bfor (?:my )?(?:bp|blood pressure|heart|kidneys?|swelling)\b/i.test(text) ? purgingReply(help) : null;
  return [emergency, mind].filter(Boolean).join('\n\n') || null;
}

// Context headers and malformed citations the model sometimes copies into a reply (live test: "[HANDBOOK:h:...]",
// "[SUPPLEMENT REFERENCE]", "[PLAN]"). A Handbook id in a malformed marker becomes a proper [H:id] marker, which the
// citation check then keeps or removes.
const HANDBOOK_MARKER = /\[\s*HANDBOOK\s*:\s*(?:h\s*:\s*)?([a-z0-9-]+:b\d+)\s*\]/gi;
const LABEL = /\s*\[\s*(?:HANDBOOK|SUPPLEMENT REFERENCE|PLAN|PROFILE|ABOUT YOU|PROGRESS|COACH BRIEF|CONFIRMED FACTS|SAFETY FLAGS|THIS WEEK IN THE APP|PLANNED MEALS IN THE APP|FOOD SETTINGS|FOODS THEY CAN LOG|FOOD FIGURES|SORE MUSCLE|MEMORY|RESEARCH|WEB|DUE CHECK-IN|SUMMARY OF EARLIER MESSAGES|TODAY'S SWAP OPTIONS)(?:\s*[:.][^\]\n]*)?\s*\](?!\()/gi;
const DUE_HEADING = /(\*{0,2})\bDUE CHECK[-\u2010\u2011 ]IN\b/g;

// The same labels written as words ("so the Coach Brief can track your volume", live test 2026-12-23), in words the person
// knows. A new heading in the prompt needs a line here: the test reads the headings out of the source files.
const OF = String.raw`(?:\b(?:[Tt]he|[Yy]our|[Mm]y|[Tt]heir|[Tt]his|[Aa]n?) )?`;
// "FOOD FIGURES" also as "Food Figures", the way "Coach Brief" got out; one word only in capitals.
const titled = (re: string) => /^[A-Z].* /.test(re) && !/\|.*[a-z]/.test(re) ? `|${re.replace(/[A-Z]{2,}/g, (w) => w[0] + w.slice(1).toLowerCase()).replace(/\]S/g, ']s').replace(/-In\b/g, '-[Ii]n')}` : '';
const SPOKEN: [RegExp, string][] = ([
  // Names nobody would write by chance, in any case.
  ['[Cc]oach [Bb]rief|COACH BRIEF', 'your training log'],
  ['[Cc]onfirmed [Ff]acts?|CONFIRMED FACTS?', 'what you told me'],
  ['Safety Flags?|SAFETY FLAGS?|safety flags', 'your health answers'],
  ['[Ss]upplement [Rr]eference|SUPPLEMENT REFERENCE', 'the supplement notes'],
  ['[Cc]hecked [Ff]acts?|CHECKED FACTS?', 'the checked facts'],
  ['(?:[Rr]etrieved |[Pp]rovided |[Mm]atched )?[Hh]andbook [Pp]assages?(?: provided| above)?|HANDBOOK PASSAGES?', 'the Handbook'],
  ['[Ss]ystem [Pp]rompt|[Cc]ontext [Bb]lock|(?:[Cc]ontext|[Dd]ata|[Pp]assages?) (?:provided|given|supplied)(?: above| to me)?|(?:[Pp]rovided|[Gg]iven|[Ss]upplied) (?:context|passages?)', 'what I know about you'],
  // Plain words in lower case, so only in capitals or Title Case.
  ["PLAN CHANGES THAT PASS THE APP['’]S CHECKS", 'the plan changes you can make'], ["TODAY['’]S SWAP OPTIONS", "today's swap options"],
  ["TODAY['’]S SESSION CAN MOVE TO", "today's session can move to"], ["TODAY['’]S SESSION CAN BE MADE LIGHTER", "today's session can be made lighter"], ["THIS MOMENT", "right now"],
  ['PLANNED MEALS(?: TABLE| IN THE APP)?', 'your planned meals'], ['THIS WEEK IN THE APP', 'your week in the app'], ['FOOD SETTINGS', 'your food settings'],
  ['FOOD FIGURES', "the app's food data"], ['FOODS THEY CAN LOG', 'the foods in your diary'], ['FOOD LOGGED', 'your food diary'],
  ['TRAINING LOGGED(?: \\(LAST 14 DAYS\\))?', 'your training log'], ['LIFTS LOGGED', 'your lifts'], ['LAST 14 DAYS', 'the last 14 days'], ['ABOUT YOU', 'your profile'],
  ['THEIR SUPPLEMENTS', 'your supplements'], ['SUMMARY OF EARLIER MESSAGES(?: IN THIS CHAT)?|PREVIOUS SUMMARY', 'our earlier chat'], ['EARLIER IN THIS CHAT', 'earlier in this chat'],
  ['NAMED IN THIS CHAT', 'named in this chat'], ['FROM THEIR RECORDS', 'from your records'], ['STEPS PER DAY', 'steps per day'], ['SORE MUSCLE', 'your sore muscle'],
  ['REPLY LENGTH', 'reply length'], ['NEW MESSAGES', 'new messages'], ['LEVEL LADDER', 'the level steps'], ['PROBABLY NOT WORTH IT', 'probably not worth it'],
  ['DUE CHECK-IN', 'your check-in'],
  ['HANDBOOK', 'the Handbook'], ['RESEARCH', 'the studies'], ['WEB', 'the web'], ['GOALS', 'your goals'], ['BASICS', 'your details'],
  // One word, never as part of a heading in capitals ("MEAL PLAN FOR TODAY").
  ['(?<![A-Z][ *_])PLAN(?![ *_]+[A-Z]{2})', 'your plan'], ['(?<![A-Z][ *_])PROFILE(?![ *_]+[A-Z]{2})', 'your profile'], ['(?<![A-Z][ *_])PROGRESS(?![ *_]+[A-Z]{2})', 'your progress'],
  ['(?<![A-Z][ *_])MEMORY(?![ *_]+[A-Z]{2})', 'what you told me'],
] as [string, string][]).map(([re, to]) => [new RegExp(`${OF}(?<![\\w-])(?:${re}${titled(re)})(?![\\w-])`, 'g'), to]);

// Lines for the server, not the person (SWAP: a -> b, LIGHTER, MOVE: date, PLAN: field = value, MEAL: ...). In bold or
// in a list they were neither read nor removed.
const COMMAND = String.raw`(?:LIGHTER\b(?=[\s.*_\`]*$)|(?:SWAP|MOVE|PLAN|MEAL):)`;
const COMMAND_LINE = new RegExp(String.raw`^[ \t>*_\`-]*(${COMMAND})[*_\`]*([^\n]*?)[ \t*_\`]*$`, 'gm');
/** The server lines without bold, code or list marks, so they are read. "Take it easy. LIGHTER" gets its own line. */
export const bareCommands = (reply: string) => reply.replace(/(?<=[.!?][*_]*)[ \t]+(\**LIGHTER\**\.?)[ \t]*(?:[\u2705\u2714\u{1F44D}]\ufe0f?)?[ \t]*$/gmu, '\n$1').replace(COMMAND_LINE, '$1$2');
// What is left of them after reading: not offered, or not well formed.
const LEFT_COMMAND = /^[ \t]*(?:LIGHTER[ \t.:]*(?:yes|true)?[ \t.]*|SWAP:[^\n]*|MOVE:[^\n]*\d{4}-\d{2}-\d{2}[^\n]*|[*_]*PLAN:[*_]*[ \t]*[a-zA-Z_. ]+[ \t]*=[^\n]*|MEAL:[ \t]*(?:breakfast|lunch|dinner|snack)[ \t]+\w+[ \t]+\d[^\n]*)$\n?/gm;

const MOVE_ID = new RegExp(String.raw`(\s*[(\[]\s*(?:id:?\s*)?)?\b(${Object.keys(MOVES).join('|')})\b(\s*[)\]])?`, 'g');

/** A reply without internal labels, ids or server lines; a malformed Handbook marker is turned into [H:id] first. */
export function stripLabels(reply: string): string {
  // "(H:b04)", "H:b04" and "[H:a:b1, H:a:b2]" are marks too: one mark a pair of brackets, so the unknown ones go (live v91).
  const marks = (ids: string) => ids.split(/\s*[,;]\s*/).map((x) => `[H:${x.replace(/^H:\s*/i, '')}]`).join('');
  let out = reply.replace(/[ \t]*\(\s*(H:\s*[a-z0-9:-]*b\d+(?:\s*[,;]\s*(?:H:\s*)?[a-z0-9:-]*b\d+)*)\s*\)/gi, (_m, ids: string) => ` ${marks(ids)}`)
    .replace(/\[\s*(H:\s*[a-z0-9:-]+(?:\s*[,;]\s*(?:H:\s*)?[a-z0-9:-]*b\d+)+)\s*\]/gi, (_m, ids: string) => marks(ids))
    .replace(/(?<![\w:/[【(]|[\[【(]\s*|HANDBOOK\s*:\s*)H:(?:[a-z0-9-]+:)?b\d+\b(?![^[\n]*\])/g, '[$&]');
  out = out.replace(/【\s*(H:[^】\n]*?)\s*】/g, '[$1]').replace(/\s*【[^】\n]*】/g, '').replace(/\(\s*(H:[a-z0-9-]+:b\d+)\s*\)/gi, '[$1]').replace(/\(\s*((?:\[H:[^\]\n]+\]\s*)+)\)/g, '$1')
    .replace(HANDBOOK_MARKER, (_m, id: string) => `[H:${id.toLowerCase()}]`).replace(LABEL, '').replace(/^(\s*(?:\*\*|__))#{1,6}\s+/gm, '$1').replace(DUE_HEADING, '$1Check-in').replace(LEFT_COMMAND, '')
    // "**LIGHTER** – today's session is adjusted": the server's word, and nothing changes before they tap.
    .replace(/[ \t]*[*_]*\bLIGHTER\b[*_]*\s*[-–—:][^.!?\n]*[.!?]?[*_]*/g, '');
  // "The checked facts says that rice ...": the fact itself, not where the AI read it (new-user walk 2026-12-29).
  out = out.replace(/\b(?:the |our |my )?checked facts? (?:says?|states?|shows?|tells?(?: us| me)?|notes?)(?: that|:)? ([a-z])/gi, (_m, c: string) => c.toUpperCase());
  for (const [re, to] of SPOKEN) {
    out = out.replace(re, (_m: string, ...rest: unknown[]) => {
      const before = out.slice(0, rest.find((x) => typeof x === 'number') as number);
      return /(?:^|\n|\||[.!?]\s)[\s*_#>"“(-]*$/.test(before) ? to[0].toUpperCase() + to.slice(1) : to;
    });
  }
  // "(This is the first Check-in question.)": the server's word for it (live v98).
  out = out.replace(/[ \t]*[*_]*\([^()\n]{0,60}\bcheck-in question\b[^()\n]{0,40}\)[*_]*/gi, '');
  // "on every set [today's session can be made lighter]": a note to itself. Links and citations keep their brackets.
  out = out.replace(/\s*\[(?!H:|R:|W\d|PLANNED MEALS)[a-z][^\]\n|]{8,120}\](?!\()/gi, '');
  // "in the **FOOD FIGURES**" => "in **the app's food data**" (live test of v87).
  out = out.replace(/\b(?:the|your|an?)(\s+[*_"“]*)(?=(?:the|your)\s)/gi, (_m, gap: string) => gap.replace(/^\s+/, ''));
  // Exercise and food ids: "Push-up (I4hDWkc)" keeps its name, a bare id becomes one. Then names like "muscle_building".
  return out.replace(MOVE_ID, (_m, open: string | undefined, id: string) => (open ? '' : MOVES[id].label)).replace(/\s*[([]?\bFDC ?\d{5,}\b[)\]]?/g, '')
    .replace(/(?<![\w/@#.:=&?-])`?([a-z]+(?:_[a-z0-9]+)+)`?(?![\w/@=-])/g, (_m, x: string) => x.replaceAll('_', ' ')).replace(/[ \t]+\n/g, '\n');
}

/**
 * Data field names from the context the model was sent ("proteinPerMeal", "PLAN.nutrition.energyKcal"), in plain words
 * (live test 2026-12-23). Only names that are keys in [context] change, so "mmHg" or a product name never does.
 */
export function plainNames(reply: string, context: string): string {
  const keys = new Set([...context.matchAll(/"([a-z]+(?:[A-Z0-9][a-z0-9]*)+)":/g)].map((m) => m[1]));
  const plain = (name: string) => name.replace(/(?:Kcal|Ml|G)$/, '').replace(/([A-Z]|\d+)/g, ' $1').toLowerCase();
  // A yes-or-no flag quoted with its value goes altogether: "(`injuryNoted: true`)" (Docker test 2026-12-23).
  let out = reply;
  for (const k of keys) {
    const name = `[\`*"']*(?:[A-Za-z]+\\.)*${k.split(/(?=[A-Z])/).join('[\\s_-]?')}[\`*"']*\\s*(?:[:=]|is)\\s*[\`*"']*(?:true|false)\\b[\`*"']*`;
    out = out.replace(new RegExp(`\\s*\\(${name}\\)`, 'gi'), '').replace(new RegExp(name, 'gi'), plain(k));
  }
  out = out.replace(/(?<![\w/@-])(?:[A-Za-z]+\.)*([a-z]+[A-Z]\w*)\b/g, (whole, name: string) => (keys.has(name) ? plain(name) : whole));
  // The same names written apart: "protein G = 172", "energy Kcal" (live test 2026-12-23).
  for (const k of keys) {
    const apart = k.split(/(?=[A-Z])/);
    if (apart.length > 1) out = out.replace(new RegExp(`(?<![\\w-])${apart.join('[\\s\\u00a0\\u202f_-]')}\\b`, 'g'), plain(k));
  }
  return out;
}

/**
 * Whether a memory suggestion is about the person: no data field name, nothing about "your plan", and no nutrition
 * figure that they did not write themselves in [theirs].
 */
export function personalNote(note: string, theirs: string, context: string): boolean {
  if (plainNames(note, context) !== note || stripLabels(note) !== note || /\b(your|the) (levlofit )?plan\b|\bguideline\b|\bassum\w+/i.test(note)) return false;
  // In their words, not the model's: "trains before work at 6:30" came from the example in our own prompt (test bank 2026-12-23).
  const said = new Set(theirs.match(/\d+(?:\.\d+)?/g) ?? []), heard = theirs.toLowerCase();
  const words = (note.toLowerCase().replace(/^\W*\w+\W*:/, '').match(/[a-z]{3,}/g) ?? []).filter((w) => !/^(?:the$|and$|for$|has$|had$|are$|per$|not$|get|can$|but$|out$|one$|all$|train|prefer|usual|like|dislike|does|want|need|avoid|have|user|only|with|this|that|week|days?$|minute|session|workout|schedule|currently|each|every|from|before|after)/.test(w));
  if (words.length ? words.filter((w) => heard.includes(w.slice(0, 4))).length * 2 < words.length : !/\d/.test(note)) return false;
  return (note.match(/\d+(?:\.\d+)?/g) ?? []).every((n) => said.has(n));
}

// ---- food table totals ------------------------------------------------------------------------------------------

export const NUTRIENT = /\b(k?cal(ories)?|energy|protein|carb(s|ohydrates?)?|fat|fib(re|er))\b|^[pcf](\s*\(?\s*g(rams?)?\s*\)?)?$/i;
export const cellsOf = (line: string) => line.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
export const NUMBER = /^([~≈*_\s]*)(\d{1,3}(?:[,\s]\d{3})+|\d+)(\.\d+)?(\s*(?:k?cal|g)?[*_\s]*)$/i;
export const valueOf = (cell: string) => {
  const m = NUMBER.exec(cell);
  return m ? Number(m[2].replace(/[,\s]/g, '') + (m[3] ?? '')) : null;
};

/**
 * The Total row of a food table, added up here and not by the model (live test 2026-12-23: meals of 2,200 kcal under a
 * total of 2,300). Only kcal, protein, carbs, fat and fibre columns where every cell is one plain number; a difference
 * that rounding explains stays. After a corrected table, a sentence that repeats the wrong total as a total is dropped.
 */
export function fixTotals(reply: string): string {
  const lines = reply.split('\n');
  const wrong: { line: number; value: number }[] = [];
  for (let i = 0; i + 1 < lines.length; i++) {
    if (!lines[i].includes('|') || !/^\s*\|?[\s:|-]*-[\s:|-]*$/.test(lines[i + 1]) || !lines[i + 1].includes('|')) continue;
    const head = cellsOf(lines[i]).map((c) => c.replace(/[*_]/g, '').trim());
    let end = i + 2;
    while (end < lines.length && lines[end].includes('|')) end++;
    const rows = lines.slice(i + 2, end).map(cellsOf);
    const isTotal = (r: string[]) => /^\W*((daily|day|grand|sub)[\s-]*)?totals?\b/i.test(r[0] ?? '');
    const at = rows.findIndex(isTotal);
    // Two total rows (subtotals) or a first column that is not food (an energy sum: maintenance, deficit): left alone.
    if (at < 2 || rows.filter(isTotal).length > 1 || !/\b(meals?|foods?|dish(es)?|items?|snacks?|ingredients?|sources?|time|when)\b/i.test(head[0])) continue;
    const total = [...rows[at]];
    head.forEach((h, c) => {
      if (c === 0 || !NUTRIENT.test(h) || /(per|\/)\s*100/i.test(h) || total[c] === undefined) return;
      const parts = rows.slice(0, at).map((r) => valueOf(r[c] ?? ''));
      const said = valueOf(total[c]);
      if (said === null || parts.some((p) => p === null)) return;
      const sum = Math.round(parts.reduce<number>((n, p) => n + p!, 0) * 10) / 10;
      if (Math.abs(sum - said) <= at / 2) return;
      total[c] = total[c].replace(NUMBER, (_m, pre, _n, _d, post) => `${pre}${sum.toLocaleString('en-US')}${post}`);
      wrong.push({ line: end, value: said });
    });
    if (total.some((c, k) => c !== rows[at][k])) lines[i + 2 + at] = `| ${total.join(' | ')} |`;
    i = end - 1;
  }
  if (!wrong.length) return reply;
  return lines.flatMap((l, n) => {
    const old = wrong.filter((w) => n >= w.line).map((w) => w.value);
    if (!old.length || l.includes('|')) return [l];
    const [, mark, body] = /^(\s*(?:[-*>]\s+|\d+\.\s+)?)(.*)$/.exec(l)!;
    const kept = body.split(/(?<=[.!?][*_]*)\s+/).filter((s) => !(/\btotals?\b|\badds? up\b/i.test(s) &&
      [...s.matchAll(/\d{1,3}(?:[,\s]\d{3})+|\d+/g)].some((m) => old.includes(Number(m[0].replace(/[,\s]/g, ''))))));
    const text = kept.join(' ');
    return text === body.split(/(?<=[.!?][*_]*)\s+/).join(' ') ? [l] : text ? [mark + text] : [];
  }).join('\n');
}

// ---- a sore muscle ----------------------------------------------------------------------------------------------
// Live test 2026-12-23: a chest sore from yesterday's bench press got four chest moves ending in push-ups to the limit.

const SORE = /\b(sore\w*|doms|stiff\w*)\b/i;
export const MUSCLES: { name: string; said: RegExp; moves: RegExp; instead: string }[] = [
  { name: 'chest', said: /\b(chest|pecs?)\b/i, moves: /\bbench\b|\bpush[\s\u2010-\u2014-]?ups?\b|\bchest\b|\b(incline|decline|floor)\b.*\bpress\b|\bfl(y|ye|yes|ies)\b|\bdips?\b|\bcrossovers?\b|\bpec\b/i, instead: 'legs or back' },
  { name: 'legs', said: /\b(legs?|quads?|hamstrings?|hammies|glutes?|calf|calves|thighs?)\b/i, moves: /\bsquats?\b|\blunges?\b|\bleg (press|curls?|extensions?)\b|\bdeadlifts?\b|\bstep[\s\u2010-\u2014-]?ups?\b|\bhip thrusts?\b|\bcal(f|ves) raises?\b/i, instead: 'chest, back or arms' },
  { name: 'back', said: /\b(upper back|lats?)\b/i, moves: /\brows?\b|\bpull[\s\u2010-\u2014-]?(ups?|downs?)\b|\bchin[\s\u2010-\u2014-]?ups?\b|\bdeadlifts?\b/i, instead: 'chest or legs' },
  { name: 'shoulders', said: /\b(shoulders?|delts?)\b/i, moves: /\b(shoulder|overhead|military|arnold)\b.*\bpress\b|\b(lateral|front|side) raises?\b|\bpike push/i, instead: 'legs or back' },
  { name: 'arms', said: /\b(arms?|biceps?|triceps?)\b/i, moves: /\b(biceps?|hammer|barbell|dumbbell|preacher) curls?\b|\btriceps?\b|\bskull ?crushers?\b|\bpush[\s\u2010-\u2014-]?downs?\b/i, instead: 'legs' },
];
/** The muscles a message calls sore. A sore throat or joint is not one. */
export function soreMuscles(message: string): string[] {
  const clauses = message.replace(/[’‘]/g, "'").split(/[.!?;\n]+|\bbut\b|,\s*(?=not\b)/i).filter((c) => SORE.test(c) && !/\b(not|isn't|aren't|no longer|never)\b[^,]{0,15}\b(sore|stiff)/i.test(c));
  return MUSCLES.filter((m) => clauses.some((c) => m.said.test(c))).map((m) => m.name);
}
/** The rule sent with a sore-muscle question. */
export const soreRule = (muscles: string[]) =>
  `SORE MUSCLE: their ${muscles.join(' and ')}. Say soreness a day or two after training is normal and they can train today, but not a full ${muscles[0]} session. Suggest another muscle group first (${MUSCLES.find((m) => m.name === muscles[0])!.instead}); for the sore one at most one or two light moves, about half the usual weight, 3 or more reps in reserve. Nothing to failure, no max sets, no finisher. Sharp, one-sided or worsening pain: stop and get it checked.`;

const TO_THE_LIMIT = /\b(to|until|till|near) (technical )?(failure|fatigue|exhaustion)\b|\bamrap\b|[×x|]\s*max(imum)?\b|\bmax(imum)?[\s-]+(reps?|sets?|effort|out)\b|\b(to|of) (your |the )?max(imum)?\b(?<!%\s*of (your |the )?max(imum)?)|\bas many (reps )?as (possible|you can)\b|\bfinishers?\b|\bburn[\s\u2010-\u2014-]?outs?\b|\bdrop sets?\b|\ball[\s\u2010-\u2014-]out\b/i;
const TURNED_DOWN = /\b(no|not|never|avoid\w*|skip|without|don'?t|short of|instead of|rather than|leave out)\b/i;
const SORE_MOVES = 2;

// A line that only opens what follows it: "## Tips", "**Why it works**", "Common mistakes:". Its level, or 0.
// "**You need 172 g a day**" says something itself, so it is no heading; "**How to reach 172 g a day**" is one.
const SAYS = /[.!]\**\s*$|^\W*(?!how|why|what|when|where|which)\w.*\d\s*(?:g|kcal)\b/i;
/** "**Yes, you can eat a banana at night.**" on a line of its own is the answer in bold, no heading (fresh questions 2026-12-24). */
export const BOLD_ANSWER = /^\s*\*\*(?:(?:yes|no|absolutely|sure)\b[^*]{12,}|[^*]*\S+(?:\s+[^*\s]+){4,}[.!])\*\*\s*$/i;
export const headingLevel = (line: string) => /^\s*(#+)\s/.exec(line)?.[1].length
  ?? (SAYS.test(line) ? 0 : /^\s*\*\*[^*]+\*\*:?\s*$/.test(line) && !BOLD_ANSWER.test(line) ? 7 : /^\s*[A-Z][^.!?|]{0,60}:\s*$/.test(line) ? 8 : 0);
const ITEM = /^\s*(?:[-*•|]\s|\|)|^\s*\d+[.)]\s/;
// Lines the app adds after the answer are no content of the heading above them.
const ADDED = /^\s*(\*Food figures|\*Planned meals|From the app's food data:|Your plan's |I have no checked|\*\*(Check|Keep the sore)\b|This touches on a health condition)/;
/**
 * [after] without the headings that lost everything under them when text was taken out of [before] (live test
 * 2026-12-23). A title the model put straight above another heading stays, as long as that one stays. A heading over a
 * list goes with the list: a closing sentence further down is not its content.
 */
export function withoutEmptyHeadings(before: string[], after: string[]): string[] {
  if (before.join('\n') === after.join('\n')) return after;
  const text = (l: string) => l.replace(/[^\p{L}\p{N}]/gu, '').toLowerCase();
  const below = (lines: string[], i: number) => lines.slice(i + 1).find((l) => text(l)) ?? '';
  // Where each heading stood before; the same title can come once per day.
  let from = 0;
  const was = after.map((l) => {
    const i = headingLevel(l) ? before.findIndex((x, n) => n >= from && text(x) === text(l)) : -1;
    if (i >= 0) from = i + 1;
    return i;
  });
  const out = [...after];
  for (let i = out.length - 1; i >= 0; i--) {
    const level = headingLevel(out[i]), next = below(out, i), first = was[i] < 0 ? '' : below(before, was[i]);
    // The line under it is still there, whole or shortened.
    if (!level || (text(next) && text(first).includes(text(next)))) continue;
    const listGone = ITEM.test(first) && !ITEM.test(next) && !headingLevel(next);
    if (next && !listGone && !ADDED.test(next) && !(headingLevel(next) && headingLevel(next) <= level)) continue;
    out.splice(i, 1);
  }
  return out;
}

/** "Add 150 g dry rice" under a table of 150 g cooked rice is three times the food (test bank 2026-12-24). */
export function cookedNotDry(text: string): string {
  const cooked = [...new Set(text.split('\n').filter((l) => /^\s*\|/.test(l)).flatMap((l) => [...l.matchAll(/(\d+) g cooked ((?:brown )?rice|quinoa)\b/g)].map((m) => `${m[1]}|${m[2]}`)))].map((x) => x.split('|'));
  return text.split('\n').map((l) => (/^\s*\|/.test(l) ? l : cooked.reduce((s, [g, name]) => s.replace(new RegExp(`\\b${g} ?g (?:of )?(?:dry |raw |uncooked )?${name}\\b(?! \\(cooked)`, 'gi'), `${name} (${g} g once cooked)`), l))).join('\n');
}

/** "Keep it lighter, 1-2 reps in reserve" is harder than the plan's own 1 to 3: a lighter session leaves 3 or more (test bank 2026-12-24). */
export const lighterMeansLighter = (reply: string) => { const all = /\b(?:keep|make|take) (?:it|things|the session|your session|training) (?:\w+ )?light(?:er)?\b/i.test(reply); return reply.split('\n').map((l) => ((all || /\blight(?:er)?\b/i.test(l)) && !/^\s*\|/.test(l) ? l.replace(/\b(RIR|reps in reserve)( of)? ?\(?[012]\s*(?:[-\u2010-\u2014]|to)\s*[23]\)?/gi, '$1$2 (3 or more)').replace(/\b[01]\s*(?:[-\u2010-\u2014]|to)\s*[23](?=\s*(?:(?:good )?reps? (?:left )?in (?:reserve|the tank)|(?:good )?reps? left|RIR))/gi, '3 or more') : l)).join('\n'); };

/** A list whose line went counts on (1, 3 becomes 1, 2), and no answer ends in a bare "---" (test bank 2026-12-24). */
export function tidyLists(text: string): string {
  let last = 0;
  // A table whose rows were all left out: its head, and the bold title over it, go too.
  return text.replace(/(?:^\*\*[^\n]*\*\*:?[ \t]*\n+)?^\|[^\n]*\|[ \t]*\n\|[ :|-]+\|[ \t]*(?=\n(?!\|)|$(?![^]))\n?/gm, '').replace(/(?:\n\s*[-*_]{3,}\s*)+$/, '').split('\n').map((x) => {
    const l = x.replace(/ ?\([\s≤≥<>≈~,]+(?:\)|(?=\**\s*$))/, '').replace(/[;,]\.(?=\s|$)/g, '.'); // "Evening snack (≤, ≥" once its figures went
    const m = /^(\d+)([.)]\s)/.exec(l);
    if (!m) return l;
    const n = Number(m[1]);
    last = last && n > last + 1 ? last + 1 : n;
    return `${last}${m[2]}${l.slice(m[0].length)}`;
  }).join('\n');
}

/**
 * List items that lost the bold name they began with ("1. **Canned beans** – Grab a can. Rinse and eat." left as "1. Rinse
 * and eat."): what they are about is gone, so they go, and the list counts on from 1. [before] is the AI's answer.
 */
/** What a cut list leaves at the end: a heading with nothing under it, or one line of an example that had several (live v100). */
function withoutLooseEnd(before: string, after: string): string {
  const ITEM = /^\s*(?:[-*•]|\d+[.)])\s+/, items = (all: string[], i: number) => { let n = 0; for (const l of all.slice(i + 1)) { if (ITEM.test(l)) n++; else if (l.trim()) break; } return n; };
  const was = before.split('\n'), now = after.split('\n');
  for (let i = now.length - 1; i >= 0; i--) {
    if (!/\bexample\b[^.!?|]{0,40}:\W*$/i.test(now[i]) || ITEM.test(now[i]) || items(now, i) !== 1) continue;
    const at = was.findIndex((l) => l.trim() === now[i].trim());
    if (at >= 0 && items(was, at) >= 3) now.splice(i, now.findIndex((l, k) => k > i && ITEM.test(l)) - i + 1);
  }
  while (now.length && (!now.at(-1)!.trim() || /^\W*(?:(?:your|the|today['’]s) )*planned meals(?: table)?\W*$/i.test(now.at(-1)!))) now.pop();
  return now.join('\n');
}
/** "Swap the paneer for tofu, 10 g less protein" is no answer to "how do I get more protein?" (live v100). */
export const withoutLessProtein = (reply: string, message: string) => (/\bmore protein\b/i.test(message) ? renumbered(reply.split('\n').filter((l) => l.includes('|') || !/^\s*(?:[-*•]|\d+[.)])\s.*\bless protein\b/i.test(l))).join('\n') : reply);
export function withoutOrphans(before: string, after: string): string {
  after = withoutLooseEnd(before, after);
  const flat = (s: string) => s.replace(/[*_`]/g, '').trim(), ITEM_MARK = /^\s*(?:[-*•]|\d+[.)])\s+/;
  const named = before.split('\n').filter((l) => ITEM_MARK.test(l) && /^\*\*[^*]+\*\*/.test(l.replace(ITEM_MARK, ''))).map((l) => ({ head: flat(/^\*\*([^*]+)\*\*/.exec(l.replace(ITEM_MARK, ''))![1]), text: flat(l.replace(ITEM_MARK, '')) }));
  let gone = false;
  // "Quick nutrition (approx.):" whose figures the app wrote elsewhere.
  after = after.split('\n').filter((l, i, all) => !/^\W*(?:quick |approx\w* )?nutrition(?:al)?(?: (?:info|facts|values?|summary|breakdown))?\W*(?:\([^)]*\))?\W*$/i.test(l) || /^\s*(?:[-*•|]|\d+[.)])/.test(all.slice(i + 1).find((x) => x.trim()) ?? '')).join('\n');
  const kept = after.split('\n').filter((l) => {
    const t = ITEM_MARK.test(l) ? flat(l.replace(ITEM_MARK, '')) : '';
    // "The apple adds fibre" after "**Why it works**:" says what it is about by itself.
    const orphan = t.length > 8 && !/^(?:the|an?|this|these|your?|you|\d+)\b/i.test(t) && named.some((n) => !(n.head.toLowerCase().match(/[a-z]{4,}/g) ?? [n.head.toLowerCase()]).some((w) => t.toLowerCase().includes(w.replace(/s$/, ''))) && n.text.indexOf(t) > 0);
    gone ||= orphan;
    return !orphan;
  });
  if (!gone) return tidyLists(after);
  let step = 0;
  return withoutEmptyHeadings(after.split('\n'), kept).map((l) => (/^\d+[.)]\s/.test(l) ? l.replace(/^\d+/, String(++step)) : (/^\s*$|^\s+/.test(l) || (step = 0), l))).join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

/** The reply without work to the limit for a sore muscle, and with at most [SORE_MOVES] of its moves. */
/** "Aim for 30 ml per minute of work" is about 1.8 litres an hour: too much water, so a rate by the minute goes (live test 2026-12-23). */
const WATER_RATE = /(?:\b(?:aim for|drink|sip|have|take|about|around|roughly)\s+|[≈~])*\b(\d+)(?:\s*[-\u2010-\u2014]\s*(\d+))?\s*ml\s*(?:of (?:water|fluids?)\s*)?(?:per|a|each|every|\/)\s*min(?:ute)?s?\b(?: of \w+)?[;,.]?[ \t]*/gi;
// "250 ml every 10 min" is 1.5 litres an hour (live test 2026-12-23); 200 ml every 15 minutes, 800 ml an hour, may stay.
const WATER_EVERY = /(?:\b(?:aim for|drink(?:ing)?|sip(?:ping)?|have|take|about|around|roughly)\s+|[≈~])*\b(\d+)(?:\s*(?:[-\u2010-\u2014]|to)\s*(\d+))?\s*ml\s*(?:of (?:water|fluids?)\s*)?(?:per|each|every|\/)\s*(\d+)(?:\s*(?:[-\u2010-\u2014]|to)\s*\d+)?\s*min(?:ute)?s?\b/gi;
export const withoutWaterRates = (reply: string) => reply.split('\n').flatMap((l) => {
  const left = l.replace(WATER_EVERY, (m, a: string, b: string | undefined, min: string) => (Number(b ?? a) * 60 / Number(min) > 800 ? 'sip when you are thirsty' : m)).replace(/(sip when you are thirsty) \([^)]*\)/g, '$1').replace(WATER_RATE, '');
  // "4. **Stay hydrated** –" says nothing any more.
  return left === l ? [l] : /[a-z]{3}/i.test(left.replace(/\*\*[^*]*\*\*/, '')) && !/[–—:-]\s*$/.test(left) ? [left] : [];
}).join('\n');

export function easeSore(reply: string, muscles: string[]): string {
  const sore = MUSCLES.filter((m) => muscles.includes(m.name));
  if (!sore.length) return reply;
  const count = new Map<string, number>();
  let dropped = false;
  const lines = reply.split('\n').filter((l) => {
    // A move is a table row or a list item with sets and reps or a hard effort; warm-ups and advice stay.
    if (!/^\s*(\||[-*•]\s|\d+[.)]\s)/.test(l) || /\bwarm/i.test(l)) return true;
    const muscle = sore.find((m) => m.moves.test(l));
    // "Skip bench press" is advice; "Bench press, no failure" is still a move and counts.
    const refused = TURNED_DOWN.exec(l.replace(/[’‘]/g, "'"));
    if (muscle && refused && refused.index < muscle.moves.exec(l)!.index) return true;
    const hard = TO_THE_LIMIT.test(l) && !refused;
    if (!muscle || !(hard || /\d\s*[×x]\s*\d|\bsets?\b/i.test(l))) return true;
    const n = (count.get(muscle.name) ?? 0) + (hard ? 0 : 1);
    if (!hard) count.set(muscle.name, n);
    if (!hard && n <= SORE_MOVES) return true;
    dropped = true;
    return false;
  });
  const text = lines.join('\n').split('\n').map((l) => {
    if (/^\s*\|/.test(l)) return l;
    const kept = l.split(/(?<=[.!?])\s+/).filter((s) => {
      const out = TO_THE_LIMIT.test(s) && sore.some((m) => m.moves.test(s)) && !TURNED_DOWN.test(s.replace(/[’‘]/g, "'"));
      if (out) dropped = true;
      return !out;
    });
    return kept.join(' ');
  }).join('\n');
  if (!dropped) return reply;
  return `${withoutEmptyHeadings(reply.split('\n'), text.split('\n')).join('\n').trimEnd()}\n\n**Keep the sore ${muscles.join(' and ')} light today:** one or two easy moves, nothing to failure. For a full session, train ${sore[0].instead} instead.`;
}

// Solid foods are given in grams, never millilitres (live test: "rice or roti, about 150ml cooked").
const SOLID = /\b(rice|roti|chapati|chapatti|paratha|oats|poha|upma|paneer|tofu|chicken|fish|eggs?|vegetables?|sabzi|idli|dosa|millets?|quinoa|potato(es)?|chana|rajma|sprouts|soya chunks|bread|pasta|noodles)\b/i;
const LIQUID = /\b(milk|water|dal|curry|gravy|soup|juice|buttermilk|chaas|lassi|raita|curd|yogh?urt|shake|smoothie|tea|coffee|oil|ghee|sambar|rasam|kadhi)\b/i;

/** In a sentence about a solid food and no liquid, "150 ml" becomes "150 g". */
export function solidsInGrams(reply: string): string {
  return reply
    .split(/(?<=[.!?\n])/)
    .map((s) => (SOLID.test(s) && !LIQUID.test(s) ? s.replace(/(\d+(?:\.\d+)?)\s?(?:ml|mL|millilit(?:re|er)s?)\b/g, '$1 g') : s))
    .join('');
}

/** One line added to a supplement answer that does not already say to check with a doctor or pharmacist. */
export const SUPPLEMENT_SAFETY_LINE =
  'Supplements are optional and food comes first. If you are pregnant or breastfeeding, have kidney or liver disease, take regular medicines or are under 18, check with your doctor or pharmacist before starting one.';

/**
 * Clinical topics (owner decision 2026-12-22, no clinician reviewer yet): pregnancy, heart, blood pressure, diabetes,
 * thyroid, kidney or liver disease, medicines, eating disorders and similar. The Handbook's clinical passages stay
 * hidden; the coach gives general safety only and always ends with a check-with-your-doctor line.
 */
export const CLINICAL_TALK = /\b(pregnan\w*|postpartum|post-partum|breastfeed\w*|miscarriage|heart (condition|disease|problem|attack|surgery)|cardiac|blood pressure|hypertension|diabet\w*|insulin|thyroid|kidney|liver disease|(?<!stud(?:y|ying|ied|ies) )medicines?|medications?|tablets?|asthma|epilep\w*|cancer|chemo\w*|eating disorder|anorexi\w*|bulimi\w*|binge eating|pcos|pcod|osteoporosis|arthritis|surgery|stent|uric acid|gout|high cholesterol|kidney stones?|fatty liver|an[a]?emia|anaemic)\b/i;
/** "Is rice ok for me at night?" from someone with a saved condition: whether a food or drink suits them is the doctor's part. */
export const asksIfOk = (message: string) => /\b(?:is|are|can i|could i|may i)\b[^.?!]*\b(?:ok(?:ay)?|safe|fine|good|bad|allowed|harmful)\b[^.?!]*\b(?:for me|i (?:eat|have|drink))\b/i.test(message);
export const CLINICAL_LINE = 'This touches on a health condition, so please check with your doctor before you change your training or food for it.';
export function isClinicalTalk(message: string): boolean {
  return CLINICAL_TALK.test(message);
}
export function withClinicalSafety(reply: string, clinical: boolean): string {
  if (!clinical || /\b(doctor|physician|gynaecologist|gynecologist|cardiologist|obstetrician|midwife)\b/i.test(reply)) return reply;
  return `${reply.trimEnd()}\n\n${CLINICAL_LINE}`;
}

// Advice on a condition itself: blood sugar and spikes, glycaemic load, insulin, blood pressure, cholesterol and such.
const MEDICAL_TIP = /\b(blood[\s-]*(sugar|glucose)|(sugar|glucose|insulin)[\s-]*(spikes?|levels?|control|response|sensitivity|resistance)|glucose|gly[\s-]*c(a?e)mic|insulin|hba1c|hypogly\w*|hypergly\w*|blood[\s-]*pressure|hypertension|cholesterol|ldl|hdl|triglycerides?|thyroid (function|levels?|hormones?)|kidney function|medicines?(?! ball)|medications?|(low|high|medium)[\s-]*gi|slow(ly)?[\s-]*(digest\w*|releas\w*)|(avoid|limit|skip|cut|less|no|without)\b[^.]{0,20}\b(sugars?|jaggery|syrups?))\b/i;
// "Since you have diabetes, keep an eye on the carb load" (Docker test 2026-12-23). Pregnancy and heart are not here: how
// to change a move for them is training.
const CONDITION_TIP = /\b(diabet\w*|pcos|pcod|thyroid|ibs|kidney (disease|problems?)|fatty liver)\b/i;
const TIP = /\b(keep an eye|watch|monitor\w*|limit\w*|avoid\w*|manag\w*|control\w*|help\w*|good|great|better|best|ideal|safe\w*|friendly|suitable|carbs?|sugars?|salt|sodium|fib(re|er))\b/i;
// "Stop and sit down if your blood sugar feels low", not "stops blood sugar spikes".
const STOP_SIGN = /\bemergency\b|\bstop\b(?!\s+(?:the |any |your |a |high |big )*(?:blood|sugar|glucose|insulin|spikes?|taking))/i;
const NAMED = '(?:type [12] )?(?:diabet\\w*|pcos|pcod|thyroid(?: problems?)?|ibs|hypertension|high blood pressure|high cholesterol)';
// "For someone with diabetes, brisk walking is good" is about walking; without the whole phrase "For someone , brisk" was left (live v91).
const withoutWhose = (x: string) => { const y = x.replace(new RegExp(`(^\\W*|\\s)(?:for|in) (?:most |many )?(?:someone|anyone|people|those|adults?|a person|persons|individuals) (?:with|who (?:have|has)|living with) (?:your )?${NAMED}\\b(,?)`, 'gi'), (_m, lead: string, comma: string) => (/^\s$/.test(lead) ? comma : lead));
  return y === x ? x : y.replace(/^(\W*)([a-z])/, (_m, a: string, b: string) => a + b.toUpperCase()); };
const FOR_CONDITION = /\s+(?:for|with)\s+(?:your\s+|people with\s+)?(?:diabet\w*|pcos|pcod|thyroid|ibs|hypertension|high blood pressure|high cholesterol)\b|\b(?:diabet\w*|pcos|pcod|thyroid)[\s-]friendly\s+/gi;
const withoutSentences = (reply: string, bad: (s: string) => boolean) => reply.split('\n').flatMap((l) => {
  const mark = /^\s*(?:(?:[-*•]|\d+[.)])\s+)?/.exec(l)![0], all = l.slice(mark.length).split(/(?<=[.!?][*_)]*)\s+(?![a-z])/), kept = all.filter((s) => !bad(s));
  return kept.length === all.length ? [l] : kept.length ? [mark + kept.join(' ')] : [];
}).join('\n').trim() || reply;
/** "Since you have a sore knee, keep the curry mild to avoid inflammation": food is no remedy for an injury, whoever asks (fresh run 2026-12-23). */
/** Balance drills: never on a soft or shaky surface or with closed eyes, and always beside something to hold (Handbook: Strong for life). */
const BALANCE = /\b(?:single[- ]leg stands?|(?:stand\w*|balanc\w*) on one (?:leg|foot)|one[- ]leg(?:ged)? stands?|heel[- ]to[- ]toe)\b/i, SHAKY = /\b(?:(?:less|un)[- ]?stable|unstable|folded towel|pillow|cushion|wobble|bosu|foam pad|eyes closed|close your eyes)\b/i;
export function withBalanceCare(reply: string): string {
  if (!BALANCE.test(reply)) return reply;
  const text = withoutSentences(reply, (s) => SHAKY.test(s) && !/\b(?:no|not|never|avoid)\b|n['’]t\b/i.test(s));
  return /\b(?:near|next to|beside|close to|by) (?:a |the )?(?:wall|sturdy chair|chair|counter|table)\b/i.test(text) ? text : `${text.trim()}\n\nDo these next to a wall or a sturdy chair, so you can hold on at any time.`;
}
/** Hard intervals named to someone with a saved condition. */
export const HARD_EFFORT = /\b(?:hiit|high[- ]intensity|sprints?|sprinting|tabata|all[- ]out)\b/i;
/** Tree nuts offered to someone with a peanut allergy: allowed by their settings, but the packets often share a line. */
export const withNutCare = (reply: string, peanutAllergy: boolean) => (peanutAllergy && /\b(?:almonds?|cashews?|walnuts?|pistachios?|hazelnuts?|(?:mixed |handful of )nuts)\b/i.test(reply) && !/\b(?:traces?|shared|allergist)\b/i.test(reply)
  ? `${reply.trim()}\n\nWith your peanut allergy, eat other nuts only if your doctor said they are fine for you, and check the packet for traces of peanut.` : reply);
export const withoutInjuryTips = (reply: string) => (/\binflam/i.test(reply) ? withoutSentences(reply, (s) => /\binflam\w*/i.test(s) && /\b(?:eat\w*|foods?|meals?|diet|sabzi|curry|spic\w+|salt\w*|oil\w*|sugar\w*|turmeric|haldi|ginger|berries|omega\S*)\b/i.test(s) && !/\b(?:doctors?|physio\w*|stop|swoll?en|swell\w*|medic\w*)\b/i.test(s) && /\b(?:knees?|shoulders?|back|joints?|elbows?|wrists?|ankles?|hips?|injur\w*|sore|pain\w*)\b/i.test(s)) : reply);
// A mark, a Handbook reference or a link: the only sources a line can have. "Research" and "a study" are none.
const SOURCED = /\[(?:H:|R\d|W\d)|\(Handbook: |https?:/i;
const STUDY = /\b(?:(?<!your )(?:research|studies|trials|meta-?analys[ie]s|(?:systematic|cochrane) reviews?)|(?:an?|one|the|recent|another) (?:[\w-]+ )?(?:study|trial|review))\b[^.!?;:]{0,40}\b(?:shows?|shown|suggests?|found|finds?|indicates?|confirms?|proves?|supports?|says?|recommends?)\b|\b(?:evidence|science) (?:shows?|suggests?|indicates?|confirms?|says?|supports?)\b|\bcochrane\b|\b(?:scientifically|clinically) proven\b/i;
// Named hormones and what a habit does to them. "Hormonal changes can hold water" is ordinary and stays.
const HORMONE = /\b(?:(?:growth|stress|hunger)[ -]hormones?|spik\w* (?:your )?insulin|insulin (?:spikes?|response)|cortisol|testosterone|insulin-like|igf-?1|hormon(?:e|al) (?:balance|regulation|levels?|production|release))\b/i;
/** A sentence without its hormone claim, when the rest of it stands alone; '' when it does not. */
function withoutHormone(s: string): string {
  const end = /[.!?][*_)]*$/.exec(s)?.[0] ?? '';
  // "recovery, protein synthesis and hormone balance" => "recovery and protein synthesis".
  const x = s.replace(/(?:, ((?!which\b|and\b|so\b)[\w-]+(?: [\w-]+)?))?,? and hormon(?:e|al) (?:balance|regulation|levels?|production)\b/gi, (_m, before?: string) => (before ? ` and ${before}` : ''))
    .replace(/, (?:(?:raises?|increases?|lowers?|reduces?) (?:cortisol|testosterone)|hormon(?:e|al) (?:balance|regulation|levels?|production))(?:(,)(?! and\b)|, and(?= ))/gi, (_m, comma?: string) => comma ?? ' and');
  if (!HORMONE.test(x)) return x;
  for (const m of [...x.matchAll(/,\s+(?:and (?=most|it|this)|which )|\s+to (?=regulate|balance|lower|boost|raise|reduce)/gi)].reverse()) {
    const head = x.slice(0, m.index);
    if (!HORMONE.test(head) && head.split(/\s+/).length > 3) return (head.match(/\*\*/g) ?? []).length % 2 ? '' : head + (end || '.');
  }
  return '';
}
/** Numbered lists that lost a line count on from 1. */
export function renumbered(lines: string[]): string[] {
  let was = 0, now = 0; // a new list starts where the numbers go back; points between the steps do not end one
  return lines.map((l) => {
    const n = Number(/^(\d+)[.)]\s/.exec(l)?.[1] ?? 0);
    if (!n) return l;
    now = n > was ? now + 1 : 1, was = n;
    return l.replace(/^\d+/, String(now));
  });
}
/**
 * A study nobody can look up ("a Cochrane review found 23%") and hormone talk without a source, sentence by sentence;
 * also what the app shows them told as news, and an offer to estimate food figures (live v91). Asked about hormones, those stay.
 */
export function withoutUnsourced(reply: string, message: string): string {
  // Creatine's 1 to 2 kg of water is in the supplement reference, with its source (ISSN 2017).
  if (!/\bcreatine\b/i.test(`${message}\n${reply}`)) reply = reply.split('\n').map((l) => (l.includes('|') || SOURCED.test(l) ? l : withoutWaterWeights(l))).join('\n');
  reply = withoutPrices(withoutWindow(UNITS(reply), message), message);
  // "Side effects: muscle cramps" (live 2026-12-25): the ISSN review of creatine found no sign of it, so no source beside it can carry it.
  if (/\bcreatine\b/i.test(`${message}\n${reply}`)) {
    const CRAMP = /\bcramp\w*/i, DENIED = /\b(?:no|not|never|myth|without|neither|nor|false|rather than)\b|n['’]t\b/i, wrong = (s: string) => CRAMP.test(s) && !DENIED.test(s) && !/\bcramps? (?:during|after|in) (?:a |your |the )?(?:run|sleep|night|match)/i.test(s);
    const kept = reply.split('\n').flatMap((l) => {
      if (!wrong(l)) return [l];
      if (l.includes('|')) return [];
      const left = l.split(/(?<=[.!?][*_)]*)\s+(?![a-z])/).filter((s) => !wrong(s)).join(' ');
      return left.replace(/[*_>\s\d.)-]/g, '') ? [left] : [];
    });
    if (kept.join('\n') !== reply) reply = renumbered(withoutEmptyHeadings(reply.split('\n'), kept)).join('\n').replace(/\n{3,}/g, '\n\n').trim() || 'In healthy people, studies of creatine found no sign that it causes cramps or dehydration. A small rise in weight at first is the one side effect that studies report.';
  }
  // "Finish your usual 2-litre daily target before the workout" (live v95): a day's water at once is too much.
  const FLOOD = /\b(?:finish|drink|complete|reach|hit|get)\b[^.!?]*\b(?:daily|day['’]s|whole|usual|full)\b[^.!?]*\b(?:water|target|goal|litres?|ml)\b[^.!?]*\bbefore (?:the |your |you )?(?:work-?out|session|gym|train\w*)/i;
  const WAKING = /\bwithin \*{0,2}(?:an?|\d+(?:\s*(?:-|\u2013|to)\s*\d+)?)[ -]?(?:hours?|hrs?|min(?:ute)?s?)\*{0,2} (?:of|after) (?:waking|you wake|getting up|rising)\b/i;
  const RISK = /\b(?:increas\w*|rais\w*|higher|greater|more) (?:the |your )?(?:risk of (?:injur\w*)|injury risk)\b/i;
  const bad = (s: string) => (RISK.test(s) || WAKING.test(s)) && !SOURCED.test(s) || FLOOD.test(s) || STUDY.test(s) && !/\b(?:no|not enough|limited|mixed|unclear|little|weak) (?:\w+ ){0,2}(?:evidence|research|stud(?:y|ies)|data|proof|results?)\b|\b(?:evidence|research|results?|data) (?:is|are) (?:still )?(?:limited|mixed|unclear|weak|thin)\b|\b(?:do(?:es)?(?: not|n['’]t)) (?:support|show|prove|suggest)\b/i.test(s) || /\bsafety notice (?:is|was) (?:off|on|not|false|true)\b/i.test(s) || /\bI (?:can|could|will|would)\b[^.!?]{0,20}\bestimate\b[^.!?]*\b(?:protein|calori\w*|macros?|kcal|figures?)\b/i.test(s);
  const out: string[] = [];
  for (const l of reply.split('\n')) {
    if (l.includes('|') || SOURCED.test(l)) { out.push(l); continue; }
    const mark = /^\s*(?:(?:[-*•>]|\d+[.)])\s+)?/.exec(l)![0], all = l.slice(mark.length).split(/(?<=[.!?][*_)]*)\s+(?![a-z])/).filter(Boolean), kept = all.filter((s) => !bad(s)).map((s) => (HORMONE.test(s) && !HORMONE.test(message) ? withoutHormone(s) : s)).filter(Boolean).join(' ');
    if (kept === all.join(' ')) out.push(l);
    else if (kept.replace(/[*_]+[^*_]*:[*_]*/g, '').trim()) out.push(mark + kept);
  }
  if (out.join('\n') === reply) return reply.replace(/, so it meets the safety criteria in the app\b/gi, '');
  const text = renumbered(withoutEmptyHeadings(reply.split('\n'), out)).join('\n').replace(/, so it meets the safety criteria in the app\b/gi, '').replace(/\n{3,}/g, '\n\n').trim();
  return /[a-z]{3}/i.test(text) ? text : 'I have no checked source for an answer to that, so I will not guess.';
}
/**
 * "Eat one within an hour after training", "this keeps muscle breakdown low" (live v94): the Handbook's sources say think in
 * hours, and that the day's total counts most. A sentence that denies the window stays, and so does an answer about it.
 */
export function withoutWindow(reply: string, message: string): string {
  // "One hour is the ideal window; it gives your body time to digest" (live v94): nothing sets an ideal time, and the Handbook
  // says so. Also when they named the hour themselves: then they get the honest answer in its place.
  const IDEAL = /\b(?:ideal|perfect|optimal|best|sweet)[- ](?:\w+[- ])?(?:window|time|timing|spot|gap)\b/i, TIME = /\b(?:minutes?|mins?|hours?|hrs?)\b/i, AROUND = /\b(?:snacks?|eat\w*|meals?|food|carb\w*|protein|digest\w*|window)\b/i;
  const OTHER = /\b(?:rest|sets?|reps?|sleep\w*|bed(?:time)?|blood|sugar|glucose|insulin|medicines?|medications?|tablets?|doctor|pharmacist|fast(?:ing)?)\b/i; // a rest between sets, a glucose check: not about food timing
  let told = /\bno exact timing\b/i.test(reply);
  // "| Snack (within 60 min) | ... |" (live v101).
  reply = reply.replace(/^\s*\|.*$/gm, (l) => l.replace(/ ?\((?:ideally |best )?within [^()|]*\b(?:min(?:ute)?s?|hours?|hrs?)\b[^()|]*\)/gi, ''));
  // "during the post-exercise window (within 30-60 min)" (question round 2026-12-24).
  reply = reply.replace(/\b(?:in|during|within|inside|at) (?:the |your |this )?(post|pre)[-\u2010\u2011 ](?:exercise|work-?out|training) (?:anabolic )?window\b(?:\s*\([^()\n]*\))?/gi, (_m, when: string) => (/post/i.test(when) ? 'after training' : 'before training'));
  reply = reply.split('\n').map((l) => (SOURCED.test(l) || l.includes('|') ? l : l.split(/(?<=[.!?][*_)]*)(?=\s+(?![a-z]))/).map((s) => {
    if (!IDEAL.test(s) || !TIME.test(s) || !AROUND.test(s) || OTHER.test(s) || /\b(?:no|not|never|myth)\b|n['’]t\b/i.test(s)) return s;
    if (told) return '';
    told = true;
    return `${/^\s*/.exec(s)![0]}${/^\s*(?:[-*•]|\d+[.)])\s+/.exec(s)?.[0].trimStart() ?? ''}No exact timing is proven, so go by what sits well with you.`;
  }).join(''))).join('\n');
  // "Eat a meal within two hours of your session", "a snack about 30-45 minutes before": no such number is proven. Coffee has one.
  const N = String.raw`(?:\d+(?:\s*(?:-|\u2010|\u2011|\u2013|\u2014|to)\s*\d+)?|an?|one|two|three|half an)`, EATS = /\b(?:eat\w*|meals?|snacks?|protein|carbs?|food|refuel\w*|fuel|milk|curd|paneer|chicken|eggs?|chana|muesli)\b/i, GYM = /\b(?:work-?outs?|train\w*|sessions?|gym|exercis\w*|lift\w*|muscles?|finish\w*)\b/i;
  const soon = new RegExp(String.raw`\b(?:ideally |preferably )?within (?:about |the first |the next )?\*{0,2}${N}[ -]?(?:hours?|hrs?|min(?:ute)?s?)\b\*{0,2}(?: (?:of|after) (?:finishing|you finish|you['’]re done|getting home)\b(?! (?:your |the |a )?(?:training|work-?outs?|gym|sessions?|exercise|lifting)\b))?(?! (?:after|of) (?:your |the |a |finishing )?(?:training|work-?outs?|gym|sessions?|exercise|lifting)\b)`, 'gi'), prior = new RegExp(String.raw`\b(?:(?:about|around|roughly|at least|some) )?\*{0,2}${N}[ -]?(?:hours?|hrs?|min(?:ute)?s?)\*{0,2} (?:before|prior(?: to)?)\b`, 'gi');
  reply = reply.split('\n').map((l) => (l.includes('|') ? l : l.split(/(?<=[.!?][*_)]*)(?=\s+(?![a-z]))/).map((s) => (SOURCED.test(s) || !EATS.test(s) || !GYM.test(s) || /\b(?:caffeine|coffee|tea|sleep|bed(?:time)?|no|not|never|insulin|tablets?|medicines?|glucose|few hours)\b|n['’]t\b/i.test(s) ? s : ((x: string) => (/\b(?:hours?|hrs?|min(?:ute)?s?)\b/i.test(message) ? x : x.replace(prior, 'some time before')))(s.replace(soon, 'within the next few hours')))).join(''))).join('\n');
  if (/\b(?:window|within|minutes?|hours?|how (?:soon|long|quickly)|breakdown|catabol\w*|anabolic)\b/i.test(message)) return reply;
  const SOON = /\bwithin (?:(?:about|the first|the next) )?(?:(?:half )?an|one|1|a half|(?:(?:15|20|30|45|60|1) ?(?:-|–|to) ?)?(?:30|45|60|90|1|2))[ -]?(?:hours?|hrs?|min(?:ute)?s?) (?:after|of) (?=(?:your |the |a |finishing )?(?:training|work-?outs?|gym|sessions?|exercise|lifting)\b)/gi;
  const cut = (s: string) => {
    if (/\b(?:no|not|never|myth|without)\b|n['’]t\b/i.test(s)) return s;
    return !s.includes('|') && /\bmuscle(?: protein)? breakdown\b|\banabolic window\b|\b(?:post|pre)[-\u2010\u2011 ](?:exercise|work-?out|training) window\b/i.test(s) ? '' : s.replace(SOON, 'after ');
  };
  return reply.split('\n').map((l) => (SOURCED.test(l) ? l : l.split(/(?<=[.!?][*_)]*)(?=\s+(?![a-z]))/).map(cut).join(''))).join('\n');
}
// Units as in a paper: "109 g day-1".
const UNITS = (s: string) => s.replace(/\b(k?cal|m?g|ml|litres?)\s*[·*/]?\s*(kg|day|d)\s*[-−⁻\u2010\u2011]\s*[1¹]\b/gi, (_m, a: string, b: string) => `${a} ${/kg/i.test(b) ? 'per kg' : 'a day'}`).replace(/\b(k?cal|m?g|ml|litres?)\s*(kg|day|d)⁻¹/gi, (_m, a: string, b: string) => `${a} ${/kg/i.test(b) ? 'per kg' : 'a day'}`);
const SPLIT = /(?<=[.!?][*_)]*)\s+(?![a-z])/;
const eachSentence = (reply: string, fix: (s: string) => string) => {
  const out = reply.split('\n').flatMap((l) => {
    if (/^\s*\|/.test(l)) return [l];
    const mark = /^\s*(?:(?:[-*•>]|\d+[.)])\s+)?/.exec(l)![0], all = l.slice(mark.length).split(SPLIT), now = all.map(fix).filter((s) => s.trim()).join(' ');
    // "**Why:**" with nothing after it goes with its sentence.
    return now === all.join(' ') ? [l] : /[a-z]{3}/i.test(now.replace(/^\W*[^:.]{0,40}:[*_]*\s*$/, '')) ? [mark + now] : [];
  });
  return out.join('\n') === reply ? reply : renumbered(withoutEmptyHeadings(reply.split('\n'), out)).join('\n').replace(/\n{3,}/g, '\n\n').trim();
};
/**
 * A percentage, a dose or "results in 3 to 6 weeks" that stands in nothing the AI was given ([known]: its whole prompt) is a
 * guess: "green tea burns 4-5 % more", "60-70 % HRmax" (question round 2026-12-24). In brackets or after "by" only the figure goes.
 */
export function withoutGuesses(reply: string, known: string): string {
  const N = String.raw`\d+(?:\.\d+)?`, TO = String.raw`\s*(?:[-\u2010-\u2014−]|to)\s*`, UNIT = String.raw`(?:%|percent\b|mg\b|mcg\b|[µμ]g\b|IU\b|bpm\b)`;
  const k = known.replace(/[\u00a0\u202f\u2009]/g, ' ');
  // The coach is not told the age: "at 26 years old" was said to a woman of 62 (fresh questions 2026-12-24).
  const aged = (n: string) => new RegExp(`\\b${n}\\b(?! ?(?:g|kg|kcal|ml|min|%))`).test(k);
  reply = reply.replace(/\b(at|for)( the age of| age)? (\d{2})(?:[- ]years?[- ]old| years of age)?\b(?! ?(?:%|g\b|kg|kcal|ml|min|sec|s\b|reps?|bpm|days?|weeks?|months?|years?|steps|[-–:,.\/]\d))/gi, (m, at, age, n) => ((age || /old|of age/i.test(m)) && !aged(n) ? `${at} your age` : m));
  const has = (n: string, unit: string) => /^(?:0|100)$/.test(n) && /%|percent/i.test(unit) || new RegExp(`(?<![\\d.])${n.replace('.', '\\.')}(?:${TO}${N})?\\s*(?:${/%|percent/i.test(unit) ? '%|percent' : /^m?c?[µμ]?g$/i.test(unit) && !/^mg$/i.test(unit) ? 'mcg|[µμ]g' : unit})`, 'i').test(k);
  const one = new RegExp(`(${N})(?:${TO}(${N}))?\\s*(${UNIT})`, 'gi');
  // "4 of the last 8 planned days, 50%" is counted, not guessed.
  const counted = (s: string, n: string) => [...s.matchAll(/(\d+)\D{1,30}?(\d+)/g)].some((m) => Number(m[2]) > 0 && Math.abs(100 * Number(m[1]) / Number(m[2]) - Number(n)) < 1);
  const guessed = (s: string) => [...s.replace(/[\u00a0\u202f\u2009]/g, ' ').matchAll(one)].some((m) => !has(m[1], m[3]) && !(/%|percent/i.test(m[3]) && counted(reply, m[1])) || m[2] !== undefined && !has(m[2], m[3]));
  const RESULT = /\b(?:see|notic\w*|visible|results?|gains?|progress|changes?|difference|stronger|leaner)\b/i, SPAN = new RegExp(`(${N})(?:${TO}(${N}))?[ -]?(weeks?|months?)\\b`, 'gi'), WORDED = /\b(?:a|one|two|three|four|six|eight) (?:(?:or|to) (?:\w+ ))?(?:weeks?|months?)\b/i;
  const dated = (s: string) => RESULT.test(s) && /\b(?:in|after|within|takes?|expect|about|around)\b/i.test(s) && !/\b(?:log|check|compare|photos?|review|average|every|last|past|per)\b/i.test(s) && [...s.replace(/[*_]/g, '').matchAll(SPAN)].some((m) => !new RegExp(`(?<![\\d.])${m[2] ?? m[1]}[ -]?${m[3].replace(/s$/i, '')}`, 'i').test(k));
  // "Egg-and-milk smoothie: whisk 1 egg ... blend until smooth": no drink with egg in it, raw egg can make them ill.
  // "2 boiled eggs and a whey shake" and an omelette's "whisk 2 eggs" stay.
  const eggDrink = (s: string) => !/\|/.test(s) && /\begg(?!s? and an? )(?:-based|-and-\w+)?[\w -]{0,16}\b(?:smoothies?|shakes?|drinks?)\b|\b(?:smoothies?|shakes?)\b (?:with|of|made (?:with|from)|from)\b[^.!?]*\beggs?\b|\bblend\w*\b[^.!?]*\beggs?\b|\beggs?\b[^.!?]*\bblend(?:ed|er)?\b/i.test(s) && !/\b(?:never|not|no|pan|cook\w*|omelett?e|bhurji)\b/i.test(s);
  const hadEggDrink = reply.split(/(?<=[.!?:])\s+/).some(eggDrink);
  const SAFETY = /\b(?:doctor|pain\w*|hurts?|swell\w*|swollen|dizz\w*|injur\w*|sore\w*|numb\w*)\b/i;
  const worded = (s: string) => /\b(?:notic\w*|see|visible|expect)\b/i.test(s) && /\b(?:results?|(?:visible |real |clear )?(?:changes?|difference)|(?:tighter|leaner|better|different|new) look|definition|visible|bigger|leaner|stronger)\b/i.test(s) && WORDED.test(s) && !SAFETY.test(s) && !/\b(?:compare|photos?|review|average|last|past)\b|\bevery (?:\w+ )?(?:weeks?|months?)\b/i.test(s);
  return eachSentence(reply, (s) => {
    if (dated(s) && !SAFETY.test(s) || worded(s) || eggDrink(s) || hadEggDrink && /\bblend until\b|\b(?:this|the) (?:smoothie|shake|drink)\b/i.test(s)) return '';
    if (!guessed(s)) return s;
    const t = s.replace(/\s*\([^()]*\)/g, (m) => (guessed(m) ? '' : m)).replace(new RegExp(`,? by (?:(?:about|around|roughly|up to|some|only|just|approximately)\\s+|[~≈])*${N}(?:${TO}${N})?\\s*${UNIT}`, 'gi'), (m) => (guessed(m) ? '' : m));
    return guessed(t) ? '' : t;
  });
}
/** Rupee prices are the AI's guess ("100 g paneer about Rs 4"): the app has none. Prices the person named may stay. */
export function withoutPrices(reply: string, message: string): string {
  // A price they named may be said back; naming a budget is no licence for made-up prices beside every food (practice set 2026-12-30).
  const ANY = /(?:₹|\brs\.?|\binr)\s*\d[\d,]*(?:\s*(?:-|–|to)\s*\d+)?|\b\d[\d,]*\s*(?:rupees?|rs\b|inr\b)/gi, sums = (t: string) => [...t.matchAll(ANY)].map((m) => m[0].replace(/\D/g, '')), theirs = sums(message), made = (t: string) => sums(t).some((x) => !theirs.includes(x));
  if (!/₹|\brs\b|\binr\b|rupee|\bcost|\bprice/i.test(reply)) return reply;
  const rows = reply.split('\n'), out: string[] = [];
  for (let i = 0; i < rows.length;) {
    if (!/^\s*\|/.test(rows[i])) { out.push(rows[i++]); continue; }
    let end = i; while (end < rows.length && /^\s*\|/.test(rows[end])) end++;
    const cells = rows.slice(i, end).map((r) => r.trim().replace(/^\||\|$/g, '').split('|')), drop = new Set(cells[0].map((h, c) => (/\b(?:cost|price)\b|₹|\brs\b/i.test(h) || cells.slice(2).some((r) => made(r[c] ?? '')) ? c : -1)).filter((c) => c > 0));
    out.push(...(drop.size ? cells.map((r) => `|${r.filter((_x, c) => !drop.has(c)).join('|')}|`) : rows.slice(i, end)));
    i = end;
  }
  return eachSentence(out.join('\n'), (s) => { const t = s.replace(/\s*\([^()]*\)/g, (m) => (made(m) ? '' : m)); return made(t) ? '' : t; });
}
/**
 * What our own cuts leave hanging. "Beyond that amount, ..." when the amount before it went, "Add them together." with no sum,
 * and a list at the top whose first line went ("... so you can:"). [before]: the AI's text.
 */
/** "**Common mistakes that raise injury risk**" went for its claim, and its list then read as advice: "- Locking out the knees." (live test 2026-12-25). */
function withMistakesNamed(before: string, after: string): string {
  const text = (l: string) => l.replace(/^\s*(?:[-*•]|\d+[.)])\s+/, '').replace(/[^\p{L}\p{N}]/gu, '').toLowerCase(), was = before.split('\n').filter((l) => text(l)), now = after.split('\n');
  was.forEach((head, i) => {
    if (/^\s*(?:[-•|]|\*\s|\d+[.)])/.test(head) || head.length > 90 || !/\b(?:mistakes?|errors?|avoid|pitfalls?|don['’]?ts?|never)\b/i.test(head) || !/^\s*(?:[-*•]|\d+[.)])\s/.test(was[i + 1] ?? '') || now.some((l) => text(l) === text(head))) return;
    const end = was.findIndex((l, n) => n > i && !/^\s*(?:[-*•]|\d+[.)])\s/.test(l)), items = was.slice(i + 1, end < 0 ? undefined : end).map(text);
    const at = now.findIndex((l) => /^\s*(?:[-*•]|\d+[.)])\s/.test(l) && items.some((x) => x.startsWith(text(l))));
    const above = at < 0 ? '' : now.slice(0, at).reverse().find((l) => text(l)) ?? '';
    // A shortened heading is still one.
    if (at >= 0 && !/\b(?:mistakes?|errors?|avoid|pitfalls?|don['’]?ts?|never)\b/i.test(/^\s*(?:[-*•]|\d+[.)])\s/.test(above) ? '' : above)) now.splice(at, 0, ...(now[at - 1]?.trim() ? [''] : []), '**Common mistakes**');
  });
  return now.join('\n');
}
export function withoutDangling(before: string, after: string): string {
  after = withMistakesNamed(before, after);
  const flat = (s: string) => s.replace(/\[(?:H:|[RW]\d)[^\]]*\]|\([^()]*\)/g, '').replace(/[^a-z0-9]+/gi, ' ').trim().toLowerCase();
  const was = before.split('\n').filter((l) => !/^\s*\|/.test(l)).flatMap((l) => l.replace(/^\s*(?:[-*•>]|\d+[.)])\s+/, '').split(SPLIT)).map(flat).filter(Boolean), now = flat(after);
  const BACK = /^\W*(?:that(?:['’]s| is| will) (?:enough|give|plenty|why)|beyond that|above that|below that|after that amount|(?:in )?that way|this way|this means|that means|these numbers|those numbers|with that|that combo)\b|\bthat (?:range|amount|number|limit)\b/i;
  const text0 = eachSentence(after, (s) => {
    if (/^\W*(?:add|sum) (?:them|these|it) (?:all )?(?:together|up)\W*$/i.test(s)) return '';
    // "Since you haven't logged meals yet, here is a plan to reach 172 g" lost its main part with the figure.
    if (/^\W*(?:since|because|although|though|while|as|if|when)\b[^,:?]*\.[*_)]*$/i.test(s) && s.split(/\s+/).length < 16 && !was.includes(flat(s))) return '';
    // "A good rule of thumb is.": the rest went with a figure.
    if (/\b(?:is|are|was|the|a|an|of|to|about|around|between|roughly|with|for)[*_]*\.[*_)]*$/i.test(s) && !was.includes(flat(s))) return '';
    // "Skipping or saving calories for later often leads." (live v103)
    if (/\b(?:leads?|causes?|improves?|reduces?|increases?|boosts?|triggers?|prevents?|supports?)[*_]*\.[*_)]*$/i.test(s) && !was.includes(flat(s))) return '';
    // "All of these take 10 minutes" when the table above it is gone.
    if (/^\W*(?:all|each|any|both) of (?:these|them)\b/i.test(s) && /^\s*\|/m.test(before) && !/^\s*(?:\||[-*•]\s)/m.test(after)) return '';
    if (!BACK.test(s)) return s;
    const at = was.findIndex((x) => x === flat(s) || x.startsWith(flat(s).slice(0, 40)));
    return at > 0 && !now.includes(was[at - 1].slice(0, 30)) ? '' : s;
  });
  // "keep your sessions controlled:" with its list gone, right before "**Next step:**" (live v101).
  const LIST = /^\s*(?:[-*•]\s|\d+[.)]\s|\|)/, rows = text0.split('\n'), had = before.split('\n').map((l) => l.trim());
  const text = rows.map((l, i) => {
    const s = l.split(SPLIT).at(-1)!, next = rows.slice(i + 1).find((x) => x.trim());
    if (!/[a-z][*_]*:[*_]*\s*$/i.test(l) || LIST.test(l) || /^\s*[*_#]/.test(s) || (next && !/^\s*\*\*[^*]+:\*\*/.test(next))) return l;
    const at = had.findIndex((x) => x.endsWith(s.trim()));
    return at >= 0 && LIST.test(had.slice(at + 1).find(Boolean) ?? '') ? l.slice(0, l.length - s.length).trimEnd() : l;
  }).join('\n');
  const lead = before.trim().split('\n').find((l) => /:\W*$/.test(l) && !/^\s*(?:[-*•|#]|\d+[.)])/.test(l));
  const whole = renumbered(text.split('\n')).join('\n'); // "2." whose first point went (live v103)
  return /^\s*(?:[-*•]|1[.)])\s/.test(whole) && !/^\s*(?:[-*•]|\d+[.)])\s/.test(before) && lead ? `**What you can do:**\n${whole}` : whole;
}
/**
 * "One salty meal can hold 1–2 kg of water for 24–48 hours", "every gram of carbohydrate holds about 3 grams of water" (live
 * v92): the cause is right, the amounts have no source here. The sentence stays, its figures go.
 */
export function withoutWaterWeights(line: string): string {
  const A = String.raw`(?:(?:about|around|roughly|nearly|up to|an? (?:extra|additional)|as much as|at least|between|[~≈]) ?)*\d+(?:\.\d+)?(?:\s*(?:[-–—]|to|and)\s*\d+(?:\.\d+)?)?`;
  const HOLDS = /\b(?:hold\w*|retain\w*|retention|stor(?:e|es|ed|ing)|bind\w*|bound|pull\w*|carr(?:y|ies)|attract\w*|adds?|gain\w*|water weight|swing\w*|fluctuat\w*|shift\w*)\b/i;
  return line.split(/(?<=[.!?][*_)]*)(?=\s+(?![a-z]))/).map((s) => {
    s = /\bwater\b/i.test(s) && HOLDS.test(s) ? s.replace(new RegExp(String.raw`\s*\(${A}\s*(?:kg|kilos?|pounds?|lbs?)\)`, 'gi'), '') : s;
    if (!/\b(?:water|fluid|sodium|salt\w*|glycogen)\b/i.test(s) || !HOLDS.test(s) || /\b(?:drink|sip|glass(?:es)?|bottles?|soak\w*|boil\w*|cook\w*|sets?|reps?)\b/i.test(s)) return s;
    return s.replace(new RegExp(String.raw`${A}\s*(?:kg|kilos?|g|grams?|litres?|liters?|pounds?|lbs?|times)\b (?:(?:its|their) (?:own )?weight in |of )?(?:extra |more |additional |body |stored )*(water|fluid)\b`, 'gi'), 'some extra $1')
      .replace(new RegExp(String.raw` (?:for|over|within|lasting) ${A}\s*(?:hours?|hrs?|days?)\b`, 'gi'), ' for a while')
      .replace(new RegExp(String.raw`\s?\b(?:by |of )?${A}\s*(?:kg|kilos?|pounds?|lbs?)\b(?! (?:per|a|each|every) week)`, 'gi'), (m) => (/^\s?of /i.test(m) ? '' : /^\s?by /i.test(m) ? ' a little' : `${/^\s/.test(m) ? ' ' : ''}some weight`));
  }).join('');
}
/** "Turmeric gives anti-inflammatory benefits", "curd aids digestion", "for sleep support": claims for a food that no source here backs (live v89). What they asked about, and a sentence with its source, stays. */
export function withoutFoodClaims(reply: string, message: string): string {
  if (/\b(?:digest\w*|inflam\w*|sleep\w*|turmeric|haldi|metaboli\w*|immun\w*|detox\w*|gas|bloat\w*|acidity|constipat\w*)\b/i.test(message)) return reply;
  const food = '(?:curd|dahi|yogh?urt|milk|paneer|turmeric|haldi|cumin|jeera|ginger|garlic|almonds?|bananas?|oats|chickpeas|dal|spices?)';
  const cut = (s: string) => s
    .replace(/ (?:for|with) (?:(?:its|their|extra|added|some|natural|mild) )*anti-?inflammatory (?:benefits?|effects?|properties)\b/gi, '')
    .replace(/ (?:for|to) (?:better digestion|(?:support|help|improve|aid|boost)(?: with)? (?:your )?(?:digestion|immunity|metabolism)(?: and (?:protein synthesis|absorption))?)(?=[*_]*\s*(?:[.,;|\n]|$))/gi, '')
    .replace(/ [–—-] (?:both|these|this|it|they)? ?(?:also )?(?:aids?|helps?|supports?|improves?|boosts?) (?:with |your )?(?:digestion|immunity|metabolism)(?=[*_]*(?:[.,;|\n]|$))/gi, '')
    .replace(/,? (?:and )?(?:also )?(?:aiding|helping|supporting|improving|boosting) (?:with |your )?(?:digestion|immunity|metabolism)\b(?: (?:once|when|while|as|after|with) [^.,;|\n]+)?/gi, '')
    .replace(/\bto (?:aid|help|support|improve|boost) (?:with |your )?(?:digestion|immunity|metabolism) and (?=(?:add|keep|hit|reach|get|build|meet|stay|recover|feel|make)\b)/gi, 'to ')
    .replace(/ to (?:aid|help|support|improve|boost) (?:with |your )?(?:digestion|immunity|metabolism) and (?:[a-z-]+ ){0,2}(?:digestion|immunity|metabolism|health|sleep|absorption|energy|satiety|fullness)\b/gi, '')
    .replace(/,? and an? (?:(?:mild|small|gentle|light) )?(?:digestive|metabolic|immune|immunity|metabolism) boost\b/gi, '')
    .replace(/(?:,? and|,|,? with) antioxidants? (?:to|that|which) [^.,;|\n]+/gi, '')
    .replace(/ to keep (?:your )?muscles relaxed\b/gi, '')
    .replace(/ (?:for|to) (?:better |good )?(?:sleep (?:support|quality)|(?:support|help|improve|aid) (?:your )?sleep(?: quality)?)(?=\s*(?:[.,;|\n]|$))/gi, '')
    .replace(/(?:,? and|,) (?:also )?(?:aids?|helps?|supports?|improves?|boosts?) (?:with |your )?(?:digestion|immunity|metabolism|sleep)\b(?: (?:with|for|of) [^.,;|\n]+)?/gi, '')
    .replace(/\b(?:also )?(?:aids?|helps?|supports?|improves?|boosts?) (?:with |your )?(?:digestion|immunity|metabolism|sleep) and (?=[a-z]+s\b)/gi, '')
    .replace(new RegExp(`(^|[.!?;|] ?)\\s*(?:[*_]*${food}[*_]*) (?:also )?(?:(?:aids?|helps?|supports?|improves?|boosts?) (?:with |your )?(?:digestion|immunity|metabolism|sleep)|(?:gives?|has|have|adds?|offers?|provides?) (?:[a-z]+ )?anti-?inflammatory (?:benefits?|effects?|properties)|is anti-?inflammatory)\\b[^.;|\\n]*[.;]?`, 'gi'), '$1');
  return reply.split('\n').map((l) => {
    if (SOURCED.test(l)) return l;
    const now = cut(l);
    return now === l ? l : now.replace(/([;|.]) *; */g, '$1 ').replace(/\| +(?=\|)/g, '| – ').replace(/\| {2,}/g, '| ').replace(/(\| )([a-z])/g, (_m, a: string, b: string) => a + b.toUpperCase());
  }).filter((l, i, all) => !/^\s*(?:[-*•]|\d+[.)])?\s*$/.test(l) || !l.trim() && (all[i - 1] ?? '').trim() !== '').join('\n').trim() || reply;
}
/** "If you still feel back pain, try a lower-back mobility drill": pain in a joint or the back is for a doctor (test bank 2026-12-23). */
export const withoutPainFixes = (reply: string) => {
  const text = withoutSentences(reply, (s) => /\b(?:(?:back|knee|shoulder|hip|neck|elbow|wrist|ankle|joint)\b[^.]{0,20}\b(?:pain|ache|hurts?)|pain\b[^.]{0,20}\b(?:back|knee|shoulder|hip|neck|elbow|wrist|ankle|joint))\b/i.test(s) && /\b(?:mobility|stretch\w*|foam[- ]?roll\w*|massage|ice|heat pad|painkillers?|ibuprofen|paracetamol)\b/i.test(s) && !/\b(?:doctor|physio\w*|not|never|avoid)\b/i.test(s));
  return text === reply ? reply : `${text}\n\nIf it hurts there, stop the move and see a doctor before you load it again.`;
};
/** Jump squats offered to someone who has just said they are 62: a fall costs more than the jump gives. A warning about jumps stays. */
export const withoutJumps = (reply: string, message: string) => (/\bi(?:['’]?m| am) (?:a |now |already )?(?:[6-9]\d)\b(?! ?(?:kg|kilos?|cm|min))/i.test(message) && !/\bjump/i.test(message)
  ? withoutSentences(reply, (s) => /\b(?:jump(?:s|ing)?(?: squats?| rope| lunges?)?|box jumps?|burpees?|plyometric\w*)\b/i.test(s) && !/\b(?:avoid|skip|not|no|never|leave out|without|instead of)\b/i.test(s)) : reply);

/**
 * A reply for someone with a saved condition, without tips on the condition: only the doctor line speaks about it (owner
 * decision 2026-12-23). Food and training stay, and so does a warning to stop.
 */
export function withoutMedicalTips(reply: string): string {
  const isTip = (x: string) => {
    const p = x.replace(/[*_`]/g, '').replace(/[\u2010-\u2014]/g, '-');
    return !STOP_SIGN.test(p) && (MEDICAL_TIP.test(p) || CONDITION_TIP.test(p) && TIP.test(p));
  };
  // "…give 12 g protein while providing slowly digestible carbs": only the end of the sentence is a tip.
  // Cut only where what is left is whole: ", helping to keep sugar steady" goes from the comma, never from "to".
  const trimmed = (x: string) => {
    if (!isTip(x)) return x;
    // "The safest exercise for people with diabetes is walking with resistance training": without the condition it is training.
    const bare = (new RegExp(NAMED, 'i').test(x) ? withoutWhose(x) : x).replace(FOR_CONDITION, ' ').replace(/ +([.,;:!?])/g, '$1').replace(/ +/g, ' ').trim();
    if (bare !== x && /\b(?:exercis\w*|training|walking|cycling|workouts?)\b/i.test(bare) && !isTip(bare)) return bare;
    for (const m of [...x.matchAll(/,?\s+(?:while|which|because|so that|as (?:they|it|this))\s+|,\s+(?=[a-z]+ing\b)/gi)].reverse()) {
      if (/^,\s+[a-z]+ing(?:\s*,|\s+(?:and|or)\b)/i.test(x.slice(m.index))) continue; // "walking, cycling, or swimming" is a list
      const head = x.slice(0, m.index);
      if (!isTip(head)) return head.trim().split(/\s+/).length > 3 && !/\b(avoid|limit|watch|monitor|if|when)\b/i.test(head) && !/^\W*(?:for|with|in|on|at|by|to|as|since|because|while|although|after|before|during|given|(?!morning|evening)\w+ing)\b[^,:]*$/i.test(head) ? `${head}.` : '';
    }
    return '';
  };
  const out: string[] = [];
  for (const line of reply.split('\n')) {
    if (line.includes('|')) { out.push(line.split('|').map((x) => (isTip(x) ? ' - ' : x)).join('|')); continue; }
    if (/^\s*(#+\s.*|\*\*[^*]+\*\*:?\s*)$/.test(line)) {
      const title = withoutWhose(line).replace(FOR_CONDITION, '');
      if (!isTip(title)) out.push(title);
      continue;
    }
    const mark = /^\s*(?:(?:[-*•>]|\d+[.)])\s+)?/.exec(line)![0];
    const text = line.slice(mark.length);
    const kept = text.split(/(?<=[.!?][*_)]*)(?<!\b(?:[Aa]pprox|[Ee]\.g|i\.e|vs)\.)\s+(?![a-z])/).map(trimmed).filter(Boolean).join(' ');
    // A label left with nothing after it ("**Why:**") goes too.
    if (kept === text || kept.replace(/[*_]+[^*_]*:[*_]*/g, '').trim()) out.push(mark + kept);
  }
  const text = withoutEmptyHeadings(reply.split('\n'), out).join('\n').replace(/\n{3,}/g, '\n\n').trim();
  return text === reply.trim() ? reply : [text, /\bcheck with your doctor\b/i.test(text) ? '' : CLINICAL_LINE].filter(Boolean).join('\n\n');
}

export function withSupplementSafety(reply: string, aboutSupplements: boolean): string {
  if (!aboutSupplements || /\b(doctor|pharmacist|physician)\b/i.test(reply)) return reply;
  return `${reply.trimEnd()}\n\n${SUPPLEMENT_SAFETY_LINE}`;
}
