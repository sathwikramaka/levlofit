// Checked answers to the questions gyms argue about (test round 2026-12-24: the free AI got a third of these wrong:
// "soya lowers testosterone", "jaggery in the same quantity as sugar" to someone with diabetes, invented percentages).
// Every sentence with a figure or a finding was read in the source named under it. Two uses:
//   commonAnswer  the whole message is one of these questions, in any wording: the answer below, no AI
//   commonFacts   the message touches one of them: the fact goes to the AI, which then has no need to guess
// A new entry needs a source that was opened and says it. Without one, leave the topic out.
import { spelled } from './session-table.ts';

type Topic = {
  id: string;
  need: RegExp[]; // all of them must be in the message
  not?: RegExp;
  words: string; // what the message may be made of, next to FILL; any other word and the AI answers
  fact: string; // for the AI: short, the free limit counts every word
  answer?: string;
  other?: string; // the answer for someone who cannot eat what the first one names
  anyone?: boolean; // the answer is also right with a saved condition
  source: string;
};

// Words that change nothing about what is asked. No negation, no number, no body part, no condition.
const FILL = new Set(`a an the i me my we you your is are am be do does did can could should shall will would need to of for in on at it its it's this that these those
 and or so if but than then as with what what's which when how why who whether much many often long good bad better best worse worst right wrong ok okay okey fine safe true really actually
 just only even still also very too ever always every each any all some more most less day days daily week weeks weekly month a.m have has had having get gets getting got make makes take takes taking
 use using used help helps helpful work works working worth necessary needed important matter matters useful idea people person someone everyone body tell say about know want like think please explain
 there here from by after before during while going go goes coach bro levlofit app ideal recommended recommend normal enough start one thing things way ways hi hey hello thanks today now myth fact doing done
 kya hai hota kitna kitne kitni chahiye karna sahi kaise`.split(/\s+/));

