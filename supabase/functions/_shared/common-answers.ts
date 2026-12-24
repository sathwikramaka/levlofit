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
    id: 'whey', need: [/\bwhey\b|\bprotein (?:powders?|shakes?|supplements?)\b/], words: 'whey protein powder powders shake shakes supplement supplements muscle muscles build grow gain gains food without optional mandatory compulsory',
    not: /\b(?:which|best|when|how|after|before|safe|start|worst|without)\b/,
    fact: 'Nobody needs whey: food can give all the protein. Powder is only a practical way to close a gap.',
    answer: `No, you do not need it. Normal food can give you all the protein you need for building muscle. Powder is only a handy way to close a gap on days when your meals fall short.

- **First:** put a protein food in every meal.
- **Then:** if you are still short most days, a powder is one option. So are dal, chana, curd and the other protein foods you already eat.`,
    source: 'International Society of Sports Nutrition, protein and exercise, 2017',
  },
  {
    id: 'bcaa', need: [/\bbcaa'?s?\b|\bbranched[- ]chain\b/], words: "or pre preworkout pre-workout out bcaa bcaas bcaa's branched chain amino acid acids supplement supplements workout gym training muscle muscles growth recovery build buy drink powder",
    fact: 'BCAAs alone have not been shown to build muscle in people: building needs all the amino acids, which protein food gives.',
    answer: `No, I would save the money. BCAAs are three of the amino acids in protein, and building muscle needs all of them. A review found no good evidence that BCAAs on their own build muscle in people.

Any normal protein food already contains them, together with the rest. A pre-workout powder is not needed either: if you like some caffeine before training and tolerate it, a cup of coffee has that too. Put the money into food.`,
    source: 'Wolfe, Journal of the International Society of Sports Nutrition, 2017',
  },
  {
    id: 'fat-burner', need: [/\bfat[- ]?(?:burners?|loss (?:pills?|supplements?)|cutters?)\b|\b(?:weight|slimming)[- ]?(?:loss )?(?:pills?|supplements?|tablets?|capsules?)\b/], words: 'fat burner burners cutter loss weight pill pills slimming supplement supplements tablet tablets capsules lose losing belly buy', anyone: true,
    fact: 'Fat burners: weak evidence, small effects at best, and some weight-loss products sold illegally contained dangerous drugs. Do not recommend one.',
    answer: `No, I would not take one. A review of 315 trials of weight-loss supplements found little good evidence that they work, and where there was a difference it was mostly small.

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
    id: 'coffee', need: [/\b(?:coffee|caffeine|pre-?workouts?)\b/, /\b(?:gym|work-?outs?|training|train|sessions?|exercis\w+|pre-?workouts?|lifting)\b/], words: 'coffee caffeine black pre preworkout pre-workout supplement supplements drink drinking gym workout workouts work out training train session sessions exercise exercising lifting energy performance boost cup',
    not: /\b(?:meal|food|snack|eat|bcaa'?s?)\b/,
    fact: 'Caffeine can improve performance; studies mostly use about 3 mg per kg some 60 minutes before. Healthy adults: up to 200 mg at once and 400 mg a day raise no concern (EFSA); 100 mg near bedtime can harm sleep. Pregnancy: at most 200 mg a day.',
    answer: `Yes, a coffee before training is fine if you tolerate it, and caffeine can improve performance a little. You do not need it, and you do not need a pre-workout powder for it.

- **When:** studies mostly give it about 60 minutes before.
- **How much:** start small. For healthy adults, up to 200 mg of caffeine at once and 400 mg in a day raise no safety concern. A strong coffee can be a large part of that.
- **Evening sessions:** be careful. 100 mg close to bedtime can already disturb sleep, and sleep does more for you than the coffee.

Skip it if it makes you shaky or anxious or your heart races.`,
    source: 'International Society of Sports Nutrition, caffeine, 2021; European Food Safety Authority, caffeine',
  },
  {
    id: 'carbs-night', need: [/\b(?:rice|carbs?|carbohydrates?|rotis?|chapatis?|eat(?:ing)?)\b/, /\b(?:at night|(?:in the )?evening|before (?:bed|sleep)|late|night|dinner|after (?:7|8|9) ?pm)\b/, /\b(?:fat|weight|bad|ok(?:ay)?|fine|avoid|gain|wrong|stop|good)\b/], words: 'rice carb carbs carbohydrate carbohydrates roti rotis chapati eat eating night evening bed bedtime sleep late dinner fat weight gain gaining avoid stop cut leave white brown 7 8 9 pm',
    fact: 'Rice or carbs at night do not turn to fat because of the hour. The day as a whole counts. Research on harm is about very large late meals in people who eat most of their food at night.',
    answer: `Yes, you can eat rice at night. It does not turn into fat because of the hour. What counts is how much you eat over the whole day, so keep the portion inside your day's calories.

What research does warn about is eating most of the day's food at night in very large meals. A normal dinner with rice, dal or another protein, and vegetables is not that.

If a full stomach keeps you awake, eat a little earlier or a little less.`,
    source: 'Kinsey and Ormsbee, Nutrients, 2015',
  },
  {
    id: 'ghee', need: [/\bghee\b/], words: 'ghee eat eating fat weight healthy unhealthy loss lose losing spoon spoons tsp tbsp roti rotis dal add put gain cooking daily heart',
    fact: 'Ghee is mostly saturated fat. WHO: at most 10% of the day\'s energy from saturated fat. Small amounts fit. Never advise a tablespoon or more as a daily target.',
    answer: `A little ghee is fine. It is not a health food and not a poison: it is almost pure fat, and most of that is saturated.

- **How much:** think of a teaspoon on your roti or dal, not spoonfuls. The World Health Organization advises that at most 10% of a day's energy comes from saturated fat, and milk, paneer and sweets count towards that as well.
- **For cooking:** use mostly oils such as mustard or sunflower, with unsaturated fat.
- **When losing weight:** measure it with a spoon. Fat is the easiest thing to pour too much of.`,
    source: 'World Health Organization, healthy diet',
  },
  {
    id: 'jaggery', need: [/\b(?:jaggery|gur|gud|honey|shahad|brown sugar|shakkar)\b/, /\b(?:sugar|healthy|healthier|better|good|weight|instead|replace)\b/], words: 'jaggery gur gud honey shahad brown sugar shakkar white healthy healthier instead replace tea chai weight loss lose losing eat eating fat swap',
    fact: 'Jaggery and honey are free sugars like white sugar, not a healthier swap, and raise blood sugar too. WHO: free sugars under 10% of the day\'s energy, about 50 g at 2,000 kcal. Never tell someone with diabetes that jaggery or honey is a safe swap.',
    answer: `No, not in a way that matters. Jaggery, honey and brown sugar are still sugar, so swapping one for the other changes little.

- **All of them count together:** the World Health Organization advises keeping such sugars under 10% of your day's energy. That is about 50 g on 2,000 kcal, and less is better.
- **What does help:** less of it in tea and coffee, and fruit or plain curd when you want something sweet.

If you like the taste of jaggery, have it. Just do not have more of it because it sounds healthier.`,
    source: 'World Health Organization, healthy diet',
  },
  {
    id: 'fruit', need: [/\bfruits?\b/, /\b(?:sugar|fat|weight|bad|many|much|day|daily|night)\b/], words: 'fruit fruits sugar fat weight gain eat eating loss lose losing natural portions servings night banana bananas mango',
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
    id: 'arms', need: [/\b(?:arms?|biceps?|triceps?)\b/, /\b(?:big(?:ger)?|grow\w*|build\w*|size|thicker|gain)\b/], words: 'arm arms biceps triceps big bigger grow growing growth build building size thicker gain faster fast muscle muscles',
    not: /\b(?:fat|pain|hurts?)\b/,
    fact: 'Arms: presses train the triceps, rows and pull-downs the biceps. 6 to 10 hard sets per muscle a week is a good start for a beginner, 10 or more after a year. No separate arm day on top, no sets to failure on everything.',
    answer: `Arms grow like every other muscle: enough hard sets each week, a little more weight or one more rep over time, and enough food.

- **You already train them more than you think.** Presses work the triceps, rows and pull-downs the biceps.
- **Direct work on top:** a curl and a triceps move, 2 to 3 sets each, at the end of two of your sessions.
- **How much in total:** 6 to 10 hard sets a week for each is a good start, and about 10 or more once you have trained for a year.
- **How hard:** stop with 1 to 3 good reps left, and add a little weight when you reach the top of the rep range.

You do not need an extra arm day. If your elbows start to ache, do fewer sets.`,
    source: "Levlofit's own guidance",
  },
  {
    id: 'burn', need: [/\b(?:calories|kcal)\b/, /\bburn(?:s|ed|t|ing)?\b/, /\b(?:run\w*|walk\w*|km|cardio|cycl\w+|swim\w*|session|work-?outs?|gym|steps|skipping|yoga)\b/], words: 'calories kcal burn burns burned burnt burning run running walk walking km kilometre kilometer kilometres cardio cycling swimming session workout workouts gym steps skipping yoga minute minutes min hour 1 2 3 4 5 6 7 8 9 10 15 20 30 45 60 5km 10km 1000 5000 10000 10,000 weights lifting',
    fact: 'No checked figure for calories burned by a session or a run: give none. The plan\'s calories already count the planned training.',
    answer: `I would rather give you no number than a guess. It depends on your weight, your speed and the route, and I have no checked figure for you.

You do not need it for your plan either: the training days you chose are already counted in your calories. So do not eat extra because of one session. If you train clearly more than planned for some weeks, tell me, and look at your 7-day average weight.`,
    source: "Levlofit's own guidance",
  },
  {
    id: 'if', need: [/\bintermittent\b|\b16[:/ ]8\b|\btime[- ]restricted\b/], words: 'intermittent fasting fast fasts 16:8 16/8 16 8 time restricted eating fat weight loss lose losing muscle method diet try',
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
    id: 'per-meal', need: [/\bprotein\b/, /\b(?:absorb\w*|digest\w*|(?:one|per|a|each|single) (?:meal|sitting|time)|at once|in one go)\b/, /\b(?:much|limit|max\w*|more than|absorb\w*|digest\w*)\b/], words: 'protein absorb absorbed absorbs digest limit max maximum meal meals sitting single time once per one go gram grams g muscle wasted waste rest extra',
    not: /\b(?:this|that|my) (?:meal|lunch|dinner)\b|\b(?:is|are) (?:in|there)\b/,
    fact: 'Per meal about 0.25 g of protein per kg of body weight, or 20 to 40 g, is a good amount. More is still absorbed and partly used, not wasted. The day\'s total matters most.',
    answer: `Your body absorbs all of it. There is no point where the rest is thrown away.

For building muscle, a good amount per meal is about 0.25 g for each kg you weigh, which is 20 to 40 g for most people, every 3 to 4 hours. A larger meal still helps: part of the extra protein is used to build, and the rest as energy.

So spread your protein over your meals, and do not worry when one is bigger. Reaching your day's total matters more.`,
    source: 'International Society of Sports Nutrition, protein and exercise, 2017; Schoenfeld and Aragon, 2018',
  },
  {
    id: 'eggs', need: [/\beggs?\b/, /\b(?:how many|cholesterol|heart|daily|every ?day)\b/], words: 'egg eggs whole white whites eat eating cholesterol heart daily everyday healthy unhealthy throw remove',
    not: /\b(?:protein|calories|kcal|yolks?)\b/,
    fact: 'Up to about one whole egg a day was not linked to more heart disease in most studies of healthy adults; studies disagree on more, and with diabetes the risk may be higher. No official daily limit fits everyone. The yolk is not bad.',
    answer: `For a healthy adult, about one whole egg a day is well studied: most studies found no higher risk of heart disease with it. Studies disagree about eating more than that, so there is no exact limit I can give you.

- **The yolk is not bad.** It holds part of the egg's protein and most of its vitamins, and also all of its cholesterol.
- **Want more protein from eggs?** Add egg whites to one or two whole eggs.
- **Look at the whole plate:** dal, vegetables, whole grains and little fried food matter more for your heart than one egg.

With diabetes, heart disease or high cholesterol, ask your doctor what fits you.`,
    source: 'Shin, American Journal of Clinical Nutrition, 2013; American Heart Association advisory, 2020; Zhong, JAMA, 2019',
  },
  {
    id: 'yolk', need: [/\byolks?\b/], words: 'egg eggs yolk yolks whole white whites eat eating cholesterol heart daily everyday healthy unhealthy throw remove away',
    not: /\b(?:protein|calories|kcal)\b/,
    fact: 'The yolk is not bad: it holds part of the protein, most of the vitamins and all of the cholesterol. Up to about one whole egg a day was not linked to more heart disease in most studies of healthy adults.',
    answer: `No, the yolk is not bad for a healthy adult. It holds part of the egg's protein and most of its vitamins, so do not throw it away as a habit.

It also holds all of the egg's cholesterol. Most studies found no higher risk of heart disease with about one whole egg a day; they disagree about more than that. If you want more egg than that, add extra whites.

With diabetes, heart disease or high cholesterol, ask your doctor what fits you.`,
    source: 'Shin, American Journal of Clinical Nutrition, 2013; American Heart Association advisory, 2020; Zhong, JAMA, 2019',
  },
  {
    id: 'whey-time', need: [/\bwhey\b|\bprotein (?:powders?|shakes?)\b/, /\bwhen\b|\b(?:before|after) (?:or|the|my|a|gym|training|work-?outs?)\b|\bwhat time\b|\btiming\b/], words: 'whey protein powder shake drink drinking gym workout workouts training session time timing morning night bed or',
    fact: 'Protein timing: no exact time is proven; the day\'s total matters most. A shake fits at any time, best where a meal has little protein.',
    answer: `Whenever it fits your day. Your total protein for the day matters most, and there is no exact time you have to hit.

- **The most useful moment:** next to a meal that has little protein, or when your next meal is still hours away.
- **After training is fine too,** but there is no rush. If you ate a meal with protein before the session, that still counts.
- **No powder needed on days** when your meals already reach your target.`,
    source: 'International Society of Sports Nutrition, protein and exercise, 2017',
  },
  {
    id: 'alcohol', need: [/\b(?:alcohol|beers?|drinks? (?:at|on|with)|wine|whisk(?:e)?y|rum|vodka|drinking tonight|daaru)\b/], words: 'alcohol beer beers wine whisky whiskey rum vodka drink drinking gym muscle muscles gain gains growth affect affects workout training weight fat loss weekend party friday saturday sunday night evening tonight tomorrow out plan wedding dinner friends',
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
    id: 'cardio-week', need: [/\bcardio\b/, /\b(?:how (?:much|many|often|long)|need|necessary)\b/], words: 'cardio minutes week weekly need add running walking sessions fat loss lose losing weight muscle',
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
    id: 'cardio-gains', need: [/\b(?:cardio|running|walking|cycling)\b/, /\b(?:kill|gains?|muscle|strength|lose muscle|burn muscle|before|after)\b/], words: 'cardio running run walking cycling kill kills gain gains muscle muscles strength lose burn burns losing building build affect hurt weights lifting same before after order first',
    not: /\bhow (?:much|many|often|long)\b/,
    fact: 'Across 43 studies cardio next to strength training did not reduce muscle size or maximal strength; explosive strength can suffer, more so in the same session. Weights first, cardio after or 3 hours apart.',
    answer: `No, it will not kill your gains. Across 43 studies, people who did cardio next to strength training built as much muscle and maximal strength as those who only lifted. Only explosive strength, such as jumping, grew a little less.

- **Same day:** do your weights first, while you are fresh, then the cardio.
- **Even better for power:** keep at least 3 hours between them, or use separate days.
- **Eat for it:** cardio uses energy, so keep your meals and protein on plan.`,
    source: 'Schumann, Sports Medicine, 2022',
  },
  {
    id: 'steps', need: [/\bsteps?\b/, /\b(?:how many|10,?000|10k|walk\w*|daily|a day|per day)\b/], words: 'step steps walk walking 10000 10,000 10k daily minimum health healthy target goal weight loss fat lose losing',
    not: /\b(?:next step|steps to)\b/,
    fact: 'Steps: the benefit levels off at about 8,000 to 10,000 a day under 60 and 6,000 to 8,000 from 60. You do not need 10,000.',
    answer: `Aim for about 8,000 to 10,000 steps a day if you are under 60, or 6,000 to 8,000 if you are 60 or older. In a study that pooled 15 groups of people, the benefit for a longer life levelled off around there.

You do not have to start there. More than you do now already helps, so add about 1,000 steps to your usual day and build up from that.`,
    source: 'Paluch, Lancet Public Health, 2022',
  },
  {
    id: 'results', need: [/\b(?:how long|when|how many (?:weeks|months|days))\b/, /\b(?:results?|see (?:a )?(?:change|difference|muscle|abs)|build muscle|visible|show)\b/], words: 'results result see seeing change changes difference muscle muscles build visible show until till long take gym training notice',
    not: /\b(?:creatine|abs)\b/,
    fact: 'No exact date for results. Strength in the log rises first; visible muscle takes longer (in one study of older beginners growth was measurable after 9 weeks). Give no other number of weeks.',
    answer: `Nobody can give you an exact date, but the order is usually the same.

1. **First the log:** more reps or a little more weight on the same exercises. Look for this from week to week.
2. **Then the mirror:** visible muscle takes longer. In one study of older beginners, growth was first measurable after 9 weeks of training twice a week.
3. **Body weight:** compare your 7-day average with last week's, not single days.

Take a photo now and one every 4 weeks, in the same light. If your log goes up and you eat to plan, it is working, even before you see it.`,
    source: 'Lixandrão, Journal of Strength and Conditioning Research, 2016',
  },
  {
    id: 'not-sore', need: [/\b(?:not|no|never|don't|without|need|have to|must)\b/, /\bsore(?:ness)?\b/], words: "not no never don't without must sore soreness feel feeling workout workouts gym training session sessions muscle muscles grow growth growing working effective next mean means pain they",
    not: /\b(?:still|very|legs?|chest|back|arms?|shoulders?|can i (?:train|work ?out)|should i (?:train|work ?out|rest)|pain)\b/, anyone: true,
    fact: 'Soreness is no sign of a good session: training that causes little muscle damage builds as much muscle. Judge by reps and weight in the log.',
    answer: `Yes, they can work just as well. Soreness mostly tells you that something was new or unusually hard, not that it built muscle. Training that causes little muscle damage builds about as much muscle as training that causes a lot.

Look at your log instead: if your reps or weights go up over the weeks, your sessions are working. Being less sore than at the start is a normal sign that your body has adapted.`,
    source: 'Damas, European Journal of Applied Physiology, 2018',
  },
  {
    id: 'reps', need: [/\breps?\b|\b(?:heavy|light) weights?\b/, /\b(?:low|high|heavy|light|how many|range)\b/, /\b(?:muscles?|size|grow\w*|hypertrophy|strength|build\w*|better|best)\b/], words: 'rep reps low high heavy light weight weights range muscle muscles size grow growth hypertrophy strength build building sets lifting lift mass',
    fact: 'Muscle grows across a wide range of reps when sets are hard; heavy, low reps are best for maximal strength. Do the reps the plan sets.',
    answer: `Both build muscle. Muscle grows across a wide range of reps, as long as the set is hard at the end. For maximal strength, heavier weights with fewer reps work best.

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
    fact: 'Rest between sets: resting more than 60 seconds is slightly better for muscle than less, with no clear gain beyond 90 seconds. Rest days: the body adapts between sessions, not during them.',
    answer: `Both kinds of rest are part of the training.

- **Between sets:** resting longer than a minute was slightly better for muscle in a review of studies, and beyond 90 seconds it made no clear difference. You lift better in the next set.
- **Rest days:** your body adapts between sessions, not during them. A walk or light stretching on those days is fine.

If your sessions take too long, tell me how many minutes you have and I will shorten one.`,
    source: 'Singer, Frontiers in Sports and Active Living, 2024; Levlofit Handbook',
  },
  {
    id: 'calcium', need: [/\bcalcium\b/], words: 'calcium without milk dairy curd paneer sources source foods food vegetarian vegan rich which good best more enough lactose',
    not: /\b(?:tablets?|supplements?|dose|mg|deficien\w*|bones?|\d)/,
    fact: 'Calcium without dairy: soya drinks with added calcium, okra and leafy greens other than spinach, foods made with fortified flour, and fish eaten with the bones. Spinach has calcium the body mostly cannot use.',
    answer: `These give calcium without milk:

- **Soya drink with added calcium:** the label has to say calcium is added.
- **Okra (bhindi) and leafy greens such as kale:** spinach does not count, because your body can use little of its calcium.
- **Bread and other foods made with fortified flour:** check the label.

The app has no calcium figures for food, so I cannot add up your day. If you have avoided dairy for a long time, ask your doctor whether you get enough.`,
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
    answer: `Yes, do it. In a review of 32 studies, warming up improved performance in most of the measures tested, and there was little sign that it ever does harm.

It does not have to be long. Do the short warm-up at the top of your session in the app, then one or two light sets of your first exercise before the working weight. If time is short, drop the last exercise rather than the warm-up.`,
    source: 'Fradkin, Journal of Strength and Conditioning Research, 2010',
  },
  {
    id: 'stretch', need: [/\bstretch(?:es|ing)?\b/, /\b(?:before|after|or|need|necessary|should)\b/], words: 'stretch stretches stretching static dynamic training workout workouts gym session lifting exercise need',
    not: /\b(?:pain|hurts?|which)\b/,
    fact: 'Long still stretches right before lifting lower performance slightly (under 60 s per muscle about 1%, longer about 5%). Moving stretches fit before. Still stretches fit after or at another time. They are not proven to raise or prevent overuse injury, and do not prevent soreness.',
    answer: `Before training, use moving stretches: arm circles, hip circles, easy squats. The warm-up in your session has them.

Keep long, still stretches for afterwards or another time of the day. Holding a muscle for 60 seconds or more right before lifting makes you slightly weaker for a short while. Short holds hardly matter.

Stretching is good for how far you can move. You do not have to do it after every session, and it is no cure for soreness.`,
    source: 'Behm, Applied Physiology, Nutrition, and Metabolism, 2016',
  },
  {
    id: 'failure', need: [/\b(?:to|till|until) failure\b/], words: 'failure train training set sets till until muscle muscles growth go lift lifting last exercise exercises',
    fact: 'Training to failure has not been shown to be clearly better: one review found no advantage over stopping short, a later one slightly more growth closer to failure. 1 to 3 reps in reserve is right for most sets.',
    answer: `No, not on every set. Stop with 1 to 3 good reps left on most of them.

The research is not fully settled. One review found no advantage of going to failure over stopping short. A later one found slightly more muscle growth the closer sets came to failure, but no difference for strength. Failure also tires you more, and that costs you on the next sets.

If you like it, take the last set of a small, safe exercise such as curls to failure now and then. Not squats, deadlifts or bench presses, above all when you train alone.`,
    source: 'Refalo, Sports Medicine, 2023; Robinson, Sports Medicine, 2024',
  },
  {
    id: 'deload', need: [/\bde-?load\w*\b/], words: 'deload deloading week weeks take plan need rest lighter training',
    fact: 'Deload: coaches commonly plan one every 4 to 6 weeks for about 7 days, by experience, not proven by trials. Do fewer sets; the weight may stay the same or drop a little.',
    answer: `When your body asks for it: your reps or weights drop for a week or more, sessions feel heavier than they should, or you stay tired and sore. Many coaches also plan one every 4 to 6 weeks. That is common practice, not something trials have proven, so you do not have to.

**How to do it, for about a week:**
- Keep your exercises and training days.
- Do fewer sets, about half.
- Keep the weight the same or a little lighter, and stop well before a set gets hard.

If you are still exhausted after an easy week, look at your sleep and food first. If it lasts, see a doctor.`,
    source: 'Bell, Sports Medicine Open, 2023',
  },
  {
    id: 'height', need: [/\b(?:height|taller|short(?:er)?|stunt\w*|growing)\b/, /\b(?:gym|weights?|lift\w*|training|exercis\w+|work-?outs?)\b/], words: 'height taller shorter stunt stunts growing grow growth gym weight weights lift lifting training exercise workout workouts stop stops stopped reduce affect increase teen teenager teenagers kids',
    fact: 'WHO advises muscle and bone strengthening activity at least 3 days a week for ages 5 to 17. Lifting does not make adults taller or shorter. Under 18: a coach or trainer who teaches form.',
    answer: `No, that is a myth. The World Health Organization even advises activity that strengthens muscle and bone on at least 3 days a week for children and teenagers from 5 to 17.

Under 18, learn the moves with a good coach, start light and leave attempts at a maximum weight for later. In adults, whose bones have stopped growing, training makes you neither taller nor shorter.`,
    source: 'World Health Organization, physical activity guidelines, 2020',
  },
  {
    id: 'bulky', need: [/\bbulky\b|\btoo muscular\b|\blook like a man\b/], words: 'bulky muscular lift lifting weights weight gym training women woman girls girl look looking man like heavy',
    fact: 'Lifting makes women clearly stronger and adds muscle over months; nobody gets bulky by accident. No comparison with men\'s rates.',
    answer: `No. Muscle comes slowly, over months of steady training and eating for it, so nobody wakes up bulky by accident. You see it coming and can hold it where you like it.

What you can expect: in studies lasting 4 weeks to 12 months, women who lifted got much stronger and gained some muscle. That is what most people mean by looking toned.

So lift weights that feel hard at the end of a set. Light weights are not safer for your looks.`,
    source: 'Hagstrom, Sports Medicine, 2020',
  },
  {
    id: 'period', need: [/\b(?:periods?|menstruat\w+|time of the month)\b/, /\b(?:train\w*|gym|work ?-?outs?|exercis\w+|lift\w*)\b/], words: 'period periods menstruation menstruating time month train training gym workout workouts work out exercise lift lifting cramps during',
    not: /\b(?:missed|late|irregular|stopped|heavy|periods? of)\b/,
    fact: 'Training during a period is fine; the effect on performance is tiny and differs per woman. Gentle exercise may ease cramps (NHS). Lighter or rest is also fine. Very heavy bleeding, fainting or severe pain: doctor.',
    answer: `Yes, if you feel up to it. On average a period changes performance hardly at all, but it differs from person to person, so go by how you feel.

- **You feel fine:** do your session as planned.
- **Cramps or tired:** make it lighter, with fewer sets, or go for an easy walk. Gentle exercise such as walking, swimming or yoga can ease the cramps.
- **You want to rest:** rest. One session changes nothing.

See a doctor if the pain stops you from normal things, the bleeding is very heavy, or you feel faint.`,
    source: 'McNulty, Sports Medicine, 2020; NHS, period pain',
  },
  {
    id: 'sweat', need: [/\bsweat(?:ing|s)?\b|\bsauna\b|\bsweat (?:suit|belt)\b/, /\b(?:fat|weight|calories|burn\w*|lose|loss|effective|good workout)\b/], words: 'sweat sweating sweats sauna suit belt fat weight calories burn burns burning lose losing loss effective workout workouts training gym',
    anyone: true,
    fact: 'Sweat is water, not fat. Weight lost by sweating comes back with drinking. Sweating more is no sign of a better session.',
    answer: `No. Sweat is water, not fat. The scale may show less right after a hot session, but that comes back as soon as you drink, and it should.

How much you sweat depends mostly on the heat and on you, so it says little about how good the session was. Look at your log instead. Do not train in a sweat suit or sit in a sauna to lose weight: you only lose water.`,
    source: "Levlofit's own Handbook, hydration",
  },
  {
    id: 'cheat', need: [/\bcheat (?:days?|meals?)\b/], words: 'cheat day days meal meals week weekly once weight loss lose losing fat diet sunday weekend allowed eat',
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
    fact: 'B12 is only naturally in animal foods: vegetarians get it from milk, curd, paneer, cheese and eggs; with little or none of these, fortified foods or a supplement. Low B12 is common in India (47% in a north Indian study). A blood test tells. Give no dose.',
    answer: `From milk, curd, paneer and cheese. B12 is naturally found only in animal foods, so dal, vegetables and grains do not give you any.

- **You have dairy every day:** you probably get enough.
- **You have little of them, or none:** you need a reliable source, such as foods with added B12 (check the label) or a supplement.

Low B12 is common in India: a study in the north found it in 47% of people. If you are often tired, or have tingling in your hands or feet, ask a doctor for a blood test before you take anything.`,
    other: `B12 is naturally found only in animal foods, so dal, vegetables and grains do not give you any. Without dairy you need a reliable source: foods with added B12 (check the label, for example on breakfast cereals) or a supplement.

Low B12 is common in India: a study in the north found it in 47% of people. Ask a doctor for a blood test: it tells you whether you need a supplement and how much.`,
    source: 'NHS, the vegetarian diet; Singla, Indian Journal of Endocrinology and Metabolism, 2019',
  },
  {
    id: 'soya-men', need: [/\bso(?:ya?|ybeans?)\b/, /\b(?:testosterone|hormones?|estrogen|oestrogen|men|man|male|boobs|females?)\b/], words: 'soya soy soybean soybeans chunks tofu milk testosterone hormone hormones estrogen oestrogen men man male males lower lowers low reduce reduces increase affect affects eat eating females',
    fact: 'Soya does not lower testosterone or change male hormones: meta-analyses of clinical studies found no effect at any dose tested.',
    answer: `No. Reviews that pooled the clinical studies found that soya foods and soya protein do not change testosterone or other male hormones, at any amount tested.

It is one of the richest vegetarian proteins, so keep it. In your plan I count at most 50 g of dry chunks a day, to leave room for other foods.`,
    source: 'Hamilton-Reeves, Fertility and Sterility, 2010; Reed, Reproductive Toxicology, 2021',
  },
  {
    id: 'sleep', need: [/\bsleep\b/, /\b(?:how (?:much|many|long)|hours|enough)\b/], words: 'sleep sleeping hours night muscle muscles growth recovery need enough 6 7 8',
    fact: 'Adults 18 to 60: 7 or more hours of sleep a night, regularly (AASM and SRS consensus). More training does not replace it.',
    answer: `7 or more hours a night, regularly. That is the joint advice of two American sleep societies for adults from 18 to 60.

If you are below that, add time in bed before you add training. A steady wake-up time, also at weekends, is the easiest place to start.`,
    source: 'American Academy of Sleep Medicine and Sleep Research Society, 2015',
  },
  {
    id: 'weigh-in', need: [/\bweigh (?:myself|in|my ?self)\b|\bcheck my weight\b|\bstep on the scale\b/, /\b(?:how often|daily|every ?day|when|what time|should)\b/], words: 'weigh weighing myself self in check weight step scale time morning often everyday',
    fact: 'Regular weighing is linked with more weight loss; daily and weekly did about equally well. Same conditions, compare 7-day averages. If the number upsets them, weekly or not at all.',
    answer: `Most mornings if you do not mind it, or once a week if you prefer. In trials, weighing daily and weekly worked about equally well.

- **Same conditions:** in the morning, after the toilet, before eating or drinking.
- **Look at the 7-day average,** not at one day. Water, salt and a late dinner move the number up and down.
- **If the number spoils your day,** weigh less often. Your log and your clothes tell you enough.`,
    source: 'Madigan, International Journal of Behavioral Nutrition and Physical Activity, 2015',
  },
  {
    id: 'supersets', need: [/\bsuper ?-?sets?\b/], words: 'superset supersets super set sets save time training train session workout muscle muscles short',
    fact: 'Supersets save time without losing strength or muscle, but feel harder and need more recovery. Pair opposite muscles (push with pull), not two for the same muscle, and not heavy squats or deadlifts.',
    answer: `Yes, that is a good way to save time. In a review of studies, supersets made sessions shorter with the same gains in strength and muscle. They do feel harder.

- **Pair opposites:** a press with a row, or biceps with triceps. While one works, the other rests.
- **Do not pair** two exercises for the same muscle: you get fewer reps.
- **Keep heavy squats and deadlifts apart,** with their full rest.

Rest after each pair as long as the app shows for one exercise.`,
    source: 'Zhang, Sports Medicine, 2025',
  },
  {
    id: 'belly-fat', need: [/\b(?:belly|stomach|tummy|love handles|side|spot|face|chest|arm|thigh)s?\b/, /\b(?:fat|reduc\w+)\b/], words: 'belly stomach tummy love handles side spot face chest arm arms thigh thighs fat reduce reducing reduction lose losing loss burn remove exercise exercises crunches abs ab situps sit-ups plank fast quickly target',
    fact: 'Fat cannot be lost from one chosen place: training a body part did not take fat off that part in studies. It comes off all over with a calorie gap, strength training and walking.',
    answer: `You cannot choose where fat comes off first. In a study, six weeks of ab exercises alone did not reduce belly fat, and in another, training one leg took no extra fat off that leg.

Fat comes off all over, belly included, when you eat a little less than you use:
- Keep to your plan's calories, with protein in every meal.
- Do your strength sessions, so that you keep your muscle.
- Walk more each day.

Ab exercises are still good for a strong middle. They just do not melt the fat on top.`,
    source: 'Vispute, 2011, and Ramírez-Campillo, 2013, Journal of Strength and Conditioning Research',
  },
  {
    id: 'sitting', need: [/\b(?:sit|sitting|desk|office)\b/, /\b(?:hours?|job|work|all day|long)\b/], words: 'sit sitting desk office job work hours hour long 6 7 8 9 10 12 stand move moving healthy',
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
    id: 'kidneys', need: [/\bprotein\b/, /\bkidneys?\b/], words: 'whey powder powders shake shakes protein high kidney kidneys damage damages harm harms harmful hurt diet eating',
    fact: 'In healthy active people, more protein shows no sign of kidney harm (ISSN 2017). With kidney disease, protein is set by the doctor.',
    answer: `Not in healthy people. Reviews of active people who eat more protein found no sign of kidney damage.

It is different if you have kidney disease: then your doctor sets how much protein you may have. If you are not sure about your kidneys, or it runs in your family, a simple blood test tells you.`,
    source: 'International Society of Sports Nutrition, protein and exercise, 2017',
  },
];

const flat = (s: string) => spelled(s).toLowerCase().replace(/[’‘]/g, "'").replace(/\s+/g, ' ').trim();
const topicsOf = (t: string) => { const all = COMMON.filter((c) => c.need.every((re) => re.test(t)) && !c.not?.test(t)); return all.some((c) => c.id === 'fruit-after') ? all.filter((c) => c.id !== 'fruit') : all; };

const SUGARS = 'No. For your blood sugar, jaggery and honey are sugar. They raise it just as white sugar does, so they are no safer choice with diabetes.\n\n- Count them as sugar, in the same way and with the same care.\n- In tea, try a little less each week until you like it without.\n- For something sweet, plain curd or a piece of whole fruit with a meal is the better habit.\n\nHow much sugar and fruit fits you depends on your medicine and your readings, so agree on that with your doctor. If you take insulin or tablets that can cause low sugar, always follow their advice for treating a low.';

/** The checked answer when the whole message is one of the questions above, else null. */
export function commonAnswer(message: string, p: { health: boolean; conditions: string[]; names: (text: string) => boolean }, before = ''): string | null {
  // "How many eggs did I eat this week?" is about their log.
  if (message.length > 160 || /\n/.test(message.trim()) || /\b(?:did|have|am) i\b/i.test(message)) return null;
  // "Is whey safe for my kidneys?", then "When should I drink it?"
  const t = flat(message).replace(/\bit\b/, (it) => (/\bwhey\b/i.test(before) && /\b(?:drink|take|have|need|use)\b/i.test(message) ? 'whey' : it)), said = topicsOf(t);
  if (said.length !== 1) return null;
  const c = said[0], own = new Set(c.words.split(' '));
  if (!(t.match(/[a-z0-9][a-z0-9'.,:/-]*/g) ?? []).map((w) => w.replace(/[.,:'-]+$/, '')).every((w) => FILL.has(w) || own.has(w))) return null;
  if (c.id === 'jaggery' && p.conditions.includes('diabetes')) return `${SUGARS}\n\n*Source: American Diabetes Association, carbohydrates; World Health Organization, healthy diet.*`;
  const answer = [c.answer, c.other].find((a) => a && !p.names(a));
  if (!answer || p.health && !c.anyone) return null;
  return `${answer}\n\n*Source: ${c.source}.*`;
}

/** What is known about the topics the message touches, for the AI. At most two, or the free limit suffers. */
export function commonFacts(message: string, before = ''): string {
  const short = message.trim().split(/\s+/).length <= 6, hits = topicsOf(flat(message));
  const all = hits.length || !short ? hits : topicsOf(flat(before));
  return all.length ? `CHECKED FACTS (true and sourced; build the answer on them, never contradict them, and add no figure that is not given to you):\n${all.slice(0, 2).map((c) => `- ${c.fact} (${c.source})`).join('\n')}` : '';
}
