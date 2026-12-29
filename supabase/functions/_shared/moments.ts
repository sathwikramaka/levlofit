// What people say to a coach that is no question: "I feel like giving up", "people will stare at me", "I DID IT". Read on
// 2026-12-26 with a real AI: it answered nearly all of them with "log it in the app", told someone with a bad knee to squat,
// and added minutes to a running plan that builds by itself. So these are written by hand: first the person, then one small
// step, then a question. No figure without a source, no exercise by name (where an injury is, is not known here).
// Nothing from the first talk either ("why does this matter to you"): a reply is kept in the chat, and the chat goes to the AI.
import { commonAnswer } from './common-answers.ts';
import { bare, type Them } from './no-ai.ts';

// Pain, illness and crisis have their own answers, and those come first.
const NOT_HERE = /\b(?:pain\w*|hurt\w*|injur\w*|sick|ill|fever|dizz\w*|faint\w*|chest|breath\w*|vomit\w*|purg\w*|laxativ\w*|depress\w*|anxi\w*|panic|die|dying|dead|suicid\w*|kill|life|live|living|pregnan\w*|medicin\w*|doctor|surgery|dard|bimar|bukhar)\b/;
const HELP = 'If it is about more than training and things feel heavy, please talk to someone today. In India, Tele MANAS is free, day and night: call **14416**.';
const AGE_SOURCE = '*Source: World Health Organization, physical activity guidelines, 2020.*';