export const COMMON: Topic[] = [
  {
    id: 'powder-kinds', need: [/\b(?:whey|pea|soya?|yeast|plant|vegan)\b.*\b(?:proteins?|powders?|whey)\b|\bprotein powders?\b/, /\b(?:which|better|best|good|same|or|vs|versus|difference|choose|work)\b/],
    words: 'which protein proteins powder powders should i buy choose take use is are pea soy soya whey yeast plant vegan based as good better best than or vs versus the same difference between and what muscle muscles build building gain growth work works for me kind type one does do',
    not: /\b(?:when|before|after|kidneys?|safe|much|many|scoops?|brand|cheap\w*|milks?|tofu|chunks?)\b/,
    fact: 'Protein powders: soy gave about the same muscle and strength gains as whey in training studies, pea did in one study; yeast protein has little research. Food comes first, and nobody needs a powder.',
    answer: `Take the one you tolerate and like. With training, the kind makes little difference:

- **Whey:** the most studied. It is made from milk.
- **Soy:** in nine studies together, strength and muscle grew about as much as with whey or other animal protein. Most people in them were beginners.
- **Pea:** in a 12-week study with 161 men, it did about as well as whey, but neither clearly beat a drink without protein. The maker of the pea protein paid for that study.
- **Yeast:** new, with little research on muscle so far.

You do not need any of them if your meals reach your protein. If you use one, set the kind in the **Food** tab under Build my plate, and I plan your meals around it.

**On the label,** look for 60 g of protein or more in 100 g, little sugar, a test by an outside lab, and nothing you avoid. In lab tests of 34 powders sold in India, those sold as medical nutrition had far less protein than the sports ones and cost more for it.`,
    other: `Take the one that fits what you avoid, and check the label for it. In the studies so far, the common plant powders did about as well as the dairy ones for muscle and strength, so you lose nothing.

You do not need any powder if your meals reach your protein. If you use one, set the kind in the **Food** tab under Build my plate, and I plan your meals around it.`,
    source: 'Messina, International Journal of Sport Nutrition and Exercise Metabolism, 2018; Babault, Journal of the International Society of Sports Nutrition, 2015; Philips, Medicine, 2025',
  },
  {
    id: 'fast-run', need: [/\b(?:fast(?:er)?|quick|hard|brisk)\b/, /\b(?:one of (?:my|the) (?:\w+ )?runs|(?:fast(?:er)?|quick|hard|brisk) (?:runs?|parts?|bits?)|runs? (?:fast|hard|with fast))\b/],
    words: 'what is are a the why one of my runs run fast faster quick hard brisk part parts bit bits with do does have has i should this week weekly plan in how each every need to there',
    not: /\b(?:pain\w*|hurts?|heart|how fast|lose|fat)\b/,
    fact: 'One run a week has fast parts once the person can run 30 minutes without stopping: easy running with short faster parts. The other runs stay easy. If it lands the day after lifting: run it easy or trade days.',
    answer: `It is an easy run with a few short faster parts in it. You get one a week once you can run 30 minutes without stopping, and your other runs stay easy.

- **Why:** easy running already raises your fitness a lot. In studies, hard intervals raised it a little more.
- **How:** run easy first. In a fast part, go quicker but stay relaxed, never a full sprint. Then run easy until your breath is back.
- **Tired, or the day after lifting?** Run it easy, or trade days with your next run. You lose nothing.

One faster run a week is our own coaching rule. Studies do not agree on the best mix of easy and hard running.`,
    source: 'Levlofit coaching rule; Milanović, Sports Medicine, 2015; Rosenblat, Sports Medicine, 2025',
  },
  {
    id: 'run-more', need: [/\b(?:run\w*|jog\w*|distance|mileage)\b/, /\b(?:increase|increasing|add|build up|ten percent|10 percent|how (?:quickly|fast) (?:can|should) i (?:run|go) (?:further|farther|longer|more))\b|\b10 ?%/],
    words: 'how quickly fast can should i increase increasing add build up my run runs running jog jogging distance mileage further farther longer more each every week weekly by the 10 ten percent rule minutes km much safely is true',
    not: /\b(?:pain\w*|hurts?|injur\w*|weight|muscle|speed|pace|stamina|cardio|strength|gym|lift\w*)\b/,
    fact: 'Building up running: one small step a week; once 30 minutes go without stopping, the longest run grows by 10% at most. No percentage is proven to prevent injuries: about 1 in 5 new runners got hurt with a slow and a normal build-up alike. Early action on knee or shin pain matters more.',
    answer: `One small step a week. Your plan does this for you: it adds a little after 2 or 3 finished runs, and once you can run 30 minutes without stopping, your longest run grows by 10% at most.

- **Mind the single long run.** In 5,205 mostly experienced runners, a run more than 10% longer than the longest of the last 30 days went with more injuries.
- **No number makes it safe.** In 532 new runners, a slower build-up did not help: about 1 in 5 got hurt either way.
- **Act early on pain.** Knees and shins are the usual places. If it hurts, stop the run and tell me, and I take you a step back.`,
    source: 'Schuster Brandt Frandsen, British Journal of Sports Medicine, 2025; Buist, American Journal of Sports Medicine, 2008',
  },
  {
    id: 'no-yoga', need: [/\b(?:yoga|mobility|asanas?|surya namaskar)\b/, /\b(?:teach|train|app|plan|why|goal|add|where|find|option|coach)\b/],
    words: 'can you train me yoga mobility asana asanas surya namaskar in the app is there no not why plan my goal add find option coach do does have a for to i want',
    not: /\b(?:pain\w*|back|pregnan\w*|instead|after|before|weight|sore)\b/, anyone: true,
    fact: 'Levlofit has no yoga or mobility plan: the coach cannot see a pose, so it cannot correct it. Yoga is a fine extra on a rest day.',
    answer: `Not from me. In yoga the shape of the pose is the training, and I cannot see you to correct it. I would rather say so than give you a list of poses.

Go to a teacher for it, in person if you can. It fits well beside your plan on a rest day. I look after your strength, your running and your food.`,
    source: 'Levlofit coaching rule',
  },
  {
    id: 'whey', need: [/\bwhey\b|\bprotein (?:powders?|shakes?|supplements?|tubs?)\b/], words: 'not tub buy buying must have to without grow growing trainer gym whey protein powder powders shake shakes supplement supplements muscle muscles build grow gain gains food without optional mandatory compulsory',
    not: /\b(?:which|best|better|good|same|or|when|how|after|before|safe|start|worst|without|pea|soya?|yeast|plant|vegan)\b/,
    fact: 'Nobody needs whey: food can give all the protein. Powder is only a practical way to close a gap. In 49 studies the training built most of the muscle; extra protein added a little.',
    answer: `You do not need it. Normal food can give you all the protein you need for building muscle. Powder is only a handy way to close a gap on days when your meals fall short.

- **First:** put a protein food in every meal.
- **Then:** if you are still short most days, a powder is one option. So are dal, chana, curd and the other protein foods you already eat.

Do not expect wonders from it: in 49 studies the training built most of the muscle, and extra protein added a little.`,
    other: `You do not need it. Normal food can give you all the protein you need for building muscle. Powder is only a handy way to close a gap on days when your meals fall short.

- **First:** put one of the protein foods you eat in every meal.
- **Then:** if you are still short most days, a powder that fits what you avoid is one option. Check its label.

Do not expect wonders from it: in 49 studies the training built most of the muscle, and extra protein added a little.`,
    source: 'International Society of Sports Nutrition, protein and exercise, 2017; Morton, British Journal of Sports Medicine, 2018',
  },
  {
    id: 'bcaa', need: [/\bbcaa'?s?\b|\bbranched[- ]chain\b/], words: "sells sell selling eaa or pre preworkout pre-workout out bcaa bcaas bcaa's branched chain amino acid acids supplement supplements workout gym training muscle muscles growth recovery build buy drink powder",
    fact: 'BCAAs alone have not been shown to build muscle in people: building needs all the amino acids, which protein food gives.',
    answer: `I would save the money. BCAAs are three of the amino acids in protein, and building muscle needs all of them. A review found no good evidence that BCAAs on their own build muscle in people.

Any normal protein food already contains them, together with the rest. A pre-workout powder is not needed either: if you like some caffeine before training and tolerate it, a cup of coffee has that too. Put the money into food.`,
    source: 'Wolfe, Journal of the International Society of Sports Nutrition, 2017',
  },
  {
    id: 'fat-burner', need: [/\bfat[- ]?(?:burners?|loss (?:pills?|supplements?)|cutters?)\b|\b(?:weight|slimming)[- ]?(?:loss )?(?:pills?|supplements?|tablets?|capsules?)\b/], words: 'fat burner burners cutter loss weight pill pills slimming supplement supplements tablet tablets capsules lose losing belly buy', anyone: true,
    fact: 'Fat burners: weak evidence, small effects at best, and some weight-loss products sold illegally contained dangerous drugs. Do not recommend one.',
    answer: `I would not take one. A review of 315 trials of weight-loss supplements found little good evidence that they work, and where there was a difference it was mostly small.

There is a safety problem too: European food authorities have found banned and dangerous drugs, such as DNP and sibutramine, in weight-loss supplements.

What does work is less exciting: meals inside your calorie target, protein in each one, your training sessions and daily walking.`,
    source: 'Batsis, Obesity, 2021; Koncz, Frontiers in Pharmacology, 2020',
  },
  {
    id: 'green-tea', need: [/\bgreen tea\b/, /\b(?:fat|weight|belly|slim|burns?|metabolism|lose)\b/], words: 'green tea fat weight belly burn burns burning loss lose losing slim metabolism drink drinking cups cup reduce reduces',
    fact: 'Green tea causes at most a very small weight loss, too small to matter (Cochrane review 2012). Give no percentage or number of cups.',
    answer: `Not in a way you would notice. A Cochrane review of the trials found that green tea preparations led to a very small weight loss, too small to matter.

Drink it if you like it: without sugar it has almost no calories. For losing fat, your meals and your weekly training decide.`,
    source: 'Jurgens, Cochrane Database of Systematic Reviews, 2012',
  },
  {
    id: 'coffee', need: [/\b(?:coffee|espresso|caffeine|pre-?workouts?)\b/, /\b(?:gym|work-?outs?|training|train|sessions?|exercis\w+|pre-?workouts?|lifting)\b/], words: 'espresso sleepy tired feel evening strong shot wake coffee caffeine black pre preworkout pre-workout supplement supplements drink drinking gym workout workouts work out training train session sessions exercise exercising lifting energy performance boost cup',
    not: /\b(?:meal|food|snack|eat|bcaa'?s?)\b/,
    fact: 'Caffeine can improve performance a little, not in everyone; studies mostly use 3 to 6 mg per kg some 60 minutes before, less can work too, and side effects grow with the dose. Coffee can cost sleep up to about 9 hours later, a pre-workout drink up to about 13. Healthy adults: up to 200 mg at once and 400 mg a day raise no concern (EFSA). Pregnancy: at most 200 mg a day.',
    answer: `A coffee before training is fine if you tolerate it, and caffeine can improve performance a little. Not everyone notices it. You do not need it, and you do not need a pre-workout powder for it.

- **When:** studies mostly give it about 60 minutes before.
- **How much:** start small. For healthy adults, up to 200 mg of caffeine at once and 400 mg in a day raise no safety concern. A strong coffee can be a large part of that.
- **Evening sessions:** better without. A cup of coffee can cost sleep up to about 9 hours later, and a pre-workout drink up to about 13 hours later (review of 24 studies). Coffee cannot replace sleep.

Skip it if it makes you shaky or anxious or your heart races.`,
    source: 'Gardiner, Sleep Medicine Reviews, 2023; International Society of Sports Nutrition, caffeine, 2021; European Food Safety Authority, caffeine',
  },
  {
    id: 'carbs-night', need: [/\b(?:rice|carbs?|carbohydrates?|rotis?|chapatis?|chapattis?|eat(?:ing)?)\b/, /\b(?:at night|(?:in the )?evening|before (?:bed|sleep)|late|night|dinner|after (?:7|8|9) ?pm)\b/, /\b(?:fat|weight|bad|ok(?:ay)?|allowed|fine|avoid|gain|wrong|stop|good)\b/], words: 'chapatis turn turns into after 6 10 allowed rice carb carbs carbohydrate carbohydrates roti rotis chapati eat eating night evening bed bedtime sleep late dinner fat weight gain gaining avoid stop cut leave white brown 7 8 9 pm',
    fact: 'Rice or carbs at night do not turn to fat because of the hour. The day as a whole counts. Research on harm is about very large late meals in people who eat most of their food at night.',
    answer: `Food at night, rice and roti too, does not turn into fat because of the hour. What counts is how much you eat over the whole day, so keep the portion inside your day's calories.

What research does warn about is eating most of the day's food at night in very large meals. A normal dinner with rice, dal or another protein, and vegetables is not that.

If a full stomach keeps you awake, eat a little earlier or a little less.`,
    source: 'Kinsey and Ormsbee, Nutrients, 2015',
  },
  {
    id: 'ghee', need: [/\bghee\b/], words: 'ghee eat eating fat weight healthy unhealthy loss lose losing spoon spoons tsp tbsp roti rotis dal add put gain cooking daily heart',
    not: /\b(?:how (?:much|many)|max\w*|limits?|too much)\b/,
    fact: 'Ghee is mostly saturated fat. WHO: at most 10% of the day\'s energy from saturated fat. Small amounts fit. Never advise a tablespoon or more as a daily target.',
    answer: `A little ghee is fine. It is not a health food and not a poison: it is almost pure fat, and most of that is saturated.

- **How much:** think of a teaspoon on your roti or dal, not spoonfuls. The World Health Organization advises that at most 10% of a day's energy comes from saturated fat, and milk, paneer and sweets count towards that as well.
- **For cooking:** use mostly oils such as mustard or sunflower, with unsaturated fat.
- **When losing weight:** measure it with a spoon. Fat is the easiest thing to pour too much of.`,
    source: 'World Health Organization, healthy diet',
  },
  {
    id: 'jaggery', need: [/\b(?:jaggery|gur|gud|honey|shahad|brown sugar|shakkar)\b/, /\b(?:sugar|healthy|healthier|replaced|swapped|better|good|weight|instead|replace)\b/], words: 'replaced replacing swapped put putting spoon spoons my chai diabetes diabetic blood jaggery gur gud honey shahad brown sugar shakkar white healthy healthier instead replace tea chai weight loss lose losing eat eating fat swap',
    fact: 'Jaggery and honey are free sugars like white sugar, not a healthier swap, and raise blood sugar too. WHO: free sugars under 10% of the day\'s energy, about 50 g at 2,000 kcal. Never tell someone with diabetes that jaggery or honey is a safe swap.',
    answer: `Jaggery, honey and brown sugar are still sugar, so swapping one for the other changes little.

- **All of them count together:** the World Health Organization advises keeping such sugars under 10% of your day's energy. That is about 50 g on 2,000 kcal, and less is better.
- **What does help:** less of it in tea and coffee, and fruit or plain curd when you want something sweet.

If you like the taste of jaggery, have it. Just do not have more of it because it sounds healthier.`,
    source: 'World Health Organization, healthy diet',
  },
  {
    id: 'fruit', need: [/\b(?:fruits?|mango(?:es)?|bananas?|grapes)\b/, /\b(?:sweet|slim\w*|give up|sugar|fat|weight|bad|many|much|day|daily|night)\b/], words: 'mangoes grapes sweet slim slimmer give up must lose stop avoid allowed fruit fruits sugar fat weight gain eat eating loss lose losing natural portions servings night banana bananas mango',
    fact: 'WHO: at least 400 g of fruit and vegetables a day together. The sugar in whole fruit is not counted as free sugar; juice is.',
    answer: `Fruit is good for you, also when you want to lose weight. The World Health Organization advises at least 400 g of fruit and vegetables a day together. Two pieces of fruit plus vegetables at lunch and dinner get most people there.

The sugar inside whole fruit is not the sugar to cut down on. Juice is different: its sugar does count, so eat the fruit instead.`,
    source: 'World Health Organization, healthy diet; NHS, sugar',
  },
  {
    id: 'fruit-after', need: [/\bfruits?\b/, /\b(?:after|before|post|pre)\b/, /\b(?:gym|work-?outs?|training|sessions?|exercis\w+)\b/], words: 'fruit fruits eat eating post pre gym workout workouts training session exercise energy recovery',
    fact: 'No single fruit is best around training: any whole fruit gives carbohydrate. Protein food belongs next to it afterwards.',
    answer: `There is no single best one, so take the fruit you like and can get easily. Any fruit gives you some carbohydrate. A banana is simply handy: no washing, no cutting.

Fruit has very little protein, so after training have a protein food with it, or go straight to your next meal.`,
    source: "Levlofit's own guidance",
  },
  {
    id: 'roti-rice', need: [/\b(?:rotis?|chapatis?)\b/, /\brice\b/, /\b(?:or|vs|versus|better|best|than|between|healthier)\b/], words: 'roti rotis chapati chapatis rice white brown wheat vs versus between healthier healthy fat loss weight lose losing choose eat eating protein muscle',
    not: /\bhow (?:much|many)\b|\b(?:night|dinner|lunch)\b/,
    fact: 'Roti or rice: neither is better for fat loss by itself, the day\'s calories decide. 2 rotis (30 g flour each) are about 204 kcal and 8 g protein; 150 g cooked rice about 195 kcal and 4 g.',
    answer: `Neither one is better by itself. For your weight the calories of the whole day decide, and both fit.

- **2 rotis (30 g flour each):** about 204 kcal and 8 g of protein.
- **150 g cooked white rice:** about 195 kcal and 4 g of protein.

Rotis give you a little more protein, and whole wheat has more fibre. Rice is easier to pour too much of, so weigh it once or use the same bowl each time. Have the one you like, with a protein food and vegetables next to it.`,
    source: "the app's food data, USDA FoodData Central",
  },
  {
    id: 'plant-milk', need: [/\b(?:plant|soya?|almond|oat|vegan|dairy[- ]free)[- ]?(?:based )?milks?\b/, /\bprotein\b|\bbest\b|\bwhich\b/], words: 'plant based plant-based milk milks soya soy almond oat rice coconut cow vegan dairy free dairy-free protein highest or than',
    not: /\b\d/,
    fact: 'Soya milk is the plant milk closest to cow\'s milk in protein, about 3.6 g per 100 ml in USDA data. Others: read the label.',
    answer: `Soya milk is the usual choice for protein: US food data gives the unsweetened kind about 3.6 g per 100 ml.

For any other plant milk, read the label before you count on it: look at the protein per 100 ml, and take one without added sugar. Many are mostly water, so your protein then has to come from dal, chana, soya chunks or tofu.`,
    source: 'USDA FoodData Central; Karoui and Bouaicha, Frontiers in Nutrition, 2024',
  },
  {
    id: 'arms', need: [/^(?!.*\b(?:how long|when will)\b).*\b(?:arms?|biceps?|triceps?)\b/, /\b(?:big(?:ger)?|grow\w*|build\w*|size|thicker|gain)\b/], words: 'arm arms biceps triceps big bigger grow growing growth build building size thicker gain faster fast muscle muscles',
    not: /\b(?:fat|pain|hurts?)\b/,
    fact: 'Arms: presses train the triceps, rows and pull-downs the biceps. 4 to 10 hard sets per muscle a week is a good start for a beginner, about 10 or more after a year. No separate arm day on top, no sets to failure on everything.',
    answer: `Arms grow like every other muscle: enough hard sets each week, a little more weight or one more rep over time, and enough food.

- **You already train them more than you think.** Presses work the triceps, rows and pull-downs the biceps.
- **Direct work on top:** a curl and a triceps move, 2 to 3 sets each, at the end of two of your sessions.
- **How much in total:** 4 to 10 hard sets a week for each is a good start, and about 10 or more once you have trained for a year.
- **How hard:** stop with 1 to 3 good reps left, and add a little weight when you reach the top of the rep range.

You do not need an extra arm day. If your elbows start to ache, do fewer sets.`,
    source: "Pelland, Sports Medicine, 2025; Levlofit's own guidance",
  },
  {
    id: 'burn', need: [/\b(?:calories|kcal)\b/, /\bburn(?:s|ed|t|ing)?\b/, /\b(?:run\w*|walk\w*|km|cardio|cycl\w+|swim\w*|session|work-?outs?|gym|steps|skipping|yoga)\b/], words: 'calories kcal burn burns burned burnt burning run running walk walking km kilometre kilometer kilometres cardio cycling swimming session workout workouts gym steps skipping yoga minute minutes min hour 1 2 3 4 5 6 7 8 9 10 15 20 30 45 60 5km 10km 1000 5000 10000 10,000 weights lifting',
    fact: 'No checked figure for calories burned by a session or a run: give none. The plan\'s calories already count the planned training.',
    answer: `I would rather give you no number than a guess. It depends on your weight, your speed and the route, and I have no checked figure for you.

You do not need it for your plan either: the training days you chose are already counted in your calories. So do not eat extra because of one session. If you train clearly more than planned for some weeks, tell me, and look at your 7-day average weight.`,
    source: "Levlofit's own guidance",
  },
  {
    id: 'if', need: [/\bintermittent\b|\beat(?:s|ing)? only between\b|\bonly eat(?:s|ing)? between\b|\b16[:/ ]8\b|\btime[- ]restricted\b/], words: 'eats only between lost kg copy skip skipping window hours 10 11 12 1 2 6 7 9 pm intermittent fasting fast fasts 16:8 16/8 16 8 time restricted eating fat weight loss lose losing muscle method diet try',
    fact: 'Intermittent fasting works about as well for weight loss as an ordinary calorie cut, not better. It suits some people. Not with diabetes medicine, pregnancy or a past eating disorder without a doctor.',
    answer: `You can, but it is not better than a normal calorie cut. A large review of trials found that intermittent fasting and ordinary dieting give about the same weight loss.

- **Choose it if** skipping a meal feels easy to you and you still reach your protein and calories in fewer meals.
- **Leave it if** it makes you overeat later, or train tired.
- **Do not eat less than your plan** because the window is short. The plan's calories stay the same.

If you take medicine for diabetes, are pregnant, or have had an eating disorder, do not fast without your doctor.`,
    source: 'Semnani-Azad, BMJ, 2025',
  },
  {
    id: 'breakfast', need: [/\b(?:skip\w*|miss\w*|without|no|need|important|necessary|must)\b/, /\bbreakfast\b/], words: 'breakfast skip skipping skipped miss missing eat eating without no must most problem meal weight loss lose losing fat morning mornings muscle',
    not: /\b(?:ideas?|for breakfast|what)\b/,
    fact: 'Skipping breakfast is no problem by itself: in trials, adding breakfast did not help weight loss (low-quality evidence). The day\'s protein and calories count. Do not say later protein harms kidneys.',
    answer: `Skipping breakfast is not a problem in itself. In trials, making people eat breakfast did not help them lose weight, though most of those trials were of low quality.

What counts is the whole day:
- **Protein:** you have fewer meals to reach your target, so each one needs a good protein food.
- **Morning training:** if you feel weak or light-headed without food, have something small first, such as a banana.
- **Hunger:** if skipping makes you overeat later, eat breakfast.`,
    source: 'Sievert, BMJ, 2019',
  },
  {
    id: 'per-meal', need: [/\bprotein\b/, /\b(?:absorb\w*|digest\w*|wasted?|(?:one|per|a|each|single) (?:meal|sitting|time)|at once|in one go)\b/, /\b(?:much|limit|max\w*|more than|absorb\w*|digest\w*|wasted?)\b/], words: 'eat eating ate 60 70 80 90 half wasted waste rest g grams dinner lunch protein absorb absorbed absorbs digest limit max maximum meal meals sitting single time once per one go gram grams g muscle wasted waste rest extra',
    not: /\b(?:this|that|my) (?:meal|lunch|dinner)\b|\b(?:is|are) (?:in|there)\b/,
    fact: 'For muscle about 0.4 g of protein per kg of body weight in each of 4 meals is a good amount, and up to about 0.55 g may help. More is still absorbed and partly used, not wasted. The day\'s total matters most.',
    answer: `Your body absorbs all of it. There is no point where the rest is thrown away.

For building muscle, a review suggests about 0.4 g for each kg you weigh in each of at least four meals, and up to about 0.55 g. At 70 kg that is about 28 to 39 g. A larger meal still helps: part of the extra protein is used to build, and the rest as energy.

So spread your protein over your meals, and do not worry when one is bigger. Reaching your day's total matters more.`,
    source: 'International Society of Sports Nutrition, protein and exercise, 2017; Schoenfeld and Aragon, 2018',
  },
  {
    id: 'eggs', need: [/\beggs?\b/, /\b(?:how many|limits?|max\w*|too many|cholesterol|heart|daily|every ?day)\b/], words: 'limit max maximum per safe whole daily 2 3 4 5 6 7 8 boiled egg eggs whole white whites eat eating cholesterol heart daily everyday healthy unhealthy throw remove',
    not: /\b(?:protein|calories|kcal|yolks?)\b/,
    fact: 'Up to about one whole egg a day was not linked to more heart disease in most studies of healthy adults, but one large US study found slightly more with every extra half egg a day; with diabetes the risk may be higher. No official daily limit fits everyone. The yolk is not bad.',
    answer: `For a healthy adult, about one whole egg a day is well studied: most studies found no higher risk of heart disease with it. They do not all agree: in one large US study, every extra half egg a day went with slightly more heart disease. Few people ate more than one a day, so more is not proven safe. There is no exact limit I can give you.

- **The yolk is not bad.** It holds part of the egg's protein and most of its vitamins, and also all of its cholesterol.
- **In your plan:** at most 2 whole eggs on a day, and usually about one a day over the week.
- **Want more protein from eggs?** Add egg whites to one or two whole eggs.
- **Look at the whole plate:** dal, vegetables, whole grains and little fried food matter more for your heart than one egg.

With diabetes, heart disease or high cholesterol, ask your doctor what fits you.`,
    source: 'Drouin-Chartier, BMJ, 2020; American Heart Association advisory, 2020; Zhong, JAMA, 2019',
  },
  {
    id: 'yolk', need: [/\byolks?\b/], words: 'egg eggs yolk yolks whole white whites eat eating cholesterol heart daily everyday healthy unhealthy throw remove away',
    not: /\b(?:protein|calories|kcal)\b/,
    fact: 'The yolk is not bad: it holds part of the protein, most of the vitamins and all of the cholesterol. Up to about one whole egg a day was not linked to more heart disease in most studies of healthy adults; one large US study did find slightly more.',
    answer: `The yolk is not bad for a healthy adult. It holds part of the egg's protein and most of its vitamins, so do not throw it away as a habit.

It also holds all of the egg's cholesterol. Most studies found no higher risk of heart disease with about one whole egg a day, though one large US study found a slightly higher one. More than one a day has been studied too little. If you want more egg than that, add extra whites.

With diabetes, heart disease or high cholesterol, ask your doctor what fits you.`,
    source: 'Drouin-Chartier, BMJ, 2020; American Heart Association advisory, 2020; Zhong, JAMA, 2019',
  },
  {
    id: 'whey-time', need: [/\bwhey\b|\bprotein (?:powders?|shakes?)\b/, /\bwhen\b|\b(?:before|after) (?:or|the|my|a|gym|training|work-?outs?)\b|\bwhat time\b|\btiming\b/], words: 'whey protein powder shake drink drinking gym workout workouts training session time timing morning night bed or',
    fact: 'Protein timing: no exact time is proven; the day\'s total matters most. Muscles stay ready for protein for at least 24 hours after lifting, so nobody misses a window. A shake fits at any time, best where a meal has little protein.',
    answer: `Whenever it fits your day. Your total protein for the day matters most, and there is no exact time you have to hit.

- **The most useful moment:** next to a meal that has little protein, or when your next meal is still hours away.
- **After training is fine too,** but there is no rush and no window to miss: your muscles stay ready for protein for at least a day after lifting.
- **No powder needed on days** when your meals already reach your target.`,
    source: 'International Society of Sports Nutrition, protein and exercise, 2017, and nutrient timing, 2017',
  },
  {
    id: 'alcohol', need: [/\b(?:alcohol|beers?|drinks? (?:at|on|with)|wine|whisk(?:e)?y|rum|vodka|drinking tonight|daaru)\b/], words: 'office party tonight whisky whiskey ruin ruins progress wine rum vodka beers night out tomorrow yesterday had alcohol beer beers wine whisky whiskey rum vodka drink drinking gym muscle muscles gain gains growth affect affects workout training weight fat loss weekend party friday saturday sunday night evening tonight tomorrow out plan wedding dinner friends',
    fact: 'WHO: no amount of alcohol is safe for health; less is better. After training, heavy drinking lowered muscle building in a small study. Never tell them to skip meals or protein to make room for drinks.',
    answer: `The less, the better. The World Health Organization says no amount of alcohol is safe for health. For training, a small study found that heavy drinking right after a session slowed muscle building, even with protein.

If you do drink:
- Eat a proper meal with protein first. Do not skip meals to make room for it.
- Drink water in between, and decide beforehand when you stop.
- Keep it away from your training: not straight after a session, and no hard session while you still feel it.

One evening does not undo your work. Go back to your normal plan the next day.`,
    source: 'World Health Organization, 2023; Parr, PLoS One, 2014',
  },
  {
    id: 'cardio-week', need: [/\b(?:cardio|treadmill)\b/, /\b(?:how (?:much|many|often|long)|need|necessary|have to|must|enough|only)\b/], words: 'or treadmill weights enough well run running cardio minutes week weekly need add running walking sessions fat loss lose losing weight muscle',
    not: /\b(?:kill|gains?|before|after)\b/,
    fact: 'WHO: 150 to 300 minutes of moderate activity a week, or 75 to 150 vigorous, plus muscle strengthening on 2 or more days. 30 minutes on 5 days or 50 minutes on 3 days makes 150.',
    answer: `For health, aim for 150 to 300 minutes of moderate activity a week, or 75 to 150 minutes of vigorous activity. That is the World Health Organization's advice for adults, next to strength training on two or more days.

- **An easy way to get there:** a brisk 30-minute walk on 5 days makes 150 minutes.
- **Moderate means** you can talk but not sing.
- **New to it?** Start with 10 minutes and add a little each week. Some is better than none.

Easy cardio fits on rest days or after your weights.`,
    source: 'World Health Organization, physical activity guidelines, 2020; NHS, physical activity',
  },
  {
    id: 'cardio-order', need: [/\b(?:cardio|running|run|treadmill|cycling)\b/, /\b(?:weights?|lifting|lift|strength|gym|weight training)\b/, /\b(?:before|after|first|order|same day|same time|together)\b/], words: 'cardio running run treadmill cycling weights weight lifting lift strength gym training session before after first order same day time together workout',
    not: /\bhow (?:much|many|often|long)\b|\beat\b/,
    fact: 'Weights first, then cardio, when both are on one day: leg strength grows a little more, fitness and muscle size are the same either way. Little or no strength or muscle is lost by doing both. 3 hours between them only matters for people who already lift heavy or train for power.',
    answer: `Do your weights first, while you are fresh, then the cardio. Leg strength grew a little more that way. Fitness and muscle size came out the same in either order, so the other way round is not a mistake.

- **Both in one session is fine,** above all if you are new to lifting.
- **If you already lift heavy, or train for power** such as jumping, keep at least 3 hours between them or use separate days when you can.
- **If running is your main goal,** run first and lift afterwards.`,
    source: 'Eddens, Sports Medicine, 2018; Petré, Sports Medicine, 2021; Schumann, Sports Medicine, 2022',
  },
  {
    id: 'cardio-gains', need: [/\b(?:cardio|running|walking|cycling)\b/, /\b(?:kill|gains?|muscle|strength|lose muscle|burn muscle)\b/], words: 'cardio running run walking cycling kill kills gain gains muscle muscles strength lose burn burns losing building build affect hurt weights lifting same before after order first',
    not: /\bhow (?:much|many|often|long)\b/,
    fact: 'Across 43 studies cardio next to strength training took little or nothing from muscle size or maximal strength; explosive strength grew a little less, and in another review leg strength in men. Weights first, then cardio; 3 hours between them helps people who already lift heavy.',
    answer: `Cardio will not kill your gains. Across 43 studies, people who did cardio next to strength training built about as much muscle and maximal strength as those who only lifted. Explosive strength, such as jumping, grew a little less, and in another review men gained a little less leg strength.

- **Same day:** do your weights first, while you are fresh, then the cardio.
- **Already lifting heavy?** Keep at least 3 hours between them, or use separate days, when you can.
- **Eat for it:** cardio uses energy, so keep your meals and protein on plan.`,
    source: 'Schumann, Sports Medicine, 2022; Huiberts, Sports Medicine, 2024',
  },
  {
    id: 'steps', need: [/\bsteps?\b/, /\b(?:how many|enough|\d{4,5}|10,?000|10k|walk\w*|daily|a day|per day)\b/], words: '2000 3000 4000 5000 6000 7000 8000 9000 5k 8k step steps walk walking 10000 10,000 10k daily minimum health healthy target goal weight loss fat lose losing',
    not: /\b(?:next step|steps to)\b/,
    anyone: true,
    fact: 'Steps: more steps go with a longer life (a link, not proof), levelling off at about 8,000 to 10,000 a day under 60 and 6,000 to 8,000 from 60. You do not need 10,000.',
    answer: `Aim for about 8,000 to 10,000 steps a day if you are under 60, or 6,000 to 8,000 if you are 60 or older. In a study that pooled 15 groups of people, people who walked more lived longer on average, and that levelled off around there. It shows a link, not a promise.

You do not have to start there. More than you do now already helps, so add about 1,000 steps to your usual day and build up from that.`,
    source: 'Paluch, Lancet Public Health, 2022',
  },
  {
    id: 'results', need: [/\b(?:how long|\w+ weeks (?:in|now)|nothing|no (?:visible )?(?:change|results?|difference)|when|how many (?:weeks|months|days))\b/, /\b(?:results?|see (?:a )?(?:change|difference|muscle|abs)|build muscle|visible|mirror|show(?:s|ing)?|bigger)\b/], words: 'bigger arms arm biceps chest legs shoulders back glutes until i mirror shows showing nothing no in now two three four five six eight weeks 2 3 4 5 6 8 10 12 wrong doing yet results result see seeing change changes difference muscle muscles build visible show until till long take gym training notice',
    not: /\b(?:creatine|abs)\b/,
    fact: 'No exact date for results. Strength in the log rises first; visible muscle takes longer (in one study of older beginners growth was measurable after 9 weeks). Give no other number of weeks.',
    answer: `Nobody can give you an exact date, but the order is usually the same.

1. **First the log:** more reps or a little more weight on the same exercises. Look for this from week to week.
2. **Then the mirror:** visible muscle takes longer. In one very small study of older beginners, growth was first measurable after 9 weeks of training twice a week.
3. **Body weight:** compare your 7-day average with last week's, not single days.

Take a photo now and one every 4 weeks, in the same light. If your log goes up and you eat to plan, it is working, even before you see it.`,
    source: 'Lixandrão, Journal of Strength and Conditioning Research, 2016',
  },
  {
    id: 'not-sore', need: [/\b(?:not|no|never|don't|without|need|have to|must)\b/, /\bsore(?:ness)?\b|\bno pain (?:at all )?(?:the )?(?:next|after)\b/], words: "at all the session waste wasted pain not no never don't without must sore soreness feel feeling workout workouts gym training session sessions muscle muscles grow growth growing working effective next mean means pain they",
    not: /\b(?:still|very|legs?|chest|back|arms?|shoulders?|can i (?:train|work ?out)|should i (?:train|work ?out|rest)|(?<!no )pain)\b/, anyone: true,
    fact: 'Soreness is no sign of a good session: training that causes little muscle damage builds as much muscle. Judge by reps and weight in the log.',
    answer: `A session without soreness can work just as well. Soreness mostly tells you that something was new or unusually hard, not that it built muscle. Training that causes little muscle damage builds about as much muscle as training that causes a lot.

Look at your log instead: if your reps or weights go up over the weeks, your sessions are working. Being less sore than at the start is a normal sign that your body has adapted.`,
    source: 'Damas, European Journal of Applied Physiology, 2018',
  },
  {
    id: 'reps', need: [/\breps?\b|\b(?:heavy|light) (?:weights?|dumbbells?)\b/, /\b(?:low|high|heavy|light|how many|range)\b/, /\b(?:muscles?|size|grow\w*|hypertrophy|strength|build\w*|better|best|anything|work)\b/], words: 'dumbbell dumbbells anything 15 20 25 30 8 10 12 5 rep reps low high heavy light weight weights range muscle muscles size grow growth hypertrophy strength build building sets lifting lift mass',
    fact: 'Muscle grows across a wide range of reps when sets are hard; heavy, low reps are best for maximal strength. Do the reps the plan sets.',
    answer: `Light and heavy weights both build muscle, across a wide range of reps, as long as the set is hard at the end. For maximal strength, heavier weights with fewer reps work best.

So do the reps your plan sets. They are a practical middle: heavy enough to be hard, light enough to keep good form. When you reach the top of the range in every set, add a little weight next time.`,
    source: 'Schoenfeld, Sports, 2021',
  },
  {
    id: 'rest-sets', need: [/\brest\b/, /\bbetween (?:my |the |each )?(?:sets?|exercises)\b/], words: 'rest resting between set sets exercises long minutes seconds muscle muscles growth strength',
    fact: 'For muscle, resting more than 60 seconds is slightly better than less, with no clear gain beyond 90 seconds. Longer rest is not harmful. The app shows the rest for each move.',
    answer: `Rest at least 60 seconds, and about 90 seconds for most sets. For muscle growth, resting longer than a minute was slightly better in a review of studies, and beyond 90 seconds it made no clear difference.

- **Heavy squats, presses and rows:** take longer if you need it. A longer rest does no harm, it only makes the session longer.
- **Small moves such as curls:** 60 seconds is usually enough.

Your session in the app shows the rest for each exercise.`,
    source: 'Singer, Frontiers in Sports and Active Living, 2024',
  },
  {
    id: 'rest-why', need: [/\brest\b/, /\bwhy\b/, /\b(?:so much|this much|that much|so long|too much|so many|long)\b/], words: 'why rest resting there so much this that long too many days day between sets set in my plan week workout session',
    fact: 'Rest between sets: resting more than 60 seconds is slightly better for muscle than less, with no clear gain beyond 90 seconds. Rest days: they leave you fresh enough to train well next time.',
    answer: `Both kinds of rest are part of the training.

- **Between sets:** resting longer than a minute was slightly better for muscle in a review of studies, and beyond 90 seconds it made no clear difference. You lift better in the next set.
- **Rest days:** they leave you fresh enough to train well next time. A walk or light stretching on those days is fine.

If your sessions take too long, tell me how many minutes you have and I will shorten one.`,
    source: 'Singer, Frontiers in Sports and Active Living, 2024; Levlofit Handbook',
  },
  {
    id: 'calcium', need: [/\bcalcium\b/], words: 'calcium without milk dairy curd paneer sources source foods food vegetarian vegan rich which good best more enough lactose',
    not: /\b(?:tablets?|pills?|capsules?|supplements?|dose|mg|deficien\w*|bones?|\d)/,
    fact: 'Calcium without dairy: soya drinks with added calcium, okra and leafy greens other than spinach, foods made with fortified flour, and fish eaten with the bones. Spinach has calcium the body mostly cannot use.',
    answer: `These give calcium without milk:

- **Soya drink with added calcium:** the label has to say calcium is added.
- **Okra (bhindi) and leafy greens such as kale:** spinach does not count, because your body can use little of its calcium.
- **Bread and other foods made with fortified flour:** check the label.

The Food page shows how much calcium your planned day gives, under **Fibre, vitamins and minerals**. If you have avoided dairy for a long time, ask your doctor whether you get enough.`,
    source: 'NHS, vitamins and minerals: calcium',
  },
  {
    id: 'night-food', need: [/\b(?:which|what)\b/, /\b(?:better|best|good)\b/, /\b(?:at night|before (?:bed|sleep(?:ing)?)|bedtime)\b/], words: 'which one what is better best good at night before bed sleep sleeping bedtime for me to eat food have',
    fact: 'No food is proven better at night. The day as a whole counts.',
    answer: `Either is fine at night. The hour does not make one food better than another: what counts is your food over the whole day.

Pick the one that fits what is left of your calories and protein today, and keep it small if a full stomach keeps you awake.`,
    source: 'Kinsey and Ormsbee, Nutrients, 2015',
  },
  {
    id: 'warm-up', need: [/\bwarm(?:ing)?[- ]?ups?\b/, /\b(?:need|necessary|skip|important|have to|must|why|worth)\b/], words: 'warm warming up warmup warm-up skip skipping must need gym workout workouts training session lifting weights',
    fact: 'A warm-up improved performance in 79% of the measures studied and there is little sign that it harms. The session in the app starts with one.',
    answer: `Do the warm-up. In a review of 32 studies, warming up improved performance in most of the measures tested, and there was little sign that it ever does harm.

It does not have to be long. Do the short warm-up at the top of your session in the app, then one or two light sets of your first exercise before the working weight. If time is short, drop the last exercise rather than the warm-up.`,
    source: 'Fradkin, Journal of Strength and Conditioning Research, 2010',
  },
  {
    id: 'stretch', need: [/\bstretch(?:es|ing)?\b|\byoga\b/, /\b(?:before|after|first|then|or|need|necessary|should)\b/], words: 'yoga first then poses asanas stretch stretches stretching static dynamic training workout workouts gym session lifting exercise need',
    not: /\b(?:pain|hurts?|which)\b/,
    fact: 'Long still stretches right before lifting lower performance slightly (under 60 s per muscle about 1%, longer about 5%). Moving stretches fit before. Still stretches fit after or at another time. They are not proven to raise or prevent overuse injury, and do not prevent soreness. For lasting range, held stretches did more than swinging ones over weeks, and gentle ones did as well as painful ones.',
    answer: `Before training, use moving stretches: arm circles, hip circles, easy squats. The warm-up in your session has them.

Keep long, still stretches for afterwards or another time of the day. Holding a muscle for 60 seconds or more right before lifting makes you slightly weaker for a short while. Short holds hardly matter.

Stretching is good for how far you can move. Hold the stretch and do not swing, and keep it gentle. You do not have to do it after every session, and it is no cure for soreness.`,
    source: 'Behm, Applied Physiology, Nutrition, and Metabolism, 2016; Konrad, Journal of Sport and Health Science, 2024',
  },
  {
    id: 'failure', need: [/\b(?:to|till|until) failure\b|\b(?:till|until) i (?:can(?:not|'?t)|fail)\b(?: (?:move|lift|do|push))?/], words: 'must reps rep burn burns burning like hell cannot can\'t move bar weight fail failure train training set sets till until muscle muscles growth go lift lifting last exercise exercises',
    fact: 'Training to failure has not been shown to be clearly better: one review found no advantage over stopping short, a later one slightly more growth closer to failure. 1 to 3 reps in reserve is right for most sets.',
    answer: `You do not need failure on every set. Stop with 1 to 3 good reps left on most of them.

The research is not fully settled. One review found no advantage of going to failure over stopping short. A later one found slightly more muscle growth the closer sets came to failure, but no difference for strength. Failure also tires you more, and that costs you on the next sets.

Moves with no added weight are the exception to stopping early: end those sets with 1 or 2 good reps left, once your form is safe.

If you like it, take the last set of a small, safe exercise such as curls to failure now and then. Not squats, deadlifts or bench presses, above all when you train alone.`,
    source: 'Refalo, Sports Medicine, 2023; Robinson, Sports Medicine, 2024; Kikuchi, Journal of Exercise Science and Fitness, 2017',
  },
  {
    id: 'deload', need: [/\bde-?load\w*\b|\b(?:everything|weights?|sets?|bar) feels? (?:so |very |really |too )?heav(?:y|ier)\b|\bgetting weaker\b|\b(?:my )?(?:weights|lifts?|strength) (?:went|are going|is going|going|dropped|is dropping|keeps? dropping)(?: down)?\b/], words: 'everything feels feel heavy heavier since last weights weight went down lifts lift dropped dropping getting weaker strength going deload deloading week weeks take plan need rest lighter training',
    not: /\b(?:body ?weight|scale|kg)\b/,
    fact: 'Deload: coaches commonly plan one every 4 to 6 weeks for about 7 days, by experience. Two small trials found no gain from a planned one, so take it when signs of tiredness show. Do fewer sets; the weight may stay the same or drop a little.',
    answer: `Take an easier week when your body asks for it: your reps or weights drop for a week or more, sessions feel heavier than they should, or you stay tired and sore. Many coaches also plan one every 4 to 6 weeks. That is common practice. Two small studies found no extra muscle or strength from it, so you do not have to.

**How to do it, for about a week:**
- Keep your exercises and training days.
- Do fewer sets, about half.
- Keep the weight the same or a little lighter, and stop well before a set gets hard.

If you are still exhausted after an easy week, look at your sleep and food first. If it lasts, see a doctor.`,
    source: 'Bell, Sports Medicine Open, 2023; Coleman, PeerJ, 2024; Pancar, Scientific Reports, 2026',
  },
  {
    id: 'height', need: [/\b(?:height|taller|stay short|short(?:er)?|stunt\w*|growing)\b/, /\b(?:gym|weights?|lift\w*|training|exercis\w+|work-?outs?)\b/], words: 'son daughter child boy girl stay 10 11 12 13 14 15 16 17 old wants join allow start short height taller shorter stunt stunts growing grow growth gym weight weights lift lifting training exercise workout workouts stop stops stopped reduce affect increase teen teenager teenagers kids',
    fact: 'WHO advises muscle and bone strengthening activity at least 3 days a week for ages 5 to 17. Lifting does not make adults taller or shorter. Under 18: a coach or trainer who teaches form.',
    answer: `That lifting stops growth is a myth. The World Health Organization even advises activity that strengthens muscle and bone on at least 3 days a week for children and teenagers from 5 to 17.

Under 18, learn the moves with a good coach, start light and leave attempts at a maximum weight for later. In adults, whose bones have stopped growing, training makes you neither taller nor shorter.`,
    source: 'World Health Organization, physical activity guidelines, 2020',
  },
  {
    id: 'bulky', need: [/\bbulky\b|\btoo muscular\b|\blook like a man\b|\b(?:huge|big|thick|manly) (?:legs|thighs|arms|shoulders|muscles)\b|\bmanly\b/], words: 'huge big thick manly legs thighs arms shoulders squats squat scared afraid give bulky muscular lift lifting weights weight gym training women woman girls girl look looking man like heavy',
    fact: 'Lifting makes women clearly stronger and adds muscle over months; nobody gets bulky by accident. No comparison with men\'s rates.',
    answer: `Muscle comes slowly, over months of steady training and eating for it, so nobody wakes up bulky by accident. You see it coming and can hold it where you like it.

What you can expect: in studies lasting 4 weeks to 12 months, women who lifted got much stronger and gained some muscle. That is what most people mean by looking toned.

So lift weights that feel hard at the end of a set. Light weights are not safer for your looks.`,
    source: 'Hagstrom, Sports Medicine, 2020',
  },
  {
    id: 'cramps-today', need: [/\bcramps?\b/, /\b(?:train|gym|work ?-?out|exercise|lift|session)\b/, /\b(?:can|should|ok|okay|skip|still)\b/], words: 'i have having got cramps cramp today now bad so can should still do train go to the gym workout work out exercise lift lifting my session skip is it ok okay with am and',
    not: /\b(?:periods?|chest|calf|calves|legs?|foot|feet|side|severe)\b/,
    fact: 'Cramps: gentle exercise can ease period cramps; a muscle cramp is stretched and massaged; long or repeated cramps, swelling or numbness: doctor.',
    answer: `Usually yes, lighter than planned. It depends on which cramps you have.

- **Period cramps:** train if you feel up to it, with fewer sets, or go for an easy walk. Gentle exercise can ease them. Resting today is fine too.
- **A cramp in a muscle:** stretch it slowly, massage it and wait until it is gone. Then warm up longer and leave out the move that brings it back.

See a doctor if the pain stops you from normal things, if a muscle cramp lasts longer than 10 minutes, or if there is swelling or numbness.`,
    source: 'NHS, period pain; NHS, leg cramps',
  },
  {
    id: 'leg-cramps', need: [/\bcramps?\b|\bcramping\b/, /\b(?:calf|calves|legs?|foot|feet|thighs?|hamstrings?)\b/, /\b(?:night|sleep\w*|bed|do|stop|avoid|prevent|why|help|get|keep)\b/], words: 'cramp cramps cramping calf calves leg legs foot feet thigh thighs hamstring hamstrings night nights sleep sleeping bed bedtime stop avoid prevent rid keep keeps wake waking up muscle painful',
    not: /\b(?:walk\w*|swell\w*|swollen|numb\w*|pregnan\w*|hot|red|one leg|chest|periods?|stomach|now|today|run|running|gym|train\w*|work-?out)\b/, anyone: true,
    fact: 'Leg cramps at night: calf stretches through the day and before bed may make them fewer; in a cramp stretch, massage or stand on the leg. Doctor when they disturb sleep, come with numbness or swelling, or last over 10 minutes. Name no salt, electrolytes or sports drink for it.',
    answer: `**During a cramp:** stretch the muscle slowly and massage it, or stand up and put weight on that leg. Most cramps pass by themselves.

**To get them less often,** stretch your calves. It may not stop them completely, but it can help:

1. Stand facing a wall with your feet flat and your hands on the wall.
2. Lean forward until you feel the stretch in your calves. Hold for 2 to 3 seconds, then stand up straight.
3. Repeat for about 5 minutes, three times a day, the last time just before bed.

**See a doctor** if the cramps disturb your sleep, if your legs are also numb or swollen, or if a cramp lasts longer than 10 minutes. Tell them which medicines you take, because some can cause cramps.`,
    source: 'NHS, leg cramps',
  },
  {
    id: 'walk-after-meal', need: [/\bwalk\w*\b/, /\bafter (?:my |the |a |every |each |eating )?(?:dinner|lunch|breakfast|meals?|eating|food)\b/], words: 'walk walking walks dinner lunch breakfast meal meals eating food short quick slow digestion digest sugar blood sleep',
    not: /\b(?:pain|weight|fat|lose|calories|kcal|dizzy|cramps?|immediately|soon)\b/, anyone: true,
    fact: 'A walk after a meal: ten minutes after lunch and dinner adds up in daily steps. In two small studies of healthy young adults, brisk walking after a meal lowered the peak of blood sugar. Do not promise better digestion or less bloating.',
    answer: `Yes. Ten minutes after lunch and dinner is one of the easiest ways to add steps to your day.

There is a second gain. In two very small studies, with 10 and 11 healthy young adults, a brisk half-hour walk that began 15 minutes after the start of a meal lowered the peak of blood sugar.

Start with ten easy minutes after dinner. More is fine when you like it.`,
    source: 'Levlofit Handbook, Daily steps; Bellini, Nutrients, 2022',
  },
  {
    id: 'stuck', need: [/\b(?:stuck|plateau\w*|stall\w*|same weight|not (?:going up|increasing|improving|progressing|moving))\b/, /\b(?:bench(?: press)?|squats?|deadlifts?|press|lifts?|rows?|curls?|pull-?ups?|strength|exercises?|weights?)\b/], words: 'stuck plateau plateaued plateauing stall stalled stalling same not going up increasing improving progressing moving bench press squat squats deadlift deadlifts overhead shoulder lift lifts row rows curl curls pull-up pull-ups pullup pullups strength exercise exercises weight weights since from last past two three four 2 3 4 5 6 8 change break through increase been has have at',
    not: /\b(?:pain|hurts?|scale|fat|belly|body ?weight|my weight|lose|losing|loss|gain\w*|kgs?|kilos?|diet|calories)\b/,
    fact: 'One lift flat for weeks while others rise: a problem of that exercise. Most lifts flat: recovery, so do less, not more. Check sleep, food, missed sessions and effort first; do not replace the plan.',
    answer: `First look at your other lifts, because the answer is a different one:

**Only this one is stuck.** Check these in order, and change one thing at a time:
1. **The step is too big.** Add reps at the same weight, or use the smallest plates your gym has.
2. **Your range got shorter** as the weight went up. Go back to the full movement with a little less weight.
3. **Your form has drifted.** Film a set from the side and compare it with an older one.
4. **Your sets end too early.** You should have only 1 to 3 good reps left at the end.

**Most lifts are stuck.** Then it is recovery. Do fewer sets for a week or two, and look at your sleep and your food.

Slower progress than in your first months is normal. One bad session means nothing, and a whole new plan is rarely the fix.`,
    source: 'Levlofit Handbook, Breaking through plateaus',
  },
  {
    id: 'iron-tablets', need: [/\biron\b/, /\b(?:tablets?|supplements?|pills?|capsules?)\b/], words: 'do i need iron tablets tablet supplements supplement pills pill capsules capsule as a an vegan vegetarian should can take taking is are it good safe for me to woman women man the what about if train training',
    not: /\b(?:pregnan\w*|deficien\w*|anaemi\w*|anemi\w*|child\w*|ferritin|haemoglobin|hemoglobin|period)\b/,
    fact: 'Iron tablets: not on a guess; most people get enough from food; a blood test shows a shortage; high doses can harm.',
    answer: `Not on a guess. Most people get enough iron from varied food, and only a blood test shows whether you are short.

- **Ask a doctor for that test** if you are often tired, out of breath or have heavy periods.
- **Take tablets only in the dose your doctor names.** Too much can upset your stomach, and very high doses are dangerous, above all for children.
- **From food:** dal, chana, rajma, dark green vegetables, nuts and dried fruit, with something rich in vitamin C such as lemon, tomato or guava. Keep tea and coffee away from that meal.`,
    source: 'NHS, iron; NHS, the vegan diet',
  },
  {
    id: 'period', need: [/\b(?:periods?|menstruat\w+|time of the month)\b/, /\b(?:train\w*|gym|work ?-?outs?|session|exercis\w+|lift\w*)\b/], words: 'got morning skip session started heavy period periods menstruation menstruating time month train training gym workout workouts work out exercise lift lifting cramps during',
    not: /\b(?:missed|late|irregular|stopped|heavy|periods? of)\b/,
    fact: 'Training during a period is fine; the effect on performance is tiny and differs per woman. Gentle exercise may ease cramps (NHS). Lighter or rest is also fine. Very heavy bleeding, fainting or severe pain: doctor.',
    answer: `You can train if you feel up to it. On average a period changes performance hardly at all, but it differs from person to person, so go by how you feel.

- **You feel fine:** do your session as planned.
- **Cramps or tired:** make it lighter, with fewer sets, or go for an easy walk. Gentle exercise such as walking, swimming or yoga can ease the cramps.
- **You want to rest:** rest. One session changes nothing.

See a doctor if the pain stops you from normal things, the bleeding is very heavy, or you feel faint.`,
    source: 'McNulty, Sports Medicine, 2020; NHS, period pain',
  },
  {
    id: 'sweat', need: [/\bsweat(?:ing|s)?\b|\bsauna\b|\bsweat (?:suit|belt)\b|\b(?:plastic|cling film)\b/, /\b(?:fat|weight|calories|burn\w*|lose|loss|effective|good workout|melt)\b/], words: 'plastic wrap wrapping cling film around stomach belly running run while melt melts sweat sweating sweats sauna suit belt fat weight calories burn burns burning lose losing loss effective workout workouts training gym',
    anyone: true,
    fact: 'Sweat is water, not fat. Weight lost by sweating comes back with drinking. Sweating more is no sign of a better session.',
    answer: `Sweat is water, not fat. The scale may show less right after a hot session, but that comes back as soon as you drink, and it should.

How much you sweat depends mostly on the heat and on you, so it says little about how good the session was. Look at your log instead. Do not train in a sweat suit or sit in a sauna to lose weight: you only lose water.`,
    source: "Levlofit's own Handbook, hydration",
  },
  {
    id: 'cheat', need: [/\bcheat (?:days?|meals?)\b|\beat (?:whatever|anything|everything) i (?:want|like)\b/], words: 'whatever want like sundays saturday saturdays pizza ice cream biryani burger everything anything cheat day days meal meals week weekly once weight loss lose losing fat diet sunday weekend allowed eat',
    fact: 'One bigger meal a week fits; a whole day of overeating can cancel the week\'s calorie gap. No fasting or extra cardio to pay it back.',
    answer: `A meal, yes. A whole day, better not. One bigger meal hardly changes a week. A full day of eating everything can cancel the calorie gap you built on the other days.

- Choose the meal you really look forward to, and enjoy it without guilt.
- Eat your other meals that day as usual, with protein in each.
- Do not skip meals or add extra cardio to pay for it. Go back to normal at the next meal.

If you feel you need an escape every week, the plan is too strict. Tell me what you miss, and we fit it in.`,
    source: "Levlofit's own guidance",
  },
  {
    id: 'b12', need: [/\bb-? ?12\b/], words: 'b12 b-12 b 12 vitamin vegetarian vegetarians vegan vegans food foods sources source deficiency eat supplement supplements',
    not: /\bdeficien\w+\b/,
    fact: 'B12 is only naturally in animal foods: vegetarians get it from milk, curd, paneer, cheese and eggs, but many are low all the same: about half of 119 healthy young vegetarians in Pune (Naik 2018), 47% of people in a north Indian study. With little or none of these foods: fortified foods or a supplement. A blood test tells. Give no dose.',
    answer: `From milk, curd, paneer and cheese. B12 is naturally found only in animal foods, so dal, vegetables and grains do not give you any.

- **You have dairy every day:** that helps, but it is no guarantee. About half of 119 healthy young vegetarians tested in Pune were low. A blood test tells you where you stand.
- **You have little of them, or none:** you need a reliable source, such as foods with added B12 (check the label) or a supplement.

Low B12 is common in India: a study in the north found it in 47% of people of all diets. If you are often tired, or have tingling in your hands or feet, ask a doctor for a blood test before you take anything.`,
    other: `B12 is naturally found only in animal foods, so dal, vegetables and grains do not give you any. Without dairy you need a reliable source: foods with added B12 (check the label, for example on breakfast cereals) or a supplement.

Low B12 is common in India: a study in the north found it in 47% of people. Ask a doctor for a blood test: it tells you whether you need a supplement and how much.`,
    source: 'NHS, the vegetarian diet; Naik, British Journal of Nutrition, 2018; Singla, Indian Journal of Endocrinology and Metabolism, 2019',
  },
  {
    id: 'soya-limit', need: [/\bso(?:ya?|ybeans?)\b/, /\b(?:how (?:much|many)|max\w*|limits?|too (?:much|many)|(?:per|a|each) day|every ?day|daily)\b/],
    words: 'soya soy soybean soybeans chunks chunk nuggets dry g gram grams gm 25 30 40 50 60 70 80 100 max maximum limit limits upper per many eat eating man men male woman women guys boys harmful harm',
    not: /\b(?:protein|calories|kcal|powders?|isolate|milk|sauce|oil|thyroid|testosterone|hormones?|o?estrogen|breasts?|boobs|kidneys?|recipe|cook\w*|cost|price)\b/,
    fact: 'Soya: researchers have found no proven maximum for a healthy adult. The usual studied amount is about 15 to 25 g of soya protein a day. The plan uses at most 50 g of dry chunks (about 26 g of protein), a Levlofit limit for variety, not a safety limit. The rare case reports of harm were about more than a litre of soya milk a day for years.',
    answer: `Up to 50 g of dry chunks a day is a good limit, and it is the most I put in your plan. It is not a proven maximum: researchers have not found one for a healthy man or woman.

- **Why 50 g:** it gives about 26 g of protein. A large review calls 15 to 25 g of soya protein a day a sensible amount.
- **What about more?** One day above it does you no harm. The rare problems in medical reports came from extreme amounts, such as more than a litre of soya drink a day for years.
- **Why I stop there:** the main author of that review works for a body paid by the soya trade, so I stay careful. And dal, chana and your other foods bring things that soya does not. So I use those as well, and soya comes more often only when your protein target is high.

With thyroid medicine, a kidney problem or a soya allergy, ask your doctor first. Food, soya too, can hold back a thyroid tablet, so it is usually taken about an hour before breakfast.`,
    source: 'Messina, Frontiers in Nutrition, 2022; Reed, Reproductive Toxicology, 2021; Imai, 2022 (case report)',
  },
  {
    id: 'nuts-limit', need: [/\b(?:nuts?|almonds?|badam|peanuts?|walnuts?|cashews?|pistachios?)\b/, /\b(?:how (?:much|many)|max\w*|limits?|too (?:much|many)|(?:per|a|each) day|every ?day|daily)\b/],
    words: 'nuts nut almonds almond badam peanuts peanut walnuts walnut cashews cashew pistachios max maximum limit per many eat eating handful soaked fat weight',
    not: /\b(?:butter|protein|calories|kcal|allerg\w*|oil|kidneys?)\b/,
    fact: 'Nuts: 15 to 30 g a day, a small handful, was linked with less heart disease in pooled studies. Unsalted. In trials a handful a day did not raise body weight. They are rich in energy, so the portion counts. Never with a nut allergy.',
    answer: `A small handful, 15 to 30 g a day. 30 g is about 20 to 25 almonds, or the same weight of peanuts.

- **Why that much:** in pooled studies, people who ate about 28 g a day had less heart disease than people who ate none. That shows a link, not proof.
- **Why not much more:** above that there was little more to gain, and 30 g already has about 170 to 180 kcal. In trials, a handful a day did not make people heavier.
- **Which ones:** the cheap ones count too. Take them plain or roasted, without salt, and throw away any that look or smell mouldy.`,
    source: 'Aune, BMC Medicine, 2016; Balakrishna, Advances in Nutrition, 2022',
  },
  {
    id: 'milk-limit', need: [/\b(?:milk|curd|dahi)\b/, /\b(?:how (?:much|many)|max\w*|limits?|too much)\b/],
    words: 'milk curd dahi glass glasses max maximum limit per many drink eat eating ml g grams gm',
    not: /\b(?:protein|calories|kcal|calcium|b12|soya?|kidneys?|cholesterol|cost|price|sugar)\b/,
    fact: 'Milk and curd: the Indian guidelines plan about 300 ml a day in a 2,000 kcal diet. More is fine when it fits the day.',
    answer: `About 300 ml of milk or curd a day is what the Indian guidelines plan for someone who eats 2,000 kcal. More is fine if it fits your day: your plan can use more, because milk and curd are cheap protein and bring calcium and B12.`,
    source: 'ICMR-NIN, Dietary Guidelines for Indians, 2024',
  },
  {
    id: 'paneer-limit', need: [/\bpaneer\b/, /\b(?:how (?:much|many)|max\w*|limits?|too much)\b/],
    words: 'paneer max maximum limit per eat eating g gram grams gm',
    not: /\b(?:protein|calories|kcal|calcium|kidneys?|cholesterol|cost|price|recipe)\b/,
    fact: 'Paneer has no official limit. It is rich in saturated fat, which WHO limits to 10% of the day\'s energy, so one helping a day is a Levlofit rule.',
    answer: `Nobody has set an official limit for paneer. My own rule is one helping a day, about 75 to 100 g.

The reason is saturated fat. Paneer is rich in it, and the World Health Organization advises keeping it under 10% of your day's energy. Take dal, curd, soya or another protein at your other meals.`,
    source: "Levlofit's own rule; World Health Organization, healthy diet",
  },
  {
    id: 'oil-limit', need: [/\b(?:oil|ghee)\b/, /\b(?:how (?:much|many)|max\w*|limits?|too much)\b/],
    words: 'oil ghee cooking cook max maximum limit per many spoon spoons teaspoon teaspoons tablespoon tablespoons tsp tbsp ml g grams eat',
    not: /\b(?:omega\S*|fish|protein|calories|kcal|hair|skin|cholesterol|cost|price)\b/,
    fact: 'Cooking fat, oil and ghee together: about 27 g a day at 2,000 kcal (ICMR-NIN 2020), about 6 level teaspoons. Less at fewer calories.',
    answer: `About 27 g a day in all, for someone who eats 2,000 kcal. That is about 6 level teaspoons, with oil, ghee and butter counted together. Your plan already has it measured into each meal.

- **Easiest way to keep to it:** use a spoon, not the bottle.
- **Where it hides:** fried snacks, restaurant gravies and parathas.
- **Ghee:** a teaspoon is fine as part of that amount. Use oil for the rest.`,
    other: `About 27 g a day in all, for someone who eats 2,000 kcal. That is about 6 level teaspoons. Your plan already has it measured into each meal.

Use a spoon, not the bottle. Fried snacks and restaurant gravies hide the most.`,
    source: 'ICMR-NIN, Recommended Dietary Allowances, 2020',
  },
  {
    id: 'vitamin-d', need: [/\bvitamin ?-?d3?\b/],
    words: 'vitamin vitamins d d3 supplement supplements tablet tablets sun sunlight food foods vegetarian vegetarians india indians natural naturally source sources',
    not: /\b(?:deficien\w+|low|pain\w*|dose|iu|60000|60k|much|many)\b/,
    fact: 'Vitamin D: food brings very little; skin makes it in the sun. Low levels are common: 68% of adults in pooled South Asian studies. A blood test comes first; give no dose.',
    answer: `Maybe, and a blood test tells you. Food brings very little vitamin D. Your skin makes it in the sun, and low levels are common here: in studies from South Asia put together, about two in three adults were low.

- **Sun:** some time outdoors in daylight on most days, without burning.
- **Food:** eggs and oily fish have a little, and some milk has it added. Check the pack.
- **Tablets:** only after a blood test, in the amount your doctor gives you. Too much can harm you.`,
    other: `Maybe, and a blood test tells you. Food brings very little vitamin D. Your skin makes it in the sun, and low levels are common here: in studies from South Asia put together, about two in three adults were low.

- **Sun:** some time outdoors in daylight on most days, without burning.
- **Tablets:** only after a blood test, in the amount your doctor gives you. Too much can harm you.`,
    source: 'Siddiqee, BMC Public Health, 2021',
  },
  {
    id: 'omega-3', need: [/\bomega ?-?3s?\b/],
    words: 'omega omega-3 omega3 3 vegetarian vegetarians vegan vegans veg source sources food foods fish without eat supplement supplements capsule capsules',
    not: /\b(?:deficien\w+|dose|mg|heart|triglycerides?|joints?|pain\w*|much|many)\b/,
    fact: 'Omega-3 without fish: flaxseed, walnuts, chia, mustard and soya bean oil give the plant kind. The body turns only a little of it into the kind in fish. Whether vegetarians need capsules is not settled.',
    answer: `From seeds, nuts and oil. They have the plant kind of omega-3:

- **Flaxseed (alsi):** a spoon a day, ground, in atta or on dal. This is the cheapest way.
- **Walnuts:** a few on most days.
- **Mustard oil:** good for part of your cooking.

Your body turns a little of it into EPA and DHA, the two other kinds. Whether that little is enough is not settled, so algal oil capsules are an option, not a must.`,
    source: 'ICMR-NIN, Recommended Dietary Allowances, 2020; Burdge, 2022',
  },
  {
    id: 'tea-meals', need: [/\b(?:tea|chai|coffee)\b/, /\b(?:meals?|lunch|dinner|breakfast|food|eating)\b/, /\b(?:when|after|before|with|gap|between|long)\b/],
    words: 'tea chai coffee meal meals lunch dinner breakfast food eating drink drinking gap between hour hours',
    not: /\b(?:sugar|sleep|night|gym|workout|training|weight|fat|acid\w*|gas|green|fasting|bp|empty)\b/,
    fact: 'Tea and coffee with a meal lower the iron the body takes from it. In a small trial, tea an hour after the meal did about half the harm of tea with the meal. Leave about an hour.',
    answer: `Leave about an hour between your meal and your tea or coffee. With the meal, they lower how much iron your body takes from the food. In a study with 12 women, waiting one hour halved that effect. That is little proof, but waiting costs nothing.

It matters most if you eat vegetarian, have heavy periods or were told your iron is low. Lemon, tomato or a fruit with the meal helps the other way.`,
    source: 'Ahmad Fuzi, American Journal of Clinical Nutrition, 2017',
  },
  {
    id: 'soya-men', need: [/\bso(?:ya?|ybeans?)\b/, /\b(?:testosterone|hormones?|estrogen|oestrogen|men|man|male|boobs|breasts?|females?)\b/], words: 'breast breasts boobs friends give gives grow soya soy soybean soybeans chunks tofu milk testosterone hormone hormones estrogen oestrogen men man male males lower lowers low reduce reduces increase affect affects eat eating females',
    not: /\b(?:how (?:much|many)|max\w*|limits?|too much|(?:per|a|each) day)\b/,
    fact: 'Soya does not lower testosterone or change male hormones: meta-analyses of clinical studies found no effect at any dose tested.',
    answer: `Soya is fine for men. Reviews that pooled the clinical studies found that soya foods and soya protein do not change testosterone or other male hormones, at any amount tested.

It is one of the richest vegetarian proteins, so keep it. Researchers have not found a proven maximum for a healthy man. Your plan uses at most 50 g of dry chunks a day, about 26 g of protein: that is my own careful limit, so that other foods get room too.`,
    source: 'Hamilton-Reeves, Fertility and Sterility, 2010; Reed, Reproductive Toxicology, 2021',
  },
  {
    id: 'sleep', need: [/\bsle(?:ep|ept|eping)\b/, /\b(?:how (?:much|many|long)|\d ?(?:hours|hrs)|hours|enough|more)\b/], words: 'slept hrs train training more less 3 4 5 gym matter muscle work out sleep sleeping hours night muscle muscles growth recovery need enough 6 7 8',
    fact: 'Adults 18 to 60: 7 or more hours of sleep a night, regularly (AASM and SRS consensus). More training does not replace it.',
    answer: `7 or more hours a night, regularly. That is the joint advice of two American sleep societies for adults from 18 to 60.

If you are below that, add time in bed before you add training. A steady wake-up time, also at weekends, is the easiest place to start.

Too little sleep also costs you in the gym: reviews found that losing sleep lowers performance.`,
    source: 'American Academy of Sleep Medicine and Sleep Research Society, 2015; Craven, Sports Medicine, 2022',
  },
  {
    id: 'weigh-in', need: [/\bweigh (?:myself|in|my ?self)\b|\bcheck my weight\b|\bstep on the scale\b/, /\b(?:how often|daily|every ?day|when|what time|should)\b/], words: 'weigh weighing myself self in check weight step scale time morning often everyday',
    fact: 'Weighing alone does little; together with a food and training plan it helped people lose more. Daily and weekly did about equally well. Same conditions, compare 7-day averages. If the number upsets them, weekly or not at all.',
    answer: `Most mornings if you do not mind it, or once a week if you prefer. In trials, weighing daily and weekly worked about equally well. The scale alone changes little: it helped people who also had a plan for food and movement, and that is how I use it.

- **Same conditions:** in the morning, after the toilet, before eating or drinking.
- **Look at the 7-day average,** not at one day. Water, salt and a late dinner move the number up and down.
- **If the number spoils your day,** weigh less often. Your log and your clothes tell you enough.`,
    source: 'Madigan, International Journal of Behavioral Nutrition and Physical Activity, 2015',
  },
  {
    id: 'supersets', need: [/\bsuper ?-?sets?\b/], words: 'superset supersets super set sets save time training train session workout muscle muscles short',
    fact: 'Supersets make sessions shorter; no clear loss of strength or muscle was found, but only three small studies followed people for weeks. They feel harder and need more recovery. Pair opposite muscles (push with pull), not two for the same muscle, and not heavy squats or deadlifts.',
    answer: `Supersets are a good way to save time. In a review of studies they made sessions about a third shorter, and strength and muscle grew about as much. Only three small studies followed people for weeks, so that is not certain. They do feel harder.

- **Pair opposites:** a press with a row, or biceps with triceps. While one works, the other rests.
- **Do not pair** two exercises for the same muscle: you get fewer reps.
- **Keep heavy squats and deadlifts apart,** with their full rest.

Rest after each pair as long as the app shows for one exercise.`,
    source: 'Zhang, Sports Medicine, 2025',
  },
  {
    id: 'belly-fat', need: [/\b(?:belly|stomach|tummy|pet|love handles|side|spot|face|chest|arm|thigh)s?\b/, /\b(?:fat|charbi|reduc\w+|useless|love handles)\b/], words: 'pet ki charbi kam kare karu kaise ko only get rid off belly stomach tummy love handles side spot face chest arm arms thigh thighs fat reduce reducing reduction lose losing loss burn remove exercise exercises crunches abs ab situps sit-ups plank fast quickly target',
    anyone: true,
    fact: 'Nobody should count on losing fat from one chosen place: two older trials found no such effect, two newer small ones (30 people together) found some with a lot of ab work. It comes off all over with a calorie gap, strength training and walking.',
    answer: `**You cannot choose the belly, but you can lose the fat.** Do not count on it from ab exercises: in one study, six weeks of them did not reduce belly fat, and in another, training one leg took no extra fat off that leg. Two newer studies found a little more fat loss around the middle, but only with a lot of ab work, and with just 30 people in all.

Fat comes off all over, belly included, when you eat a little less than you use:
- Keep to your plan's calories, with protein in every meal.
- Do your strength sessions, so that you keep your muscle.
- Walk more each day.

Ab exercises are good for a strong middle. Do them for that.`,
    source: 'Vispute, 2011, and Ramírez-Campillo, 2013, Journal of Strength and Conditioning Research; Paoli, 2021; Brobakken, Physiological Reports, 2023',
  },
  {
    id: 'sitting', need: [/\b(?:sit|sitting|desk|office)\b/, /\b(?:hours?|stiff|job|work|all day|long)\b/], words: '9to5 feel stiff tips from tight sit sitting desk office job work hours hour long 6 7 8 9 10 12 stand move moving healthy',
    not: /\b(?:lunch|snacks?|eat|pain|sit-?ups?)\b/,
    fact: 'WHO: sit less; replacing sitting with any movement helps, no exact limit is known. More activity helps to offset long sitting.',
    answer: `Break it up, and move more in the rest of the day. The World Health Organization advises less sitting for everyone. There is no proven limit in hours, but any movement in place of sitting helps.

- **At work:** stand up whenever you take a call or fill your bottle, and take the stairs.
- **On the way:** walk part of the trip, or 10 minutes after lunch.
- **In the week:** your training sessions plus 150 minutes of brisk walking make a big part of the difference.

Pick one of these and do it tomorrow.`,
    source: 'World Health Organization, physical activity guidelines, 2020',
  },
  {
    id: 'kidneys', need: [/\b(?:protein|whey)\b/, /\b(?:kidneys?|liver)\b/], words: 'liver destroy destroys true post workout spoil spoils ruin ruins bad whey powder powders shake shakes protein high kidney kidneys damage damages harm harms harmful hurt diet eating',
    fact: 'In healthy active people, more protein shows no sign of kidney harm (ISSN 2017), though the long studies were small. With kidney disease, protein is set by the doctor.',
    answer: `Not in healthy people, as far as anyone has seen. Studies of active people who ate far more protein than your plan asks for, some for a year, found no sign of kidney damage. In one of them, 14 trained men, the liver values stayed fine too. They were small, so I do not go higher than you need.

It is different if you have kidney or liver disease: then your doctor sets how much protein you may have. If you are not sure, or it runs in your family, a simple blood test tells you.`,
    source: 'International Society of Sports Nutrition, protein and exercise, 2017; Antonio, Journal of Nutrition and Metabolism, 2016',
  },
  {
    id: 'stop-rice', need: [/\b(?:rice|chawal|rotis?|chapatis?|bread|wheat|carbs?|carbohydrates?|maida)\b/, /\b(?:stop|quit|give up|avoid|cut out|cut|leave|chhod|chod|band|fatten\w*|make me fat|makes? you fat)\b/], words: 'rice chawal roti rotis chapati chapatis bread wheat carb carbs carbohydrates stop quit give up avoid cut out leave chhod chod band du dun kar aur fat weight loss lose losing eating eat fattening makes completely fully white',
    not: /\b(?:night|evening|dinner|before|after|late|diabet\w*|gluten|coeliac|celiac)\b/,
    fact: 'Nobody has to give up rice or roti to lose fat. ISSN 2017: a sustained calorie gap decides, and low-carb and low-fat diets work about equally well.',
    answer: `No single food makes you gain fat, so you do not have to give up rice or roti. What decides is how much you eat over the whole day, and studies found that low-carb and low-fat diets work about equally well for losing fat.

- **Keep your rice or roti,** in the portions of your plan.
- **Put a protein food first,** such as dal, curd, paneer or eggs, and fill up with vegetables.
- **Measure it for a week,** the second serving too. Then you know whether rice is really where your calories come from.

If you feel better with less of it, eat less of it. That is a matter of taste, not a must.`,
    other: `No single food makes you gain fat, so you do not have to give up rice or roti. What decides is how much you eat over the whole day, and studies found that low-carb and low-fat diets work about equally well for losing fat.

- **Keep your rice,** in the portions of your plan.
- **Put a protein food you eat first,** and fill up with vegetables.
- **Measure it for a week,** the second serving too.`,
    source: 'International Society of Sports Nutrition, diets and body composition, 2017',
  },
  {
    id: 'overload', need: [/\bprogressive(?:ly)? overload\w*\b|\b(?:when|how) (?:do|should|can|to|must) (?:i )?(?:add|increase|raise|go up in) (?:more |the |my )?(?:weights?|load)\b/], words: 'progressive overload overloading mean meaning important explain when add increase raise go up more weight weights load lifts exercise exercises gym training lifting',
    not: /\b(?:body\w*|gain|protein|my weight|kgs?|kilos?)\b/,
    fact: 'Progressive overload: the hard, well-performed work a muscle does goes up over time. Default: same load, add reps until every set reaches the top of the range, then the smallest load step.',
    answer: `Progressive overload means that the hard, well-done work of a muscle goes up over time. Without that, the same work only keeps what you have.

1. **Keep the weight** and add reps until every set reaches the top of your range with good form.
2. **Then add the smallest step** your gym has. Your reps drop back to the bottom of the range, and that is the method working.
3. **Start again.** Your log tells you when it is time.

Cutting your rest, adding more exercises or doing half reps with more weight feels harder, but it is not progress.`,
    source: 'Levlofit Handbook, Progressive overload',
  },
  {
    id: 'rir', need: [/\brir\b|\breps? (?:in reserve|left in the tank)\b|\bleft in the tank\b/], words: 'rir rep reps reserve left tank mean meaning stand stands 1-3 1 2 3 explain in the what does number training plan set sets',
    fact: 'RIR = reps in reserve: how many more good reps the person could have done at the end of a set. 0 is failure.',
    answer: `RIR means reps in reserve: how many more good reps you could have done when you stopped the set.

- **3 left:** you stop while it is still fairly comfortable.
- **1 left:** one more good rep, and that would have been all.
- **0 left:** the next rep would not go up. That is training to failure.

Your plan writes it as "left in the tank". If you are unsure, do the last set of an exercise until your form is about to change, and see how far off your guess was.`,
    source: 'Levlofit Handbook, Welcome',
  },
  {
    id: 'free-weights', need: [/\b(?:machines?|smith)\b|\bdumbbells?\b[^.?!]*\bbar(?:bell)?s?\b|\bbar(?:bell)?s?\b[^.?!]*\bdumbbells?\b/, /\b(?:better|worse|best|vs|versus|or|difference|than|as good|build|enough)\b/], words: 'machine machines smith dumbbell dumbbells barbell barbells bar free weight weights better worse best vs versus or difference than as good build enough chest back legs shoulders press bench muscle muscles strength growth training exercises work',
    fact: 'ACSM 2026: strength gains did not depend on free weights versus machines; for muscle growth there is not enough data to pick one.',
    answer: `Neither is clearly better. The American College of Sports Medicine compared free weights and machines: strength did not depend on which one people used, and for muscle growth there is not enough data to name a winner.

So choose by what helps you most:

- **You can move well and add weight step by step:** that exercise is the right one.
- **Barbell:** small steps and heavy loads are easy to set up.
- **Dumbbells:** each arm has to do its own share.
- **Machine:** easy to learn, and practical when you train alone.

Stay with one version for several weeks, so your log can show progress.`,
    source: 'American College of Sports Medicine, resistance training, 2026; Levlofit Handbook, Building a push session',
  },
  {
    id: 'fasted', need: [/\b(?:no time (?:to eat|for (?:food|breakfast))|empty stomach|khali pet|fasted|without (?:eating|food|breakfast)|before breakfast)\b/, /\b(?:train\w*|work-?out|gym|exercis\w*|run|running|lift\w*|cardio)\b/], words: 'have no time to for the empty stomach khali pet fasted without eating food breakfast before train training workout work gym exercise exercising run running lift lifting cardio morning early subah sakte sakta sakti hai hu fine burn more fat better',
    not: /\b(?:faint\w*|dizzy|shaky|ramadan|vrat)\b/,
    fact: 'Training without eating first is a choice of schedule. Eat a protein meal soon after; the day\'s total matters most.',
    answer: `You can. Training without eating first is a question of what fits your morning, not of better or worse results. What you eat over the whole day decides.

- **Afterwards:** have a meal with protein soon, because the last one was the evening before.
- **If you feel weak or your sets get worse,** eat something small first, such as a banana.
- **If you feel dizzy or shaky,** stop, sit down and eat something. If it happens again, see a doctor.`,
    source: 'Levlofit Handbook, Meal timing and Training answers; International Society of Sports Nutrition, nutrient timing, 2017',
  },
  {
    id: 'metabolism', need: [/\bmetaboli\w+\b/, /\b(?:slow|fast|damaged?|broken|boost|speed|increase|raise|improve|low|high)\w*\b/], words: 'metabolism metabolic slow slower fast faster damage damaged broken boost speed up increase raise improve low high lose losing weight fat gain muscle eating body',
    not: /\b(?:thyroid|medicine|tablets?|pregnan\w*|pcos|green tea|meals?|diabet\w*)\b/,
    fact: 'Slow metabolism: ten people who could not lose weight had written down 47% less food than they ate. 1 kg of muscle burns about 13 kcal a day at rest. No food or trick speeds it up much. Weight falls, so needs fall too.',
    answer: `A slow metabolism is rarely the main reason. In one study, ten people who could not lose weight ate far more than they thought: their food record was 47% too low. That happens to honest people, because oil, drinks and snacks are easy to forget.

- **Measure for one week:** log everything in the **Food** tab, the oil and the tea too.
- **Your needs do fall a little** as you get lighter. That is normal, not damage, and I look at your weekly average for it.
- **Muscle helps less than people say:** 1 kg of it burns about 13 kcal a day at rest. Lift because it keeps you strong and holds your muscle while you lose fat.
- **No tea, spice or meal time** speeds it up in a way you would notice. Walking more does use energy.

If you are always cold, very tired or gain weight without eating more, ask a doctor for a check.`,
    source: 'International Society of Sports Nutrition, diets and body composition, 2017',
  },
  {
    id: 'keto', need: [/\b(?:keto\w*|low[- ]?carb|no[- ]?carbs?)\b/], words: 'keto ketogenic low carb carbs no diet good bad better best fat weight loss lose losing muscle should try start work works safe',
    not: /\b(?:lost|\d+ ?kgs?|diabet\w*|pregnan\w*|medicine|insulin|recipe|kidneys?|cholesterol|menu|meal plan)\b/,
    fact: 'Keto and low-carb take off as much fat as other diets when calories and protein are equal (ISSN 2017). It can calm hunger and can slow hard endurance work. With diabetes medicine only with a doctor.',
    answer: `You can, but you do not have to. When calories and protein are the same, keto, low-carb and low-fat diets take off about the same fat. What works is a calorie gap you can keep up.

- **For it:** some people feel less hungry on it.
- **Against it:** hard running can suffer, and with little rice, roti, dal and fruit it is harder to get fibre, and harder still if you eat vegetarian.
- **My way:** your plan keeps your normal food and changes the portions. If you like fewer carbs, eat a little less rice or roti and more dal and vegetables.

If you take medicine for diabetes or blood pressure, or have a kidney problem, do not start it without your doctor.`,
    source: 'International Society of Sports Nutrition, diets and body composition, 2017',
  },
  {
    id: 'meal-count', need: [/\b(?:(?:\d|two|three|four|five|six|small|more|many|frequent) (?:small |big |large )?meals?|meal frequency|eat every (?:\d|two|three|four|few) hours|eat (?:more )?often)\b/, /\b(?:better|best|metabolism|should|how many|need|lose|burn|good|faster)\b/], words: '2 3 4 5 6 two three four five six small big large more many frequent meals meal frequency eat eating every often hours 3 better best metabolism should how need lose burn good faster fat weight loss muscle or than day speed up times',
    not: /\b(?:protein|sugar|diabet\w*)\b/,
    fact: 'The number of meals is a practical choice: it has shown limited effect on weight and body composition. Protein is best spread over three or four meals.',
    answer: `The number of meals is up to you. For the same calories, people lost the same weight on two, three or six meals a day, and many small meals do not speed up your metabolism.

- **Most people do well with three meals and a snack.** That also spreads your protein over the day.
- **Choose what keeps you full:** if small meals leave you hungry all day, eat fewer and bigger ones.
- **What counts** is your total for the day, not the number of plates.`,
    source: 'International Society of Sports Nutrition, nutrient timing, 2017',
  },
  {
    id: 'why-sore', need: [/\b(?:sore|soreness|doms)\b/, /\b(?:why|normal|what is|mean|reason)\b/], words: 'why so sore soreness doms normal what is mean reason muscles muscle after workout gym training leg legs day always every very still two days later',
    not: /\b(?:not sore|never sore|no soreness|knee|back|shoulder|joint|chest pain|throat|neck|eyes?|week|weeks)\b/,
    fact: 'Soreness a day or two after training comes from hard or unfamiliar exercise. It is less after the same session is repeated, and it is no score for a good workout.',
    answer: `That ache a day or two after training comes from exercise that was hard or new for your body. It is normal, and it is not a score for how good the session was.

- **It gets better by itself:** when you repeat the same session a week or two later, you will usually be less sore.
- **Sore today?** Train another muscle, or do an easier session.
- **Do not chase it.** Look at your log to see whether you are getting better.

A sharp pain, a swollen joint or an ache that does not fade within a week is something else: see a doctor.`,
    source: 'Wiecha, Sports Medicine, 2025; Levlofit Handbook, Muscle soreness',
  },
  {
    id: 'easy-run', need: [/\b(?:easy|slow|long) (?:runs?|running|jog\w*)\b|\b(?:run\w*|jog\w*) (?:easy|slow\w*)\b/, /\b(?:pace|fast|slow|speed|how)\b/], words: 'easy slow slowly long run runs running jog jogging pace fast speed how',
    not: /\bhow (?:long|far|many|often)\b/,
    fact: 'Easy runs: a pace where the person can still talk in full sentences. Most running in a week is easy.',
    answer: `Slow enough to talk in full sentences. If you can only get out single words, slow down, or walk for a minute.

It will feel too slow at first, and that is right: most of a running week is easy running, with a little faster work added once that feels steady. I cannot give you a pace per kilometre without knowing your recent runs.`,
    source: 'Levlofit Handbook, Running and Endurance training',
  },
  {
    id: 'hungry', need: [/\b(?:hungry|hunger|starving|bhook)\b/, /\b(?:always|constantly|all (?:the time|day)|so|still|very|stop|feel\w*|control|reduce|night)\b/], words: 'hungry hunger starving bhook always constantly all time day so still very stop feel feeling control reduce at night evening eat diet cutting losing weight while on after dinner',
    not: /\b(?:not|never|thirst\w*|shak\w*|dizz\w*)\b/,
    fact: 'Some hunger is normal in a calorie deficit; regular meals and food with fibre help. Constant hunger with low energy is a sign to slow the diet.',
    answer: `Some hunger is normal, most of all while you lose weight. These help most:

- **Protein in every meal,** also at breakfast.
- **Fill half the plate with vegetables,** and choose whole fruit and pulses often. Whole grains and other food with fibre keep you full for longer.
- **Do not save calories for the evening.** Eat your planned meals at regular times.

If you are hungry all day for more than a week, with poor sleep or little energy, your diet is too strict. Tell me, and we slow it down.`,
    source: 'NHS, eight tips for healthy eating; Levlofit coaching guidance',
  },
  {
    id: 'fibre', need: [/\bfib(?:re|er)s?\b/], words: 'fibre fiber fibres fibers food foods source sources rich high eat more target diet fruit grams g which per',
    not: /\b(?:muscles?|twitch|supplements?|isabgol|psyllium|powder|constipat\w*|gas|bloat\w*|missing|my plan)\b/,
    fact: 'Fibre: at least 25 g a day for adults (WHO). It comes from pulses, vegetables, whole fruit and whole grains.',
    answer: `Aim for at least 25 g a day. Your planned days are built to reach that, so eating them as planned covers it.

- **Where it comes from:** dal, chana and rajma, vegetables, whole fruit and whole grains.
- **Whole fruit, not juice:** most of the fibre stays behind when you press it.
- **If you eat little of it now,** go up over a week or two and drink enough water, so your stomach gets used to it.`,
    source: 'World Health Organization, carbohydrate intake guideline, 2023; Levlofit coaching guidance',
  },
  {
    id: 'iron', need: [/\biron\b/, /\b(?:enough|more|get|foods?|sources?|rich|increase)\b/], words: 'iron enough more get getting food foods source sources rich increase vegetarian vegan diet from which what',
    not: /\b(?:tablets?|supplements?|deficien\w*|anaemi\w*|anemi\w*|low|pills?|pumping)\b/,
    fact: 'Iron from plants is less well absorbed; a vitamin C source with the meal helps, tea or coffee with it reduces absorption. Iron tablets only for a confirmed deficiency.',
    answer: `Eat iron-rich plant foods often, and help your body to take the iron up:

- **Foods:** dal, chana, rajma, dark green vegetables, wholemeal flour, nuts and dried fruit.
- **Add vitamin C to that meal:** lemon juice on the dal, a tomato salad or a guava. Iron from plants is taken up less well, and this helps.
- **Keep tea and coffee away from the meal.** Have them between meals.

If you have heavy periods, or are often tired or out of breath, ask a doctor for a blood test: food alone may not be enough then. Do not take iron tablets on a guess, because too much can be harmful.`,
    source: 'NHS, the vegan diet; NHS, iron',
  },
  {
    id: 'turmeric', need: [/\b(?:turmeric|haldi|curcumin|golden milk)\b/], words: 'turmeric haldi curcumin golden milk doodh water capsule capsules tablet tablets supplement supplements powder drink drinking night morning bed muscle muscles recovery recover soreness sore reduce reduces inflammation joint joints pain gym workout training benefits healthy health gains growth weight loss fat burn immunity',
    not: /\b(?:recipe|allerg\w*|rice|dal|sabzi|curry|calories|kcal|protein in)\b/,
    fact: 'Turmeric or curcumin: not proven for any health purpose, so nothing to add for recovery. Fine as a spice; strong curcumin products have been linked to liver damage.',
    answer: `Drink it if you like the taste, but do not count on it for recovery. It is not yet clear that turmeric, or the curcumin in it, helps with any health problem. For painful knees with osteoarthritis the first results look good, but better studies are needed.

- **As a spice in food or milk:** fine for most people. In milk, the milk brings the protein.
- **Capsules:** I would skip them. Liver damage has been reported in some people, mostly with products made to be absorbed better. They can also upset your stomach.
- **Taking them already?** Stop and see a doctor if you get very tired, feel sick, or have dark urine or yellow skin or eyes.
- **Pregnant?** No turmeric capsules. They may be unsafe.

What does help you recover: enough sleep, enough protein over the day, and a day or two before the same muscle works hard again.`,
    source: 'US National Center for Complementary and Integrative Health, turmeric; Levlofit Handbook, Recovery',
  },
  {
    id: 'multivitamin', need: [/\bmulti-?vitamins?\b/], words: 'multivitamin multivitamins multi-vitamin tablet tablets take need daily every day worth necessary gym',
    fact: 'A multivitamin is at most low-cost cover for a narrow diet; it does not replace food.',
    answer: `Most people who eat a varied diet do not need one. A multivitamin is at best a cheap safety net when your diet is narrow, and it does not replace food.

- **Better first step:** different vegetables, fruit, pulses and whole grains over the week.
- **B12 is the exception:** if you eat no animal foods at all, you need foods with added B12 or a supplement.
- **Not sure whether you lack something?** A blood test through your doctor tells you more than a tablet.

If you take medicines, are pregnant or have a health condition, ask your doctor or pharmacist first.`,
    source: 'NHS, vitamins and minerals; NHS, the vegan diet',
  },
  {
    id: 'weak-side', need: [/\b(?:one|left|right) (?:arm|leg|side|hand|chest|shoulder|biceps?)\b/, /\b(?:weaker|stronger|smaller|bigger|imbalance|uneven)\b/], words: 'one left right arm leg side hand chest shoulder bicep biceps weaker stronger smaller bigger imbalance uneven other than fix',
    not: /\b(?:pain|hurts?|numb\w*|suddenly|tingl\w*|injur\w*|surgery)\b/,
    fact: 'For a weaker side: single-arm and single-leg moves, weaker side first; it sets reps and weight, the stronger side matches.',
    answer: `A small difference between the sides is common. This evens it out:

- **Use single-arm and single-leg moves,** such as a one-arm dumbbell row or lunges.
- **Start with the weaker side.** It sets the weight and the reps, and the stronger side does the same and no more.
- **Film your barbell lifts** now and then, so you see whether you lean or twist to the stronger side.

If the weakness came on suddenly, or with numbness, tingling or pain, see a doctor.`,
    source: 'Levlofit Handbook, Your muscles, mapped',
  },
  {
    id: 'lift-warmup', need: [/\bwarm(?:ing)?[ -]?up\b/, /\b(?:deadlifts?|squats?|bench|press\w*|rows?|lifting|lift|weights?|gym|leg day|heavy)\b/], words: 'warm up warming warmup warm-up deadlift deadlifts squat squats bench press presses rows row lifting lift weights gym leg day heavy sets good proper right before give show',
    not: /\b(?:skip|run\w*|how long)\b/,
    fact: 'Warm-up: a few minutes of light activity, moving stretches, then warm-up sets of the lift itself with rising loads. The warm-up sets matter most.',
    answer: `The best warm-up for a lift is the lift itself, with less weight.

1. **Get warm:** about 5 minutes of easy movement, such as a brisk walk or cycling.
2. **Move the joints you need:** easy squats, hip circles or arm circles. No long, still stretches now.
3. **Warm-up sets:** first the empty bar or a light weight, then two or three sets with more weight and fewer reps, until you are at your working weight.

Later exercises in the session need only one or two light sets. Short of time? Cut step 1, not the warm-up sets. They also show you how the day is going: if a normal weight feels heavy, go lighter today.`,
    source: 'Levlofit Handbook, Warm-up and mobility',
  },
  {
    id: 'sugar-limit', need: [/\b(?:sugars?|sweets?|cheeni)\b/, /\b(?:how much|limit|max\w*|per day|a day|daily|allowed)\b/], words: 'how much sugar sugars sweets cheeni added free limit maximum max per day a daily allowed ok okay healthy can eat have take in one tea teaspoons spoons',
    not: /\b(?:blood|fasting|level|low|my sugar|diabet\w*|fruit|jaggery|honey|did|today)\b/,
    fact: 'WHO: free sugars under 10% of the day\'s energy, about 50 g or 12 level teaspoons at 2,000 kcal. Fruit juice counts, whole fruit does not.',
    answer: `Keep it under 10% of your day's energy. That is the World Health Organization's limit: about 50 g, or 12 level teaspoons, for someone who eats about 2,000 kcal. Less is fine.

- **It counts all of these:** sugar in tea and sweets, honey, jaggery, soft drinks and also fruit juice.
- **It does not count** whole fruit and plain milk.
- **Easiest place to start:** sweet drinks, and one spoon less in every cup of tea.`,
    source: 'World Health Organization, healthy diet',
  },
  {
    id: 'salt-limit', need: [/\b(?:salt|sodium|namak)\b/, /\b(?:how much|limit|max\w*|per day|a day|daily|allowed|too much)\b/], words: 'how much salt sodium namak limit maximum max per day a daily allowed ok okay healthy can eat have take in one too teaspoons',
    not: /\b(?:before|after|during|training|workout|sweat\w*|did|today)\b/, anyone: true,
    fact: 'WHO: under 5 g of salt a day for adults, just under a teaspoon, all food included.',
    answer: `Less than 5 g of salt a day, just under a teaspoon. That is the World Health Organization's limit for adults, and it includes the salt that is already in your food.

- **Where it hides:** pickles, papad, namkeen, instant noodles, sauces and ready meals.
- **At home:** cook with less, and use lemon, jeera, garlic and herbs for taste. Taste first, then salt.`,
    source: 'World Health Organization, sodium reduction',
  },
  {
    id: 'gain-fast', need: [/\b(?:gain|put on|increase|bulk\w*|skinny|thin)\b/, /\b(?:weight|fast\w*|quick\w*|skinny|thin|bulk\w*|kg)\b/], words: 'how do i gain put on increase weight fast faster quickly skinny thin too so bulk bulking up healthy way tips kg some body cannot can\'t cant eat so much food small appetite',
    not: /\b(?:run\w*|jog\w*|not|lose|losing|stop|without|muscle|protein|gainer|make me|makes?|will|rice|rotis?|night|late|carbs|scales?|overnight|went|fat|months?|week|today|what (?:should|can|do|to) (?:i )?eat|\d+)\b/,
    fact: 'Weight gain: eat a little more than you use, every day, with strength training. Slow gain, weekly check on the scale.',
    answer: `Eat a little more than you use, every day, and lift. Eating far more adds more fat and hardly more muscle, so go for slow and steady.

- **Hit your calorie target daily.** It is in the Food tab, and it already includes the extra food.
- **Eat more often** if big plates are hard: a snack in the morning and one in the evening.
- **Add food that is small but rich:** nuts, milk or curd if you have them, a spoon more oil or an extra roti.
- **Train as planned,** so that more of the gain is muscle.
- **Weigh in on 2 or 3 mornings a week.** No change after two weeks? Tell me, and we add food.`,
    source: 'Levlofit Handbook, Weight change answers',
  },
  {
    id: 'gain-rate', need: [/\b(?:how much|how many|how fast)\b/, /\b(?:gain|put on)\b/, /\b(?:months?|week|weekly|monthly)\b/], words: 'how much many fast weight kg kilos should can could do i gain put on in a per each every one month week weekly monthly is healthy normal safe good realistic when while bulking bulk',
    not: /\b(?:muscles?|lose|losing|fat|pregnan\w*|son|daughter|child|\d+)\b/,
    fact: 'Weight gain pace: for building muscle at a healthy weight about 0.25 to 0.5 percent of body weight a week (60 kg: 0.6 to 1.3 kg a month). For someone thin who wants to weigh more, about 0.25 to 0.5 kg a week from 300 to 500 extra kcal a day.',
    answer: `Aim for about 0.25 to 0.5% of your body weight a week. At 60 kg that is about 0.6 to 1.3 kg in a month, at 80 kg about 0.9 to 1.7 kg.

- **Thin, and want to weigh more?** About 0.25 to 0.5 kg a week is fine. The NHS suggests 300 to 500 extra kcal a day, and the body goal Gain weight does that.
- **New to lifting?** The upper end is fine. After years of training, stay at the lower end.
- **Faster than that** brings more extra fat: trained athletes on 500 to 600 extra kcal a day put on 1.1 kg of fat, against 0.2 kg in the group that ate less, with no sure gain in muscle.
- **Judge by your weekly average,** not by one morning. No change after two weeks? Tell me, and we add food.`,
    source: 'Iraki, Sports, 2019; NHS, healthy ways to gain weight',
  },
  {
    id: 'gym-time', need: [/\b(?:best|good|better|right|ideal) time\b|\b(?:morning|evening|night)\b[^.?!]*\b(?:or|better|best|vs)\b/, /\b(?:gym|train\w*|work-?out|exercis\w*|lift\w*)\b/], words: 'what is the best good better right ideal time go to gym train training workout work out exercise exercising lift lifting morning or evening night vs day of for',
    not: /\b(?:eat|food|meal|protein|creatine|after|before|cardio|run\w*|fat|weight|long|hours?|sleep)\b/,
    fact: 'Best time to train: the time the person can keep. In one review, self-chosen habits and a fixed time and place went with stronger habits; morning beat evening in one small study only.',
    answer: `The best time is the one you can keep every week. Choose it yourself, and make it the same time on each training day.

In a review of studies on habits, a routine people chose themselves, at a fixed time and place, became a stronger habit. No hour is proven best for everyone. If evenings often go wrong for you, try mornings.

If you train late, leave some time to wind down before bed.`,
    source: 'Singh, Healthcare, 2024; Levlofit Handbook, Sustainable habits',
  },
  {
    id: 'breathing', need: [/\bbreath\w*\b/, /\b(?:squat\w*|deadlift\w*|bench|press\w*|lift\w*|reps?|sets?|weights?|training)\b/], words: 'how do i should breathe breathing breath during while when squat squats squatting deadlift deadlifts deadlifting bench press pressing lift lifting rep reps set sets weights heavy training in out hold correctly properly right way',
    not: /\b(?:can\W?t|cannot|short\w*|out of|trouble|hard|pain|dizzy|run\w*)\b/,
    fact: 'Breathing in lifts: in on the way down, out on the way up; no long breath holds, above all with high blood pressure.',
    answer: `Breathe in on the way down and out on the way up, on every rep.

1. **Before you move:** take a breath into your belly and make your middle firm.
2. **Going down:** stay firm, still breathing in or with that breath.
3. **Coming up:** breathe out as you push through the hardest part.

Do not hold your breath over several reps. If you feel light-headed, stop the set and sit down. Practise it with a light weight first.`,
    source: 'Levlofit coaching guidance',
  },
  {
    id: 'cravings', need: [/\bcrav\w*\b|\bsweet tooth\b|\b(?:stop|quit) (?:eating )?(?:sweets|sugar|chocolate)\b/], words: 'how do i stop craving cravings crave sweets sweet sugar chocolate tooth quit eating at night after dinner always control have get',
    not: /\b(?:pregnan\w*|binge\w*)\b/,
    fact: 'Cravings: regular meals, plan the sweet instead of banning it, do not keep it within reach.',
    answer: `You do not have to ban sweets. Plan them, and they lose much of their pull.

- **Eat your planned meals at regular times.** Cravings are hardest to handle when you are very hungry.
- **Do not keep sweets within reach** at home or at your desk.
- **Decide on a small portion** and have it after a meal, on a plate, not from the packet.
- **Have an easy swap ready:** a whole fruit is sweet too.

When does it hit you most? Tell me the time of day, and we plan something for it.`,
    source: 'Levlofit coaching guidance',
  },
  {
    id: 'gainer', need: [/\b(?:mass|weight) gainers?\b/], words: 'is are mass weight gainer gainers good bad worth should i take buy need for me powder',
    fact: 'A mass gainer is mostly powdered carbohydrate and protein. Food does the same.',
    answer: `You do not need one. A mass gainer is a powder that brings calories and protein, and normal food does that too.

- **Try food first:** one more snack a day, or a bigger portion of rice, roti or dal at two meals.
- **If you still want a powder,** read the label for sugar and for the protein per serving, and count it in your day.

Tell me what you eat now, and I show you where the extra food fits.`,
    source: 'Levlofit Handbook, Supplements',
  },
  {
    id: 'yoga-swap', need: [/\b(?:yoga|pilates|zumba|swim\w*|dance|dancing|cycling)\b/, /\binstead\b|\breplace\b|\bcount\w*\b|\benough\b/], words: 'can i do is yoga pilates zumba swimming dance dancing cycling instead of today today\'s my the workout session training gym count counts as enough replace alone only for me',
    not: /\b(?:lose|weight|back|pain|pregnan\w*)\b/,
    fact: 'Yoga, swimming and the like are fine extras but do not replace progressive strength training.',
    answer: `Once in a while, yes. Moving is better than skipping, so enjoy it.

As a fixed replacement, no: it does not load your muscles step by step the way your plan does. So keep your strength sessions as the base, and use the other as an extra on a rest day.

- **Today:** do it, and take your planned session on your next free day, or just go on with the next one in your plan.
- **If you would rather do this every week,** tell me on which day, and we see how it fits.`,
    source: 'Levlofit Handbook, Yoga, Pilates and foam rolling',
  },
  {
    id: 'fast-loss', need: [/\b\d+ ?(?:kgs?|kilos?)\b/, /\b(?:in|within) (?:a|one|1|2|two|3|three|4|four) (?:month|months|weeks?|days)\b/, /\b(?:lose|lost|loss|losing)\b/], words: 'keto my friend brother sister lost lose loss losing kg kgs kilo kilos in within a one 1 2 3 4 5 6 7 8 9 10 12 15 20 two three four month months week weeks days how can i want to possible safe did he she',
    fact: 'Fast loss: much of it is water, and too strict a diet costs muscle. 0.5 to 1% of body weight a week is a sensible pace.',
    answer: `Nobody can say how your body will do, but such fast loss is not a goal I would set. A good part of a quick drop is water, and a very strict diet costs muscle.

- **A sensible pace** is 0.5 to 1% of your weight each week. At 80 kg that is about 0.4 to 0.8 kg.
- **It lasts better** when you can still train, sleep and eat with others.
- **Do not copy another person's diet.** You do not know what else was going on.

Your plan already has a pace for your goal. Keep to it, and we look at your weight every week.`,
    source: 'Helms, Journal of the International Society of Sports Nutrition, 2014',
  },
  {
    id: 'bones', need: [/\bbones?\b/, /\b(?:strong\w*|strength\w*|healthy|weak|protect|good for|density)\b/], words: 'how do i keep my bones bone strong stronger strengthen healthy weak protect good for old age older density what exercise exercises food foods best',
    not: /\b(?:broke\w*|fractur\w*|pain|broth|osteopor\w*|tablets?|supplements?)\b/, anyone: true,
    fact: 'Bones: weight-bearing exercise and progressive strength training have a small but real effect on bone density in women after menopause; calcium and vitamin D from food and sun.',
    answer: `Load them, and feed them. A review of 75 studies found that exercise helps bone density at the spine and hip in women after menopause. The effect is small, but real.

- **Strength training:** your plan's sessions, with a little more weight over time.
- **Exercise on your feet:** brisk walking or stairs on the other days.
- **Calcium every day:** from dairy if you have it, otherwise from okra, leafy greens other than spinach and drinks with added calcium.
- **Vitamin D:** sunlight is the main source. If you are rarely outside, ask your doctor about a test.

If you have broken a bone from a small fall, or have been told your bones are thin, see your doctor before you lift heavier.`,
    source: 'Shojaa, Frontiers in Physiology, 2020; Levlofit Handbook, Training for women',
  },
  {
    id: 'whey-amount', need: [/\b(?:whey|protein (?:powder|shakes?))\b/, /\bhow (?:many|much)\b|\b\d (?:scoops?|shakes?)\b/], words: 'how many much scoops scoop whey protein powder shake shakes can should i take have drink per a day daily 1 2 3 4 is are ok safe too',
    not: /\b(?:in|does|contain\w*|cost|price|kidneys?)\b/,
    fact: 'Protein powder: only as much as closes the gap to the day\'s protein target; food first.',
    answer: `Only as many as you need to close the gap to your protein target. Powder has no extra effect beyond the protein in it.

1. **Look at your day:** the Food tab shows your target and what your meals bring.
2. **Read the label** for the protein in one scoop. Tubs differ.
3. **Fill what is missing,** and no more. If you need several scoops every day, your meals need the change, not the shaker.

Is your plan set up with a powder? Then it already counts it. You can see that under Food in **Build my plate**.`,
    source: 'International Society of Sports Nutrition, protein and exercise, 2017',
  },
  {
    id: 'stitch', need: [/\b(?:stitch|side (?:pain|ache|cramp))\b/, /\b(?:run|running|jog|jogging|cardio|stop|avoid|prevent|get|getting)\b/], words: 'stitch stitches side pain ache cramp run running jog jogging cardio stop avoid prevent get getting rid keep always while when during',
    not: /\b(?:chest|surgery|wound|left arm)\b/,
    fact: 'Running stitch: common (about 7 in 10 runners in a year), worse after eating and with sweet drinks; avoid large meals and drinks for 2 hours before; nothing is well proven to stop one that has started.',
    answer: `Start with what you eat and drink before the run. A stitch comes more easily after a meal, and sweet drinks are the worst for it.

- **Before:** no large meal and no large drink in the 2 hours before you run. Small sips are fine.
- **During:** run tall, not bent forward.
- **In the week:** core work may help, and your plan's strength sessions count.
- **When it comes:** slow down or walk until it goes. No trick to stop it is well proven.

It is common: about 7 in 10 runners get one in a year. **Stop and see a doctor** if the pain is in your chest, does not go away when you rest, or keeps coming back without running.`,
    source: 'Morton, Sports Medicine, 2015',
  },
  {
    id: 'abs', need: [/\b(?:abs|six[- ]?pack|core|crunches|sit-?ups)\b/, /\b(?:every ?day|daily|get|see|show|visible|weeks?|days?|months?|how|often|need)\b/], words: 'i 1 2 3 4 5 6 8 10 12 30 can possible abs ab six pack sixpack core crunches situps sit-ups every day everyday daily get see show visible in weeks week days month months how often fast quickly train training work workout times a exercise exercises best want',
    not: /\b(?:pain|hurts?|diastasis|surgery|sore|plank)\b/,
    fact: 'Visible abs need low body fat over the whole body, from a calorie gap over months; ab exercises build the muscle but took no fat off the belly in a 6-week study; no need to train abs every day.',
    answer: `Abs show when there is little fat over them, and that comes from your food and your whole week, not from more crunches. In a study, six weeks of ab exercises alone took no fat off the belly.

- **Food first:** keep to your plan's calories, with protein in every meal.
- **Train your whole body.** Squats, presses and rows work your middle too.
- **Ab exercises:** two or three times a week is plenty, for 2 or 3 sets, made harder over time. They need rest days like any other muscle.
- **Time:** think in months, not in weeks. Where fat comes off last is not in your hands.

You do not need a six-pack to be fit or strong. Going very lean is hard to keep up, and not healthy for everyone.`,
    source: 'Vispute, Journal of Strength and Conditioning Research, 2011; Levlofit Handbook, body fat',
  },
  {
    id: 'oil', need: [/\b(?:oils?|ghee|butter)\b/, /\b(?:best|better|which|good|healthy|healthiest|cooking|cook|bad)\b/], words: 'oil oils ghee butter best better which good healthy healthiest cooking cook bad use indian mustard sunflower groundnut olive coconut soybean rice bran kitchen food weight loss vs what kind type of',
    not: /\b(?:hair|skin|massage|fish|peanut|almond|body|much|many|calories)\b/, anyone: true,
    fact: 'Cooking fat (WHO): oils rich in unsaturated fat (soybean, sunflower, corn, rapeseed) in place of butter and ghee; all oils have about the same calories, so the amount counts.',
    answer: `Take a plant oil that is liquid at room temperature, such as sunflower, soybean, rapeseed (canola) or olive oil. The World Health Organization advises oils like these in place of butter and ghee.

- **The amount counts more than the brand.** All oils have about the same calories, so measure it with a spoon and do not pour from the bottle.
- **Ghee, butter, coconut and palm oil:** for taste, in small amounts.
- **Deep-fried food:** now and then, not every day.`,
    source: 'World Health Organization, healthy diet',
  },
  {
    id: 'missed-reps', need: [/\b(?:reps?|sets?)\b/, /\b(?:can'?t|cannot|can ?not|unable|fail(?:ed)?|miss(?:ed)?|not able|don'?t)\b/, /\b(?:finish|complete|reach|do|hit|get|all|last)\b/], words: 'reps rep sets set can\'t cant cannot unable fail failed miss missed not able don\'t dont finish complete reach do hit get all the last what if should happens when my target to',
    not: /\b(?:pain|hurts?|dizzy|how many|knee|shoulder|back|tired)\b/,
    fact: 'Reps not finished: stop the set when form breaks, note the reps, rest longer, same weight next time; several sessions below the range: a little less weight.',
    answer: `Nothing is lost. Stop the set when you cannot do another clean rep, and log the number you did.

1. **Next set:** rest the full time the app shows, or a minute more.
2. **Next session:** same weight. Try for one more rep than today.
3. **Still under the lower end of your range?** Take the next smaller weight, and build up again.
4. **Several moves down at once?** Look at your sleep, your food and your stress first.

You do not need to fail a rep to grow. The plan wants you to stop while you could still do 1 to 3 more.`,
    source: 'Levlofit coaching, from your plan\'s effort rule',
  },
  {
    id: 'calcium-tablets', need: [/\bcalcium\b/, /\b(?:tablets?|pills?|supplements?|capsules?)\b/], words: 'calcium tablet tablets pill pills supplement supplements capsule capsules take need should can start good safe bones daily every day my for are', anyone: true,
    fact: 'Calcium: adults can get enough from food (reference in India 1,000 mg a day, ICMR-NIN 2020; the NHS says 700); more than 1,500 mg a day from tablets can upset the stomach; ask a doctor first with medicines or a condition.',
    answer: `Ask your doctor before you start. Most adults can get enough calcium from food, and too much from tablets can cause stomach pain and diarrhoea.

- **From food:** dairy if you have it, otherwise okra, leafy greens other than spinach, and soya drinks with added calcium.
- **Worth asking about:** you eat no dairy at all, you are over 60, you had a fracture from a small fall, or you were told your bones are thin.
- **Tell them** about every medicine you take, and about kidney stones if you had any.

If a doctor already gave you calcium, keep taking it the way they told you.`,
    source: 'NHS, calcium',
  },
  {
    id: 'grow-taller', need: [/\b(?:taller|height|inch(?:es)?)\b|\bgrow (?:after|at|when|more after)\b/, /\b(?:taller|increase|grow|gain|add)\b/], words: 'how do can i grow taller height increase gain add more inches at after age 18 19 20 21 22 23 24 25 30 hanging stretching exercise exercises become get my',
    not: /\b(?:muscles?|son|daughter|child|kid|boy|girl|hair|weights?|gym|chest|arms?|legs?|calves|calf|glutes?|biceps|triceps|shoulders?|back|abs|thighs?|waist)\b/, anyone: true,
    fact: 'Height: about 80 percent is inherited; bones grow in length only while growth plates are open; no exercise, stretch or food makes an adult taller.',
    answer: `As an adult you cannot. Bones grow longer only while you are growing up, and about 80% of your height comes from your genes.

- **Hanging, stretching, special powders:** none of them makes adult bones longer. Save the money.
- **What you can change:** stand and sit upright, and build your back and shoulders. That changes how tall you look.
- **Still growing?** Eat enough, with protein in every meal, sleep well and train with good form.

If you are under 18 and worried about your height, ask a doctor.`,
    source: 'MedlinePlus Genetics, is height determined by genetics?',
  },
  {
    id: 'hair-loss', need: [/\bhair\b/, /\b(?:fall\w*|loss|losing|lose|thin\w*|bald\w*|shed\w*)\b/], words: 'my hair is falling out fall loss losing lose thinning thin bald balding shedding shed why how to stop because of diet training gym creatine whey protein weight a lot too much am i does cause',
    not: /\b(?:chemo\w*|cancer|creatine|whey|protein|steroids?)\b/, anyone: true,
    fact: 'Hair loss: 50 to 100 hairs a day is normal; causes include family pattern, illness, stress, weight loss and low iron; a doctor finds the cause.',
    answer: `Losing 50 to 100 hairs a day is normal. If it is clearly more, let a doctor look at it, because the cause decides what helps.

- **Often it is in the family,** and has nothing to do with training.
- **It can also be for a while,** after an illness, stress, fast weight loss or with too little iron.
- **What you can do now:** do not eat less than your plan says, have protein in every meal, and do not lose weight faster than planned.
- **Do not buy** tablets or oils before you know the cause. For iron, ask for a blood test first.`,
    source: 'NHS, hair loss',
  },
  {
    id: 'stairs', need: [/\b(?:stairs|steps|climb\w*|walking uphill)\b|\b(?:breathless|out of breath|short of breath)\b.*\b(?:when|while|from|after|on) (?:i |just |my |a )*(?:walk\w*|short walk)\b/, /\b(?:tired|breathless|out of breath|breath|exhausted|puff\w*|winded)\b/], words: 'feel short walk walking just while from flight flights i get tired breathless out of breath exhausted puffed winded when climbing climb stairs steps walking uphill up the why do so quickly easily after one floor am is it normal',
    not: /\b(?:chest|pain|faint\w*|dizzy|pregnan\w*|legs? hurt)\b/, anyone: true,
    fact: 'Breathless on stairs: common when unfit, but new or worsening breathlessness in everyday activity needs a doctor; chest tightness needs emergency help.',
    answer: `First one question: is this new, or getting worse? Then see your doctor before you train harder. Getting out of breath in things you do every day can have a cause that should be checked.

If it has been the same for a long time and you feel well otherwise, it is often fitness, and that you can train:

- **Walk on most days,** at a pace where you can still talk. Add a few minutes each week.
- **Use the stairs as practice:** one floor, slowly, with the rail, and a rest at the top. Add a floor when it feels easy.
- **Your strength sessions** make each step cost you less.

**Get emergency help at once** if you cannot get words out, your chest feels tight or heavy, or your lips turn blue or grey.`,
    source: 'NHS, shortness of breath',
  },
  {
    id: 'late-period', need: [/\bperiods?\b/, /\b(?:late|delayed?|missing|not (?:come|came)|has ?n.t come|skipped|stopped)\b/], words: 'my period periods is are has have been late delay delayed missing not come came hasn\'t skipped stopped because of from due to training gym exercise workout workouts diet dieting weight loss why can does do cause it this month by days week normal ok a few start starting started since lifting eating less got get',
    not: /\b(?:pain|cramps|bleeding|pregnant)\b/, anyone: true,
    fact: 'Late period: common causes are pregnancy, stress, sudden weight loss, a lot of exercise, hormonal contraception, near menopause; doctor after 3 missed in a row or other symptoms.',
    answer: `Training more or eating less can be the cause, but it is not the only one, so do not assume it. A lot of exercise, sudden weight loss and stress can make a period late. So can pregnancy, some contraceptives and the years before menopause.

- **Could you be pregnant?** Take a test first, before the next hard session.
- **Eating much less, or losing weight fast?** It can be a sign that you eat too little for your training, which also harms your bones. Do not go below your plan's calories, and tell me, so we can slow down.
- **See a doctor** if you have missed 3 in a row, if your periods have become irregular, or if you also feel very tired or lose or gain weight without a reason.

Until you know, train at an easy level.`,
    source: 'NHS, missed or late periods; Mountjoy, British Journal of Sports Medicine, 2023',
  },
  {
    id: 'run-heart-rate', need: [/\b(?:heart ?rate|pulse|bpm)\b/, /\b(?:run|running|jog|jogging|cardio|walk|walking|exercise|training|cycling|workout)\b/, /\b(?:what|which|how high|should|target|good|normal|best)\b/], words: 'what which how high should my heart rate heartrate pulse bpm be when while during i for run running jog jogging cardio walk walking exercise training cycling workout target good normal best zone is a the easy',
    not: /\b(?:rest|resting|sleep|palpitations?|chest|pain|fat[- ]?burn\w*)\b/,
    fact: 'Heart rate: maximum about 208 minus 0.7 times the age (Tanaka 2001), off by 10 beats or more for some; moderate effort about 64 to 76 percent of it, hard effort 77 to 95 percent (ACSM, Garber 2011). The talk test needs no watch.',
    answer: `For an easy run, a pace at which you can still speak in full sentences. That works without a watch, and it is what your easy runs are for.

With a watch, use this as a rough guide. Your maximum is about 208 minus 0.7 times your age, and moderate effort is about 64 to 76% of it. Slower is fine too:

| Age | Moderate | Maximum, about |
| --- | --- | --- |
| 20 | 124 to 147 | 194 |
| 30 | 120 to 142 | 187 |
| 40 | 115 to 137 | 180 |
| 50 | 111 to 131 | 173 |
| 60 | 106 to 126 | 166 |

Hard work starts at about 77%. The formula can be 10 beats or more off for one person, so if the number and your breathing disagree, trust your breathing. **Stop and get help** with chest pain or if you feel faint.`,
    source: 'Tanaka, Journal of the American College of Cardiology, 2001; ACSM position stand (Garber), 2011',
  },
  {
    id: 'bed-protein', need: [/\b(?:milk|casein|protein|curd|dahi|paneer|doodh)\b/, /\b(?:before (?:bed|sleep(?:ing)?)|at (?:night|bedtime)|bedtime)\b/, /\b(?:good|muscles?|help|helps|should|drink|have|need|is|build)\b/], words: 'is milk casein protein curd dahi paneer a glass of drinking having before bed sleep sleeping at night bedtime good bad ok for muscle muscles growth recovery gain help helps should i drink have need build building',
    not: /\b(?:weight|fat|which|better|or|sugar)\b/,
    fact: 'Protein before bed (ISSN 2017): 30 to 40 g of casein raised overnight muscle building. A glass of milk has much less. The day total counts most.',
    answer: `It is fine, and it counts toward your protein for the day. That daily total matters most, not the hour.

There is some research on protein before bed: 30 to 40 g of casein, the slow protein in milk, raised muscle building overnight. In longer training studies the hour made no sure difference once the day's protein was the same. One glass of milk has far less than 30 g, so do not expect much from the milk alone.

- **Short on protein today?** Then milk, curd or paneer in the evening is a good way to close the gap, if they fit your food settings.
- **Target already reached?** You do not need it.
- **It disturbs your sleep or your stomach?** Have it earlier.`,
    source: 'International Society of Sports Nutrition, protein and exercise, 2017',
  },
  {
    id: 'sleep-better', need: [/\b(?:sle(?:ep|eping)|asleep|insomnia)\b/, /\b(?:better|improve|faster|cannot|can'?t|can not|unable|trouble|not able|bad|poor|fall|tips)\b/], words: 'how do can i sleep sleeping asleep better improve faster my cannot can\'t cant can not unable trouble am having able to bad poor quality fall tips at night insomnia have get for why is so lately these days',
    not: /\b(?:pain|snor\w*|pills?|tablets?|melatonin|magnesium|ashwagandha|creatine|muscles?|weight|months?|train|training)\b/, anyone: true,
    fact: 'Sleep: adults 18 to 60 need 7 hours or more (AASM 2015); more time in bed and naps helped athletes most (Cunha 2023, 25 studies); usual bedtime tips have thin support; caffeine late can harm sleep. Lasting trouble: doctor.',
    answer: `Start with more time in bed: go to bed 30 minutes earlier for a week. Adults up to 60 need 7 hours or more, and in a review of studies with athletes, longer nights and naps helped the most.

- **Same time to get up,** also on Sunday.
- **Coffee and tea early in the day.** Caffeine late can disturb your sleep.
- **Dark, cool and quiet** costs nothing and is worth a try, but do not expect much from it alone.
- **A short night?** A nap early in the afternoon helps. Take your session a little easier that day.

See a doctor if you have slept badly for some weeks, if you wake up gasping, or if worry keeps you awake.`,
    source: 'American Academy of Sleep Medicine, 2015; Cunha, 2023; Levlofit Handbook, Sleep',
  },
  {
    id: 'older', need: [/\b(?:[6-8]\d|sixty|seventy|older|old|age)\b/, /\b(?:strength|weights?|lift\w*|gym|training|exercis\w+|work-?outs?|muscles?)\b/, /\b(?:safe|too|late|start|risky|dangerous|good|should|can)\b/], words: `i'm old older age aged sixty seventy strength training weights weight lift lifting gym exercise workout workouts late start risky dangerous build muscle muscles too years year ${Array.from({ length: 30 }, (_, i) => 60 + i).join(' ')}`,
    not: /\b(?:son|daughter|child|kids?|month|weeks?|kg)\b/,
    fact: 'Strength training suits older adults; WHO: from 65, varied activity with balance and strength on 3 or more days a week, because it helps prevent falls. Balance work prevents falls, alone or with strength work; strength work alone is not shown to. It is never too late to start.',
    answer: `Strength training suits you too, and it is not too late to start. The World Health Organization advises it for older adults because it keeps you able to do things yourself. From 65 it asks for strength and balance work on 3 or more days a week.

Against falls, the balance work counts most. In a large review of trials, people who practised balance and everyday movements had about a quarter fewer falls. Strength work alone was not shown to do that, so do both.

- **Start light:** choose weights you control easily and add a little only when every rep is steady.
- **Do the warm-up** at the top of your session each time.
- **Hold on to something** for the balance moves until you feel safe.

Ask your doctor before you start if you have a heart condition, get chest pain or dizziness when you move, or fell recently.`,
    source: 'World Health Organization, physical activity guidelines, 2020; Sherrington, Cochrane Database of Systematic Reviews, 2019',
  },
  {
    id: 'run-walk', need: [/\b(?:run(?:ning)?|jog(?:ging)?)\b/, /\bwalk(?:ing)?\b/, /\b(?:or|vs|versus|better|more|than)\b/], words: 'run running jog jogging walk walking versus vs fat burn burns weight loss lose losing calories cardio brisk which',
    fact: 'Per minute, easy running uses about twice the energy of a moderate walk (Compendium: 7.5 against 3.8 MET). Fat loss follows the whole day, not the kind of cardio.',
    answer: `Minute for minute, running burns more: an easy run uses about twice the energy of a normal walk. But walking is easier to do often and for longer, and fat loss follows what you eat and do over the whole week, not the kind of cardio.

- **Short on time and used to running?** Run.
- **New to it, tired from your sessions, or heavier?** Walk briskly, most days.
- **Or mix them:** a minute of easy running, two minutes of walking, and repeat.

The one you will still do next month is the better one.`,
    source: 'Compendium of Physical Activities, 2024',
  },
  {
    id: 'motivation', need: [/\b(?:motivation|motivated|lazy|give up|giving up|don'?t feel like (?:training|it|going|working out))\b/], words: "motivation motivated lazy give giving up don't feel like training going working gym train workout workouts no not lost lose more any anymore longer stay keep zero feeling lately",
    not: /\b(?:life|living|everything|myself|depress\w*|hopeless)\b/, anyone: true,
    fact: 'Motivation: a review of 66 studies links enjoying the activity and choosing it yourself with keeping it up. Make the next step small.',
    answer: `That happens to almost everyone, and you do not need to feel motivated to do the next small thing.

- **Make it tiny:** do only the warm-up and the first exercise of your next session. Stop there if you want to.
- **Fix one time:** the same days and the same hour, so you do not have to decide each time.
- **Pick what you enjoy:** in a review of 66 studies, people who enjoyed their exercise were more likely to keep it up. If a move bores you, tell me and we swap it.

What makes it hard right now: time, tiredness, or the workouts themselves? I can change the plan for each of these. If you have felt low for more than two weeks, also outside training, talk to a doctor or someone you trust.`,
    source: 'Teixeira, International Journal of Behavioral Nutrition and Physical Activity, 2012',
  },
  {
    id: 'bp-food', need: [/\b(?:bp|blood pressure|hypertension)\b/, /\b(?:eat|food|foods|diet|lower|reduce|bring|control)\b/], words: 'bp blood pressure hypertension eat eating food foods diet lower reduce bring down control high',
    not: /\b(?:medicine|tablets?|pills?|stop|now|headache|\d)\b/, anyone: true,
    fact: 'Blood pressure (WHO): less salt, more vegetables and fruit, less saturated fat and alcohol, a healthy weight, 150 minutes of activity a week. Medicine is never changed without the doctor.',
    answer: `Less salt is the first step. The World Health Organization also names these for lowering high blood pressure:

- **Salt:** stay under 5 g a day in all, about one level teaspoon. Pickle, papad, namkeen, instant noodles and packaged sauces hold a lot of it.
- **Vegetables and fruit:** some at every meal.
- **Fat:** less fried food, butter and ghee.
- **Move:** at least 150 minutes a week, for example a brisk walk on 5 days.
- **Little or no alcohol, and no tobacco.**

Food works next to your medicine, not in place of it. Never stop or change a tablet yourself, and ask your doctor before you use a salt substitute: many contain potassium, which is not safe for everyone.`,
    source: 'World Health Organization, hypertension, and healthy diet',
  },
  {
    id: 'squat-how', need: [/\bsquats?\b/, /\b(?:how (?:do|to|should)|form|technique|properly|correctly)\b/], words: 'squat squats barbell bodyweight form technique proper properly correctly perform', not: /\b(?:many|much|often|deep|goblet|split|jump|knees?|pain|hurts?)\b/,
    fact: 'Squat: feet about shoulder width, toes slightly out, back straight, knees in line with the toes, down under control, push through the whole foot.',
    answer: `1. Stand with your feet about shoulder width apart, toes turned out a little.
2. Breathe in, and bend knees and hips together, as if you sit down between your heels.
3. Go down slowly, as low as your back stays straight. Let your knees point the same way as your toes.
4. Push the floor away with your whole foot, and breathe out on the way up.

**Check yourself:** film one light set from the side. If your heels lift or your back rounds, go less deep or lighter. Stop if anything hurts.

You can see the movement in your session: tap the exercise in the **Train** tab.`,
    source: 'Free Exercise DB, barbell squat',
  },
  // Practice run 2026-12-29: "I have no checked source" for the most common squat fault.
  {
    id: 'squat-heels', need: [/\bheels?\b/, /\b(?:squats?|squatting)\b/, /\b(?:up|lift\w*|ris\w+|rais\w+|off|down|flat)\b/], words: 'heel heels squat squats squatting come comes coming came up lift lifts lifting rise rises rising raise raised leave leaves off the floor ground stay keep down flat not mistake reason fix deep bottom form can\'t cannot low',
    not: /\b(?:pain|hurts?|shoes?|calf|calves|numb)\b/,
    fact: 'Heels lifting in a squat: the weight goes to the toes, often from stiff ankles or going deeper than they allow. Go lighter and a little less deep, whole foot on the floor; a thin plate under the heels is a common aid.',
    answer: `Your weight is moving onto your toes. That mostly comes from stiff ankles, or from going deeper than your ankles allow today.

1. **Go lighter,** and film one set from the side.
2. **Feel three points on the floor:** big toe, little toe and heel. Sit down between your heels, and let your knees go forward over your toes.
3. **Stop just above the depth where the heels lift.** That depth counts. Go lower only as it gets easier.
4. **Before you squat:** put one foot a hand's width from a wall and bring the knee to the wall, heel down, 10 slow times on each side.
5. **Still lifting?** Put a thin weight plate under each heel, or hold a dumbbell in front of your chest.

Stay with the weight at which every rep keeps the heels down, and add more only then. If it hurts, stop.`,
    source: "Levlofit's own coaching guidance; few studies compare such cues",
  },
  {
    id: 'how-sure', need: [/\b(?:sure|certain|proof|proven|evidence|know|guarantee)\b/, /\b(?:works?|working|right|this|plan|results?)\b/, /^(?:but |and )?(?:how (?:sure|certain) are you|are you sure|what (?:is|'s) the (?:proof|evidence)|is (?:this|it|my plan|the plan) (?:proven|evidence)|how do (?:you|i) know)\b/], words: 'sure certain proof proven evidence based behind know guarantee guaranteed this it plan training session program workout works work working right results result will for me these exercises', anyone: true,
    fact: 'How sure the plan is: well shown that regular strength training with harder steps and enough protein builds muscle and strength; less sure are exact sets and speeds; level cut-offs and the choice of moves are our own coaching rule. Nobody can promise a result for one person.',
    answer: `Sure about the main things, less sure about the details, and nobody can promise what your own body does.

- **Well shown in many studies:** training each muscle regularly, making it slowly harder, and eating enough protein.
- **Less sure:** the exact number of sets, how close to your limit to go, and how fast you improve. Studies give a range, and people differ.
- **Our own coaching rule:** where one level ends and the next begins, and why this move and not a similar one. No study settles that.

So we check it on you: log your sets and your weight. If nothing moves for three to four weeks, we change one thing.

Every rule with its studies is in the **More** tab under **The research behind your training**.`,
    source: "Levlofit's evidence page",
  },
  {
    id: 'why-moves', need: [/^(?:but )?why\b/, /\b(?:these|this|those|my)\b/, /\b(?:exercises?|moves?|work-?outs?|session)\b/], words: 'exercise exercises move moves workout workouts session these this those my today others other not and me picked choose chosen chose', anyone: true,
    not: /\b(?:pain|hurts?|long|short|hard|easy|tired|sore|late|same|every)\b/,
    fact: 'Why these moves: each week covers squat, hinge, push, pull and trunk, then smaller moves for the goal; picked by level, equipment and injuries. Studies do not show one best move for a muscle; the pick is our own rule.',
    answer: `Your week has to train the whole body, and each session takes its share of that.

- **The big moves come first:** a squat, a hip bend such as a deadlift, a push and a pull. They train the most muscle in the time you have.
- **Then smaller ones** for the muscles your goal needs more of.
- **Your answers decide the rest:** your level, the equipment you have, how long you want to train, and any injury you told me about.

No study shows that one exercise is the best for a muscle. What counts is that you do the move well, reach enough hard sets, and make it slowly harder. So the exact pick is our own coaching rule.

You dislike one, or it does not feel right? Tell me which, and I look for one that trains the same muscles.`,
    source: "American College of Sports Medicine, 2026; Levlofit's own coaching guidance",
  },
  {
    id: 'short-sessions', need: [/\b(?:hate|don'?t like|do not like|dislike|no time for|can'?t do|not a fan of)\b/, /\blong (?:work-?outs?|sessions?|training)\b/], words: 'hate don\'t dont not like dislike no time fan can\'t cant long workout workouts session sessions training train work office college suits suit before in morning mornings evening short',
    not: /\b(?:pain|hurts?|runs?|running)\b/,
    fact: 'Short sessions work: what counts is the hard sets over the week. 20 to 30 minutes with 3 or 4 big moves are enough to get stronger at first.',
    answer: `Short sessions suit you, and they work. What counts is your hard sets over the week, not the length of one session.

- **20 to 30 minutes** with 3 or 4 big moves are enough to get stronger, above all in your first year.
- **Save time between sets, not in them:** go from a leg move straight to an upper-body move and rest after both.
- **Always keep the warm-up,** even 3 minutes of it.
- **Before work:** put your clothes and water ready in the evening. Something small to eat first is a choice, not a must.

Do you want it shorter than now? Write "change my sessions to 20 minutes", and I show you the new plan before anything changes.`,
    source: "American College of Sports Medicine, 2026; Levlofit's own coaching guidance",
  },
  {
    id: 'make-up', need: [/\b(?:make up|catch up|double|add back|repeat)\b/, /\b(?:sessions?|work-?outs?|training|sets?|days?)\b/, /\b(?:missed|miss|those|them|skipped|last week|lost)\b/], words: 'make up catch double add back repeat session sessions workout workouts training sets set days day missed miss those them skipped last week lost extra next',
    not: /\b(?:sick|ill|fever|injur\w*|pain|creatine|tablets?|protein|calories|food)\b/,
    fact: 'Missed sessions are not made up: go on with the next planned one, a little lighter after a week off.',
    answer: `No. Leave them behind and do only what is planned for this week.

- **Extra sessions on top** make you more tired and sore, and that costs you the next ones.
- **After a week away,** start a little lighter in the first session. A week off costs you little: in trained players strength held for up to three weeks.
- **It keeps happening?** Then the plan has too many days for your life. Tell me how many days you can really train, and I show you the smaller plan before anything changes.`,
    source: "McMaster, Sports Medicine, 2013; Levlofit's own coaching guidance",
  },
  {
    id: 'lift-and-race', need: [/\b(?:run|running|5k|10k|race|half marathon|marathon)\b/, /\b(?:abs|six ?pack|muscles?|strength|lift\w*|gym|physique)\b/, /\b(?:both|together|same time|at once)\b/], words: 'abs six pack sixpack muscle muscles strength lift lifting gym physique run running 5k 10k race half marathon both together same time once build train training january february march april may june july august september october november december next year month',
    not: /\b(?:pain|hurts?|injur\w*|before|after|order|first)\b/,
    fact: 'Lifting and running together: set Hybrid training in the goals; mostly easy running, built up step by step; lift first or keep hours between. Visible abs come mostly from less body fat, so from food.',
    answer: `Yes, you can train for both in one week. Let the plan place the runs, so that your legs get rest between them.

1. **Set it in the app:** More, Your plan, **Edit goals**, and choose **Hybrid training**. Your plan is then built again with lifting and running, from the level you are at now.
2. **Running first grows easy.** Most of it is slow enough to talk. The hard and long runs come when the easy ones feel light.
3. **Lift first** when both fall on one day, or leave some hours between them.
4. **Abs** are trained inside your lifting. That they show depends mostly on body fat, so on your food.

A race has a date and abs do not. If your legs feel worn out as it comes closer, cut some lifting sets, not the easy runs.

Until you change the plan, do not add hard runs on top of it.`,
    source: "Schumann, Sports Medicine, 2022; Levlofit's own coaching guidance",
  },
  {
    id: 'deadlift-how', need: [/\bdead ?lift(?:s|ing)?\b/, /\b(?:how (?:do|to|should|can)|form|technique|properly|correctly|(?:back|spine) (?:straight|flat|neutral)|(?:straight|flat|neutral) (?:back|spine))\b/], words: 'deadlift deadlifts deadlifting dead lift lifts barbell bar conventional form technique proper properly correct correctly perform keep keeping back spine straight flat neutral',
    not: /\b(?:rdls?|romanian|sumo|trap|single|many|much|often|heavy|pain|hurts?|sore|warm\w*|breath\w*|belts?|instead|replace|swap)\b/,
    fact: 'Deadlift: bar close to the legs, back straight, push the floor away with the legs while the chest comes up, stand tall, then bend knees and hips to lower it with a straight back.',
    answer: `1. **Set up:** stand close to the bar. Bend your knees and hips and take the bar with your hands about shoulder-width apart.
2. **Back straight before you pull:** lift your chest until your back is flat.
3. **Push the floor away** with your legs while your chest comes up. Keep the bar close to you, and breathe out.
4. **Stand tall** with your chest up and shoulders back.
5. **Lower it the same way:** bend your knees and hips with your back straight, until the weights touch the floor.

**Check yourself:** film one light set from the side. If your back rounds, take less weight. Stop if anything hurts.

You can see the movement in your session: tap the exercise in the **Train** tab.`,
    source: 'Free Exercise DB, barbell deadlift; Levlofit Handbook, Getting stronger and powerlifting',
  },
  {
    id: 'rdl-how', need: [/\b(?:rdls?|romanian dead ?lifts?)\b/, /\b(?:how (?:do|to|should)|form|technique|properly|correctly)\b/], words: 'rdl rdls romanian deadlift deadlifts dead lift lifts form technique proper properly correctly perform dumbbell barbell', not: /\b(?:many|much|often|pain|hurts?)\b/,
    fact: 'Romanian deadlift: knees slightly bent and still, back straight, push the hips back, weight close to the legs, stop when the back would round, hips forward to stand up.',
    answer: `1. Stand tall with the weight in front of your thighs, knees slightly bent.
2. Push your hips straight back, as if you close a door with them. Your knees hardly bend further.
3. Keep your back straight and the weight close to your legs on the way down.
4. Stop when you feel a stretch in the back of your thighs, or just before your back would round. For most people that is somewhere below the knee.
5. Push your hips forward to stand up, and breathe out.

**Check yourself:** film one light set from the side. It is a movement of the hips, not a squat, and not a bend in the back. Stop if anything hurts.

You can see the movement in your session: tap the exercise in the **Train** tab.`,
    source: 'Free Exercise DB, Romanian deadlift',
  },
  {
    id: 'run-shoes', need: [/\b(?:shoes?|sneakers?|footwear)\b/, /\b(?:run\w*|jog\w*)\b/], words: 'shoe shoes sneakers footwear run running jog jogging runner beginner new buy buying choose pick which type kind pair',
    not: /\b(?:squat\w*|lift\w*|gym|pain|hurts?|blisters?|flat|cricket|football|badminton)\b/, anyone: true,
    fact: 'Running shoes: comfort and fit decide. Choosing them by foot type or arch probably makes little or no difference to injuries (Cochrane 2022, studies of army recruits); price was not tested. The app has no foot test and names no brand.',
    answer: `Buy the pair that feels comfortable from the first step. You do not need a special type for your foot: a Cochrane review found that choosing running shoes by the shape of the foot probably makes little or no difference to injuries. Those studies were done with army recruits, so everyday runners may differ.

- **Fit:** your heel stays in place and your toes can move. Try them on with the socks you run in.
- **Test:** jog a few steps in the shop. If they rub or press there, leave them.
- **Price:** no study in that review tested whether a dearer shoe is safer, so stay in your budget.
- **First runs:** wear new shoes on short, easy runs first.

If your feet or shins keep hurting when you run, tell me before the next run.`,
    source: 'Relph, Cochrane Database of Systematic Reviews, 2022',
  },
  {
    id: 'knee-lock', need: [/\bknees?\b/, /\block(?:ed|ing|out)?\b/], words: 'lock locked locking lockout out my knee knees on leg press squat squats at top of the legs straight straighten fully full when in each rep avoid',
    not: /\b(?:pain|hurts?|stuck|swollen|giv(?:e|es|ing) way|click\w*|catch\w*)\b/,
    fact: 'Knees at the top of a leg press or squat: straighten the legs under control, never snap them back.',
    answer: `Do not snap them straight. Push until your legs are almost straight, keep a small bend, and start the next rep from there.

- **Control the last part.** If the weight jumps at the top, it is too heavy or too fast.
- **Keep your whole foot on the platform,** and your knees in line with your toes.
- **Go only as deep** as your lower back stays on the pad.

If a knee hurts, stop and tell me, and we leave the leg press out.`,
    source: 'Levlofit coaching guidance',
  },
  {
    id: 'night-eating', need: [/\b(?:eat\w*|snack\w*|hungry|hunger|munch\w*)\b/, /\b(?:at night|late|night|midnight|after dinner)\b/, /\b(?:stop|avoid|control|reduce|a lot|too much|always|habit|how)\b/], words: 'i eat eating snack snacks snacking hungry hunger munching a lot too much at night late midnight after dinner how to do stop avoid control reduce always habit it this every',
    not: /\b(?:gym|train\w*|work-?out|before bed|protein|binge\w*|guilt\w*|bad|good|ok|okay|fat|weight|rice|carbs)\b/,
    fact: 'Eating a lot at night: usually too little earlier in the day; eat regular meals, plan a snack, no ban. Out of control or with guilt: doctor.',
    answer: `Look at the whole day first. If breakfast and lunch are small, you may simply be hungry by evening.

- **Eat your planned meals at regular times,** with a protein food in each one.
- **Plan a snack for the evening** instead of banning it, for example curd with fruit or roasted chana. Take it on a plate, then put the rest away.
- **Notice what it is.** Hungry, tired, bored or stressed? Only the first one needs food.
- **Do not skip breakfast** to make up for a big night.

If it feels out of control, or you feel bad about it afterwards, tell me or a doctor. There is good help for it.

What does a normal day look like for you: when is your last real meal before the evening?`,
    other: `Look at the whole day first. If breakfast and lunch are small, you may simply be hungry by evening.

- **Eat your planned meals at regular times,** with a protein food in each one.
- **Plan a snack for the evening** instead of banning it. Take it on a plate, then put the rest away.
- **Notice what it is.** Hungry, tired, bored or stressed? Only the first one needs food.
- **Do not skip breakfast** to make up for a big night.

If it feels out of control, or you feel bad about it afterwards, tell me or a doctor. There is good help for it.`,
    source: 'Levlofit coaching guidance',
  },
  {
    id: 'feel-fat', need: [/\b(?:i|im|i'm) (?:just |always )?(?:feel|feeling|am feeling) (?:so |very |really |too |a bit )?(?:fat|huge)\b|^feeling (?:so |very |really |too )?(?:fat|huge)\b/], words: 'i im i\'m just always feel feeling am so very really too a bit fat huge today right now after eating dinner lunch this morning',
    not: /\b(?:pain|pregnan\w*|legs?|weights?|bar|swollen|lift\w*)\b/, anyone: true,
    fact: 'Feeling fat today: a feeling, not a measurement; the body does not gain fat visibly in a day.',
    answer: `That is a feeling, not a measurement. A body does not get fatter from one day to the next. A big meal, salty food, a bad night or the days around a period can all make you feel heavier.

- **Eat your normal meals today.** Skipping one makes the evening harder.
- **Leave the scale and the mirror alone** for today.
- **Do one thing that feels good:** a walk, a shower, an early night.

If you feel like this on most days, or it changes how you eat, please talk to a doctor or someone you trust about it.`,
    source: 'Levlofit coaching guidance',
  },
  {
    id: 'bad-air', need: [/\b(?:aqi|air quality|bad air|air (?:is |feels |looks )?(?:so |very |really |too )?(?:bad|dirty|poor|polluted)|pollut\w*|smog)\b/, /\b(?:run\w*|jog\w*|walk\w*|train\w*|work-?outs?|exercis\w*|cycl\w*|outside|outdoors?|session)\b/], words: 'i\'m im years yrs old age aged yesterday tomorrow was were will be indian india us american scale min mins minutes minute am pm km morning evening skip should poor dirty really too today\'s aqi air quality is it bad pollution polluted smog very high so today now outside outdoors outdoor run running jog jogging walk walking train training workout exercise cycle cycling session can should i do my in the when how to safe ok go for a with mask or indoors inside delhi mumbai city what about over above',
    not: /\b(?:asthma|wheez\w*|cough\w*|breathless|chest|pregnan\w*)\b/, anyone: true,
    // The two scales differ: fine dust of 60 is 100 in India and over 150 in the US, so both columns, from both governments' limits.
    fact: 'AQI: everyone shorter and easier from 151 on the US scale or 101 on the Indian one; indoors above 200 (US) or 300 (India) (AirNow; Government of India).',
    answer: `It depends on the number your air app shows today, and on its scale:

| Outside training | US scale | Indian scale |
|---|---|---|
| Fine for most people | up to 100 | up to 50 |
| Shorter and easier with a heart or lung disease, in pregnancy or when older | 101 to 150 | 51 to 100 |
| Shorter and easier for everyone, indoors for the people above | 151 to 200 | 101 to 300 |
| Train indoors | above 200 | above 300 |

The same air gets a lower number on the Indian scale. If you do not know which one your app uses, go by the Indian column.

**Coughing or short of breath?** Stop and go inside. With asthma or a heart disease, follow what your doctor told you.`,
    source: 'AirNow, air quality guide; US Environmental Protection Agency, 2024, and Government of India, 2014, limits for fine dust; the match of the scales is Levlofit guidance',
  },
  {
    id: 'run-fuel', need: [/\b(?:eat|food|fuel\w*|drink|have|breakfast|gels?|carbs?)\b/, /\b(?:(?:\d+|ten) ?(?:km?|kilometers?|kilometres?)|half ?marathon|marathon|long runs?|race)\b/], words: 'what to should i can eat food fuel fuelling drink have take breakfast gel gels carbs before during on for a an my the 10 15 20 21 42 5 ten km k kilometers half marathon halfmarathon full long run runs running race day morning tomorrow in and while',
    not: /\b(?:after|weight|fat|empty|fasted|diabet\w*|protein|knee|pain|calories|burn)\b/,
    fact: 'Fuel for runs: up to about an hour a normal meal is enough. Carbs on the way help reliably from about 90 minutes, less surely between 60 and 90; then 30 to 60 g an hour (ISSN 2017).',
    answer: `**Before:** a normal meal with plenty of carbs some hours earlier, such as rice, roti, poha, idli or oats. Choose food that you know sits well with you. If you run early, a banana or some toast is enough for most people.

**During:**

- **Up to about an hour,** as for many 10 km runs: nothing but water if you are thirsty.
- **From about 90 minutes,** as in many half marathons: 30 to 60 g of carbs an hour, in small amounts every 10 to 15 minutes. Between 60 and 90 minutes at a hard pace it may help, but studies do not agree. A medium banana has about 24 g, and 500 ml of a sports drink about 30 to 40 g.

**Nothing new on race day.** Try your food and drink on long training runs first.

How far do you run, and at what time do you start?`,
    source: 'International Society of Sports Nutrition, 2017; USDA FoodData Central, banana',
  },
  {
    id: 'stiff-back', need: [/\b(?:back|kamar)\b/, /\bstiff\w*\b/], words: 'my the lower upper back is feels feel gets very so a bit always stiff stiffness in morning mornings every when i wake up waking after sleeping sleep getting out of bed what to do should how fix help for now days few',
    not: /\b(?:pain\w*|hurt\w*|numb\w*|tingl\w*|leg|legs|fever|fell|injur\w*|deadlift\w*|weeks|months|year\w*)\b/,
    fact: 'Stiff back in the morning: keep moving, warmth helps; doctor when it lasts some weeks, is worse at night, or comes with other signs (NHS).',
    answer: `Moving helps more than resting. A stiff back is common, and it usually gets better within a few weeks.

- **After getting up:** walk around the room for a few minutes, then bend and turn gently, only as far as it feels good.
- **Warmth,** such as a warm shower or a hot water bottle in a towel, can loosen it.
- **Stay active** during the day, and do not sit or lie for hours.
- **Training:** go on if it feels normal once you are warm. Start lighter on deadlifts, squats and rows.

**See a doctor** if it does not get better in a few weeks, is worse at night, stops you in your day, or you lose weight without trying. **Go to a hospital at once** with weakness or numbness in both legs, numbness between the legs, or trouble with your bladder or bowels.`,
    source: 'NHS, back pain; the training line is Levlofit coaching guidance',
  },
  {
    id: 'smoking', need: [/\b(?:smok\w*|cigarettes?|beedis?|bidis?)\b/, /\b(?:muscles?|gains?|gym|train\w*|work-?outs?|stamina|strength|protein|results?|affect\w*|bad)\b/], words: 'does do is smoking smoke cigarette cigarettes beedi affect affects muscle muscles gain gains growth gym training workout stamina strength bad for my the before after a how much one and can i will it kill results day daily per everyday week',
    not: /\b(?:weed|ganja|cannabis|smoked|quit\w*|stop\w*|chest|breath\w*)\b/, anyone: true,
    fact: 'Smoking: in a small study muscle was built clearly slower in heavy smokers (8 against 8 people, about 65 years old).',
    answer: `Yes, it works against you. In a small study, the muscles of heavy smokers built new protein clearly more slowly than those of people who did not smoke. They were only 16 people, around 65 years old, so how much it costs you nobody can say exactly.

No amount of tobacco is safe for your heart and lungs, and they matter more than the muscle. Keep training in the meantime: you do not have to stop smoking first.

If you want to stop, ask me how to quit smoking.`,
    source: 'Petersen, American Journal of Physiology, 2007; World Health Organization, tobacco',
  },
  {
    id: 'quit-smoking', need: [/\b(?:quit\w*|stop\w*|leave|give up|cut down)\b/, /\b(?:smok\w*|cigarettes?|tobacco|beedis?|bidis?|gutk[ah]a?)\b/], words: 'how do i to can want should help me quit quitting stop stopping leave give up cut down smoking smoke cigarette cigarettes tobacco beedi gutka and my the for good start fully completely please tips',
    not: /\b(?:weed|ganja|cannabis|weight|fat|gain\w*|chest|cough\w*|breath\w*)\b/, anyone: true,
    fact: 'Quitting tobacco: counselling and medicine more than double the chance (WHO); set a date, get help, plan for cravings.',
    answer: `Good that you ask. With counselling and medicine, the chance to stop for good more than doubles, so do not try it with willpower alone.

- **See a doctor** about medicine and support. In many countries there is also a free quitline.
- **Choose a date** in the next two weeks, and tell someone who will back you up.
- **Know your moments,** such as tea breaks or stress, and decide now what you do instead: a short walk, water, a call.
- **A slip is not the end.** Go on from there the same day.

Within 2 to 12 weeks your blood circulation gets better, and your training can feel easier.`,
    source: 'World Health Organization, tobacco; NHS, quit smoking; the tips are Levlofit coaching guidance',
  },
  {
    id: 'hyrox', need: [/\bhyrox\b/], words: 'hyrox race i am i\'m training train for prepare preparing preparation want to do how should can what is a an the my first start starting beginner make me ready race 4 6 8 10 12 16 weeks days per mix combine balance running run runs and with weights lifting strength gym plan week in months month stations station',
    not: /\b(?:eat|food|diet|calories|protein|weight|shoes?|cost|price|ticket|when|where|time|knees?|back|pain|hurts?|injur\w*)\b/,
    fact: 'HYROX: 1 km run and one station, eight times; stations SkiErg, sled push, sled pull, burpee broad jumps, rowing, farmers carry, sandbag lunges, wall balls. Build up in stages. Never invent distances, weights or a week.',
    answer: `HYROX is always the same: a 1 km run and then one station, eight times. The stations, in order: SkiErg, sled push, sled pull, burpee broad jumps, rowing, farmers carry, sandbag lunges, wall balls.

**In your week**

- **Lift and run on different days** when you can. If both fall on one day, lift first.
- **Keep hard days apart:** no hard or long run next to your heaviest leg day.
- **Keep most runs easy,** and add distance in small steps.

**Towards the race**

1. One run and one station.
2. Then half the format, and later all eight, each time when the shorter version feels comfortable.
3. Hold a pace you can keep for all eight runs.

No SkiErg? A rower or a bike comes closest. No sandbag? Do the lunges with your body weight. Weights and distances can change, so check the official rules before you race.

I cannot plan the stations, as they need a SkiErg and sleds. I can build the base for it: open Train, tap Edit goals and choose Strength and Running, then practise the stations at a gym that has them.`,
    source: 'Levlofit Handbook, HYROX and combining training; hyrox.com, race format; Eddens, Sports Medicine, 2018',
  },
  {
    id: 'mix-running', need: [/\b(?:running|run|runs|cardio)\b/, /\b(?:weights?|lifting|lift|strength|gym|weight training)\b/, /\b(?:mix|combine|combining|balance|fit|both|hybrid|schedule|split|same week|(?:run|running) and (?:lift|lifting|weights|gym|strength))\b/], words: 'same many days per how do should can i to mix combine combining balance fit both hybrid schedule split running run runs cardio and with weights weight lifting lift strength gym training train in a one my the week weekly plan do want',
    not: /\b(?:hyrox|before|after|first|order|same day|together|kill|gains?|lose|loss|fat|eat|food|knees?|back|pain|hurts?|marathon)\b/,
    fact: 'Running and lifting in one week: different days when possible, lift first on one day, no hard run next to the heaviest leg day, most runs easy.',
    answer: `Both fit in one week. In a review of 43 studies, cardio next to lifting took little or nothing from muscle or maximal strength. Explosive strength, such as jumping, grew a little less.

- **Different days** when you can. If both fall on one day, lift first.
- **Keep hard days apart:** no hard or long run next to your heaviest leg day.
- **Most runs easy,** and at most one harder run a week while strength leads.
- **Pick which one leads.** Choose both as goals: lifting and running then share the week by your level, and the main one gets the extra day.
- **Add running slowly,** one change at a time, and eat a little more if you feel flat.

An example with three lifting days: lift on Monday, Wednesday and Friday, an easy run of 20 to 30 minutes on Tuesday, a slightly longer easy one on Saturday, and rest on the other days.

Want your plan built around both? Open Train, tap Edit goals and choose strength and running.`,
    source: 'Schumann, Sports Medicine, 2022; Eddens, Sports Medicine, 2018; the example week is Levlofit guidance',
  },
  {
    id: 'heat-train', need: [/\b(?:heat|heat ?wave|hot|humid\w*|garmi|summers?|\d\d ?(?:degrees?|deg|c|celsius))\b/, /\b(?:train\w*|work-?outs?|gym|exercis\w*|run\w*|jog\w*|walk\w*|session|cricket|football|outside|outdoors?)\b/], words: 'heat heatwave heat-wave wave hot humid humidity garmi summer summers degree degrees deg celsius c 35 36 37 38 39 40 41 42 43 44 45 46 47 48 train training workout workouts gym exercise exercising run running jog jogging walk walking session cricket football outside outdoor outdoors weather sun afternoon it when its safely so very today skip no ac fan has have my or not rest',
    not: /\b(?:hot (?:yoga|water|shower|bath|milk|tea|coffee|drinks?)|heat ?strokes?|exhaustion|heat (?:pack|pad|therapy)|sore\w*|food|eat|clothes|wear|fat|calories|belly|pregnant)\b/, anyone: true,
    fact: 'Training in the heat: early morning or late evening, less on very hot days, shade and rest, drink before, during and after; confusion, a very hot body or fainting is an emergency.',
    answer: `Not in the hottest hours, and not at full effort. On a day like that, train indoors with a fan or cooling, or go out early in the morning or late in the evening.

- **Do less on very hot days:** a shorter session, lighter weights, longer rests in the shade. An easy walk counts.
- **Get used to it slowly:** your body needs 1 to 2 weeks at the start of the hot season.
- **Drink before, during and after.** Pale urine is a good sign. Do not force down far more than you sweat out.
- **Skip it** with a fever or a bad stomach, or just after one.
- **Humid air is harder than dry air,** because your sweat does not cool you.
- **Wear** light, loose clothes, and a cap in the sun.

**Stop and cool down** if you get cramps, a headache, dizziness, nausea or cold, clammy skin. **Confusion, fainting or a very hot body is an emergency:** call your local emergency number (112 in India) and cool the person at once.

With heart disease or regular medicines the risk is higher, so ask your doctor first.`,
    source: 'MedlinePlus, how to avoid overheating during exercise; World Health Organization, heat and health; Racinais, British Journal of Sports Medicine, 2015',
  },
  {
    id: 'low-mood', need: [/\b(?:feel(?:ing)?|felt|am|i'?m) (?:so |very |really |a bit |quite |just )?(?:low|down|sad|empty|udaas)\b/], words: 'feeling feel felt low down sad empty udaas so very really bit quite just today now lately these don\'t dont not no train training gym workout work out session skip rest energy mood am i\'m im',
    not: /\b(?:energy|sugar|bp|pressure|weight|strength|calor\w*|protein|iron|dizz\w*|slow down)\b/, anyone: true,
    fact: 'Low mood: it is fine to rest; talking to someone and some movement can help; more than 2 weeks: doctor (NHS).',
    answer: `I am sorry today is hard. You can leave the session out. One missed day costs you nothing, and your plan will wait.

If you want to try something small, two things often help a low mood: talking to someone you like, and moving a little. A 10-minute walk is enough, and you can stop whenever you want.

**Has it lasted for more than two weeks, or is it hard to cope with?** Then please see a doctor. That is what they are there for.

Do you want to tell me what is going on, or shall we just move today's session?`,
    source: 'NHS, low mood, sadness and depression',
  },
  {
    id: 'tea-sugar', need: [/\b(?:sugar|cheeni)\b/, /\b(?:tea|chai|coffee|milk)\b/, /\b(?:\d|one|two|three|half)\b ?(?:small )?(?:tsp|teaspoons?|spoons?|chamm?ach)\b/], words: 'chai tea coffee milk sugar cheeni tsp teaspoon teaspoons spoon spoons chammach 1 2 3 4 one two three half small cup cups calories kcal in with and of a per how many',
    fact: 'One level teaspoon of sugar: about 4 g, 16 kcal (USDA).',
    answer: `One level teaspoon of sugar is about 4 g and 16 kcal. So two are about 8 g and 32 kcal, before the milk.

It counts towards your sugar for the day. One spoon less in each cup is the easiest place to save some, and after a few weeks most people do not miss it.

Do you want to count the whole cup? Tell me how much milk goes into it.`,
    source: 'USDA FoodData Central, granulated sugar',
  },
  {
    id: 'sweet-idea', need: [/\b(?:sweet|dessert|meetha)\b/, /\b(?:suggest\w*|ideas?|something|options?|what)\b/, /\b(?:after (?:dinner|lunch|food|meals?)|healthy|dessert)\b/], words: 'suggest suggestion something some sweet dessert meetha idea ideas option options healthy after dinner lunch food meal meals night eat can have what i want',
    not: /\b(?:protein|potato|crav\w*|stop|calories|kcal|diabet\w*)\b/,
    fact: 'Something sweet: whole fruit, or curd with fruit; a small portion of a real sweet now and then is fine.',
    answer: `Fruit is the easiest one: whatever is in season and you like, cut up on a plate.

- **More filling:** a small bowl of plain curd with chopped fruit. It also gives you some protein.
- **Warm:** a banana or an apple, sliced and heated in a pan until soft. It tastes sweet without sugar.
- **A real sweet now and then is fine too.** Take one small portion, on a plate, and enjoy it slowly. There is nothing to make up for afterwards.`,
    other: `Fruit is the easiest one: whatever is in season and you like, cut up on a plate. For something warm, slice it and heat it in a pan until soft.

A real sweet that fits your food settings is fine now and then too. Take one small portion, on a plate, and enjoy it slowly. There is nothing to make up for afterwards.`,
    source: 'Levlofit coaching guidance',
  },
  {
    id: 'short-night', need: [/\b(?:slept|sleep\w*|sleepy)\b/, /\b(?:late|bad(?:ly)?|poor(?:ly)?|little|less|only|tired|barely|hardly|not|no|didn'?t|sleepy)\b/, /\b(?:still|skip|should|can|ok|okay|or rest|today|now)\b/, /\b(?:train\w*|work-?out|gym|exercise|session|dead ?lifts?|squats?|bench|leg day|lift\w*|heavy)\b/], words: 'heavy deadlift deadlifts squat squats bench leg lift lifting hour hrs 1 2 slept sleep sleepy late bad badly poor poorly little less only tired barely hardly not no didn\'t still skip should rest train training workout work out gym exercise session wake waking up woke last night yesterday today early hours 3 4 5 6',
    not: /\b(?:pm|p\.m|before (?:bed|sleep\w*)|affects?|spoils?|disturbs?|ruins?|insomnia|snor\w*|months?|dizzy|faint|sick|ill|fever|pain|eat|food|coffee|caffeine|pre-?workout|muscles?|fat|weight)\b/,
    fact: 'After a short night: train if they can, expect it to feel harder, take it easier; morning sessions suffer less than afternoon and evening ones (Craven 2022). Skip when they feel unwell. Tonight\'s sleep comes first; adults up to 60 need 7 hours or more.',
    answer: `Train if you feel well. Expect it to feel harder, and take it a little easier than planned.

- **Earlier is better.** In a review of 69 publications, afternoon and evening sessions suffered after a poor night, and morning sessions hardly did.
- **Keep the session, lower the load:** a little less weight, and stop each set with 3 good reps left.
- **Only 2 or 3 hours, or none at all?** Leave the heavy lifts for another day.
- **Go home** if you feel unwell or cannot hold your form. One missed session costs you nothing.

If most nights are short, that is the thing to change first. Go to bed 30 minutes earlier for a week: adults up to 60 need 7 hours or more. If you sleep enough and still wake up tired for some weeks, see a doctor.`,
    source: 'Craven, Sports Medicine, 2022; American Academy of Sleep Medicine, 2015',
  },
  {
    id: 'late-gym', need: [/\b(?:\d{1,2} ?(?:pm|p\.m)|late|night|evening|before (?:bed|sleep\w*))\b/, /\b(?:gym|train\w*|work(?:ing)?[- ]?outs?|exercis\w*|lift\w*)\b/, /\bsleep\w*\b/], words: 'i reach go gym at 8 9 10 11 pm p.m late night evening before bed sleep sleeping spoil spoils disturb disturbs affect affects ruin bad train training workout workouts work out exercise exercising lift lifting my',
    not: /\b(?:morning|eat|food|protein|coffee|pre-?workout|can't sleep|cannot sleep|hours?|tired|sleepy|slept)\b/, anyone: true,
    fact: 'Evening exercise did not harm sleep in a review of 23 studies. Only hard exercise ending an hour or less before bed might.',
    answer: `For most people, no. A review of 23 studies found that exercise in the evening did not harm sleep. The exception might be hard training that ends an hour or less before bed.

- **Leave an hour or more** between your last set and bed if you can.
- **Finish easy:** keep 1 to 3 good reps left in your last sets, then walk slowly for a few minutes.
- **No coffee or pre-workout** before a late session.

Watch your own nights for two weeks. If you lie awake after training, tell me and we move your sessions or make the late ones shorter.`,
    source: 'Stutz, Sports Medicine, 2019',
  },
  {
    id: 'floor-rise', need: [/\b(?:get(?:ting)?|stand(?:ing)?|rise|rising) up\b/, /\b(?:from|off) (?:the )?(?:floor|ground)\b/, /\b(?:hard|difficult\w*|trouble|struggle|cannot|can't|practi[sc]e|exercis\w*|help|easier)\b/], words: "find it hard difficult difficulty trouble struggle cannot can't stand standing get getting rise rising up from off floor ground without hands practise practice exercise exercises easier improve",
    not: /\b(?:fell|fallen|fall|falls|dizzy|pain|hurts?|numb|suddenly)\b/,
    fact: 'Hard to get up from the floor: practise standing up from a chair, then the way up in steps with a heavy chair to hold (side, hands and knees, one foot flat, stand slowly). Do not name a cause. New or sudden trouble, or a fall: doctor.',
    answer: `Practise the two parts of it: leg strength from a chair, and the way up itself.

1. **Stand up from a chair:** sit on a firm chair against a wall, lean forward, stand up, and sit down slowly. Use your hands as much as you need, and less over the weeks.
2. **Then the way up,** beside heavy furniture you can hold: roll onto your side, push up onto your hands and knees, hold the furniture, put one foot flat on the floor and stand up slowly. Sit down and rest after it.

Do the chair part on two or more days a week. For the floor part, have someone with you at first and a cushion under your knees. Leave it out if kneeling hurts.

**See your doctor** if this trouble is new or getting worse, if you have had a fall, or if you worry about your balance.`,
    source: "NHS, falls; Levlofit's own guidance",
  },
  {
    id: 'belt', need: [/\b(?:lifting|weight ?lifting|gym|squat|deadlift|weights?) belts?\b|\bbelts? (?:for|when|while|in|during) (?:the )?(?:gym|squat\w*|dead ?lift\w*|lift\w*|training)\b/], words: 'lifting weightlifting weight lift gym belt belts squat squats deadlift deadlifts wear wearing buy training for during beginner when while',
    not: /\b(?:sweat|slim\w*|pain|hurts?|hernia)\b/,
    fact: 'Lifting belt: not needed. Learn to brace without one first. It is an option for very heavy sets later and no protection against bad form or pain.',
    answer: `No. You can do your whole plan without one.

- **Learn to brace first:** breathe in, make your belly firm as if someone will poke it, lift, then breathe out. A belt cannot do that for you.
- **Later:** some lifters like a belt for their heaviest squats and deadlifts. It is a choice, not a must.
- **Not for pain:** if your back hurts when you lift, a belt is not the answer. Stop that lift and tell me.`,
    source: "Levlofit's own guidance",
  },
  {
    id: 'maggi', need: [/\b(?:maggi|instant noodles?|noodles|ramen)\b/, /\b(?:ok|okay|okey|fine|bad|good|healthy|unhealthy|once|sometimes|often|can i|should i|how much|every day|daily)\b/], words: 'maggi noodles noodle instant ramen once sometimes while occasionally healthy unhealthy eat eating packet late',
    not: /\b(?:recipe|make|cook|kettle|protein|calories|kcal|pregnan\w*)\b/,
    fact: 'Instant noodles once in a while are fine. They are salty and have little protein, so add a protein food and vegetables. WHO: under 5 g of salt a day.',
    answer: `Yes, once in a while is fine. Just do not let it stand in for a real meal every day: it is mostly refined flour, it has little protein and the spice sachet is salty.

- **Use half the sachet.** The World Health Organization's limit is less than 5 g of salt a day, all food included.
- **Add vegetables** such as peas, carrot, onion or capsicum.
- **Add a protein food** you eat, or have one beside it.
- **Eat the rest of the day** to your plan. There is nothing to pay back.`,
    source: "World Health Organization, sodium reduction; Levlofit's own guidance",
  },
  {
    id: 'belly-stuck', need: [/\b(?:belly|tummy|stomach|pet)\b/, /\b(?:not|isn't|won't|doesn't|still)\b[^.?!]*\b(?:going|go|reduc\w*|there|shrink\w*|coming down|moving|same)\b/, /\b(?:gym|train\w*|work-?outs?|exercis\w*|weeks?|months?|diet)\b/], words: 'belly tummy stomach fat not is going go away reducing reduced reduce shrinking still there same coming down even after since 1 2 3 4 5 6 8 10 12 two three four six months month weeks gym training workout workouts exercise exercising diet dieting',
    not: /\b(?:pain|hurts?|bloat\w*|gas|pregnan\w*|delivery|baby|swollen|swelling|gastric)\b/,
    fact: 'Belly not going after weeks of gym: training alone rarely does it and nobody chooses where fat leaves first. Compare weekly average weight, log all food for one week, then change one thing. Do not say they reach their targets unless the log shows it.',
    answer: `That is common, and it does not mean your training fails. You cannot choose where fat comes off first, and for many people the belly is late. Whether fat comes off at all depends mostly on food.

1. **Look at the trend:** compare your average weight of this week with three or four weeks ago in the **Progress** tab. One day says nothing.
2. **Log everything for one week** in the **Food** tab, also oil, tea with sugar, snacks and weekend food. People often miss a lot here: in one study, people who could not lose weight ate about twice what they wrote down.
3. **Keep lifting and walk more.** Extra ab exercises do not take fat off the belly.

If fat loss is your goal and the average has not moved for three to four weeks, tell me your week of food and we change one thing. If your lifts go up while your weight stays the same, you are getting stronger, so stay with it.`,
    source: "Lichtman, New England Journal of Medicine, 1992; Levlofit's own guidance",
  },
];

const flat = (s: string) => spelled(s).toLowerCase().replace(/[’‘]/g, "'").replace(/\s+/g, ' ').trim()
  // "Mummy says rice at night makes you fat. Is she right?": who said it changes nothing about the answer.
  .replace(/^(?:but |and )?(?:(?:my|the|a|some|our|most|many) )?(?:\w+ )?(?:trainer|coach|friends?|mummy|mum|mom|mother|papa|dad|father|brother|sister|colleague|cousin|wife|husband|uncle|aunty?|people|they|someone|instagram|youtube|google|parents|roommate) (?:always |also |keeps? )?(?:says?|said|saying|told me|tells? me|thinks?|claims?|believes?)(?: that)? /, '')
  .replace(/[.,!?]*\s+(?:is (?:she|he|that|it|this|they) (?:right|true|correct)|are they right|(?:is it )?true|right|no|na|correct|or not|isn'?t it|what now|any tips|tips)\s*\?*$/, '');
const topicsOf = (t: string) => { const all = COMMON.filter((c) => c.need.every((re) => re.test(t)) && !c.not?.test(t)); const first = (id: string, over: string) => all.some((c) => c.id === id) && all.some((c) => c.id === over);
  return all.filter((c) => !(c.id === 'fruit' && first('fruit-after', 'fruit') || c.id === 'belly-fat' && first('sweat', 'belly-fat') || c.id === 'whey' && first('kidneys', 'whey') || c.id === 'missed-reps' && first('failure', 'missed-reps') || /^(?:abs|mix-running|cardio-gains|cardio-order)$/.test(c.id) && first('lift-and-race', c.id) || c.id === 'sleep' && first('short-night', 'sleep') || c.id === 'carbs-night' && first('night-eating', 'carbs-night'))); };

const SUGARS = 'For your blood sugar, jaggery and honey are sugar. They raise it just as white sugar does, so they are no safer choice with diabetes.\n\n- Count them as sugar, in the same way and with the same care.\n- In tea, try a little less each week until you like it without.\n- For something sweet, plain curd or a piece of whole fruit with a meal is the better habit.\n\nHow much sugar and fruit fits you depends on your medicine and your readings, so agree on that with your doctor. If you take insulin or tablets that can cause low sugar, always follow their advice for treating a low.';

const RICE_SUGAR = 'The hour is not the problem, the portion is. Rice raises your blood sugar at night as it does at noon.\n\n- **Keep the portion small** and the same each time, so your readings tell you what it does.\n- **Eat it with** dal, curd or another protein food and plenty of vegetables, not on its own.\n- **Check your sugar** the way your doctor told you, and take your readings along.\n\nHow much rice fits you depends on your medicine and your readings, so agree on that with your doctor. If you take insulin or tablets that can cause low sugar, never drop your dinner carbs on your own.';
// What turns one of these questions into another one: a number, an illness or medicine, a body signal, a comparison, their own data.
const CHANGES = /^(?:water|juice|soda|cola|lassi|chaas|buttermilk|tea|chai|oil|salt|oats|poha|idli|dosa|sprouts?|nuts?|almonds?|peanuts?|dates|potato\w*|salad|vegetables?|tofu|fish|vitamins?|iron|zinc|omega\S*|collagen|not|no|never|none|without|instead|vs|versus|or|than|except|if|because|recipe|recipes|plan|table|list|log|logged|today|tonight|tomorrow|yesterday|pain|painful|hurts?|hurting|ache|aches|sick|ill|fever|cold|cough|dizzy|faint|vomit\w*|nause\w*|bleed\w*|blood|heart|chest|pressure|bp|sugar|diabet\w*|disease|conditions?|problems?|stones?|failure|attack|stroke|epilep\w*|hernia|arthritis|migraine|thyroid|pcos|pcod|cholesterol|kidney\w*|liver|asthma|cancer|gout|uric|acidity|gas|ibs|allerg\w*|intoleran\w*|pregnan\w*|breastfeed\w*|baby|surgery|operation|injur\w*|fracture\w*|doctor|medicines?|medication|tablets?|pills?|insulin|antibiotics?|steroids?|child|children|kids?|son|daughter|teen\w*|father|mother|parents|dog|marathon|competition|show|depress\w*|anxi\w*|stress\w*|starv\w*|purge|laxative\w*|cost|price|brand|rupees|rs|cheap\w*|chicken|paneer|eggs?|milk|curd|dal|creatine|kcal|calories|protein|grams?|much|many)$/;

// A word one of the other questions is about (so no everyday words such as "where" or "teach" in a `words` list, 2026-12-27): "how much water should I drink on running days?" is not about alcohol.
const ELSEWHERE = new Set(COMMON.flatMap((c) => c.words.split(' ')));

// What someone with a saved condition asks about it. The AI's own answers here were wrong or cut to pieces: training on the
// morning of a fasting blood test, sugar limits from nowhere, "blackberries keep your sugar steady" (fresh questions 2026-12-24).
const CARBS = /\b(?:rice|chawal|rotis?|chapatis?|parathas?|naan|bread|toast|poha|upma|idlis?|dosas?|biryani|pulao|khichdi|oats|pasta|noodles|maggi|potato(?:es)?|aloo|corn|dal|daal|chana|rajma|bananas?|mango(?:es)?|grapes?|dates|khajur|raisins|chikoo|apples?|oranges?|papaya|guavas?|watermelon|fruits?|juice)\b/;
/** Beside diabetes or high blood pressure, these leave training to the doctor: signs, known heart or kidney disease, pregnancy or a birth (Riebe 2015). */
export const DOCTOR_LEADS = /^(?:heart_condition|chest_pain|dizziness|breathless|supervised_only|kidney|pregnancy|recent_birth|unplanned_loss)$/;
const TRAINING = /\b(?:train\w*|work ?-?outs?|exercis\w*|gym|walk\w*|run\w*|sessions?|lift\w*)\b/;
function conditionAnswer(t: string, conditions: string[]): string | null {
  if (/\bblood tests?\b/.test(t) && /\b(?:fast\w*|empty stomach|before|morning)\b/.test(t) && (TRAINING.test(t) || /\b(?:drink|water|coffee|eat)\b/.test(t))) return `Train after the blood test, not before it. If you were told to fast, that means no exercise, no food and nothing to drink but plain water until the blood is taken.

- **Before:** ask how many hours to fast. For many tests it is 8 to 12.
- **After:** eat first, then train later that day if you feel well. If you feel weak or dizzy, move the session to tomorrow.
- **Medicines:** ask whether to take them as usual that morning. Do not stop one on your own.${conditions.includes('diabetes') ? '\n- **With diabetes:** ask before the day how to fast safely. Low blood sugar needs sugar at once, test or no test.' : ''}

*Source: MedlinePlus, fasting for a blood test.*`;
  if (conditions.includes('diabetes')) {
    // "How do I stop my sugar from going low at night" got half a sentence (live v103).
    if (/\b(?:sugar|glucose)(?: (?!and\b|or\b)\w+){0,3} (?:low|drops?|dropping|falls?|falling)\b|\b(?:drop|fall)\w* in (?:blood )?sugar\b|\blow (?:blood )?sugar (?:at|in the|during|while|every)\b|\bhypo(?:s|gly\w*)?\b/.test(t) && /\b(?:nights?|sleep\w*|asleep|morning)\b/.test(t)) return `Please tell your doctor soon that your sugar goes low at night. The medicine, too little food or more training than usual can be the reason, and they can change what needs a change. Do not change a dose on your own.

**Until you have spoken to them:**

- **Write each low down:** the time, what you ate, your medicine and any training that day. That helps them to find the reason.
- **Do not skip or delay dinner,** and keep something sugary next to your bed.
- **Training counts too.** It can lower your sugar for up to 24 hours, so tell them on which days you train.
- **Tell someone at home** what a low looks like, such as sweating, shaking or confusion, and what to do. Damp sheets and nightmares can be signs too.

**Low now?** Take the sugar first, then check again after 15 minutes. **If someone cannot be woken, call your local emergency number (112 in India) and give nothing to eat or drink.**

*Source: NHS, low blood sugar; Mayo Clinic, diabetic hypoglycemia; American Diabetes Association, blood glucose and exercise.*`;
    // "How to avoid low sugar during a workout" got "I have no checked source" (live test 2026-12-25).
    if (/\b(?:avoid|prevent|stop|not (?:get|go)|keep)\b/.test(t) && /\b(?:low (?:blood )?(?:sugar|glucose)|(?:sugar|glucose) (?:from )?(?:going |getting |dropping|falling|too )?(?:low|down|dropping|falling)|hypos?|hypogly\w*)\b/.test(t) && !/\b(?:nights?|sleep\w*|asleep|morning)\b/.test(t)) return `Check your blood sugar before you start. That one habit prevents most surprises.

- **100 mg/dL or lower?** Take 15 to 20 g of fast carbs, for example a small glass of fruit juice. Check again after 15 minutes, and start only when you are above 100.
- **Never train on a missed meal,** and keep something sugary within reach the whole time.
- **Check again afterwards.** Your sugar can still drop for up to 24 hours, also at night.
- **Tell someone near you** that you have diabetes.

The risk is highest with insulin and with tablets that make your body release more insulin. Ask your doctor whether your dose or your food should change on training days, and which reading is right for you to start at.

**Shaky, sweaty or confused?** Stop at once, take the sugar first, and do not go on that day.

*Source: American Diabetes Association, blood glucose and exercise.*`;
    if (/\b(?:empty stomach|khali pet|fasted|without (?:eating|food|breakfast)|before breakfast)\b/.test(t) && TRAINING.test(t)) return `Ask your doctor before you do that. It depends on your medicine.

- **With insulin, or tablets that make your body release more insulin,** training and a missed meal can both push your blood sugar too low. Do not train without eating until your doctor has said how.
- **Without those medicines** a low is much less likely. Still ask once, and start with an easy session.

**Check your blood sugar before you start,** and again afterwards. If it is low, treat that first and do not train.

**Shaky, sweaty or confused in a session?** Stop, check, and take something sugary right away.

*Source: American Diabetes Association, blood glucose and exercise; Diabetes UK, blood sugar levels and exercise.*`;
    // "Is that ok for my sugar?" after a meal idea.
    if (/^(?:and |but )?(?:is|are|will) (?:that|it|this|these|they)\b.{0,20}\b(?:my )?(?:blood )?(?:sugar|diabetes)\W*$/.test(t)) return `I cannot promise that: how a meal acts on your sugar depends on the portion, your medicine and you. Your own reading tells you.

- **Look at the carbs in it:** roti, rice, oats, bread, fruit and milk raise your sugar. Keep them to one small portion, and the same amount each time.
- **Eat them together with** a protein food and vegetables, not alone.
- **Check your reading** the way your doctor told you, and write the meal next to it.

Show those notes to your doctor or dietitian. They can tell you which portion fits your medicine.

*Source: American Diabetes Association, carbohydrates.*`;
    const sugar = /\b(?:sugars?|glucose|readings?)\b/.test(t);
    // The ACSM statement on exercise with type 2 diabetes, read in full (Kanaley 2022). It covers no other type, and what DOCTOR_LEADS
    // names comes first: then the doctor leads and no weekly goal is given.
    if (!sugar && /\bdiabet\w*\b/.test(t) && TRAINING.test(t) && /\b(?:which|what|how (?:often|much|many)|can|is|are|safe|good|best|should)\b/.test(t) && !/\b(?:tablets?|pills?|medicines?|insulin|now|dizz\w*|cure\w*|reverse\w*|type (?:1|one)|eat\w*|food|foods|diet|meals?|drinks?|protein|creatine|supplements?|carbs?|mother|father|mom|dad|wife|husband|friend|parents|\d{2,})\b/.test(t)) return conditions.some((c) => DOCTOR_LEADS.test(c)) ? `Ask your doctor first which training is safe for you. With diabetes and what else is saved about your health, I cannot set that for you.

- **Ask them:** which kind, how hard, and from which blood sugar reading you should not train.
- **Until then:** no hard sessions, and none at all if you have had chest pain, fainting or unusual breathlessness.
- **Keep fast sugar with you** when you walk, above all with insulin or tablets that make your body release more of it.

**Stop and get help at once** with chest pain, trouble breathing or fainting.

*Source: Kanaley, Medicine and Science in Sports and Exercise, 2022.*` : `With type 2 diabetes, yes: moving helps to lower your blood sugar, and a mix of walking and strength work probably helps most. **Type 1, or not sure which type?** Ask your doctor before you train, because the rules are different.

- **Move on most days,** and never leave more than 2 days in a row without. A walk after a meal counts.
- **Goal:** 150 minutes a week at a pace where you can still talk. Build up slowly.
- **Strength:** 2 or 3 days a week, with a day between them.
- **Keep fast sugar with you,** above all with insulin or tablets that make your body release more of it.
- **Heat** is harder on you, so pick a cool hour and drink enough.

Ask your doctor first if you have not trained for a long time, if your plan still waits for their OK, or if you have trouble with your eyes, feet, kidneys, nerves or heart.

*Source: Kanaley, Medicine and Science in Sports and Exercise, 2022.*`;
    if (sugar && /\b(?:check|test|measure|monitor)\b/.test(t) && TRAINING.test(t)) return `Yes. Check it before you train, right after, and once more later on.

- **During:** also check when you train for more than 45 minutes, above all if the training is new to you.
- **Later:** exercise can lower your sugar for up to 12 hours or more, so a low can come in the evening or at night.
- **Keep fast sugar with you,** such as fruit juice or sweets, and tell someone in the gym that you have diabetes.

Ask your doctor two things: from which reading you should not train, and whether your medicine or insulin needs a change on training days.

*Source: MedlinePlus, diabetes and exercise; American Diabetes Association, blood glucose and exercise.*`;
    if (sugar && /\b(?:up|high\w*|rise[sn]?|rising|spikes?|increas\w*|jumps?|goes|go)\b/.test(t) && TRAINING.test(t) && !/\b(?:down|low\w*|drops?|now)\b/.test(t)) return `It can happen. Different kinds of exercise can make blood sugar go up or down, and your body usually reacts the same way to the same exercise.

- **Write it down:** your sugar before, right after and a few hours later, together with what you did.
- **Later it can still fall,** for up to 12 hours or more. So check again in the evening.
- **Show the notes to your doctor,** and soon if it gets very high or stays high. They can tell you which reading is too high to train.

Do not change your medicine on your own because of one reading.

*Source: MedlinePlus, diabetes and exercise.*`;
    if (/\bbiryani|pulao|pizza|burgers?|naan|parathas?|samosas?|ice ?cream|mithai|cake\b/.test(t) && /^(?:can|is|are|could|may|should) /.test(t) && !/\b(?:or|gym|workout|calories|protein|recipe)\b/.test(t)) return `Now and then a small portion can fit, but how much depends on your medicine and your readings, so agree on it with your doctor or dietitian.

- **One small plate, no second helping,** and no other rice, bread or sweet drink with it.
- **Eat it with** curd or another protein food you can have, and plenty of vegetables.
- **Look at your reading** the way your doctor told you. It shows what that portion does to you.

I have no checked figures for it, so I give none.

*Source: American Diabetes Association, carbohydrates.*`;
    // "Can I drink fresh juice?" got "yes" from the AI, "Can I skip breakfast?" no answer (fresh questions 2026-12-24).
    if (/\b(?:juices?|soft drinks?|cola|coke|pepsi|sharbat|sherbet|sugarcane|ganne)\b/.test(t) && /^(?:can|could|may|is|are|should|how much|which|what)\b/.test(t) && !/\b(?:lemon|nimbu|diet|low|hypo|shaky|when|zero|sugar-?free|without sugar|karela|amla|lauki|vegetables?|tomato|cucumber|wheatgrass|aloe)\b/.test(t)) return `Better not as an everyday drink. Juice and sweet drinks raise your blood sugar quickly, and that goes for fresh juice without added sugar too.

- **Eat the fruit instead:** one small whole fruit in place of other carbs.
- **To drink:** water, plain chaas if you can have it, or lemon water without sugar.
- **One exception:** when your blood sugar is too low, a small glass of juice is the quick help.

How much sugar and fruit fits you depends on your medicine and your readings, so agree on that with your doctor or dietitian.

*Source: American Diabetes Association, fruit; NHS, low blood sugar.*`;
    if (/\b(?:(?:skip\w*|miss\w*|leave out)\b.*|without (?:eating |having |any |my )*)\b(?:breakfast|lunch|dinner|meals?)\b/.test(t) && !/\b(?:rice|roti|carbs|session|workout|protein|dessert)\b/.test(t)) return `Do not skip meals before you have asked your doctor. If you take insulin or certain diabetes tablets, a missed or late meal can make your blood sugar drop too low.

- **Eat at about the same times** each day until you have asked.
- **Not hungry?** Take a small meal rather than none, for example one with a protein food and vegetables.
- **Never leave out a medicine** on your own because you did not eat.

**Shaky, sweaty or confused?** Check your blood sugar and take something sugary right away.

*Source: NHS, low blood sugar.*`;
    if (/\bfruits?\b/.test(t) && !/\b(?:juice|pain|allerg\w*)\b/.test(t) && /\b(?:what|which|can|is|are|how much|how many|best|good|ok|okay)\b/.test(t)) return `Yes, you can eat fruit with diabetes. The portion matters more than the kind or the hour.

- **One portion:** a small whole fruit, or about a cup of papaya, watermelon or berries. That has about 15 g of carbs.
- **Take it in place of other carbs,** for example with one roti less, not on top of the meal.
- **Whole fruit, not juice.** Dried fruit such as dates or raisins is small but full of sugar: two tablespoons already make a portion.
- **Spread it over the day,** and look at your readings to see how a fruit suits you.

How many portions fit you depends on your medicine and your readings, so ask your doctor or dietitian.

*Source: American Diabetes Association, fruit; Diabetes UK, fruit and diabetes.*`;
  }
  if (conditions.includes('hypertension') || conditions.includes('heart_condition')) {
    const heart = conditions.includes('heart_condition');
    if (/\b(?:bp|blood pressure|hypertension)\b/.test(t) && TRAINING.test(t) && /\b(?:which|what|can|is|are|safe|good|best|should)\b/.test(t) && !/\b(?:tablets?|pills?|medicines?|now|headache|dizz\w*|\d+)\b/.test(t)) return `${heart ? 'With your heart condition, let your doctor say first what is safe for you. In general, for high blood pressure:' : 'For almost everyone, regular exercise is safe with high blood pressure, and it helps to lower it.'}

- **Good choices:** brisk walking, cycling, swimming, and lighter weights for many clean reps.
- **Goal:** 150 minutes a week at a pace where you can still talk. Build up slowly.
- **Never hold your breath** in a hard rep. It raises your blood pressure.
- **Warm up, and slow down at the end** for some minutes, so your pressure does not drop.

Ask your doctor before heavy lifting, or if your readings are still high. **Stop and get help at once** with chest pain, trouble breathing or fainting.

*Source: American Heart Association, getting active to control high blood pressure.*`;
    if (/\b(?:coffee|caffeine|tea|chai|cola|energy drinks?)\b/.test(t) && /\b(?:can|is|are|how much|how many|should|safe|ok|okay|limit)\b/.test(t) && !/\b(?:tablets?|pills?|medicines?|green|protein|iron|(?<!without |no )sugar|jaggery|gur|honey)\b/.test(t) && t.length < 70) return `In small amounts, yes. With high blood pressure the advice is not to have too much caffeine.

- **Count all of it:** coffee, tea, cola and energy drinks.
- **Watch your own readings:** if they are higher on days with more of it, tell your doctor and cut down.${conditions.includes('diabetes') ? '\n- **Leave out the sugar,** or use a little less each week.' : ''}
- **Not late in the day:** it can disturb your sleep.

Your doctor can tell you how many cups are fine for you.

*Source: NHS, high blood pressure.*`;
  }
  return /\b(?:legs?|calf|calves|feet|foot)\b/.test(t) && /\b(?:heavy|cramps?|cramping|tight|weak|cold)\b/.test(t) && /\bwalk\w*\b/.test(t) && conditions.some((c) => /^(?:diabetes|hypertension|heart_condition)$/.test(c))
    ? `Please tell your doctor about it. With your health condition, legs that feel heavy or hurt when you walk can come from the blood flow in the legs, and that should be checked.

Until then, walk at an easy pace on flat ground and rest when it starts. **Do not wait** if a foot turns cold or pale, goes numb, or has a sore that does not heal, or if one leg swells.

*Source: NHS, peripheral arterial disease.*` : null;
}
/** Whether one food suits them, with diabetes: the figures and the doctor's part, from food-facts.ts. */
export const asksCarbs = (message: string, conditions: string[]) => conditions.includes('diabetes') && message.length < 80 && CARBS.test(flat(message)) && /^(?:can|could|may|is|are|should) (?:i |we )?/.test(flat(message)) && !/\b(?:protein|calories|kcal|how much|better|or|and|instead|recipe|did|gym|workout|training)\b/.test(flat(message));

/** The checked answer when the whole message is one of the questions above, else null. */
/**
 * "I lost 4 kg in one week, is that good?" got the answer about a friend's crash diet. Their own quick loss, over 1 kg a
 * week; loss without trying is for a doctor at any speed.
 */
function ownLoss(t: string, health: boolean): string | null {
  const m = /\bi(?:'ve| have)? (?:just |already |also )?lost (?:about |almost |around |nearly |over |like )?(\d+(?:\.\d+)?) ?(?:kgs?|kilos?)\b/.exec(t);
  if (!m || /\b(?:muscle|regain\w*|gained|back)\b/.test(t)) return null;
  const doctor = 'Because you have a health condition saved, tell your doctor about it as well.';
  if (/\bwithout (?:even |really )?(?:trying|dieting|a diet|any diet|doing anything|changing)\b|\bfor no reason\b|\b(?:did not|didn't|not|wasn't) (?:even )?(?:try|trying)\b/.test(t)) return `Losing weight without trying is something to show a doctor, also when you feel well. Tell them how much it was and over how long.

Until then, eat your planned meals and do not cut anything.`;
  const span = /\b(?:in|within|over|this|last|past) (?:just |only |the last |the past |about )?(?:(a|one|two|\d+) )?(days?|weeks?)\b/.exec(t);
  if (!span) return null;
  const n = span[1] === 'two' ? 2 : Number(span[1]) || 1, weeks = Math.max(1, /^day/.test(span[2]) ? n / 7 : n);
  if (Number(m[1]) / weeks <= 1) return null;
  return `That is quicker than I would aim for. A good part of a quick drop is water, not fat, so do not expect the same next week, and do not eat less to repeat it.

- **A sensible pace** is 0.5 to 1% of your weight each week. At 80 kg that is about 0.4 to 0.8 kg.
- **Eat your planned meals,** with protein in each one. A very strict diet costs muscle.
- **Compare weekly averages** from here on, not single days.

**See a doctor** if you were not trying to lose weight, or if you feel weak, faint or unwell.${health ? ` ${doctor}` : ''}

*Source: Helms, Journal of the International Society of Sports Nutrition, 2014.*`;
}

export function commonAnswer(message: string, p: { health: boolean; conditions: string[]; badBack?: boolean; injured?: boolean; age?: number | null; names: (text: string) => boolean }, before = ''): string | null {
  // "How many eggs did I eat this week?" is about their log.
  if (message.length > 160 || /\n/.test(message.trim()) || /\b(?:did|have) i (?:eat|eaten|have|had|drink|drunk|log\w*|sleep|slept|walk\w*|burn\w*|train\w*|do|done|lift\w*|take|taken|reach\w*|hit|lose|lost|gain\w*)\b|\bam i (?:on|short|over|under|eating|getting|at|walking|training|sleeping|drinking|doing enough)\b/i.test(message)) return null;
  // "Is whey safe for my kidneys?", then "When should I drink it?"
  const t = flat(message).replace(/\bit\b/, (it) => (/\bwhey\b/i.test(before) && /\b(?:drink|take|have|need|use)\b/i.test(message) ? 'whey' : it)), said = topicsOf(t);
  if (p.conditions.includes('diabetes') && /^(?:what|which|how much|can i (?:eat|have)|is) (?:kind of |type of |much )?(?:brown |white |basmati )?(?:rice|chawal)\b/.test(t) && t.length < 60) return `Rice raises your blood sugar, so the portion matters more than the kind.${RICE_SUGAR.slice(RICE_SUGAR.indexOf('\n\n'))}\n\n*Source: American Diabetes Association, carbohydrates.*`;
  const theirs = message.length < 110 ? conditionAnswer(t, p.conditions) : null;
  if (theirs) return theirs;
  const loss = message.length < 160 ? ownLoss(t, p.health) : null;
  if (loss) return loss;
  if (said.length !== 1 || said[0].id === 'fast-loss' && /\bi(?:'ve| have)? (?:\w+ )?lost\b/.test(t)) return null;
  if (said[0].id === 'stiff-back' && p.badBack) return null; // "start lighter on deadlifts" is not for an injured back
  const c0 = said[0].id; // breathlessness is answered also when it is only told
  // "I like running before sunrise.": told, not asked.
  if (!/^(?:stairs|night-eating|feel-fat)$/.test(c0) && !message.includes('?') && /^\W*(?:i|we)(?:'ve| have| had| also| just| usually| always| often| really)* (?:like|love|enjoy|hate|dislike|prefer|start\w*|did|do|went|go|work|live|play|run|walk|eat|ate|drink|drank|have|had|am a|train)\b/i.test(message)) return null;
  const c = said[0], own = new Set(c.words.split(' '));
  const all = (t.match(/[a-z0-9][a-z0-9'.,:/-]*/g) ?? []).map((w) => w.replace(/[.,:'-]+$/, '')), odd = all.filter((w) => !FILL.has(w) && !own.has(w) && !(/^(?:bad-air|smoking)$/.test(c.id) && /^\d{1,3}$/.test(w)));
  // A word or two it does not know leave the question what it is, unless they could change the answer.
  if (odd.length && (odd.length > 2 || odd.length * 4 > all.length || c.not === undefined && all.length < 5 || odd.some((w) => /\d/.test(w) || CHANGES.test(w) || ELSEWHERE.has(w)))) return null;
  const sugar = p.conditions.includes('diabetes');
  if (/^(?:carbs-night|stop-rice)$/.test(c.id) && sugar) return `${RICE_SUGAR}\n\n*Source: American Diabetes Association, carbohydrates.*`;
  if (/^(?:jaggery|tea-sugar)$/.test(c.id) && sugar) return `${SUGARS}\n\n*Source: American Diabetes Association, carbohydrates; World Health Organization, healthy diet.*`;
  if (c.id === 'sugar-limit' && p.health) return `${sugar ? 'With diabetes, your limit is your own. It depends on your medicine and your readings, so agree on it with your doctor or dietitian.' : 'With your health condition, ask your doctor whether your own limit is lower.'}\n\nFor everyone, the World Health Organization sets the upper limit at 10% of the day\'s energy, and less is fine.\n\n- **It counts all of these:** sugar in tea and sweets, honey, jaggery, soft drinks and also fruit juice.\n- **Easiest place to start:** sweet drinks, and one spoon less in every cup of tea.${sugar ? '\n\nOnly low blood sugar is different: then follow what your doctor told you.' : ''}\n\n*Source: World Health Organization, healthy diet.*`;
  const answer = [c.answer, c.other].find((a) => a && !p.names(a));
  if (!answer || p.health && !c.anyone) return null;
  const aqi = c.id === 'bad-air' ? Number(/\b(?:aqi|air quality)(?: (?:index|level|is|was|of|at|around|about|over|above|today|now|here|shows?|says?))* (\d{2,3})\b(?! (?:am|pm|min\w*|km|k|years?)\b)/.exec(t)?.[1] ?? /\b(\d{2,3}) aqi\b/.exec(t)?.[1] ?? 0) : 0; // "at 10 am, aqi is 300"
  if (p.injured && /^(?:hyrox|mix-running)$/.test(c.id)) return `**You have an injury saved,** so ask your doctor or physio first which of these runs and moves are fine for you. Leave out what hurts.\n\n${answer}\n\n*Source: ${c.source}.*`;
  // Two possible numbers ("80 yesterday, 320 today"): the table alone. The scale is not known, so the stricter one counts.
  const others = (t.match(/(?<!\bi(?:'m| am) )\b\d{2,3}\b(?! ?(?:am|pm|min\w*|km|k|years?|days?)\b)/g) ?? []).length;
  if (aqi >= 10 && others === 1) {
    // Both governments name older adults beside heart and lung disease, without an age: from 60 is our own line. An age in the message goes first.
    const said = /\bi(?:'m| am) (\d{2})\b(?! ?(?:kg|kgs|kilos?|weeks?|days?|months?|min\w*|km|%))/.exec(t)?.[1], older = Number(said ?? p.age ?? 0) >= 60, careful = p.health || older;
    const level = aqi > 300 ? 4 : aqi > 200 ? 3 : aqi > 100 ? 2 : aqi > 50 ? 1 : 0;
    const say = careful
      ? level === 4 ? 'stay indoors and keep today light.' : level >= 2 ? 'train indoors today.' : level ? 'only a shorter and easier session outside.' : 'yes, if you feel well.'
      : level >= 3 ? 'train indoors today.' : level === 2 ? 'only a shorter and easier session outside, or train indoors.' : level ? 'yes for most people.' : 'yes.';
    return `**At ${aqi}, ${say}**${p.health ? ' With a health condition, the limits are lower for you.' : older ? ' From about 60, the limits are lower for you.' : ''} I take the stricter of the two scales, because I do not know which one your app uses.\n\n${answer.slice(answer.indexOf('|'))}\n\n*Source: ${c.source}.*`;
  }
  // "Which fruit has the least sugar?" is not answered by "fruit is good for you" alone.
  if (c.id === 'fruit' && /\b(?:least|lowest|less|low|most|highest)\b/.test(t) && /\bsugar\b/.test(t)) return `I have no checked sugar figures fruit by fruit, and you do not need them to choose. Take the whole fruit you like and can get.\n\n${answer}\n\n*Source: ${c.source}.*`;
  return `${answer}${p.health && /^(?:steps|belly-fat)$/.test(c.id) ? '\n\nWith your health in mind, ask your doctor before you make a big change.' : c.id === 'salt-limit' ? '\n\nYour own limit can be lower. Ask your doctor, and do not use a salt substitute without asking: it contains potassium.' : ''}\n\n*Source: ${c.source}.*`;
}

/** When the AI had nothing checked to say: the answer to the one checked topic their question touches, said to be the closest and no more. */
export function nearestAnswer(message: string, p: { health: boolean; badBack?: boolean; names: (text: string) => boolean }): string | null {
  const said = topicsOf(flat(message)), c = said.length === 1 ? said[0] : null, answer = c && [c.answer, c.other].find((a) => a && !p.names(a));
  return !c || !answer || p.health && !c.anyone || p.badBack && c.id === 'stiff-back' ? null : `This is the closest I have checked:\n\n${answer}\n\n*Source: ${c.source}.*`;
}

/** What is known about the topics the message touches, for the AI. At most two, or the free limit suffers. */
export function commonFacts(message: string, before = ''): string {
  const short = message.trim().split(/\s+/).length <= 6, hits = topicsOf(flat(message));
  const all = hits.length || !short ? hits : topicsOf(flat(before));
  return all.length ? `CHECKED FACTS (true and sourced; build the answer on them, never contradict them, and add no figure that is not given to you):\n${all.slice(0, 2).map((c) => `- ${c.fact} (${c.source})`).join('\n')}` : '';
}
