// Coaching cards: what the coach decides on everyday topics the exact answers (common-answers.ts, real-life.ts) do not cover.
// Each one is written from the Handbook passages named in `src`; cards.test.ts checks that every figure stands in one of them.
// `ask`: how people say it, split by "|"; cards.ts matches a question to the nearest one.
import type { Area } from './swap.ts';

export type Card = {
  id: string; ask: string; say: string; src: string[];
  /** Studies behind it, as the Handbook names them. Without it the answer is our own coaching guidance. */ from?: string;
  /** Hard work, a race or less food: not while the plan stays light, on a hold or with a saved condition. */ hard?: true;
  /** Joints it loads: with one of these noted, the card is not given. */ loads?: Area[];
  /** With one of these conditions it is a question for their doctor. */ not?: string[];
  /** The question the app already answers (cards-saved.ts): its own checked answer is given, for this person. */ via?: string;
};

const ISSN = 'International Society of Sports Nutrition';
const ALL: Area[] = ['knee', 'ankle', 'wrist', 'shoulder', 'lowerBack'];

export const CARDS: Card[] = [
  // ---- starting and the gym ----
  { id: 'first-gym-day', ask: 'first day at the gym what should i do|joined a gym today how do i start|new to gym where to begin|gym ka pehla din kya karu|i am a complete beginner how to start gym|never been to a gym before what to do first',
    say: `**Do one short, light session and leave with energy to spare.** The first weeks are for learning the moves and keeping your days.

- **Open today's session** in the app before you go in, so you always know the next move.
- **Start light:** machines and dumbbells first. Stop each set while the reps still look the same.
- **Go at a quiet hour** if you can; the staff know when that is.
- **Fix two days a week** you can surely keep. Add a third in week 3 if the first two felt easy.

Which two days can you keep even in a bad week?`, src: ['gym-first-weeks:b04', 'start-here:b11', 'technique:b06'] },
  { id: 'gym-nerves', ask: 'i feel shy in the gym everyone is looking at me|gym anxiety|scared to go to the gym|embarrassed to lift light weights in front of others|people judge me at the gym|i feel i do not belong in the gym|gym me sharam aati hai',
    say: `**You belong there from day one.** The nerves are normal, and the place becomes familiar one visit at a time.

- **Go at a quiet hour:** ask the staff when that is.
- **Arrive with a plan.** Open today's session, so you never stand there wondering what is next.
- **Start with what you know,** machines and dumbbells first.
- **Keep going back.** Comfort comes from repetition, not from waiting until you feel ready.

When is your gym quietest?`, src: ['gym-first-weeks:b03', 'gym-first-weeks:b04'] },
  { id: 'learn-lift', ask: 'how do i learn a new exercise on my own|can i learn lifts without a trainer|do i need a personal trainer|how to know if my form is correct|how to check my form alone|is a trainer necessary',
    say: `**You can learn most lifts without a trainer.** Learn them light, film yourself, and fix one thing at a time.

1. **Watch** the move in the app's exercise library, from the front and the side.
2. **Practise light:** an empty bar, light dumbbells or your own body weight.
3. **Film one set from the side.** What you feel and what you do are often different.
4. **Compare and fix one thing.** Add weight only when every rep has the same speed and shape.

**Get a coach for one session** if a lift hurts, or stays wrong after a few weeks. Which lift are you learning now?`, src: ['gym-first-weeks:b08', 'gym-first-weeks:b09', 'technique:b08'] },
  { id: 'bad-session', ask: 'today my workout was terrible i was so weak|had a bad session everything felt heavy|weights felt heavier than last week|i lost strength today why|worst workout ever what went wrong|could not lift my usual weight today',
    say: `**One weak session means little.** Poor sleep, an empty or heavy stomach, stress or simply a bad day are enough, and it happens to strong lifters too.

- **Log it honestly** and go home. Do not repeat the session tomorrow to make up for it.
- **Next time:** same weights as planned. Only then judge.
- **Look for a cause** when sessions stay poor for two weeks or more: first sleep, then food, then stress.
- **If several lifts fall together for more than a week,** do one set fewer on each move for a week.

How did you sleep and eat the day before?`, src: ['gym-first-weeks:b16', 'recovery:b25', 'recovery:b26', 'deload-week:b18'] },
  { id: 'comeback', ask: 'coming back to gym after a long break how much weight|restart gym after 2 months|i stopped training for months how to start again|gym after a gap of one year|back after a break should i lift the same weights|bahut time baad gym start kar raha hu',
    say: `**Start lighter than you left, and it comes back faster than you built it.** The weight depends on how long you were away:

- **Up to 2 weeks:** carry on where you left off.
- **2 to 4 weeks:** about 10% less weight.
- **4 weeks to 6 months:** about 30% less.
- **More than 6 months:** about half.

After more than 2 weeks away, also take two easier weeks: one set less for each move, no sets to failure and few jumps. If you run, run half as much in the first week and about a third less in the second. Then do all your sets again, and add weight when every set reaches the top of its reps. The session screen fills in the lighter weights for you.

Two easier weeks are what two strength-coach associations advise, in rules written for college athletes. The exact weights are my own careful steps; no study gives them.

How long were you away?`, src: ['breaks-and-illness:b07', 'breaks-and-illness:b08', 'breaks-and-illness:b21'] },
  { id: 'after-fever', ask: 'i had fever last week when can i go back to gym|gym after viral fever|recovered from flu can i train|after being ill how to restart training|fever gone yesterday can i work out today', hard: true,
    say: `**Wait until the fever has been gone for at least a day and normal life feels normal.** Then come back in steps, not at full weight.

1. **A walk first.** See how you feel that evening and the next morning.
2. **One light session:** half the sets, easy weights.
3. **Then your plan again.** After more than 2 weeks off, start with about 10% less weight.

**See a doctor before you train** if you had dengue or typhoid, were in hospital, or were in bed for more than a week. The same if you feel chest pain, a racing heart or unusual breathlessness.

How many days has the fever been gone?`, src: ['breaks-and-illness:b14', 'breaks-and-illness:b15', 'breaks-and-illness:b07', 'breaks-and-illness:b12'] },
  { id: 'missed-week', ask: 'i missed the whole week of training|missed my workouts this week should i do double|did not train for a week am i back to zero|skipped gym all week how to make up|one week no gym will i lose muscle',
    say: `**Carry on where you left off; nothing is lost.** After up to 2 weeks away you need no lighter start.

- **Do your next planned session** with your usual weights.
- **Do not double up** or squeeze missed sessions in. That only adds soreness.
- **Decide what a small week looks like for you:** one or two short sessions are far better than none.

What got in the way last week? If it comes back, we plan around it.`, src: ['breaks-and-illness:b07', 'breaks-and-illness:b08', 'breaks-and-illness:b19', 'goal-setting:b18'] },
  // ---- the plan ----
  { id: 'which-split', ask: 'full body or push pull legs which is better|bro split vs full body|what is the best workout split|should i do upper lower split|is training one muscle a day good|ppl or full body for beginner|chest monday back tuesday is it ok',
    say: `**Pick the split that fits the days you can really train.** With the same number of hard sets, full body and splits built the same strength and muscle in 14 studies.

- **2 or 3 days:** full body each time.
- **4 days:** upper and lower, or full body.
- **5 or 6 days:** push, pull, legs, or upper and lower plus one full-body day.
- **One muscle a day** is not wrong, but the last sets of a 20-set chest day add little.

For strength, train each main lift about twice a week. Your plan already sets the split from your days. How many days are sure in a normal week?`, src: ['training-splits:b03', 'training-splits:b15', 'training-splits:b10', 'training-splits:b17'], from: 'a meta-analysis of 14 studies on training splits' },
  { id: 'how-many-days', ask: 'how many days a week should i train|is 3 days a week enough|is 6 days gym too much|how often should i go to the gym|can i build muscle with 2 days a week|kitne din gym jana chahiye|does going 5 days give more muscle than 3',
    say: `**Two or three days are enough to grow and get stronger.** The number of days matters less than the hard sets you do in the week.

- **New to lifting:** full body on 2 or 3 days, for about 3 months.
- **Later:** 4 or more days help only if they let you do your sets better.
- **For each muscle:** about 4 hard sets a week already build it, and 10 or more give more growth.
- **More than 20** is rarely needed.

Choose the number you can keep in a bad week, and set your days in Your plan. How many is that for you?`, src: ['choosing-a-programme:b05', 'choosing-a-programme:b09', 'choosing-a-programme:b34', 'training-splits:b17'], from: 'American College of Sports Medicine, 2026' },
  { id: 'add-weight', ask: 'when should i increase the weight|how do i know i am ready for heavier dumbbells|how fast should i add weight|when to go up in weight|progressive overload how to do it|weight kab badhana chahiye|same weight every week should i lift heavier', hard: true,
    say: `**Add weight when every set reaches the top of its reps with clean form.** Not before, and not by the calendar.

1. **Keep the weight** and add reps until all sets are at the top of the range.
2. **Then take the smallest step** you have. Your reps drop back to the bottom, and that is right.
3. **Fill the range again,** and repeat.

**Fix first, before you add:** reps that change speed or shape, a shorter range, or pain in a joint. Your session shows the next weight once you log your sets. Which lift are you unsure about?`, src: ['progressive-overload:b16', 'progressive-overload:b20', 'progressive-overload:b23', 'technique:b08'], from: 'two 8-week trials of adding weight or reps, and Levlofit\'s own coaching guidance' },
  { id: 'big-jumps', ask: 'my gym has no small plates the jump is too big|next dumbbell is too heavy|dumbbells go up in 5 kg steps|cannot move from 10 kg to 12 kg|weight jump too big what to do|only have one pair of dumbbells how to progress|my dumbbells are too light now', hard: true,
    say: `**Go past the top of your reps first, then make the jump.** A 5 kg step is small on a squat and huge on a lateral raise.

- **Add reps** until you are comfortably past the top of your range, then take the heavier weight.
- **Or move one set at a time:** first set heavier, the others as before, over several sessions.
- **No heavier weight at all?** More reps count as progress too. Slow down on the way, use the full range, and end sets with 1 to 3 reps left.

Which move is stuck, and what weights do you have?`, src: ['progressive-overload:b23', 'progressive-overload:b24', 'progressive-overload:b21', 'choosing-a-programme:b27', 'choosing-a-programme:b31'] },
  { id: 'exercise-order', ask: 'does the order of exercises matter|which exercise should i do first|should i start with big lifts or small|abs at the start or end of workout|isolation before compound',
    say: `**Do first what you most want to get stronger at.** Strength grew more for exercises done early in a session; for muscle size the order made no difference.

- **First:** your heaviest, most technical lift, while you are fresh.
- **Then:** the second lift and the smaller moves.
- **Jumps, sprints and fast lifts** come before all of it.
- **Long or hard cardio:** after the weights, or on another day.

Your session is already in this order. If a machine is taken, do the next move and come back.`, src: ['push-sessions:b05', 'push-sessions:b08', 'power-and-speed:b07', 'heart-rate-calories:b16'], from: 'American College of Sports Medicine, 2026' },
  { id: 'change-exercises', ask: 'how often should i change my exercises|same exercises every week is it bad|bored doing the same workout should i change the routine|when to change workout plan|is it time to switch my program|do i need variety in training',
    say: `**Keep an exercise as long as it still improves.** Your muscles do not need surprise, and a new move resets the numbers you measure by.

**Good reasons to change one:**
- it hurts a joint
- you do not have the equipment
- no new best in about six sessions, although sleep and food are fine
- you really dislike it and would skip it

Stay on the whole plan for at least 3 months before you judge it. Swap one move at a time: tell me which, and I look for one that trains the same muscles.`, src: ['push-variation:b08', 'push-variation:b07', 'choosing-a-programme:b25', 'choosing-a-programme:b35', 'push-variation:b10'], from: 'American College of Sports Medicine, 2026' },
  { id: 'programme-check', ask: 'my friend gave me a workout plan is it good|is this youtube program good|how to know if a workout program is good|trainer gave me a plan should i follow it|found a workout plan online should i do it|is this routine ok',
    say: `**Check five things; if most are a yes, it is a good plan.** The name does not matter.

- Does it train every big muscle group each week?
- Does it say when to add weight, reps or sets?
- Are there about 10 hard sets a week for a muscle, not more than 20?
- Does it fit the days and time you really have?
- Is there some cardio, and rest?

A long list of random exercises with no rule for progress: leave it. And do not mix two plans. Send me the moves and sets, and I compare them with yours.`, src: ['choosing-a-programme:b34', 'choosing-a-programme:b35'] },
  { id: 'lagging-muscle', ask: 'my chest is not growing|how to bring up a weak muscle|calves not growing at all|my arms are lagging behind|one muscle is behind the others|biceps are small compared to the rest|back is weak compared to chest', hard: true,
    say: `**Give that muscle a few more hard sets a week, and take them from a muscle you are happy with.** That is the one lever with good evidence behind it.

- **Trade, do not only add.** Extra sets cost recovery.
- **Do it first** in the session, so it gets your best effort.
- **End the sets hard:** 1 to 3 good reps left, through the full range.
- **Judge it by your log,** not the mirror. A few weeks show in your numbers, not yet in a photo.

Shape and limb length do not change with training. Which muscle is it, and how many sets a week does it get now?`, src: ['lagging-muscles:b06', 'lagging-muscles:b07', 'lagging-muscles:b09', 'lagging-muscles:b15', 'lagging-muscles:b04', 'choosing-a-programme:b30'], from: 'research on weekly sets and muscle growth' },
  { id: 'grip', ask: 'my grip fails before my back in deadlift|how to improve grip strength|hands slip on the bar|grip gives up on rows|should i use lifting straps|forearms tired before back', hard: true, loads: ['wrist'],
    say: `**Your grip should not decide how heavy you train your back.** Fix it in this order:

1. **Chalk.** Dry hands hold far better; liquid chalk is allowed in more gyms.
2. **Hold the bar low,** in the fingers near the palm crease.
3. **Hook or mixed grip** for your heavy deadlift sets.
4. **Straps** for the heaviest pulling sets only, so your grip still trains on the rest.

To make it stronger, hang from a bar and carry heavy dumbbells at the end of a session. Which lift does it stop you on?`, src: ['gym-first-weeks:b24', 'gym-first-weeks:b25', 'conditioning:b17', 'baseline-tests:b08'] },
  { id: 'overtraining', ask: 'am i overtraining|signs of overtraining|i feel tired all the time from training too much|training too much how to know|body feels exhausted since weeks of gym|need a rest week',
    say: `**Look for a pattern, not one bad day.** These together, for more than a week, mean you do more than you recover from:

- several different lifts are falling
- normal warm-up weights feel heavy
- joints ache longer, week after week
- you sleep badly although you are tired

**Then:** one set fewer on each move for a week, stop each set well short of hard, keep the same exercises, and eat normally. That is a lighter week, not a stop.

If tiredness stays for weeks after real rest, or you lose weight without trying, see a doctor. Which of the four do you notice?`, src: ['deload-week:b12', 'deload-week:b18', 'deload-week:b26', 'recovery:b30'], from: 'an expert panel of strength coaches; these signs are practice, not proof' },
  { id: 'rest-days', ask: 'how many rest days do i need|is it ok to train every day|can i go to gym 7 days a week|do i need rest days|rest day zaroori hai kya',
    say: `**Leave about a day between hard sessions for the same muscle, and take at least one easy day a week.** No study gives one right number of rest days.

- **On a rest day:** walk, do chores, stretch if you like it. You need not lie still.
- **Keep it easier than a training day.** A "light" day that turns hard is a training day.
- **Eat your normal protein** on rest days too.
- **Want to move every day?** Fine: lift on your plan's days and walk on the others.

How many days do you train now?`, src: ['push-sessions:b23', 'recovery:b20', 'recovery-myths:b07', 'body-weight:b03'], from: 'American College of Sports Medicine' },
  { id: 'same-muscle-daily', ask: 'can i train biceps every day|abs every day is it good|can i do chest daily|train the same muscle every day for faster growth|how often should i train abs|can i do push ups daily to grow chest', hard: true,
    say: `**Every day is not better: the hard sets of the whole week count.** Split over two or three days they build the same, and you can do them better.

- **Plan** two or three days a week for that muscle, with a day in between.
- **About 10 hard sets a week** is a good goal. Fewer still build muscle.
- **A set counts** when only a few good reps are left at the end.
- **Abs** follow the same rule, and training them does not take the fat off them.

Which muscle do you want to bring up?`, src: ['choosing-a-programme:b09', 'push-sessions:b20', 'push-sessions:b23', 'muscle-toolkit:b06', 'v-taper:b10', 'body-worries:b03'], from: 'American College of Sports Medicine, 2026' },
  { id: 'train-sore', ask: 'can i train when i am sore|legs are sore should i still do squats|muscles paining from yesterday workout go to gym or rest|still sore from two days ago train again|sore body gym jau ya nahi', hard: true,
    say: `**Yes, if you move normally.** Soreness means the work was new; it does not say the muscle is damaged or the session was good.

- **A little sore:** warm up well and train as planned. It usually eases as you move.
- **It changes how you move:** less weight, full range.
- **So sore that stairs are hard:** train another part of the body, or walk.

It peaks after one to three days and is gone within a week. **Stop and get help fast** if the urine turns dark like cola or tea, or an arm or leg swells. Where are you sore?`, src: ['muscle-soreness:b04', 'muscle-soreness:b17', 'muscle-soreness:b21', 'gym-first-weeks:b22'], from: 'research on muscle soreness' },
  { id: 'cool-down', ask: 'do i need to cool down after workout|what to do after the last set|is it bad to stop suddenly after training|cool down stretches necessary',
    say: `**You need no long routine: walk easily for a few minutes until your breath is calm.** Nothing shows that a cool-down makes you recover faster.

- **After hard cardio** walk about 3 minutes and do not stop dead.
- **Stretching:** only if you enjoy it. It does little for soreness.
- **What really helps:** your next meal with protein, water, and enough sleep.

Do you feel dizzy when you stop? Tell me, because then we look at that first.`, src: ['conditioning:b22', 'muscle-soreness:b10', 'recovery-tools:b15', 'muscle-soreness:b23'] },
  { id: 'range', ask: 'half reps or full reps|partial reps vs full range of motion|do i need to go all the way down|is full range of motion important|quarter squats are ok', loads: ['knee', 'lowerBack', 'shoulder'],
    say: `**Full range is your default.** Strength grew better with it, and a set with more weight but half the movement is not progress.

- **Lower the weight** until you can use the whole range you control, without pain.
- **If you use partial reps, use the stretched half:** in 8 studies, work at long muscle lengths grew more than work at short ones.
- **A quarter squat** cuts out that stretched part.
- **Decide before the set.** Half reps because the weight is too heavy are still a mistake.

Which lift do you mean?`, src: ['leg-sessions:b13', 'leg-sessions:b15', 'leg-sessions:b17'], from: 'American College of Sports Medicine, 2026, and a review of 8 studies on muscle length' },
  { id: 'drop-sets', ask: 'are drop sets good for muscle|should i do drop sets|what about rest pause and drop sets|do advanced techniques build more muscle|giant sets for growth', hard: true,
    say: `**Drop sets save time, but they do not build more muscle.** In six small studies they grew the same as normal sets, some in a half to a third of the time.

- **Use them** when you are short of time, on the last set of a machine or a small muscle.
- **Not** on squats, deadlifts or heavy free weights.
- **New to lifting:** leave them out. Clean normal sets give you all you need.

Is time your problem? Then tell me how many minutes you have.`, src: ['muscle-toolkit:b09', 'muscle-toolkit:b10'], from: 'a meta-analysis of six studies on drop sets' },
  { id: 'test-max', ask: 'how do i find my one rep max|should i test my max|when to test 1rm|how to try a new personal record|how to prepare for a max lift|trying a pr next month', hard: true, loads: ALL,
    say: `**Work out your best from a heavy set of 3 to 5 reps; you do not need a true single.** New to lifting? Then wait some months.

**For a real test day:**
1. **Three to four weeks before:** a third to half fewer sets, weights stay heavy.
2. **The last days:** clearly less, then rest before the test.

**On the day:** warm up in small steps, use safety bars or a person who can help, and stop before your form breaks. Never test alone. Which lift is it?`, src: ['fitness-benchmarks:b06', 'fitness-benchmarks:b04', 'periodization:b13', 'choosing-a-programme:b12'] },
  { id: 'am-i-strong', ask: 'is my bench press good for my weight|how strong should i be|what is a good squat for my body weight|am i strong for my age|strength standards|how many pull ups is good|how many push ups should a man do', hard: true,
    say: `**Compare yourself with your own last test.** I know no study that says how strong an everyday gym-goer should be.

The best figures come from powerlifting contests. Only 1 in 10 lifters aged 18 to 35 lifted this much, once (men / women):

| | Times body weight |
|---|---|
| Squat | 2.83 / 2.26 |
| Bench press | 1.95 / 1.35 |
| Deadlift | 3.25 / 2.66 |

These people train for exactly that, so it is a ceiling, not a target. Better than your last test is strong progress. What are your numbers now?`, src: ['fitness-benchmarks:b08', 'fitness-benchmarks:b09'], from: '809,986 results from powerlifting contests' },
  { id: 'track-what', ask: 'how do i know if my training is working|how to track progress properly|what should i track|signs that my workout plan is working|not seeing results how to measure|how to measure progress in gym',
    say: `**Your training log tells you first: more reps or weight than a month ago means it works.** Four things are plenty:

- **Your log:** reps at the same weight. It has the least error.
- **Weight:** the average of seven mornings, compared week to week.
- **Waist:** every four weeks, same spot, before eating. A change of 1 to 2 cm is still no change.
- **Photos:** monthly, same light and place. Compare every three to six months.

Change something only when no lift has moved in three to four weeks, or your weight goes the wrong way for three weeks. Shall we look at your lifts now?`, src: ['why-track:b13', 'why-track:b14', 'building-a-week:b10', 'body-measurements:b06', 'progress-photos:b10', 'body-weight:b03'] },
  // ---- bodyweight and skills ----
  { id: 'first-pullup', ask: 'how do i get my first pull up|cannot do a single pull up|how to do pull ups when i cant do one|zero pull ups how to progress|pull up ek bhi nahi hota', hard: true, loads: ['shoulder', 'wrist'],
    say: `**Build it with rows and slow lowering, two or three days a week.** Go up one step only when the last one is under control.

1. **Inverted rows** under a sturdy bar or table that surely holds you.
2. **Negatives:** step up so your chin is over the bar, then come down as slowly as you can.
3. **Assisted pull-ups** with a band or a machine, with less and less help.
4. **One full pull-up** from a dead hang, without swinging.

Stop each set with 1 to 3 clean reps left. If you carry extra weight, losing some makes it easier. How long can you hang from a bar now?`, src: ['calisthenics-ladders:b10', 'calisthenics-ladders:b09', 'calisthenics-ladders:b07', 'home-training-guide:b12', 'baseline-tests:b08', 'choosing-a-programme:b30'] },
  { id: 'first-pushup', ask: 'i cannot do a single push up|how to do my first push up|push ups are too hard for me|how to progress to a full push up|knee push ups to normal push ups', loads: ['shoulder', 'wrist'],
    say: `**Start with your hands on something high, not on the floor.** A push-up on the knees puts about 53% of your weight on your hands, a normal one about 66%.

1. **Hands on a wall or table,** body straight, chest close to it. 2 or 3 sets. No fixed number: stop each set when 2 to 3 clean reps are left.
2. **Lower the support** when all sets feel easy: table, then chair, then a step.
3. **Then the floor.** One clean push-up is worth more than ten with sagging hips.

Do it two or three days a week and write down the height and the reps. What is the lowest height where five still look clean?`, src: ['calisthenics-ladders:b04', 'calisthenics-ladders:b10', 'calisthenics-ladders:b07', 'calisthenics-ladders:b09'], from: 'a small study of push-up loads, and Levlofit\'s own coaching guidance' },
  { id: 'skills', ask: 'how to learn muscle up|how to do a handstand|front lever progression|how to learn planche|when can i do a muscle up|pistol squat how to learn|calisthenics skills order', hard: true, loads: ALL,
    say: `**Own the base first; each skill waits for the strength under it.** No study shows how long it takes.

- **Muscle-up:** first 5 to 10 strict pull-ups that are easy to repeat, then dips on parallel bars, then the turn over the bar.
- **Handstand:** push-ups, then pike push-ups, then a hold against a wall.
- **Front lever:** strict pull-ups and hollow holds, then the tuck position.
- **Planche:** clean push-ups and dips, then the lean-forward push-up.
- **Pistol squat:** slow split squats, then with support.

Wrists, elbows and shoulders take a lot here, so build up slowly and stop if something hurts. Which one do you want, and how many strict pull-ups do you have?`, src: ['calisthenics-ladders:b17', 'calisthenics-ladders:b14', 'calisthenics-ladders:b16'] },
  { id: 'home-progress', ask: 'can i build muscle at home with little equipment or only bodyweight|can i build muscle at home without equipment|home workout enough to build muscle|only bodyweight training will i grow|how to make bodyweight exercises harder|no gym only home can i get a good body|ghar pe body ban sakti hai kya', hard: true,
    say: `**Yes, when the sets end close to your limit.** In 18 young men, push-ups to the limit built as much chest and arm muscle in 8 weeks as a light bench press.

- **Effort first:** 2 to 3 clean reps left as a beginner, later 1 to 2.
- **Too easy?** Do not only add reps. Change the position: hands lower, feet higher, one leg.
- **Pulling is the gap.** A doorway bar or a band fixes it. Rows under a sturdy table work if it surely holds you.
- **Write down** the version and the reps, so you see progress.

What do you have at home: a bar, a band, a heavy bag?`, src: ['home-training-guide:b04', 'home-training-guide:b12', 'home-training-guide:b08', 'calisthenics-ladders:b06', 'calisthenics-ladders:b10'], from: 'a trial of push-ups and bench press in 18 men' },
  // ---- running and cardio ----
  { id: 'race-plan', ask: 'how do i train for a race: 5k, 10k or marathon|how to train for 10k|how to train for a 5k|preparing for a half marathon|i want to run a marathon how to start|how many weeks to train for 10 km|half marathon training plan|running plan for first race', hard: true, loads: ['knee', 'ankle'],
    say: `**Give yourself the weeks, and keep most of the running easy.** The weeks count from a longest run of 5 km that grows by 10% a week; this is a sum, not a study:

| Goal | Weeks | What matters |
|---|---|---|
| First 5 km, from walking | 9 or more | 1 minute run, 2 minutes walk, on 3 days |
| 10 km | about 8 | easy runs, and a long run you build up slowly |
| Half marathon | about 16 | runners with more than 32 km a week, and a longest run over 21 km, finished faster |
| Marathon | about 17 or more | under 40 km a week, or a longest run under 25 km, went with slower times |

Add two easier weeks before a half marathon or marathon.

- **At most one hard run a week;** on the others you can talk.
- **Longest run:** at most about 10% longer than your longest of the past month.
- **Keep two strength sessions a week.** They made runners more economical.

When is the race, and how far did you run last week?`, src: ['endurance-training:b23', 'endurance-training:b17', 'endurance-training:b05', 'endurance-training:b19', 'running-guide:b17'], from: 'studies in runners, one of them with 997 people training for a half marathon or marathon, and the NHS Couch to 5K plan' },
  { id: 'taper', ask: 'my race is next week, how should i train|race is next week how should i train|last week before marathon what to do|how to taper before a race|should i run the day before the race|two weeks to my half marathon', hard: true,
    say: `**Run less, but keep a little of your faster running.** The best taper in studies lasted about two weeks, with 41 to 60% less distance and the same pace.

- **Two weeks out:** cut your distance, keep the number of runs.
- **Last days:** short and easy, with a few quick minutes, so you arrive fresh.
- **Leg training:** light, or none, in the last days.
- **Nothing new** on race day: food, drinks and shoes you know.

When is your race, and how far is it?`, src: ['endurance-training:b25', 'endurance-training:b26', 'nutrient-timing:b25'], from: 'a meta-analysis of tapering in competitive athletes' },
  { id: 'intervals', ask: 'what is a good interval workout|how to increase vo2 max|hiit or steady cardio which is better|how often should i do hiit|interval training for stamina|how to improve stamina fast', hard: true, loads: ['knee', 'ankle'],
    say: `**Easy work builds the base, and one interval session a week lifts the top.** Intervals raised the body's maximum oxygen use a little more than steady training.

- **First:** a few weeks of easy running, cycling or fast walking.
- **Then once a week:** 4 rounds of 4 minutes hard, with 3 minutes easy between.
- **Or shorter:** 30 seconds hard, 30 seconds easy, 10 rounds to start.
- **All other cardio easy:** you can talk in full sentences.

Stop at once with chest pain, dizziness or unusual breathlessness. Which cardio do you like best?`, src: ['endurance-training:b10', 'endurance-training:b12', 'endurance-training:b13', 'endurance-training:b32'], from: 'a meta-analysis of interval training' },
  { id: 'zone-2', ask: 'what is zone 2 cardio|should i do zone 2|is zone 2 the best cardio|what heart rate for fat burning zone|which heart rate zone should i train in|slow cardio vs fast cardio for fat',
    say: `**Zone 2 is easy cardio at which you can still talk in full sentences.** It is useful because you can do a lot of it, not because it is magic.

- **Little time?** Harder work improves fitness more.
- **The "fat-burning zone"** is about the share of fat in that hour. Fat loss follows your food and movement over weeks.
- **No watch needed:** if you can only say a few words, you are above it.
- **A rough maximum heart rate** is 208 minus 0.7 times your age, and it can be 10 beats off either way.

Pick the cardio you will still do in two months. How much do you do now?`, src: ['endurance-training:b07', 'heart-rate-calories:b03', 'heart-rate-calories:b04', 'heart-rate-calories:b09'], from: 'a 2025 review of zone 2 training' },
  { id: 'shin-sore-shoes', ask: 'how to avoid running injuries|how much should i increase my running distance|10 percent rule running|weekly mileage increase how much|run longer without injury', hard: true, loads: ['knee', 'ankle'],
    say: `**Watch your longest single run most.** In 5,205 runners, injuries rose when one run was more than 10% longer than the longest of the last 30 days. The weekly total showed no such link.

- **Change one thing at a time:** distance, number of runs or speed.
- **Keep most runs easy,** and one fast run a week at most.
- **Shoes:** the pair that feels comfortable from the first step. Price was not tested.
- **Take knee and shin pain seriously early:** ease off at once, and have it checked if it stays.

No increase is proven safe. How long was your longest run this month?`, src: ['running-guide:b11', 'running-guide:b14', 'running-guide:b20', 'running-guide:b05'], from: 'a study of 5,205 runners' },
  { id: 'jump-higher', ask: 'how to jump higher|increase my vertical jump|exercises for basketball jump|how to improve explosive power|plyometrics for beginners|how to sprint faster|become faster at running short distance|how to get faster for football', hard: true, loads: ALL,
    say: `**Get stronger, then train jumps and sprints fresh, in short sets.** The largest jump gains came from plans of more than 10 weeks with different kinds of jumps.

- **Learn to land first:** soft, knees in line with your feet.
- **Twice a week, before the weights:** 4 sets of 3 box jumps or squat jumps, 2 minutes' rest.
- **For speed:** 6 sprints of 20 metres, with a full rest between them.
- **Stop a set** as soon as it gets slower. Tired jumps train nothing.
- **Keep your squats and hinges.** Strength is under all of it.

Start with few jumps, and stop if a joint or tendon hurts. Which sport is it for?`, src: ['power-and-speed:b04', 'power-and-speed:b09', 'power-and-speed:b22', 'power-and-speed:b07', 'athletic-power:b09'], from: 'a meta-analysis of 56 studies on jump training' },
  { id: 'boxing-home', ask: 'how to start boxing at home|can i learn boxing without a coach|shadow boxing workout|heavy bag routine for beginners|boxing training alone', hard: true, loads: ['wrist', 'shoulder'],
    say: `**Yes, the solo part: footwork, shadowboxing, rope and bag.** Sparring and partner drills need a coach in the room.

- **Three rounds** of three minutes, one minute rest between them. Shorter day: fewer rounds.
- **Round 1:** footwork and guard. **Round 2:** simple punches in the air. **Round 3:** the rope or the bag.
- **On the bag:** wrap your hands, wear gloves, and build up how hard you hit.
- **Keep about two strength sessions** a week beside it.

Stop if your wrists, knuckles or shoulders hurt. Do you have a bag or a rope?`, src: ['boxing-solo:b01', 'boxing-solo:b03', 'boxing-solo:b06', 'boxing-solo:b07', 'boxing-solo:b09'] },
  { id: 'kettlebell-swing', ask: 'how to do kettlebell swings correctly|kettlebell swing form|is kettlebell enough for full body|what can i do with one kettlebell|kettlebell workout for beginners', hard: true, loads: ['lowerBack', 'shoulder', 'wrist'],
    say: `**Learn the swing last: hinge first, then the kettlebell deadlift, then the swing.** One bell can train the whole body.

1. **Hinge:** hips back, back flat, bell between the forearms.
2. **Snap:** drive the hips forward hard, glutes tight.
3. **Float:** the arms only guide; the bell rises to chest height.
4. **Return:** let it fall, and hinge again.

**Until that is clean:** goblet squats 3 x 8, kettlebell deadlifts 3 x 10, rows 3 x 8 each arm. Go up one bell at a time: the few injuries on record followed a jump in weight. What bell do you have?`, src: ['kettlebells:b05', 'kettlebells:b06', 'kettlebells:b03', 'kettlebells:b09'], from: 'a small office trial and a review of 99 publications' },
  { id: 'crossfit-circuits', ask: 'is tabata good for fat loss|what is amrap and emom|are circuits better than weights|20 minute conditioning workout|is a circuit workout enough', hard: true, loads: ALL,
    say: `**Circuits are a good way to arrange work, not a magic one.** They sit on top of strength and easy cardio; they do not replace them.

- **AMRAP:** as many rounds as possible in a set time. **EMOM:** a set at the start of every minute, rest for what is left.
- **Start slower than you think,** so your last round looks like your first.
- **Choose moves you still do well when tired.** Heavy, technical lifts stay out of it.
- **Tabata:** the original study had seven people at an effort far above most gym versions. Treat it as a hard interval session.

For fat loss your food decides more than the format. How many minutes do you have?`, src: ['conditioning:b04', 'conditioning:b07', 'conditioning:b09', 'conditioning:b24', 'conditioning:b06', 'heart-rate-calories:b09'], from: 'the original Tabata study, and Levlofit\'s own coaching guidance' },
  { id: 'cricket-sport', ask: 'what training helps for my sport like cricket, football, badminton or kabaddi|what gym training helps for cricket, football or badminton|gym training for cricket|how should a football player train in gym|gym for badminton players|strength training for kabaddi|training for my sport along with gym|fitness for cricket fast bowler', hard: true, loads: ALL,
    say: `**Two strength sessions a week, then short sprints like in your game.** Keep the hard ones away from match day.

- **Strength first:** squat, hinge, push, pull. Stronger athletes jump, sprint and turn better.
- **Cricket, football, hockey, kabaddi:** shuttle runs and small games for repeated sprints.
- **Badminton, tennis:** short bursts with quick turns and footwork drills.
- **Football:** add slow Nordic curls once or twice a week. Programmes with them had about half the hamstring injuries in male players.

In a match week cut the sets, not the days. Which sport is it, and when do you play?`, src: ['conditioning:b19', 'power-and-speed:b03', 'power-and-speed:b15', 'power-and-speed:b16'], from: 'a review of strength for sport and a meta-analysis of 8,459 athletes' },
  { id: 'smartwatch', ask: 'how accurate are the calories on my watch|my watch says i burned 600 calories can i eat more|does smartwatch calorie burn count|treadmill shows 400 calories is it true|should i eat back exercise calories|fitness band calories wrong',
    say: `**Do not eat back the calories your watch shows.** In a test of 7 wrist devices, even the best was off by about a quarter on energy.

- **Trust it for steps,** and for your heart rate on steady cardio.
- **Not for calories:** gym machines are no better.
- **Your real measure** is your average weight over weeks. If it does what your plan says, your food is right.

Your calorie target already counts your training. What does your weight do since three weeks ago?`, src: ['heart-rate-calories:b13', 'heart-rate-calories:b14', 'heart-rate-calories:b19', 'heart-rate-calories:b20'], from: 'a test of 7 wrist devices and a review of 158 publications' },
  // ---- looks ----
  { id: 'first-run', ask: 'how do i start running or run longer without stopping|how do i start running|i just started running and have to stop after a few minutes|i cannot run without stopping|out of breath after 2 minutes of running|how to run longer without stopping|couch to 5k|i get tired very fast when running|running for beginners|daudna kaise shuru kare', hard: true, loads: ['knee', 'ankle'],
    say: `**Mix running and walking on purpose, before you have to stop.** That is how you run longer: go slower, not harder.

- **Start with** 1 minute of jogging and 2 minutes of walking, 8 times.
- **Three days a week,** with a day between.
- **Slow enough to talk** the whole time. If you cannot, walk.
- **When it feels easy,** jog longer and walk less.

The NHS plan from the sofa to 30 minutes of running takes 9 weeks, or longer if you need it. How long can you jog now and still talk?`, src: ['running-guide:b17', 'endurance-training:b23'], from: 'the NHS Couch to 5K plan, and Levlofit\'s own coaching guidance' },
  { id: 'cardio-lean', ask: 'only lifting no cardio to get lean|do i need cardio to lose fat|can i lose fat without cardio|weights only for fat loss|is lifting alone enough to get lean|weights or cardio for fat loss|bina cardio ke fat loss|cardio is useless for getting lean', hard: true,
    say: `**Half true: you can get lean without cardio, but lifting alone does not do it.** Losing fat depends on eating a little less than you use, over weeks.

- **Lifting** gives you the muscle you want to see under the fat.
- **Food** decides whether the fat goes.
- **Cardio** helps with that and is good for your heart. Take the kind you can do regularly.

So keep your strength sessions, and keep some walking or cardio next to them. Is your goal to lose weight, or only to look firmer?`, src: ['start-here:b19', 'heart-rate-calories:b09', 'start-here:b18'] },
  { id: 'fried-snack', ask: 'are samosa and other fried snacks ok, and what can i eat instead|are samosa and other fried snacks ok|is samosa ok|can i eat samosa and chai|pakora in the evening|fried snacks while training|i eat namkeen and bhujia daily|vada pav on a diet|chai samosa every evening|street food and fitness|chips and biscuits with tea',
    say: `**Now and then, yes. Every day, it adds up fast.** Deep-fried snacks hold far more calories than roasted or grilled ones, and they bring little protein.

- **Most days,** with your tea instead: chana, peanuts or curd.
- **When you want the fried one:** have one, sit down for it, and make the next meal your planned one.
- **Before training:** leave time after it. A heavy, oily snack sits badly in a hard session.

It does not undo your training. How many days a week do you have it?`, src: ['eating-out:b10', 'fasting-and-festivals:b12', 'veg-protein:b07', 'budget-nutrition:b17'] },
  { id: 'measure-muscle', ask: 'can i see muscle growth with a tape measure|can i use tape measurements to see muscle growth|how often should i measure my biceps|measure my arms and chest for progress|does chest size show muscle gain|arm size not changing|how to track muscle growth with a tape', 
    say: `**Yes, as a second sign. Your lifts are the first one:** more reps or more weight on the same moves show it earlier than the tape.

- **Pick one place,** upper arm or chest, and keep your waist as well.
- **Every three months** is enough while you gain muscle. Every four weeks if you want to follow your waist.
- **Same spot, same tape,** in the morning. Three readings, and write down the middle one.
- **1 to 2 cm is no change yet.**

Arm or chest up with the waist about the same is a good sign. If your lifts stand still, change the training, not the tape.`, src: ['body-measurements:b09', 'body-measurements:b12', 'body-measurements:b16', 'body-measurements:b06', 'body-measurements:b18', 'body-measurements:b23', 'body-measurements:b19'] },
  { id: 'protein-after', ask: 'how much protein should i take after the gym|is 20 grams of protein after training enough|how much protein post workout|protein after gym how many grams|gym ke baad kitna protein', not: ['kidney'],
    say: `**20 to 40 g is a handy portion, so 20 g is a fair start.** For your size, count about 0.25 g for each kg you weigh, and go nearer to 40 g when you are older.

- **It does not have to be right after.** Your next normal meal with protein does the job.
- **The day counts more than the hour:** spread your protein over your meals until you reach your daily target.
- **More is not wasted.** Your body uses a bigger portion too, only over a longer time.

What do you usually eat after training?`, src: ['protein:b11', 'nutrition-myths:b05'], from: ISSN },
  { id: 'cardio-choice', ask: 'which kind of cardio is best for me or easy on the joints|which cardio should i start with|low impact cardio for bad knees|cardio that is easy on the joints|cycling or swimming or walking which is best|cardio machine for beginners at the gym|ghutno ke liye konsa cardio accha hai',
    say: `**Start with brisk walking, or cycling if you want less load on your joints.** The best cardio is the one you will still do next month.

- **Walking:** fast enough that you breathe harder.
- **Cycling:** the seat carries you. Raise it until your knee is almost straight at the bottom.
- **Swimming:** also easy on the joints, if you have a pool.
- **How hard:** 5 or 6 out of 10. You can still talk.
- **How much:** start with what you manage, and build towards 150 minutes a week.

A joint that hurts while you do it? Then change the kind, and tell me where. Which of these can you do near your home?`, src: ['cardio-intensity:b14', 'cardio-intensity:b12', 'cardio-intensity:b03', 'cardio-intensity:b17'], from: 'World Health Organization, physical activity' },
  { id: 'shift-work', ask: 'how do i train with night shifts or changing shifts|how do i stay fit with shift work|nurse with night shifts and no free days|rotating shifts and gym|when should i train on night duty|eating on night shift|shift badalti rehti hai gym kab jau',
    say: `**Sleep first, then short sessions planned by "after I wake up", not by the clock.** No trial shows one best training time for shift workers.

- **Train before the shift or after your main sleep,** not at the end of a night without sleep.
- **Two short full-body sessions a week** are enough to start with. On hard weeks do the first two moves and go.
- **Sleep:** a dark, cool, quiet room, and tell your family your sleeping hours.
- **Food:** main meals around your sleep, and food from home for the shift.
- **Driving home sleepy is dangerous.** Stop and sleep before you drive on.

Tell me your next shifts, and I put the sessions around them. Which days are the hardest?`, src: ['smoking-alcohol-shifts:b13', 'smoking-alcohol-shifts:b14', 'smoking-alcohol-shifts:b15', 'staying-consistent:b16', 'start-here:b11'] },
  { id: 'cramps', ask: 'what helps against muscle cramps|my calves cramp at night|forearm cramps while playing|how to stop muscle cramps|leg cramp during a run what to do|cramps in the foot when i train|pairon me cramp aata hai',
    say: `**When it cramps: stop, stretch that muscle slowly and massage it.** Then go on with less load, or stop for today.

- **Forearm or hand:** hold the racket or bar more loosely between the efforts.
- **Before you play or train:** a few minutes of easy movement, then the first minutes at half effort.
- **Calves at night:** stretch them during the day and before bed. It may make the cramps fewer.
- **Build up in small steps,** as with all training.

**See a doctor** if cramps disturb your sleep, last longer than 10 minutes, or come with numbness or swelling. When do yours come: during, or hours later?`, src: ['aches-and-sprains:b14', 'warmup-mobility:b18', 'injury-prevention:b09'] },
  { id: 'plateau', ask: 'my lifts have stopped going up, what now|my progress has stopped in the gym|no strength gains for weeks|all my lifts are stuck|i hit a plateau what now|not getting stronger anymore|progress ruk gaya hai gym me', hard: true,
    say: `**Look first whether one lift is stuck or most of them. The two need opposite answers.**

- **One lift:** add reps before weight, use smaller plates, and check that your range has not become shorter.
- **Most lifts falling:** do not add work. Do fewer sets for a week or two, then look again.
- **In both cases check:** your sleep, your food, missed sessions, and whether the last reps are really hard.
- **Trying to gain muscle with a flat body weight?** Then food is the likely reason.

Change one thing at a time. A new plan is a weak fix, and one bad session is no plateau. Is it one lift or all of them?`, src: ['plateaus:b05', 'plateaus:b09', 'plateaus:b12', 'plateaus:b14', 'plateaus:b19', 'plateaus:b22'] },
  { id: 'log-sets', ask: 'how do i log my workouts|what should i write in my workout log|how to track sets and reps|do i need a gym diary|how do i know from my log that i am progressing|workout note kaise kare',
    say: `**Write down the exercise, the weight and the reps of every set.** The Train tab keeps it for you while you train.

- **Each set on its own:** "8, 8, 7" shows that the last set fell short. "3 x 8" hides it.
- **A short note helps:** slept badly, new shoes, shoulder felt odd.
- **Progress is** more weight for the same reps, or more reps at the same weight. Shorter rest is not.
- **When to go up:** when every set reaches the top of its reps with clean form.
- **Two or three flat sessions** of one lift are worth a look. One bad session is noise.

Look at last time's numbers before each exercise. Which lift do you want to move first?`, src: ['workout-log:b06', 'workout-log:b07', 'workout-log:b11', 'workout-log:b13', 'workout-log:b16', 'progressive-overload:b16'] },
  { id: 'start-yoga', ask: 'how do i start yoga again after years|yoga for beginners at home|i lost my flexibility how to get it back|simple morning mobility routine|which stretches should i do every day|yoga kaise shuru kare',
    say: `**Start with ten easy minutes a day, in a range that feels comfortable.** Flexibility comes back with regular practice, not with force.

- Cat-cow, 10 slow reps
- World's greatest stretch, 5 each side
- 90/90 hip switches, 10 reps
- Deep squat hold, 60 seconds, holding a support
- Upper-back open books, 8 each side

**To stay without much soreness:** move slowly, stop before it hurts, and add a little each week. Keep strength training and cardio next to it, because yoga trains heart and lungs little.

**Ask your doctor first** which poses to avoid with glaucoma, high blood pressure that is not controlled, recent eye surgery or osteoporosis, or in pregnancy. Which part feels stiffest?`, src: ['yoga-and-pilates:b13', 'yoga-and-pilates:b14', 'yoga-and-pilates:b04', 'yoga-and-pilates:b11', 'yoga-and-pilates:b16'] },
  { id: 'veg-protein', ask: 'how do i get enough protein as a vegetarian|protein without meat|what can i eat instead of meat for protein|which dal has the most protein|best vegetarian protein sources|bina meat ke protein kaise le', not: ['kidney'],
    say: `**Yes, you can cover it without meat: a protein food in every meal, and more than one kind in a day.**

- **The richest:** dry soya chunks, about 51.5 g in 100 g. Up to 50 g dry a day is our limit.
- **Pulses, dry:** masoor and moong about 24 g in 100 g, chana dal about 22 g. Cooked, they hold much water, so take a big bowl.
- **Mix them with grains:** dal or rajma with rice or another grain. Grains are short of a building block that pulses have.
- **Snacks:** roasted chana, peanuts or sprouts.

Your Food tab shows your target for the day. If you eat fully vegan, aim for the upper end. Which meal of yours has the least protein?`, src: ['veg-protein:b03', 'veg-protein:b04', 'veg-protein:b07', 'veg-protein:b10', 'veg-protein:b15', 'healthy-plate:b24'], from: 'Indian Food Composition Tables' },
  { id: 'cheap-protein', ask: 'cheapest protein food|high protein on a student budget|i cannot afford protein powder|protein in hostel without cooking|mess food has no protein what to add|sasta protein source', not: ['kidney'],
    say: `**Count what a gram of protein costs, not what a kilo of food costs.** Pulses are among the cheapest.

- **Dry soya chunks** are often the cheapest of all.
- **Work it out once:** pack price divided by the grams of protein in the pack.
- **From a mess or canteen:** ask for extra dal or curd, and keep a protein snack in your room.
- **Without cooking:** roasted chana, peanuts, sattu in water or milk, oats soaked overnight.
- **Cook once, eat twice:** a big pot of dal or chana. Cool it quickly and keep it in the fridge.
- **Powder** only if a gram of its protein costs you less than food.

Your target stays the same on a small budget; only the foods change. What can you store or cook where you live?`, src: ['budget-nutrition:b04', 'budget-nutrition:b05', 'budget-nutrition:b06', 'budget-nutrition:b17', 'budget-nutrition:b18', 'budget-nutrition:b20', 'budget-nutrition:b21', 'budget-nutrition:b25'] },
  { id: 'get-strong', ask: 'how do i get stronger not bigger|training for strength|how to increase my squat and deadlift|how many reps for strength|powerlifting for beginners|taakat kaise badhaye', hard: true, loads: ALL,
    say: `**Lift heavier for fewer reps, do the main lift first, and train it about twice a week.** Strength is a skill too, so repeat the same lifts.

- **New to lifting?** First learn the moves with 8 to 12 reps. You get stronger with that as well.
- **After that:** 3 to 6 reps for the main lifts, with 1 to 3 left in the tank.
- **Rest 2 minutes or more** on the big lifts, so that the next set is a good one.
- **Go up** by 2.5 to 5 kg when every set reaches the top of its range with clean reps.
- **Never alone under a heavy bar.** Use a spotter or safety pins.

Which lift matters most to you, and what do you lift now?`, src: ['get-stronger:b01', 'get-stronger:b04', 'get-stronger:b07', 'get-stronger:b13', 'get-stronger:b14', 'get-stronger:b16', 'get-stronger:b19', 'calisthenics-ladders:b17', 'choosing-a-programme:b27'], from: 'American College of Sports Medicine, strength training' },
  { id: 'soreness-relief', ask: 'my muscles are sore, what helps|what helps when my muscles are sore after training|my legs are so sore after leg day what helps|how to get rid of muscle soreness|how long does muscle soreness last|sore muscles home remedy|cannot climb stairs after squats|badan dard after gym',
    say: `**It fades by itself. Easy movement, sleep and normal food are all you need.** Soreness comes a day or two after new or unusual work.

- **Today:** a walk or some easy cycling. It feels better while you move.
- **If you like it:** massage or a cool bath can make it feel less sore. The proof is weak, and they do not make you recover faster.
- **Train another muscle,** or the same one with less, if soreness does not change how you move.
- **Next time:** start new moves with fewer sets. The second time hurts much less.

**Dark urine, strong swelling or weakness with severe pain?** Go to a hospital now. A sharp pain in one spot or a joint is not soreness either: tell me where it is. What did you do that was new?`, src: ['aches-and-sprains:b19', 'muscle-soreness:b10', 'muscle-soreness:b21', 'muscle-soreness:b27', 'recovery-myths:b05', 'recovery-myths:b07', 'recovery:b20'] },
  { id: 'avoid-injury', ask: 'how do i avoid getting injured in the gym|is lifting weights dangerous|safe way to lift heavy|i am afraid of hurting myself with weights|how to protect my joints when lifting|gym me chot se kaise bache',
    say: `**Regular strength training protects you more than it harms you.** In trials with athletes and soldiers it cut sports injuries clearly.

- **Take the smallest step up,** and never more weight and more sets in the same week.
- **Stop the set when your form changes,** not at a certain number.
- **After a break, start lighter** than you left.
- **Warm-up sets** with the same move make the session better. They are no guarantee.
- **Burning muscles are normal.** Sharp pain in a joint, or pain that grows with each rep, means stop that move.

Which exercise worries you?`, src: ['injury-prevention:b03', 'injury-prevention:b09', 'injury-prevention:b12', 'injury-prevention:b15', 'injury-prevention:b22'], from: 'a review of trials with athletes and soldiers' },
  { id: 'hyrox', ask: 'how do i train for hyrox|what is hyrox|hyrox for beginners|hyrox stations in order', hard: true, loads: ALL,
    say: `**HYROX is eight times 1 km of running, each followed by one station.** So train running and the stations together, and build it up in steps.

- **The stations:** SkiErg, sled push, sled pull, burpee broad jumps, rowing, farmers carry, sandbag lunges, wall balls.
- **Step 1:** one station with its run. **Step 2:** half the format. **Step 3:** all eight.
- **Pace:** one you can hold for all eight runs. The runs are no rest.
- **Build up your running slowly,** and ease off early when a knee or shin starts to hurt.

Levlofit has no HYROX plan, so keep your strength days and your easy runs as the base. Check the official rules before a race. When is yours?`, src: ['hyrox-guide:b01', 'hyrox-guide:b02', 'hyrox-guide:b04', 'hyrox-guide:b05', 'hyrox-guide:b11', 'hyrox-guide:b15'] },
  { id: 'always-tired', ask: 'i train but do not recover and am always tired, what now|i train but feel tired or exhausted all the time|i run daily and i am exhausted|why am i always tired since i started training|no energy even after rest days|tired after every workout|workout ke baad bhi thakan rehti hai',
    say: `**Do less for one week, and look at sleep and food first.** Tiredness that stays is often training stacked faster than you recover from it.

- **Training every day?** Take two easy or free days in the week. Fatigue from a hard session can last for days.
- **Sleep:** 7 hours or more, at regular times.
- **Food:** eating far under your need makes you flat. Eat your planned calories, not less.
- **Check it in your log:** several exercises falling for over a week means one set fewer on each move.

**See a doctor** if it lasts for several weeks although you train less, or comes with weight loss you did not plan, missed periods or breathlessness. How many days did you train last week, and how did you sleep?`, src: ['recovery:b04', 'recovery:b25', 'recovery:b30', 'sustainable-habits:b19', 'motivation:b12', 'deload-week:b12', 'under-eating:b06', 'calories-body-composition:b30', 'safety-first:b07'] },
  { id: 'bloated', ask: 'i feel bloated or have gas after food or whey|whey protein makes me bloated|bloating after protein shake|gas after eating dal|stomach feels full and tight after meals|pet phoola hua lagta hai',
    say: `**Bloating does not mean you gained fat. Find the food that does it, one at a time.**

- **Write it down** for a week: what you ate, and when you felt it.
- **Usual ones:** dal, beans, onion and cauliflower. With whey, milk sugar can be the cause: try half a scoop, or leave it out for a week.
- **Swap, do not cut:** another protein food that suits you, so your day stays complete.
- **Eat slowly,** and do not skip meals.

**See a doctor** if it lasts for weeks, wakes you up, or comes with strong pain, blood, vomiting or weight loss you did not plan. What did you eat before it last happened?`, src: ['health-conditions:b27', 'budget-nutrition:b25'] },
  { id: 'healthy-swaps', ask: 'what healthy swaps can i make in my meals or lunch box|healthy lunch box for office|simple food swap to eat healthier|what should i change in my lunch|healthy tiffin ideas|tiffin me kya healthy le jau',
    say: `**Change one thing per meal: more vegetables, a protein food every time, fewer sweet drinks.**

- **The box:** half vegetables and fruit, a quarter protein, a quarter grains.
- **Protein in it:** dal, rajma, chana or sprouts, in a bigger portion than now.
- **Snack:** roasted chana or a whole fruit in place of biscuits or namkeen.
- **Drink:** water in place of a sweet drink.
- **Grains:** whole grains on most days.

Your favourite foods can stay; the portion and how often change. Tell me what is in your box today, and I change that one. What do you usually pack?`, src: ['healthy-plate:b11', 'healthy-plate:b14', 'veg-protein:b07', 'budget-nutrition:b17'] },
  { id: 'lose-weight', ask: 'how do i lose weight or fat, at home or in the gym|how do i lose weight|how to lose fat|weight loss tips|how can a busy mother lose fat|lose weight at home without dieting|where do i start with weight loss|wajan kaise kam kare', hard: true,
    say: `**Eat a little less than you use, keep the protein, and lift two or three days a week.** That is all of it; the rest is making it easy enough to keep.

- **How much less:** about 10 to 20% under what you use. Your Food tab has it worked out, so eat that number, not less.
- **Your plate:** half vegetables and fruit, a quarter protein, a quarter grains.
- **Your week:** the strength sessions keep your muscle, and walking adds to it.
- **Your pace:** 0.5 to 1% of your weight a week. Compare weekly averages, not single days.

Flat for two weeks or more? Then we change one thing. What is hardest for you: evenings, weekends or time to cook?`, src: ['weight-change-answers:b06', 'weight-change-answers:b13', 'healthy-plate:b11', 'body-weight:b16', 'start-here:b11'] },
  { id: 'week-plan', ask: 'how do i fit gym days into my week|how do i make a weekly gym schedule|i only have evenings free how to plan my gym|gym timetable for a student|how to fit the gym into my week|gym schedule kaise banaye|which days should i go to the gym',
    say: `**Start with two fixed days at an hour you can keep, and add a third when they feel easy.** The evening is fine.

- **Week 1 and 2:** the same two days, short sessions, with a day between.
- **Week 3:** a third day, if the first two felt easy. Log your sets from now on.
- **Week 4:** reach your protein on most days, and step on the scale once a week.
- **Busy hours:** ask the staff when your gym is quiet, and go then if you can.

Give me your free days and I fit your plan to them. Which evenings are really free?`, src: ['start-here:b11', 'gym-first-weeks:b04'] },
  { id: 'work-slump', ask: 'how do i get more energy during the day|i get sleepy at work after lunch|energy crash in the afternoon|how to get more energy during the day|i hit a wall after a few hours of work|healthy energy boost at work|office me neend aati hai',
    say: `**First your night, then your meals, then a short walk.** No food or drink replaces sleep you did not get.

- **Sleep:** if you get under 7 hours, that is the most likely reason.
- **Breakfast and lunch with protein,** at regular times, and not one huge plate.
- **Stand up and walk a few minutes** when the dip comes. Drink some water.
- **Coffee or tea** is fine early: the last cup about 9 hours before bed. In a review of studies, a cup later than that still cost sleep.
- **A nap of 20 minutes** helps thinking after a short night, if you can take one.

**See a doctor** if you are tired for weeks although you rest. How many hours did you sleep last night?`, src: ['sleep-guide:b14', 'supplements-guide:b23', 'supplements-guide:b12', 'healthy-plate:b24', 'training-answers:b27', 'recovery:b32', 'sleep-guide:b03'] },
  { id: 'after-birth', ask: 'how to start exercise after having a baby or a maternity break|how to start exercise after having a baby|postpartum workout for beginners|gym after delivery when|get fit again after pregnancy|mom of two getting back in shape|c section ke baad exercise',
    say: `**Once your doctor or midwife says yes, start small and build up step by step.** Being active in the first year after birth helps mood, fitness and the pelvic floor, and lowers tiredness.

- **If the birth is long ago** and you feel well, train as any beginner does: two short full-body sessions a week, then a third.
- **If it is recent,** ask first, above all after a C-section or a hard birth.
- **On long days,** ten minutes count: a walk, or two moves at home.
- **Stop and ask** if you leak, feel heaviness below, bleed or have pain.

How long ago was the birth?`, src: ['women:b14', 'women:b09', 'women:b17', 'start-here:b11'], from: 'Canadian guideline for the year after birth, 2025' },
  { id: 'one-part-fat', ask: 'how do i lose fat in one place like face, arms or thighs|how to lose face fat|get rid of double chin|slim my thighs|reduce arm fat|how to lose chest fat|man boobs how to reduce|inner thigh fat exercises|chehre ki charbi kaise kam kare',
    say: `**You cannot choose where fat goes first, but it goes from everywhere when you lose some.** Exercises for one spot train the muscle there, not the fat over it.

- **Eat a little less than you use,** with protein in every meal. Your Food tab has the number.
- **Train the whole body** two or three days a week. The muscle under that spot is part of it.
- **Give it months.** The place you want slim first is often the last to change.
- **Not much fat to lose?** Then build muscle there, and do not eat less.

**Ask a doctor** if the skin or tissue in one place is new, hard, sore or only on one side. Is your weight going down at the moment, or standing still?`, src: ['calories-body-composition:b24', 'physique-myths:b04', 'training-answers:b27', 'calories-body-composition:b05'] },
  { id: 'women-men', ask: 'should women train differently than men|do girls need other exercises than boys|is there a special workout for women|can women lift heavy|female workout plan different',
    say: `**No. Women gain strength and muscle from the same training as men.** The same moves, the same hard sets, the same small steps up.

- **Lift two or three days a week,** also the big moves: squat, hinge, push and pull.
- **End the sets hard.** Tiny weights for many easy reps do little.
- **Your cycle** changes performance only a little on average. Take an easier day when you feel you need one.
- **You will not get big by accident.** Muscle comes slowly.

Pregnancy and the months after birth are the exception: ask your doctor or midwife first. What do you want most: strength, shape or fat loss?`, src: ['womens-training:b01', 'women:b17', 'training-answers:b27', 'start-here:b19', 'start-here:b04', 'muscle-toolkit:b15'], from: 'studies of lifting in men and women' },
  { id: 'rest-day-what', ask: 'what should i do on a rest day|can i walk on rest days|active recovery ideas|is it ok to be lazy on my rest day|rest day activities|chutti wale din kya karu',
    say: `**Move a little, or not at all: both are fine, as long as it is easier than a training day.** Your body builds up between the sessions.

- **Good choices:** a walk, easy cycling, housework, stretching if you like it.
- **Not this:** a "light" session that turns hard. That is a training day you did not plan.
- **Eat normally.** Your protein counts today as well.
- **Go to bed on time.** It does more than any recovery tool.

Do you feel fresh today, or still worn out from the last session?`, src: ['recovery:b20', 'cardio-intensity:b14', 'recovery-myths:b05', 'sleep-guide:b28'] },
  { id: 'harder-pushup', ask: 'i can do 30 push ups what next|push ups are too easy|harder push up variations|how to progress after normal push ups|archer push up|pushups easy ho gaye ab kya', hard: true, loads: ['wrist', 'shoulder'],
    say: `**Make the move harder, not longer.** When you do far more than 12 good reps, the next version builds more than another ten reps.

1. **Decline push-up:** feet on a chair or a step.
2. **Archer push-up:** one arm does most of the work.
3. **Pseudo-planche push-up:** hands lower, near your waist, leaning forward.

Go one step on and build the reps up again. Keep one easier set at the end if you like. Have you a chair or a step for your feet?`, src: ['calisthenics-ladders:b10', 'progressive-overload:b16', 'choosing-a-programme:b27'] },
  { id: 'toned', ask: 'how to get toned|i want a toned body not muscles|how to look lean and toned|light weights high reps for toning|which exercise tones the body|toned arms for women',
    say: `**A toned look is some muscle plus little enough fat to see it.** No rep range "tones": light and heavy sets build the same muscle when they end hard.

- **Lift** two or three days a week, and end the sets with 1 to 3 good reps left.
- **Eat enough protein,** and a little less food only if you want to lose fat.
- **Give it time.** Women do not get bulky by accident; that takes years of work.

Your plan already does this. Do you want to lose weight for it, or keep your weight?`, src: ['start-here:b19', 'choosing-a-programme:b28', 'choosing-a-programme:b30', 'muscle-toolkit:b15'], from: 'American College of Sports Medicine, 2026' },
  { id: 'v-taper', ask: 'how to get a v shape body|v taper back exercises|how to make my waist look smaller|how to get wider shoulders|how to get a wide back|do side bends make waist bigger|do oblique exercises widen the waist|how to get a small waist', hard: true,
    say: `**Build shoulders and upper back, and lower your body fat; the bones under it do not change.** That is the whole recipe.

- **Shoulders:** overhead presses and lateral raises.
- **Lats and upper back:** pulldowns or pull-ups, and rows.
- **About 10 hard sets a week** for each, and add weight or reps over the months.
- **Waist:** it follows your overall body fat. Training your middle neither melts it nor is shown to widen it, so keep your core work.

Two people with the same effort will still look different. Which part do you want to start with?`, src: ['v-taper:b04', 'v-taper:b10', 'v-taper:b12', 'v-taper:b13', 'v-taper:b05', 'push-sessions:b20'] },
  { id: 'posture', ask: 'how to fix my posture|rounded shoulders exercises|forward head posture fix|i sit hunched all day how to correct|posture correction exercises|does bad posture cause pain|neck hump exercise',
    say: `**There is no one right posture you must reach.** Move often and train your upper back; that is what makes sense, not a "correction" plan.

- **Change position** through the day, and stand up regularly.
- **Train rows and pulldowns** as in your plan. They will not "correct" you, but the muscles get stronger.
- **Stretch chest and shoulders** if it feels good. It does not make a muscle longer.
- **Set screen and chair** so that you are comfortable.

A review of 41 reviews found no agreement that posture causes back pain. If your neck or back does hurt for long, or it goes into an arm or leg, have it checked. How many hours do you sit?`, src: ['posture:b02', 'posture:b08', 'posture:b10', 'posture:b11', 'posture:b17'], from: 'a review of 41 reviews on posture and back pain' },
  { id: 'loose-skin', ask: 'how to tighten loose skin after weight loss|loose skin on belly after losing weight|will i have loose skin if i lose 30 kg|skin sagging after weight loss exercise',
    say: `**No exercise, cream or food is shown to tighten loose skin.** You can only make it less likely, and fill it a little from below.

- **Lose slowly:** about 0.5 to 1% of your weight a week.
- **Lift and eat enough protein,** so there is muscle under the skin.
- **Give it time,** and keep your weight steady afterwards.

It depends much on how much you lose and on your age. If folds get sore or infected, see a doctor. How much have you lost so far?`, src: ['body-worries:b06', 'body-worries:b08', 'body-worries:b21', 'body-fat-lean:b03'] },
  { id: 'cellulite-marks', ask: 'how do i get rid of cellulite or stretch marks|how to remove cellulite|exercise for cellulite on thighs|how to remove stretch marks|stretch marks from gym|stretch marks on shoulders|cellulite home remedy',
    say: `**Neither can be trained or creamed away, and neither says anything about your training.**

- **Cellulite:** about 80 to 98 of 100 women have it after puberty. It comes from firm strands under the skin, not simply from too much fat.
- **Stretch marks** come with quick growth or quick weight change. They are harmless and usually fade with time. Creams have very little evidence.
- **What you can do:** change your weight slowly, lift, and save the money for the creams.

What do you want to feel stronger or fitter at this month? That one we can change.`, src: ['body-worries:b10', 'body-worries:b11', 'body-worries:b13'] },
  { id: 'skinny-fat', ask: 'i am skinny fat what should i do|thin but have belly fat bulk or cut|skinny arms and a tummy|normal weight but no muscle and fat stomach|patla hu par pet nikla hai',
    say: `**Lift first, and do not diet hard.** With a normal weight and little muscle, you need muscle more than a smaller number on the scale.

- **New to lifting:** eat about what you use, with enough protein. Then muscle can grow while fat goes.
- **Already lifting for a year:** a small surplus, and accept a little fat with it.
- **Two or three sessions a week,** and add reps or weight as they get easy.
- **Measure your waist and your lifts,** because the scale may not move.

Judge it after 2 to 3 months. Have you lifted before?`, src: ['weight-change-answers:b09', 'calories-body-composition:b05', 'calories-body-composition:b20', 'weight-change-answers:b15', 'start-here:b27'] },
  { id: 'how-long-results', ask: 'how long until i see results on my body, weight or waist|how long until i see results|when will i see muscle|how many months to get a good body|how much muscle can i gain in a month|how fast can i build muscle naturally|kitne din me body banegi|can i transform my body in 3 months',
    say: `**Your lifts move within weeks; a photo takes months.** Judge any plan after 2 to 3 months, not after two weeks.

- **First month:** more reps, better form, weights that feel lighter.
- **Muscle:** men in trials gained about 1.5 kg of lean mass in roughly ten weeks. Women gain about the same share of what they start with.
- **Fat:** about 0.5 to 1% of your weight a week is a good pace.
- **A visibly different body:** usually years, not weeks.

Anyone who promises more in a month is selling something. What do you want to see first?`, src: ['start-here:b15', 'start-here:b27', 'start-here:b14', 'goal-setting:b12', 'physique-myths:b10', 'women:b01'], from: 'trials of lifting in men and women' },
  { id: 'body-fat-scale', ask: 'how accurate is my body fat scale|inbody test is accurate|my scale shows 28 percent body fat|body fat percentage different on every machine|how to measure body fat at home|smart scale muscle mass reading',
    say: `**Read it as a rough band, not as a number.** In one test a home scale was about 6 percentage points off on average, and none of three devices followed 12 weeks of change well.

- **It shifts** with water, food and the time of day.
- **Use instead:** your average weight, your waist every four weeks, your lifts and photos.
- **Weight and waist fall, lifts hold?** Then most of what you lose is fat.

What does your waist do since last month?`, src: ['weight-change-answers:b20', 'body-fat-lean:b11', 'body-fat-lean:b12'], from: 'a test of three scanners against DEXA in 93 people' },
  { id: 'measure-waist', ask: 'how do i measure my waist, arms or calves, and how often|how do i measure my waist correctly|how often to take body measurements|where to measure waist with tape|measuring tape chest arms how often|my waist measurement changes every day',
    say: `**Same spot, same tape, in the morning before eating, every four weeks.** More often only shows the error.

- **Stand relaxed** and breathe normally. Do not pull your belly in.
- **Tape flat on the skin,** not pressing into it.
- **Take three readings** and write down the middle one.
- **A change of 1 to 2 cm is no change yet.** Several centimetres over months are.

When you gain muscle, every three months is enough. If a number decides your mood or your meals, stop measuring and tell me.`, src: ['body-measurements:b12', 'body-measurements:b16', 'body-measurements:b06', 'body-measurements:b18', 'body-measurements:b23', 'body-measurements:b19'], from: 'a study of home measurements in 41 women, and Levlofit\'s own coaching guidance' },
  { id: 'waist-limit', ask: 'is my waist too big|what is a healthy waist size|my waist is 95 cm is that bad|what should my waist size be for good health|safe waist size for indian men|safe waist size for indian women|does belly fat raise my risk of diabetes|waist limit for health',
    say: `**For Indian adults the line is 90 cm for men and 80 cm for women.** From there on, diabetes and heart disease are more common. It is a sign, not a diagnosis.

- **Measure halfway** between your lowest rib and the top of your hip bone, relaxed, after breathing out. Take three readings and use the middle one.
- **Over the line?** Next time you see a doctor, ask whether to check your blood pressure, sugar and cholesterol.
- **What you can do:** keep your training, walk every day, and lose weight slowly if your weight is high too.

The line does not count in a pregnancy. You can write your waist down in Progress; it is optional.`, src: ['body-measurements:b09', 'body-measurements:b12'], from: 'Misra and Shrivastava 2013, with the consensus limits for Asian Indians' },
  { id: 'photos', ask: 'how to take progress photos|how often should i take progress pictures|i look the same in photos|progress pictures show no change|best time for progress photo',
    say: `**Take one every four weeks, and compare only after three to six months.** One month is often smaller than the error of the photo.

- **Same room, light and time of day.** Light changes a picture most.
- **Phone on a fixed place,** same height and distance.
- **Relaxed, every time,** and not after training.
- **Keep the ones you dislike too.** You can never retake the first.

For whether the plan works, your log answers sooner. If you check photos or the mirror again and again, take a break from it. When did you take your last one?`, src: ['progress-photos:b07', 'progress-photos:b10', 'progress-photos:b11', 'progress-photos:b13', 'progress-photos:b19'] },
  // ---- flexibility and recovery ----
  { id: 'touch-toes', ask: 'how to touch my toes|how to become more flexible|stiff hamstrings how to loosen|how to improve flexibility|how to do a full split|tight hips stretches|how to improve ankle mobility', loads: ['lowerBack'],
    say: `**Lift through the full range and add a short stretch for the one place that stops you.** In 55 studies, lifting made people about as flexible as stretching did.

- **For your toes:** light Romanian deadlifts, slowly, as low as your back stays flat.
- **Then hold a gentle stretch.** Into pain is not better.
- **Use the new range** in your next sets, so you keep it.
- **Test after six to eight weeks,** not every day. Expect months.

Sharp pain, or pain that runs down the leg: stop, and have it checked. What do you want the range for?`, src: ['mobility-flexibility:b06', 'mobility-flexibility:b16', 'mobility-flexibility:b18', 'mobility-flexibility:b20', 'mobility-flexibility:b24'], from: 'a review of 55 studies on lifting and flexibility' },
  { id: 'recovery-tools', ask: 'is foam rolling useful|do massage guns work|should i take an ice bath after gym|are ice baths good for recovery|does massage help muscles grow|best way to recover faster|compression sleeves for recovery',
    say: `**Sleep, food and the right amount of training recover you. The tools only make you feel less sore.**

- **Foam roller or massage gun:** fine for comfort, a minute or two per area. The effect is small.
- **Ice baths after lifting:** do not make them a habit. Regular cold baths at 15 °C or below made strength gains smaller.
- **A quick cold shower** you enjoy is not what was tested.
- **Heart condition?** Ask your doctor before any cold bath.

Before you buy something: do you sleep 7 hours and reach your protein?`, src: ['recovery-tools:b03', 'recovery-tools:b05', 'recovery-tools:b17', 'recovery-tools:b21', 'yoga-and-pilates:b10', 'yoga-and-pilates:b09', 'sleep-guide:b03'], from: 'a review of eight articles on cold baths and a meta-analysis of foam rolling' },
  { id: 'pilates', ask: 'is pilates enough|pilates or gym which is better|does pilates build muscle|pilates for weight loss|reformer pilates benefits',
    say: `**Pilates is a good way to move, but keep lifting beside it.** In a review of 16 studies it did about as well as other exercise for strength, balance and flexibility, on weak evidence.

- **If you enjoy it:** one or two classes a week are a fine extra.
- **Still needed:** two strength sessions where the weight or the reps go up, and some cardio.
- **For weight loss,** your food decides, not the class.
- **Pregnant, or with osteoporosis or eye trouble?** Ask your doctor which positions to leave out.

How many days would you like to do it?`, src: ['yoga-and-pilates:b06', 'yoga-and-pilates:b07', 'yoga-and-pilates:b11', 'start-here:b02'], from: 'a review of 16 studies on Pilates' },
  { id: 'naps', ask: 'are naps good after training|should i nap before gym|how long should i nap|afternoon sleep is it bad for fitness|can i nap to make up for bad sleep',
    say: `**Yes, 20 minutes is enough.** After a short night it helped people as much as 90 minutes, mostly for feeling sharp; for strength the results are mixed.

- **Keep it early,** so you still fall asleep at night.
- **Leave about 30 minutes** to wake up before you train.
- **It does not replace the night.** Aim for 7 or more hours, and go to bed earlier if you are often short.

How many hours did you get last night?`, src: ['sleep-guide:b14', 'sleep-guide:b03', 'sleep-guide:b07'], from: 'a review of 25 sleep studies in athletes' },
  { id: 'weekend-sleep', ask: 'can i catch up on sleep on weekends|i sleep 5 hours on weekdays and 10 on sunday|sleep debt recovery on weekend|sleeping more on sunday enough',
    say: `**Extra sleep on the weekend helps a little, but it does not fully repay the week.** The advice is 7 or more hours, regularly.

- **Start with bedtime:** 30 minutes earlier on work days does more than a long Sunday.
- **Keep your wake time close** to the same, also on Sunday.
- **After a short night** you can train. Expect a little less, and leave new lifts for another day.

What keeps you up on weekdays?`, src: ['sleep-guide:b22', 'sleep-guide:b03', 'sleep-guide:b20', 'sleep-guide:b14', 'recovery:b14'], from: 'American Academy of Sleep Medicine' },
  { id: 'stress', ask: 'what helps against stress, and how do i train with exams or a busy time|work stress is killing my workouts|exam time how to train|too much stress no energy for gym|how to train during exams|very busy month at work should i stop gym|stressed and skipping gym',
    say: `**Cut the sets, keep the days.** What stress really costs you is missed sessions, and the habit protects you.

- **Do the first move or two** of each session, then go home.
- **Repeat your weights;** no records this month.
- **Protect sleep first,** then regular meals with protein.
- **Put the sets back** when the hard weeks are over.

Tell me which weeks are hard, and I make today's session lighter if you want. If you feel low or worried most days for weeks, please talk to someone you trust or a doctor. How long will it last?`, src: ['stress-management:b11', 'stress-management:b12', 'stress-management:b16', 'stress-management:b18', 'stress-management:b03'], from: 'a review of 55 studies on stress and activity' },
  { id: 'habits', ask: 'how to stay consistent with gym|i always quit after two weeks|how to make exercise a habit|how long does it take to form a habit|i start and stop every time|how to be disciplined|21 days habit true',
    say: `**Make it smaller and tie it to a fixed time.** A habit took a median of 59 to 66 days in studies, and up to 335 for some, so quitting at two weeks is just too early.

1. **Pick two days and a time** you choose yourself, right after something you already do.
2. **Write down what usually stops you,** and what you do then. "Late from work: 15 minutes at home."
3. **One missed session** is one missed session. Train at the next planned time.
4. **Add nothing new** for two months.

What stopped you the last time?`, src: ['sustainable-habits:b03', 'sustainable-habits:b08', 'sustainable-habits:b12', 'sustainable-habits:b15', 'staying-consistent:b06'], from: 'a review of 20 studies with 2,601 people' },
  { id: 'goal-setting', ask: 'how to set a fitness goal|what goal should i set|i do not know what my goal should be|is my goal realistic|set a target for this year fitness|new year fitness resolution',
    say: `**Set a goal you can do, not only one you can wish for.** "I train on Monday and Thursday at 7" is in your hands; "6 kg of muscle by June" is not.

- **The action, and when.** Planning it and planning for what stops you both have support.
- **Your own reason,** best one that lasts longer than a photo.
- **How you will know:** a lift, your average weight, a run. Bigger than its error.
- **Your small week,** ready for illness, travel and exams.

Fat loss is the one result with a pace: about 0.5 to 1% of your weight a week. What would you like to be able to do in three months?`, src: ['goal-setting:b05', 'goal-setting:b14', 'goal-setting:b12', 'goal-setting:b18', 'goal-setting:b09'], from: 'a review of ten habit programmes, and Levlofit\'s own coaching guidance' },
  // ---- women and age ----
  { id: 'cycle-training', ask: 'should i train according to my cycle|cycle syncing workouts|luteal phase workout plan|follicular phase training heavy|train differently in each cycle phase', not: ['pregnancy'],
    say: `**You need no special plan for each phase.** The cycle has not been shown to change strength or muscle gains in a way that matters.

- **Train by how you feel.** On days with strong symptoms, less weight or a shorter session.
- **On good days, train as planned.** No phase needs you to stop.
- **Write down** energy and mood for a few months if you want to see your own pattern.

**See a doctor** if periods stop or become irregular. That is not a normal result of training. How do you usually feel in the first days?`, src: ['womens-training:b03', 'womens-training:b05', 'womens-training:b07', 'women:b06'], from: 'an umbrella review and a meta-analysis of 78 studies on the menstrual cycle' },
  { id: 'menopause', ask: 'training after menopause|menopause weight gain what exercise|strength training for women over 50|exercise for bones after menopause|perimenopause workout', hard: true,
    say: `**Lift two or three days a week, and make it heavier over the months.** After menopause training has a small but real effect on bone density, and it keeps your muscle.

- **Strength:** squat or stand up from a chair, push, pull, and lift from the floor.
- **On your feet:** brisk walking or steps, beside the weights.
- **Balance:** a few minutes on three days, near a wall.
- **Protein at every meal.**

Thin bones, or a break after a small fall? Then ask your doctor before you lift heavy. Hormone treatment is a question for your doctor too. Have you lifted before?`, src: ['womens-training:b12', 'womens-training:b13', 'strong-for-life:b10', 'strong-for-life:b11', 'strong-for-life:b20', 'strong-for-life:b18'], from: 'a meta-analysis of 75 studies with 5,300 women after menopause' },
  { id: 'start-older', ask: 'how does an older person (55+) get stronger or start training|is it too late to start gym at 50|can a 60 year old start lifting weights|my father is 65 what exercises|start exercise after 60|best exercise for old people|gym for senior citizens|started at 45 can i build muscle', hard: true,
    say: `**It is never too late: older adults gain strength well.** Lift on two or three days, and add balance.

**A first session:**
- Stand up from a chair, 3 x 10
- Push-ups against a wall, 3 x 10
- Rows with a band or a dumbbell, 3 x 12
- Steps onto a low step, 2 x 8 each leg

- **Balance on three days:** stand on one leg near a wall, 20 to 30 seconds each side.
- **Warm up longer,** about 10 minutes, and leave 48 hours between hard sessions for the same muscles.
- **Heart, lung, kidney or metabolic disease, or chest pain or breathlessness with little effort?** Doctor first.

Is this for you or for someone in your family?`, src: ['over-40:b01', 'over-40:b09', 'strong-for-life:b15', 'strong-for-life:b11', 'strong-for-life:b20'], from: 'National Strength and Conditioning Association and World Health Organization' },
  { id: 'balance', ask: 'how to improve balance|balance exercises at home|i lose balance on one leg|exercises to prevent falls',
    say: `**Practise it on three days a week, a few minutes each time.** Exercise cut falls in older people living at home by 23%.

- **Stand on one leg,** near a wall or chair, 20 to 30 seconds each side.
- **Walk heel to toe,** 10 steps in a straight line.
- **Stand up from a chair** without your hands, 10 times.
- **Step onto a low step** and down, 8 times each side.

Keep something to hold within reach. New dizziness, or several falls? That is one for the doctor. Which of these is hardest for you?`, src: ['strong-for-life:b10', 'strong-for-life:b11', 'strong-for-life:b12'], from: 'a Cochrane review on falls' },
  // ---- food ----
  { id: 'count-calories', ask: 'do i need to count calories|is calorie counting necessary|how to lose weight without counting calories|i hate tracking food|weighing food every day is tiring|how to eat right without an app',
    say: `**No, your plate can do most of it.** Count only when your weight does not follow the plan.

- **Half the plate** vegetables and fruit, **a quarter** roti, rice or millets, **a quarter** dal, paneer, curd, eggs or soya.
- **Your hand as a measure:** a palm of protein, a fist of rice, a thumb of oil or ghee.
- **Watch what hides:** oil, drinks, snacks and weekends.
- **Weigh yourself** most mornings and look at the week's average.

No change for three weeks? Then write down everything for two to three weeks, and we see where it goes. Which meal is the hardest for you?`, src: ['healthy-plate:b01', 'healthy-plate:b16', 'weight-change-answers:b03', 'weight-change-answers:b04', 'body-weight:b03', 'weight-change-answers:b28'] },
  { id: 'logging-food', ask: 'should i weigh food raw or cooked|raw or cooked weight for rice|how to log homemade food|how to log restaurant food calories|how to estimate calories of outside food|how to count calories of a mixed curry',
    say: `**Weigh it the way the entry says, and stay with one way.** Rice, dal and oats take up water, so the same food weighs far more after cooking.

- **At home:** raw weight is the more exact one. Divide the pot by the number of plates.
- **Add the oil and ghee.** That is what most people forget.
- **Outside:** log the closest dish, and count a restaurant bowl as more than one serving. You cannot see the oil.
- **Do not chase the exact number.** Your average weight over weeks corrects it.

Which dish do you want to log?`, src: ['healthy-plate:b16', 'healthy-plate:b06', 'weight-change-answers:b03', 'weight-change-answers:b06', 'healthy-plate:b03'] },
  { id: 'eating-out', ask: 'what do i order at a restaurant, party or office|what to order at a restaurant|eating out while dieting|how to eat healthy at a restaurant|office party food what to choose|i eat outside every day how to manage|healthy options in dhaba',
    say: `**Find the protein first, then go easy on the oil.** One restaurant meal is only a small part of your week.

- **Protein:** pick the dish with dal, chana, paneer, tofu, curd, eggs, chicken or fish that you eat.
- **Cooking:** tandoori, grilled or dry dishes before deep-fried ones and rich gravies.
- **Drinks:** water or buttermilk. Sweet drinks add a lot without filling you.
- **Add** a salad or a vegetable, and stop when you are comfortable.
- **Do not arrive starving,** and do not skip meals to save up.

Where do you eat most often? I can suggest an order.`, src: ['eating-out:b10', 'eating-out:b11', 'eating-out:b05', 'healthy-plate:b09'] },
  { id: 'wedding-festival', ask: 'wedding season how to manage diet|diwali sweets and my diet|festival food how to control|going to a wedding this week food|ate too much during festival|gained weight after diwali|holiday eating plan',
    say: `**Enjoy the day, and be back at your next meal.** One day says little; how you react to it costs more than the food.

- **Before:** eat normally, with protein. Do not starve for it.
- **There:** take what you really want, sit down, and stop when you are comfortable.
- **After:** your usual food at the next meal, not next Monday. No punishment training.
- **The scale:** higher for some days from salt, water and food still in you. Look at the week's average again after a week.

A long season with many events? Keep your two or three sessions, and choose the days that matter to you. Which event is next?`, src: ['eating-out:b04', 'eating-out:b05', 'eating-out:b11', 'eating-out:b17', 'eating-out:b21'] },
  { id: 'travel-food', ask: 'what to eat while travelling|food on a train journey|travelling for work how to eat protein|protein during travel|hotel food how to stay on track',
    say: `**Carry your own protein and take the best that is there.** An imperfect meal beats a missed one.

- **Pack:** roasted chana, peanuts, or protein powder in a shaker if you use it.
- **At each stop:** the protein first, then a vegetable or fruit.
- **Drink water,** more than you think on a travel day, and leave the sweet drinks.
- **Walk** when you can. You sit all day otherwise.
- **Ignore the scale** for some days afterwards.

How long are you away, and do you have a kitchen there?`, src: ['eating-out:b17', 'eating-out:b24', 'eating-out:b25', 'eating-out:b29'] },
  { id: 'keep-it-off', ask: 'how to keep the weight off|afraid of gaining the weight back|what to do after reaching my goal weight|i lost 10 kg how to maintain|weight comes back after every diet|how to stop dieting without regaining', hard: true,
    say: `**Keep your new habits and bring the food up in small steps.** Your appetite grows as you lose weight, so do not "come off" the diet in one day.

- **Add 100 to 200 kcal a day,** wait two weeks, and look at your average weight. Then the next step, until it holds.
- **Keep lifting,** and keep the protein in every meal.
- **Keep weighing** a few mornings a week. Act when the average climbs for three weeks, not after one party.
- **A lighter body needs less,** about 30 kcal a day for each kg you lost, and you are hungrier. That is normal.

Set "stay fit" as your goal in Your plan, so your target follows. What do you weigh on average now?`, src: ['healthy-plate:b14', 'weight-change-answers:b17', 'weight-change-answers:b24', 'weight-change-answers:b28', 'body-weight:b17', 'building-a-week:b10'], from: 'research on energy use after weight loss, and Levlofit\'s own coaching guidance' },
  { id: 'diet-break', ask: 'i am dieting since 4 months should i take a break|what is a diet break|tired of dieting|can i eat at maintenance for some weeks|dieting for so long i am exhausted|refeed days', hard: true,
    say: `**After 8 to 12 weeks of losing, a few weeks at maintenance are a fair rest.** It is a coaching habit, not proven to make you lose faster.

- **Eat about what you use** for two or three weeks: mostly more roti, rice and fruit.
- **Keep your protein and your sessions** as they are.
- **Expect the scale to jump** a little at first. That is water and food.
- **Then go on,** with a slower pace if you were hungry all day.

Losing faster than planned, or your lifts fall for weeks? Then take it now. How long have you been losing, and how much?`, src: ['weight-change-answers:b22', 'under-eating:b05', 'calories-body-composition:b11'] },
  { id: 'low-carb', ask: 'low carb or low fat which is better|should i cut carbs to lose weight|high protein low carb diet|is low carb diet good|carbs or fat what to reduce|best diet for weight loss', not: ['diabetes', 'kidney', 'pregnancy'],
    say: `**The better one is the one you can keep.** With the same calories and protein, people lost about the same weight on very different amounts of carbs and fat.

- **Protein first,** at every meal.
- **Then split the rest** as you like it. Rice and roti can stay; the portion counts.
- **Keep some fat:** at least about 0.6 g per kg of your weight a day.
- **If you train hard or run,** carbs make the sessions easier.

Your plan's numbers already work this way. Which food would you miss most? Then we keep that one.`, src: ['weight-change-answers:b26', 'nutrition-myths:b03', 'nutrition-myths:b15'], from: ISSN },
  { id: 'too-little', ask: 'i eat only 1000 calories and still not losing|am i eating too little|is 1200 calories enough|i skip meals and feel weak|starvation mode is it real|eating very less but weight not going down',
    say: `**Do not go lower.** Eating too little for long costs muscle, energy and health, and "starvation mode" is not what stops the scale.

- **Most often the food is more than it seems.** Ten people who said they ate very little had written down only about half.
- **So write down everything** for two to three weeks: oil, drinks, bites, weekends.
- **Eat your target,** not less. It never goes below what your body uses at rest.

**See a doctor** if your periods stop or change, you faint, you often feel cold, or you truly eat little for months and nothing moves. What did you eat yesterday, from morning to night?`, src: ['under-eating:b01', 'under-eating:b03', 'under-eating:b05', 'weight-change-answers:b04', 'weight-change-answers:b17', 'weight-change-answers:b18', 'calories-body-composition:b30'], from: 'Lichtman, New England Journal of Medicine, 1992' },
  { id: 'how-much-water', ask: 'how much water should i drink a day|is 4 litres of water good|can i drink too much water|water during workout how much|does drinking water help weight loss|kitna paani pina chahiye|is drinking 5 litres water dangerous', not: ['kidney'],
    say: `**Drink across the day, more in heat and around training; no one number fits everyone.** Pale yellow urine tells you it is enough.

- **Tea, milk, dal and curd count too.** The goal in the app is a reminder, not a rule.
- **In a normal session,** drink when you are thirsty.
- **Over 90 minutes, or in real heat:** drink on a plan, with some salt.
- **Too much is dangerous:** never drink so much that you weigh more after training than before. Headache, nausea and confusion after lots of water are an emergency.

Heart trouble, or told to limit fluids? Then your doctor's number counts. How much do you drink now?`, src: ['hydration:b18', 'hydration:b19', 'hydration:b20', 'hydration:b07', 'hydration:b12', 'hydration:b27'], from: 'studies of hydration in exercise' },
  { id: 'electrolytes', ask: 'do i need electrolytes when i sweat|do i need electrolytes|should i drink electrolyte powder in gym|are sports drinks good|ors after workout|gatorade for gym|salt water before workout', not: ['hypertension', 'kidney'],
    say: `**For a normal gym session, water is enough.**

- **Long session, heavy sweat or real heat:** nimbu paani with a little salt, or an ORS-style drink. That is cheap and does the job.
- **More than about 90 minutes of cardio:** fluid, salt and some carbs.
- **Trying to lose fat:** remember that sports drinks have calories.
- **Cramps:** more salt is not proven to stop them.

With high blood pressure, or kidney or heart disease, ask your doctor before you add salt. How long are your sessions?`, src: ['hydration:b27', 'hydration:b28', 'hydration:b24'], from: 'studies of hydration in exercise' },
  // ---- supplements ----
  { id: 'creatine-how', ask: 'how to take creatine|when should i take creatine|how much creatine per day|do i need a loading phase for creatine|creatine before or after workout|creatine on rest days|which creatine is best|is creatine worth it', not: ['kidney', 'pregnancy', 'hypertension', 'diabetes', 'thyroid'],
    say: `**3 to 5 g of creatine monohydrate a day, at any time you will remember.** It is the one supplement with strong evidence for hard, short efforts and muscle.

- **Every day,** also on rest days. Your stores fill slowly.
- **No loading needed.** It only fills them faster.
- **Expect a small rise on the scale** at first. That is not fat.
- **Buy plain monohydrate,** one ingredient, from a proper seller.

It is optional: training, food and sleep do more. With kidney disease, another illness, medicine or pregnancy, ask your doctor first. Do you reach your protein on most days?`, src: ['supplements-guide:b06', 'supplements-guide:b08', 'supplements-guide:b09', 'supplements-guide:b31', 'supplements-guide:b35'], from: `${ISSN}, creatine` },
  { id: 'creatine-effects', ask: 'creatine side effects|what are the side effects of creatine|does creatine cause cramps|is creatine harmful', not: ['kidney', 'pregnancy', 'hypertension', 'diabetes', 'thyroid'],
    say: `**A small rise in weight at first is the one side effect that studies report.** It is not fat.

- **Cramps and dehydration:** studies in athletes found no sign that creatine causes them.
- **How long is it safe?** Healthy people took it for up to 5 years in studies without harm. Several authors of that review work with makers of creatine, so I tell you that too.
- **Keep to 3 to 5 g a day** of plain creatine monohydrate.

With kidney disease, another illness, medicine or pregnancy, ask your doctor first. If something feels wrong after you start, stop and tell your doctor. Are you thinking of taking it?`, src: ['supplements-guide:b06', 'supplements-guide:b07', 'supplements-guide:b08', 'supplements-guide:b09'], from: `${ISSN}, creatine` },
  { id: 'pre-workout', ask: 'should i take pre workout|is pre workout safe|how much caffeine before gym|best pre workout drink|is pre workout powder bad|how many mg caffeine', not: ['hypertension', 'pregnancy', 'kidney'],
    say: `**You do not need one: coffee or tea about an hour before does the same job.** Caffeine helps endurance most, and strength a little.

- **Start small.** For healthy adults up to 200 mg at once and 400 mg in a day raise no concern, with all your tea and coffee counted.
- **Not in the evening.** Half of it is still in you 4 to 6 hours later, and lost sleep costs more than it gives.
- **Leave powders that hide their doses.** You cannot judge them.
- **Racing heart, shaking or worry?** Then less, or none.

When do you train?`, src: ['supplements-guide:b11', 'supplements-guide:b12', 'supplements-guide:b13'], from: `${ISSN}, caffeine` },
  { id: 'other-supplements', ask: 'do ashwagandha and other herbal supplements work|does ashwagandha work|is ashwagandha good for muscle|do testosterone boosters work|how to increase testosterone naturally|collagen powder worth it|is citrulline useful|is glutamine useful|beta alanine worth buying|shilajit for gym', not: ['pregnancy', 'thyroid', 'kidney'],
    say: `**You need none of them.** This is what the studies show:

- **Ashwagandha:** a little more strength and sleep in small trials. Long use is poorly studied; not in pregnancy, or with thyroid or liver disease unless your doctor agrees.
- **Testosterone boosters:** of 50 products only about 1 in 4 had any data behind it.
- **Glutamine:** no convincing evidence that it adds muscle.
- **Citrulline, beta-alanine:** at most a small help in hard, short efforts.
- **Collagen:** did not beat better protein for muscle, and is made from animals.

Sleep, enough food and lifting do more than any of these. Which one were you about to buy?`, src: ['supplements-guide:b26', 'supplements-guide:b29', 'supplements-guide:b25', 'supplements-guide:b35'], from: 'trials and reviews of each supplement' },
  { id: 'fake-protein', ask: 'how to check if my protein powder is original|is my whey fake|which protein brand is good in india|are protein powders safe|heavy metals in protein powder|how to choose a protein powder',
    say: `**Look for an independent lab test, one main ingredient and a normal seller.** The label alone is no proof.

- **In a test of 34 powders sold in India,** 15 of 18 medical ones were more than 5% off their label. Metals turned up in 25% of the sports powders.
- **Leave blends** that hide each dose, and anything that promises fast results.
- **Compare the price per gram of protein** with dal, soya, curd or milk first.
- **You do not need one** if your meals reach your protein.

I name no brand. How much protein is still missing on a normal day?`, src: ['supplements-guide:b31', 'supplements-guide:b15', 'supplements-guide:b29'], from: 'a test of 34 protein powders sold in India' },
  { id: 'detox', ask: 'detox water for weight loss|does a juice cleanse work|jeera water burns fat|lemon honey water for fat loss|apple cider vinegar for weight loss|detox diet good or bad|turmeric water fat loss', not: ['diabetes'],
    say: `**No drink removes toxins or melts fat.** No convincing research shows it for any detox product, and some are unsafe.

- **What makes you lose fat** is eating a little less than you use, for weeks.
- **Like the taste?** Then drink it without sugar or honey. It is a drink, not a treatment.
- **Better in the morning:** water, and a breakfast with protein.
- **A juice cleanse** takes away protein, just what protects your muscle.

What do you usually have for breakfast? That is where I would start.`, src: ['supplements-guide:b29', 'nutrition-myths:b03', 'calories-body-composition:b03', 'healthy-plate:b24'] },
  // ---- everyday questions the practice set showed no topic for (2026-12-30) ----
  { id: 'short-nights', ask: 'i sleep only 4 to 6 hours, how do i keep my energy and train|i sleep 4 hours a night how do i have energy|working 12 hours and sleeping 5 hours exhausted daily|short nights and still want to train|little sleep because of work what routine|kam neend me energy kaise rakhe',
    say: `**More sleep comes first: no routine, food or coffee replaces it.** Adults need 7 or more hours a night, so the most useful change is an earlier time in bed.

- **Tonight:** go to bed 30 minutes earlier than usual, and keep the same time to get up. Add another 30 minutes next week.
- **After a short night you can still train.** One night of 6 hours or less costs about 3% of your strength, and more on tasks that need skill. Train earlier in the day if you can, and learn no new lift that day.
- **Two short full-body sessions a week** are enough while you sleep this little. Walk on the other days.
- **A nap of 20 minutes** makes you sharper. Allow about 30 minutes to wake up before you train.
- **Coffee and tea early:** the last cup about 9 hours before bed. In a review of studies, a cup later than that still cost sleep.

**See a doctor** if you cannot sleep for several weeks although you have the time, if you snore loudly or gasp at night, or if you fall asleep without meaning to. What keeps you up: work, the phone, or lying awake?`, src: ['sleep-guide:b03', 'sleep-guide:b07', 'sleep-guide:b14', 'sleep-guide:b19', 'sleep-guide:b20', 'sleep-guide:b24', 'supplements-guide:b23', 'supplements-guide:b12', 'breaks-and-illness:b19'], from: 'a statement of two American sleep societies (2015), a review of 77 studies on sleep loss and a review of 25 sleep studies in athletes. The 30-minute steps are our own coaching guidance' },
  { id: 'walk-at-work', ask: 'how do i fit a walk or more movement into my office day or lunch break|how can i walk in my lunch break|20 minute walk at lunch|i sit all day how do i move more|busy office worker how to get more steps|office me walk kaise kare',
    say: `**Eat first, then walk ten minutes, and walk the other ten after dinner.** That splits a longer walk into two that fit any day.

- **Long lunch break:** eat, then walk ten minutes away from your desk and ten back.
- **Short lunch break:** ten minutes after the meal is enough. Do the rest after dinner or on the way home.
- **No break at all:** take calls standing, pace while you talk, and use the stairs for a few floors.
- **Set a reminder** for the end of your meal, so it does not depend on your mood.

From a low start, every extra thousand steps counts most. People who walk more tend to live longer, which is a link and not proof. In two small studies, a brisk half hour soon after eating also gave a lower peak in blood sugar.

How long is your break, and is there somewhere to walk?`, src: ['daily-steps:b03', 'daily-steps:b04', 'daily-steps:b06', 'daily-steps:b08'], from: 'a meta-analysis on daily steps (2022) and two small studies on walking after meals. The minutes in your break are our own coaching guidance' },
  { id: 'start-cardio', ask: 'how do i start cardio or get fitter, a beginner cardio plan|beginner cardio routine|improve my cardio as a beginner|i want to add cardio but cannot run long|workout plan to improve my cardio and stamina|cardio kaise shuru kare',
    say: `**Start with three sessions a week at a pace where you can still talk, and make them longer before you make them harder.**

| Weeks | Three days a week | How it should feel |
|---|---|---|
| 1 and 2 | 15 to 20 minutes of brisk walking or easy cycling | 5 or 6 out of 10 |
| 3 and 4 | 30 minutes | 5 or 6 out of 10 |
| 5 to 8 | 30 minutes. If you want to run: 1 minute of jogging, 2 minutes of walking, in turn | you can still speak in sentences |

- **Where it leads:** 150 minutes of moderate activity a week. 75 hard minutes count the same.
- **Hard intervals** only after a few weeks of easy training.
- **Keep your strength sessions,** on other days or before the cardio.

**Stop and see a doctor** for chest pain, dizziness or unusual breathlessness. Which do you like most: walking, cycling, swimming or running?`, src: ['cardio-intensity:b03', 'cardio-intensity:b06', 'cardio-intensity:b09', 'cardio-intensity:b14', 'endurance-training:b07', 'endurance-training:b08', 'endurance-training:b13', 'endurance-training:b23', 'strong-for-life:b15'], from: 'the WHO guideline on physical activity (2020). The weeks and steps are our own coaching guidance' },
  { id: 'cardio-back', ask: 'how do i get back to running or cardio after a break|slowly reintroduce cardio after months off|start running again after a break|i lost my stamina after a break|weak after one run after months without training|break ke baad running kaise shuru kare', hard: true, loads: ['knee', 'ankle'],
    say: `**Come back with half of what you ran before, and at a pace where you can still talk.** Feeling weak after the first run is normal, because the work is new again.

- **Week 1:** three sessions, half your old distance. If you cannot run that far, jog 1 minute and walk 2 minutes, in turn.
- **Week 2:** 30% less than before the break.
- **From week 3:** your old distance. Add only a little to your longest run, at most about 10% in a month.
- **All of it easy** in the first weeks. Hard intervals come after a few weeks of easy training.
- **Off more than a few months?** Stay longer in week 1. No study gives the exact steps.

If you stopped because of an illness or an injury, ask your doctor first. How far did you run before the break?`, src: ['breaks-and-illness:b07', 'breaks-and-illness:b08', 'breaks-and-illness:b21', 'endurance-training:b13', 'endurance-training:b15', 'endurance-training:b17', 'endurance-training:b23'], from: 'the advice of two associations of strength coaches (2019), written for college athletes, and a study of more than 5,200 runners. The steps for you are our own coaching guidance' },
  { id: 'sport-warmup', ask: 'give me a warm-up before a game, a run, yoga or training|warm up routine for badminton|simple warm up routine|warm up before yoga|mobility warm up before workout|khelne se pehle warm up',
    say: `**About 10 minutes: first get warm, then move the joints you will use, then start the real thing slowly.**

1. **Get warm, about 5 minutes:** walk fast or march on the spot, then a little faster.
2. **Move, 4 to 6 minutes:** 10 arm circles each way, 10 leg swings on each side while holding a wall, 10 slow bodyweight squats as deep as is comfortable, and 10 turns of your upper body.
3. **Start slowly:** for a game, 5 minutes of easy rallies or passes before you play for points. For running, walk and jog. For yoga, begin with the gentlest poses. For lifting, do light sets of the first move.

- **No long held stretches just before a fast game.** Holding one for 60 seconds or more made people slower and weaker for a while.
- **It makes you play better.** That it prevents injuries is not proven. Strength training is the better protection.
- **Leave out a move that hurts.** After a long time without sport, play half as long as you would like for the first two weeks.

What are you warming up for?`, src: ['warmup-mobility:b04', 'warmup-mobility:b09', 'warmup-mobility:b11', 'warmup-mobility:b12', 'warmup-mobility:b13', 'warmup-mobility:b18', 'breaks-and-illness:b08', 'over-40:b09'], from: 'a comparison of 35 studies on stretching before sport (2023) and six trials of strength training and injuries (2018). The moves are our own coaching guidance' },
  { id: 'yoga-older', ask: 'is yoga and light cardio good for me or an older person, how do we do it safely|yoga and light cardio for my mother|gentle exercise for an older person with weak hips|can an older parent do yoga|yoga with my parents at home|buzurg ke liye yoga',
    say: `**Yes, gentle yoga and brisk walks suit almost everyone, and older people too.** In 12 studies, yoga made older people stronger, steadier and more flexible. It trains the heart little, so the walk belongs with it.

- **Three days a week, 20 to 30 minutes of walking** at a pace where you can still talk.
- **Ten minutes of gentle yoga** on those days: cat-cow, side bends on a chair, and slow turns of the upper back. Hold a wall or a chair.
- **For the hips:** small ranges only. Leave out deep lunges, cross-legged sitting and wide splits as long as a hip is sore.
- **From 65, add balance and strength** on 3 days: stand on one leg beside a support, 20 to 30 seconds each side, and stand up from a chair 10 times.

**Ask the doctor first** with osteoporosis, a new hip, high blood pressure that is not controlled, glaucoma or a recent eye operation, or if a hip hurts at rest. Does the hip hurt now, or is it only stiff?`, src: ['yoga-and-pilates:b03', 'yoga-and-pilates:b04', 'yoga-and-pilates:b11', 'yoga-and-pilates:b14', 'over-40:b03', 'strong-for-life:b10', 'strong-for-life:b11', 'strong-for-life:b15', 'yoga-and-pilates:b16'], from: 'an analysis of 12 studies of yoga in older people (2021) and the WHO guideline (2020). The moves are our own coaching guidance' },
];