/** injuries: what they let the app remember, in their words. injuryNoted: the health check has one, and its text stays there. */
export function momentAnswer(message: string, p: Pick<Them, 'firstName' | 'session' | 'logged' | 'health' | 'pace'> & { days?: number | null; injuries?: string[]; injuryNoted?: boolean }): string | null {
  if (/^(?:do|did|can) you (?:still )?(?:remember|know|forget)(?: about)? my (?:injur(?:y|ies)|bad (?:knee|back|shoulder)|(?:knee|back|shoulder|ankle|wrist|elbow|hip|neck) (?:injury|problem|pain))$/.test(bare(message))) {
    const all = (p.injuries ?? []).map((x) => x.trim()).filter(Boolean);
    if (all.length) return `Yes. This is what you told me:\n\n${all.map((x) => `- ${x}`).join('\n')}\n\nHow is it now: better, the same, or worse? If it is worse, or it hurts when you rest, see a doctor or physiotherapist before you train it.`;
    return `${p.injuryNoted ? 'I know that you noted an injury in your health check, but not which one: that text stays there and is not sent to me.' : 'I have no injury saved from you.'} Tell me where it is and what makes it hurt, and I ask you whether I may remember it.`;
  }
  const t = bare(message), n = p.firstName ? `, ${p.firstName}` : '', raw = message.toLowerCase();
  if (message.length > 160 || NOT_HERE.test(t) || NOT_HERE.test(raw)) return null;
  const says = (re: RegExp) => re.test(t) || re.test(raw), ask = message.includes('?');
  const doctor = p.health ? '\n\nBecause of what you told me about your health, stay with what your doctor allows.' : '';
  // The exact words that open the app's own change card (askedPlanChange): other wordings are the AI's, and it made up a week instead.
  const fewer = p.days && p.days <= 2 ? '"change my plan to 1 day a week"' : '"change my plan to 2 days a week"', shorter = '"change my sessions to 20 minutes"';
  const small = p.session && p.logged === false
    ? '**Today:** do only the warm-up and the first move that feels fine. If you want to stop after that, stop. It counts.'
    : '**Today:** a 10 minute walk at an easy pace, nothing more. Your next session comes when it is planned.';

  // "Give up" with nothing after it: "should I give up ghee?" is a food question.
  if (says(/\b(?:giv(?:e|ing) up|quit(?:ting)?)(?: (?:on )?(?:this|it|all|everything|myself|training|working out|the gym|gym|the plan|fitness|now|already|today))*(?=$|[,.!?])/) || says(/^(?:.{0,40}[,.!] ?)?nothing (?:is |has |ever )*(?:work(?:s|ing|ed)|help(?:s|ing|ed))(?: for me)?(?=$|[,.!?])/)) {
    return `I hear you${n}. Before you decide anything, let us find what is not working. Most of the time it is one thing, and it is not you.

- **You see no result?** Tell me since when, and we look at your logs together.
- **It is too much to keep up with?** Write ${fewer}, and I show you the smaller plan before anything changes.
- **The food is the hard part?** Tell me which meal, and we change only that one.

Which one is it?

${HELP}`;
  }
  if (says(/\b(?:no|zero|lost (?:my|all(?: my)?)|losing (?:my )?|lack(?:ing)?(?: of)?|out of|need(?: some)?) ?motivation\b|\b(?:un|de)motivated\b|\bnot motivated\b|\b(?:don'?t|do not|dont) feel like (?:going|training|working out|exercis\w+|doing (?:it|anything)|gym|moving)\b|\bnot in the mood(?=$|[,.!?]| (?:today|for (?:it|the gym|gym|training)|to (?:train|work ?out|exercise|go)))|\bfeel(?:ing)? (?:so |very |too )?lazy\b|\b(?:mann?|man) (?:hi )?(?:nahi|nahin|nhi)\b|\bmood (?:nahi|nahin|nhi)\b/) && !says(/\b(?:cook\w*|eat\w*|food|diet|study\w*|office|khan[ae]|paneer|walk the dog)\b/)) {
    return `Days like this come to everyone who trains long enough${n}. It does not mean you are failing. So we make it small.

${small}

What is behind it: tired, busy, or bored of the plan? Each has a different answer, so tell me which.${doctor}`;
  }
  if (says(/\b(?:scared|afraid|nervous|shy|embarrass\w*|ashamed|intimidat\w*|judg(?:e|ed|ing)|star(?:e|es|ing)|laugh\w*)\b/) && says(/\bgym\b/)) {
    return `Many people feel this before their first weeks in a gym${n}. It gets easier with every visit, because the place stops being new.

- **Go at a quiet time.** Ask at the desk when that is.
- **Know your first moves before you go.** Open your session at home and look at how they are done.
- **Keep the first visit short.** Warm up, do two moves, go home. That is a full visit.

You do not need a gym at all, though. If you would rather start at home, open **More**, then **Your plan**, and set your equipment to home.

What worries you most: the people, the machines, or not knowing what to do?${doctor}`;
  }
  if (says(/\b(?:only|just|nothing but) (?:eat |have |drink )?(?:fruits?|juices?|salads?|soups?|water)\b/) && says(/\b(?:for|next|this|whole) (?:a |the |one |two |\d+ )?(?:whole )?(?:weeks?|days?|month)\b/) && says(/\b(?:want|will|going|should|can|plan|gonna|try)\b/) && !says(/\b(?:breakfast|lunch|dinner|snacks?|training days?|fast\w*|navratri|ekadashi|ramadan|vrat)\b/)) {
    return `Please do not do that${n}. It leaves you with very little protein, so you lose muscle and feel weak, and the weight comes back once you eat normally.

${says(/\b(?:photos?|pictures?|selfies?|pics?)\b/) ? 'One photo shows the light and the angle as much as it shows you. It is no reason to punish yourself.\n\n' : ''}**Instead:** keep your planned meals, and add the fruit you like to them. If you want to lose fat, your plan does it at a pace you can keep.${p.health ? '\n\nWith your health in mind, never start a diet like that without your doctor.' : ''}

If thoughts about how you look or what you eat take up much of your day, please talk to a doctor. That deserves more than a coach.`;
  }
  // Before it happens. Out of control or a named disorder is not this answer's: binge eating goes to health.ts.
  if (says(/\b(?:weekends?|saturdays?|sundays?)\b/) && says(/\b(?:over ?eat(?:ing)?|eat(?:ing)? too much|lose control|go off (?:the |my )?(?:plan|diet|track)|ruin (?:it|everything|my (?:diet|week|progress)))\b/) && !says(/\bbing\w*/)) {
    return `Weekends are different${n}: other people, other hours, more food around. That is normal, so plan for it instead of fighting it.

- **Choose the one meal you look forward to** and enjoy it, without counting it as a mistake.
- **Eat your normal breakfast and lunch that day.** Arriving very hungry is what makes it hard to stop.
- **Start that meal with the protein and vegetables,** then the rest.
- **The next meal is a normal one.** No skipping and no extra training to make up for it.

If eating often feels out of your control, that is worth talking to a doctor about; it is not a matter of willpower.${doctor}

Which meal is it usually, and who are you with?`;
  }

  if (says(/\b(?:ate|eaten|had|khaya|kha liya|binged?)\b/) && says(/\b(?:feel|feeling) (?:so |very |really |too )?(?:guilty|terrible|awful|ashamed|disgust\w*|horrible|bad(?: about (?:myself|it|that|this))?(?=$|[,.!?]))|\bguilt\b|\bhate myself\b/) && !says(/\b(?:stomach|tummy|gas|acidity|bloat\w*|digest\w*|allerg\w*)\b/)) {
    return `You ate something you enjoy${n}. That is no failure, and you owe nothing for it. What you do over the week counts, not one day.

**Next:** have your next planned meal as usual, with protein in it. No skipped meal, no extra cardio.

If food often leaves you feeling bad about yourself, please talk to a doctor or someone you trust. That deserves more than a coach.`;
  }
  if (says(/\b(?:my (?:body ?)?weight|body ?weight|the scale|wazan|vajan)\b/) && says(/\b(?:not|isn'?t|stopped|stuck|same|nahi|no)\b.{0,20}\b(?:mov\w*|chang\w*|drop\w*|go\w*|budg\w*|los\w*|weeks?|months?)\b|\b(?:stuck|same)\b/) && says(/\b(?:[2-9]|two|three|four|few|many) ?(?:weeks?|months?)\b|\bwrong with me\b|\bmonth\b/) && !says(/\b(?:bench|squats?|deadlifts?|press|lift\w*|using|dumb-?bells?|curls?|rows?|increase|sets?|reps?|exercises?)\b/)) {
    const way = p.pace?.direction;
    if (way !== 'gain' && way !== 'loss') return null; // a plan that holds their weight: standing still is right
    return `Nothing is wrong with you${n}. When weight stands still for weeks, you eat about as much as you use. That can be changed, and we do it in this order:

1. **Be sure it really stands still.** Weigh yourself on three or four mornings a week and compare weekly averages.
2. **Write down three normal days of food,** one of them on the weekend. Count oil, tea with sugar and snacks too. That is where the difference mostly hides.
3. **Then change one thing.** ${way === 'gain' ? 'Usually one more snack a day.' : 'Usually one portion, never a whole meal.'}

Have you weighed yourself in the morning, or at different times?${p.health ? '\n\nWith your health in mind, talk to your doctor before you eat less.' : ''}`;
  }
  if (says(/\b(?:in|within) (?:just |only )?(?:(?:a|one|1|the next) months?|(?:30|thirty) days|(?:4|four) weeks)\b/) && says(/\b(?:(?:good|fit|nice|perfect|new|great|best) body|abs|six ?pack|physique|transform\w*|in shape|(?:get|be|become) (?:fit|muscular))\b/) && says(/\b(?:can|possible|could|will)\b/) && !says(/\b(?:lose|loss|kgs?|kilos?|days? a week|stuck|missed|how|app)\b/)) {
    return `In a month you can feel fitter, get stronger and stand better${n}. A new body takes longer: in one study of older beginners, muscle growth was first measurable after 9 weeks.

What makes the most of the month:

1. **Do every session your plan has,** and no extra ones.
2. **Put protein in every meal.**
3. **Sleep enough,** above all in the last week.

Do not crash diet for the date. You would look tired in the photos, not fit.

What would you like to feel different by then?${doctor}

*Source: Lixandrão, Journal of Strength and Conditioning Research, 2016.*`;
  }
  if (says(/\bnight[- ]?(?:shifts?|duty|duties|job)\b|\bwork (?:at |all |through the )?nights?\b/) && says(/\b(?:when|what|how|eat|train|gym|work ?out|sleep|meals?|diet)\b/)) {
    return `Go by when you wake up, not by the clock${n}. That is your morning.

- **After you wake:** your first full meal, with protein.
- **Before the shift:** train, then eat your second meal.
- **During the shift:** something light with protein, and water.
- **After the shift:** a small meal if you are hungry, then sleep. Do not train after a night without sleep.

This is a coach's advice, not a proven timetable. If you slept badly, take the lighter session or skip it.

When does your shift start, and when do you usually wake up?${p.health ? '\n\nIf you take medicine at fixed times, ask your doctor how to fit your meals to it.' : ''}`;
  }
  if (says(/\bhung ?over\b|\bhangover\b/) || says(/\b(?:drank|drunk|drinking|drinks|alcohol|beers?|party)\b/) && says(/\b(?:last night|yesterday|kal)\b/) && says(/\b(?:gym|train|work ?out|session|lift)\b/)) {
    return `Not today${n}. After a night like that you train badly and get hurt more easily.

**Today:** water, a normal meal, and sleep early. A slow walk is fine if you feel up to it.

**Then:** your next session as planned, once you feel normal again. Do not add today's sets to it. One missed day changes nothing.

If you cannot keep water down, or someone seems confused or hard to wake, get medical help at once.`;
  }
  if (!ask && says(/\b(?:ran|run|jogged|running)\b/) && says(/\bfirst time\b|\bwithout (?:stopping|a break)\b|\bnon-?stop\b|\bpersonal best\b/) && says(/\bdid it\b|\bfirst time\b|\bfinally\b|\btoday\b|\byesterday\b|\bi ran\b|!/) && !says(/\b(?:want|goal|can'?t|cannot|never|how|plan to|will)\b/)) {
    const far = /\b(\d+(?:\.\d+)?) ?(minutes?|mins?|km|kilomet\w+|k)\b/.exec(raw), what = far ? `${far[1]} ${/^m/.test(far[2]) ? 'minutes' : 'km'}${/without|non-?stop/.test(raw) ? ' without stopping' : ''}` : 'That';
    return `${what}. That is yours now${n}. Well done!

Enjoy it today and keep the next run easy. One good run is no reason to add a lot at once.

How did the last few minutes feel?`;
  }
  if (!says(/\b(?:better|or|if|should|instead|how)\b/) && says(/\b(?:hate|don'?t like|do not like|dislike|bored? (?:of|with|by)|boring)\b/) && says(/\b(?:running|to run|jogging|cardio)\b|\bruns?\b/) && t.length < 90) {
    return `Fair enough${n}. You do not have to love it, and you do not have to do much of it.

- **Make it shorter:** run and walk in turns. The time passes faster that way.
- **Make it less empty:** a friend, music or a new route.
- **Slow down.** Most people who hate running run too fast.

If it is still no fun after that, choose another goal. A plan you like is one you keep.

What bothers you most: the effort, or that nothing happens?${doctor}`;
  }
  if (says(/\btoo old\b|\b(?:at|for) my age\b|\btoo late (?:to start|for me)\b/) && says(/\b(?:point|use|worth|old|late|start\w*|begin|possible)\b/) && !says(/\b(?:creatine|protein|calories|kcal|supplements?|food|eat\w*|how (?:much|many|often)|which|dinner|\d ?(?:am|pm))\b/)) {
    return `You are not too old for this${n}. The World Health Organization advises adults of every age to train their muscles, and older adults to train their balance too, because it helps to prevent falls.

The point is simple things: carrying your own bags, taking the stairs, getting up from the floor without help.

What would you like to do more easily? Tell me, and we train for that.${doctor}

${AGE_SOURCE}`;
  }
  if (says(/\b(?:make|makes|making|made) fun of me\b|\b(?:friends?|people|they|everyone|someone|brother|sister|cousins?|family|colleagues?|guys|he|she)\b.{0,25}\b(?:laugh\w* at me|teas(?:e|es|ed|ing) me|bod(?:y|ies)[- ]?sham\w*|call(?:s|ed|ing)? me (?:fat|weak|skinny|thin|mota|moti|patla|patli))\b/)) {
    return `That is unkind${n}, and it says nothing about what you can become. Everyone strong began with light weights.

You do not have to prove anything to them. Pick one exercise you want to be good at, remember what you can do today, and look at it again in two months. Beating your own last number is the only contest here.

Which exercise would you choose?${doctor}`;
  }
  if (says(/\b(?:find|have|get|no|any) (?:any |enough |the |much )?time\b|\btoo busy\b/) && says(/\b(?:kids?|child(?:ren)?|baby|job|office|family|work|busy|ever|how)\b/) && !says(/\b(?:exams?|today|travel\w*|minutes?|mins?|cook\w*|breakfast|lunch|dinner|meals?|best time|weeks?)\b/)) {
    return `Honestly${n}? You will not find the time. You make a small place for it, and some weeks even that will not work. That is fine.

- **Two short sessions a week are a real start.** For health, the World Health Organization advises adults to train their muscles on at least 2 days a week.
- **Tie them to something that happens anyway,** like after the school run or before your evening shower.
- **Have a plan for bad weeks:** the warm-up and one move, at home.

Which two days are the calmest? To make it real, write ${fewer} or ${shorter}. I show you the new plan first, and you decide.${doctor}

${AGE_SOURCE}`;
  }
  if (says(/\blonely\b|\b(?:train|work ?out|exercise|go) (?:all )?alone\b|\bno ?(?:one|body) to (?:train|work ?out|go) with\b/) && says(/\b(?:train\w*|gym|work ?out|exercis\w*|alone)\b/) && !says(/\bsafe\b/)) {
    return `Training alone is harder for many people${n}, so you are not odd for feeling that.

- **Go at the same time each week.** You start to see the same faces, and a nod turns into a talk.
- **Ask one person to join you once,** not for good. A walk counts too.
- **Tell someone your training days,** so that somebody asks how it went.

And tell me how your sessions go. I am a program, so I do not replace a friend, but I do listen.

Is there one person you could ask this week?

If you feel alone outside training too, please talk to someone you trust. In India, Tele MANAS is free, day and night: call **14416**.`;
  }
  if (says(/\b(?:only|just|ok|okay|enough|if)\b/) && says(/\b(?:do|train|work ?out|exercise|have|got)\b[^.?!]{0,20}\b(?:5|10|15|five|ten|fifteen) ?-?(?:minutes?|mins?)\b/) && says(/\btoday\b/) && !says(/\b(?:rest|cook\w*|eat|meal|breakfast|lunch|dinner|walk\w*|run|cardio|warm)\b/)) {
    return `Yes${n}. Any amount of movement is better than none, says the World Health Organization, and a short session keeps your habit alive.

**Today:** ${p.session ? 'the warm-up, then the first move of your session with its planned sets. Stop when the time is up.' : 'your plan has a rest day, so an easy walk or some gentle stretching is plenty.'}

Leave the rest out, and do not add it to the next session. If most days look like this, write ${shorter}, and I show you the shorter plan.

What is taking the time today?${doctor}

${AGE_SOURCE}`;
  }
  if (says(/\b(?:ashamed|embarrassed)\b/) && says(/\b(?:months?|weeks?|days|open (?:this|the) app|did(?:n'?t| not) (?:follow|train|do)\w*|missed|stopped|skipp\w*)\b/) && !says(/\b(?:ate|eat|food|gym)\b/)) {
    return `You came back${n}, and that is the hard part. Nothing here counts the days you were away, and you owe nothing for them.

${small}

After a long break, start lighter than before. Your strength comes back faster than it came the first time.

What got in the way?${doctor}`;
  }
  if (!ask && says(/\b(?:first|finally|proud|did it|new record|personal best|pr)\b/) && says(/\b(?:push ?-?ups?|pull ?-?ups?|chin ?-?ups?|plank|session|workout|week|weeks|month)\b/) && says(/\bi (?:did|finally|have|held|made)\b|\bproud\b|\bdid it\b/) && !says(/\b(?:want|goal|can'?t|cannot|never|how|plan to|will|only|should|not proud)\b/)) {
    return `Well done${n}! That did not come by luck. You did that.

Enjoy it today. You do not have to do more because it went well.

What felt different from when you started?`;
  }
  if (says(/\b(?:stay|be|become|keep|being|staying) (?:more )?(?:consistent|regular|disciplined)\b|\bconsistency\b|\b(?:always|keep) (?:start\w* and )?stop(?:ping)?\b|\bstart and stop\b/) && !says(/\b(?:diet|food|eat\w*|protein|sleep|min(?:ute)?s?|km|breath\w*|walk)\b/)) {
    return `Make it smaller than you think you need${n}. Most people stop because the plan only fits a good week.

- **Decide when and where.** "After my morning tea, in my room" works better than "sometime today".
- **Have a small version for bad days:** the warm-up and one move. It counts.
- **Missed one? Do the next one as planned.** Never make up two at once.

The last time you stopped, what happened that week? That is what we plan for.${doctor}`;
  }
  if (says(/\b(?:be|get) (?:more |very |really )?(?:strict|tough|hard|harsh) (?:with|on|to) me\b|\b(?:someone|you) to (?:push|scold) me\b|\bpush me (?:hard|harder|more)?(?=$|[,.!?])/) && !says(/\bnot?\b|n't\b/)) {
    return `Deal${n}. I will be straight with you: no excuses accepted that you would not accept from a friend, and no shouting either, because that stops working after a week.

**What I expect:** the sessions in your plan, done or honestly skipped. Pain, illness and bad sleep are reasons. "I will start on Monday" is not.

${p.session && p.logged === false ? 'You have a session today. When exactly do you start?' : 'When exactly do you start your next session? Give me a day and a time.'}${doctor}`;
  }
  // "I only sleep 5 hours. Does it matter for my muscles?": first their hours, then the checked answer on sleep.
  const slept = /\bi (?:only |just |usually |mostly )?(?:sleep|get|am sleeping) (?:only |just |about |around )?([3-6]|three|four|five|six) ?(?:hours|hrs|h)\b/.exec(t);
  if (slept && says(/\bsle/) && !says(/\bnaps?\b/)) {
    const known = commonAnswer('how much sleep do i need', { health: p.health, conditions: [], names: () => false });
    return known && `${slept[1][0].toUpperCase()}${slept[1].slice(1)} hours is less than most adults need${n}, and yes, that matters for your training. The advice:\n\n${known}\n\nWhat keeps you from sleeping longer: work, the phone, or lying awake?`;
  }
  const until = /\bin (?:about |around )?([2-9]|1[0-2]|two|three|four|five|six) months?\b/.exec(t);
  if (until && says(/\b(?:wedding|married|marriage|shaadi|function|birthday|reunion)\b/) && says(/\b(?:look (?:good|fit|slim\w*|great|nice|my best)|fit into|in shape|get fit|slimmer|good body)\b/)) {
    return `What a good reason to start${n}! ${until[1][0].toUpperCase()}${until[1].slice(1)} months is time you can use well, without a crash diet.

- **Now:** do the sessions your plan has, week after week. That does more than any single hard week.
- **Your food:** keep to your planned meals, with protein in each one.
- **The last two weeks:** nothing new, no skipped meals, enough sleep.

I cannot promise you a size. Standing taller and feeling stronger show in any clothes.

What would you like to feel different by then?${doctor}`;
  }
  if (says(/\bstressed\b|\b(?:so much|too much|lots? of|under) stress\b|\bmy head is full\b|\boverwhelmed\b/) && t.length < 90 && !ask && !says(/\b(?:eat\w*|food|fracture|muscles?|sets?|joints?)\b/)) {
    return `That sounds like a lot${n}. Training should take something off your shoulders today, not add to it.

${p.session && p.logged === false ? '**Today:** take your session easy. Stop every set well before it gets hard, and leave out what feels like too much. Or go for a 10 minute walk instead. Both are fine.' : '**Today:** a 10 minute walk without your phone, at an easy pace. That is all.'}

Is it one bad day, or has it been like this for weeks? If it has, write ${fewer}, and I show you a smaller plan.

${HELP}`;
  }
  // The checked answer on how long it takes, for "been training a month and I see no change in the mirror".
  if (says(/\b(?:no|not|don'?t|zero)\b.{0,25}\b(?:change|changes|difference|results?|progress)\b/) && says(/\b(?:mirror|body|see|seeing|look)\b/) && says(/\b(?:train\w*|gym|work(?:ing|ed)? ?out|weeks?|months?)\b/) && !says(/\b(?:weight|scale|bench|squat|deadlift|plan)\b/)) {
    const known = commonAnswer('how long until i see results', { health: p.health, conditions: [], names: () => false });
    return known && `I understand${n}, that is the hardest part of the first months. It does not mean nothing is happening.\n\n${known}`;
  }
  return null;
}
