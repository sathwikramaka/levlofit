// "The research behind your training" (owner request 2026-12-28: train on evidence only, and keep the evidence in the app). Every
// training and food rule the app follows (food since 2026-12-29), how well it is proven, and its sources. This list is also the record of the check:
// docs/content/FITNESS_GOALS_RESEARCH.md points here. Studies were read in full where a legal copy exists, the rest as
// published summaries (docs/content/PAPER_READING_NOTES.md says which). The bar: "Cited" needs a guideline, a position stand or a review of many studies; one or two trials are "Limited
// evidence"; a rule no study gives stands under "Levlofit tip" and says so. test/training_evidence_test.dart holds the numbers here
// against the real training, so the two cannot drift apart.

import 'hybrid_rules.dart';

/// The sources, together with those of the Hybrid training page.
const trainingCitations = <String, Citation>{
  ...hybridCitations,
  'acsm2026': (short: 'Currier 2026 (ACSM)', full: 'Currier BS et al. American College of Sports Medicine position stand: resistance training prescription for muscle function, hypertrophy, and physical performance in healthy adults: an overview of reviews. Med Sci Sports Exerc 2026;58(4):851-872. doi:10.1249/MSS.0000000000003897'),
  'pelland2026': (short: 'Pelland 2026', full: 'Pelland JC et al. The resistance training dose response: meta-regressions exploring the effects of weekly volume and frequency on muscle hypertrophy and strength gains. Sports Med 2026;56(2):481-505. doi:10.1007/s40279-025-02344-w'),
  'schoenfeld2017': (short: 'Schoenfeld 2017', full: 'Schoenfeld BJ et al. Strength and hypertrophy adaptations between low- vs. high-load resistance training: a systematic review and meta-analysis. J Strength Cond Res 2017;31(12):3508-3523. doi:10.1519/JSC.0000000000002200'),
  'schoenfeld2019': (short: 'Schoenfeld 2019', full: 'Schoenfeld BJ, Grgic J, Krieger J. How many times per week should a muscle be trained to maximize muscle hypertrophy? J Sports Sci 2019;37(11):1286-1295. doi:10.1080/02640414.2018.1555906'),
  'plotkin2022': (short: 'Plotkin 2022', full: 'Plotkin D et al. Progressive overload without progressing load? The effects of load or repetition progression on muscular adaptations. PeerJ 2022;10:e14142. doi:10.7717/peerj.14142'),
  'kassiano2026': (short: 'Kassiano 2026', full: 'Kassiano W et al. Progressive overload affects the magnitude of muscle hypertrophy. Med Sci Sports Exerc 2026. doi:10.1249/MSS.0000000000003968'),
  'refalo2023': (short: 'Refalo 2023', full: 'Refalo MC et al. Influence of resistance training proximity-to-failure on skeletal muscle hypertrophy: a systematic review with meta-analysis. Sports Med 2023;53(3):649-665. doi:10.1007/s40279-022-01784-y'),
  'robinson2024': (short: 'Robinson 2024', full: 'Robinson ZP et al. Exploring the dose-response relationship between estimated resistance training proximity to failure, strength gain, and muscle hypertrophy. Sports Med 2024;54(9):2209-2231. doi:10.1007/s40279-024-02069-2'),
  'halperin2022': (short: 'Halperin 2022', full: 'Halperin I et al. Accuracy in predicting repetitions to task failure in resistance exercise: a scoping review and exploratory meta-analysis. Sports Med 2022;52(2):377-390. doi:10.1007/s40279-021-01559-x'),
  'hickmott2022': (short: 'Hickmott 2022', full: 'Hickmott LM et al. The effect of load and volume autoregulation on muscular strength and hypertrophy: a systematic review and meta-analysis. Sports Med Open 2022;8:9. doi:10.1186/s40798-021-00404-9'),
  'kikuchi2017': (short: 'Kikuchi 2017', full: 'Kikuchi N, Nakazato K. Low-load bench press and push-up induce similar muscle hypertrophy and strength gain. J Exerc Sci Fit 2017;15(1):37-42. doi:10.1016/j.jesf.2017.06.003'),
  'grgic2018': (short: 'Grgic 2018', full: 'Grgic J et al. Effects of rest interval duration in resistance training on measures of muscular strength: a systematic review. Sports Med 2018;48(1):137-151. doi:10.1007/s40279-017-0788-x'),
  'singer2024': (short: 'Singer 2024', full: 'Singer A et al. Give it a rest: a systematic review with Bayesian meta-analysis on the effect of inter-set rest interval duration on muscle hypertrophy. Front Sports Act Living 2024;6:1429789. doi:10.3389/fspor.2024.1429789'),
  'fradkin2010': (short: 'Fradkin 2010', full: 'Fradkin AJ, Zazryn TR, Smoliga JM. Effects of warming-up on physical performance: a systematic review with meta-analysis. J Strength Cond Res 2010;24(1):140-148. doi:10.1519/JSC.0b013e3181c643a0'),
  'li2023': (short: 'Li 2023', full: 'Li FY et al. A systematic review and net meta-analysis of the effects of different warm-up methods on the acute effects of lower limb explosive strength. BMC Sports Sci Med Rehabil 2023;15:106. doi:10.1186/s13102-023-00703-6'),
  'kotarsky2018': (short: 'Kotarsky 2018', full: 'Kotarsky CJ et al. Effect of progressive calisthenic push-up training on muscle strength and thickness. J Strength Cond Res 2018;32(3):651-659. doi:10.1519/JSC.0000000000002345'),
  'meigh2019': (short: 'Meigh 2019', full: 'Meigh NJ et al. Kettlebell training in clinical practice: a scoping review. BMC Sports Sci Med Rehabil 2019;11:19. doi:10.1186/s13102-019-0130-z'),
  'milanovic2015': (short: 'Milanović 2015', full: 'Milanović Z, Sporiš G, Weston M. Effectiveness of high-intensity interval training (HIT) and continuous endurance training for VO2max improvements: a systematic review and meta-analysis of controlled trials. Sports Med 2015;45(10):1469-1481. doi:10.1007/s40279-015-0365-0'),
  'khalafi2025': (short: 'Khalafi 2025', full: 'Khalafi M et al. The effects of concurrent training versus aerobic or resistance training alone on body composition in middle-aged and older adults: a systematic review and meta-analysis. Healthcare (Basel) 2025;13(7):776. doi:10.3390/healthcare13070776'),
  'lopez2022': (short: 'Lopez 2022', full: 'Lopez P et al. Resistance training effectiveness on body composition and body weight outcomes in individuals with overweight and obesity across the lifespan: a systematic review and meta-analysis. Obes Rev 2022. doi:10.1111/obr.13428'),
  'murphy2022': (short: 'Murphy 2022', full: 'Murphy C, Koehler K. Energy deficiency impairs resistance training gains in lean mass but not strength: a meta-analysis and meta-regression. Scand J Med Sci Sports 2022;32(1):125-137. doi:10.1111/sms.14075'),
  'coleman2024': (short: 'Coleman 2024', full: 'Coleman M et al. Gaining more from doing less? The effects of a one-week deload period during supervised resistance training on muscular adaptations. PeerJ 2024;12:e16777. doi:10.7717/peerj.16777'),
  'pancar2026': (short: 'Pancar 2026', full: 'Pancar Z et al. Effects of deload periods in resistance training on muscle hypertrophy and strength endurance in untrained young men using a randomized within subject design. Sci Rep 2026. doi:10.1038/s41598-026-40612-5'),
  'bell2023': (short: 'Bell 2023', full: 'Bell L et al. Integrating deloading into strength and physique sports training programmes: an international Delphi consensus approach. Sports Med Open 2023;9:87. doi:10.1186/s40798-023-00633-0'),
  'caterisano2019': (short: 'CSCCa and NSCA 2019', full: 'Caterisano A et al. CSCCa and NSCA joint consensus guidelines for transition periods: safe return to training following inactivity. Strength Cond J 2019;41(3):1-23. doi:10.1519/SSC.0000000000000477'),
  'bosquet2013': (short: 'Bosquet 2013', full: 'Bosquet L et al. Effect of training cessation on muscular performance: a meta-analysis. Scand J Med Sci Sports 2013;23(3):e140-e149. doi:10.1111/sms.12047'),
  'morton2018': (short: 'Morton 2018', full: 'Morton RW et al. A systematic review, meta-analysis and meta-regression of the effect of protein supplementation on resistance training-induced gains in muscle mass and strength in healthy adults. Br J Sports Med 2018;52(6):376-384. doi:10.1136/bjsports-2017-097608'),
  'kerksick2017': (short: 'Kerksick 2017 (ISSN)', full: 'Kerksick CM et al. International Society of Sports Nutrition position stand: nutrient timing. J Int Soc Sports Nutr 2017;14:33. doi:10.1186/s12970-017-0189-4'),
  'aragon2017': (short: 'Aragon 2017 (ISSN)', full: 'Aragon AA et al. International Society of Sports Nutrition position stand: diets and body composition. J Int Soc Sports Nutr 2017;14:16. doi:10.1186/s12970-017-0174-y'),
  'helms2014': (short: 'Helms 2014', full: 'Helms ER, Aragon AA, Fitschen PJ. Evidence-based recommendations for natural bodybuilding contest preparation: nutrition and supplementation. J Int Soc Sports Nutr 2014;11:20. doi:10.1186/1550-2783-11-20'),
  'iraki2019': (short: 'Iraki 2019', full: 'Iraki J et al. Nutrition recommendations for bodybuilders in the off-season: a narrative review. Sports (Basel) 2019;7(7):154. doi:10.3390/sports7070154'),
  'messina2022': (short: 'Messina 2022', full: 'Messina M et al. The health effects of soy: a reference guide for health professionals. Front Nutr 2022;9:970364. doi:10.3389/fnut.2022.970364'),
  'shivakumar2018': (short: 'Shivakumar 2018', full: 'Shivakumar N et al. Protein quality and amino acid requirements in relation to needs in India. Indian J Med Res 2018;148(5):557-568. doi:10.4103/ijmr.ijmr_1688_18'),
  'madigan2015': (short: 'Madigan 2015', full: 'Madigan CD et al. Is self-weighing an effective tool for weight loss: a systematic literature review and meta-analysis. Int J Behav Nutr Phys Act 2015;12:104. doi:10.1186/s12966-015-0267-4'),
  'kreider2017': (short: 'Kreider 2017 (ISSN)', full: 'Kreider RB et al. International Society of Sports Nutrition position stand: safety and efficacy of creatine supplementation in exercise, sport, and medicine. J Int Soc Sports Nutr 2017;14:18. doi:10.1186/s12970-017-0173-z'),
  'guest2021': (short: 'Guest 2021 (ISSN)', full: 'Guest NS et al. International Society of Sports Nutrition position stand: caffeine and exercise performance. J Int Soc Sports Nutr 2021;18:1. doi:10.1186/s12970-020-00383-4'),
  'helms2023': (short: 'Helms 2023', full: 'Helms ER et al. Effect of small and large energy surpluses on strength, muscle, and skinfold thickness in resistance-trained individuals. Sports Med Open 2023. doi:10.1186/s40798-023-00651-y'),
  'siedler2023': (short: 'Siedler 2023', full: 'Siedler MR et al. The effects of intermittent diet breaks during 25% energy restriction on body composition and resting metabolic rate in resistance-trained females. J Hum Kinet 2023. doi:10.5114/jhk/159960'),
  'byrne2018': (short: 'Byrne 2018', full: 'Byrne NM et al. Intermittent energy restriction improves weight loss efficiency in obese men: the MATADOR study. Int J Obes 2018. doi:10.1038/ijo.2017.206'),
  'semnani2025': (short: 'Semnani-Azad 2025', full: 'Semnani-Azad Z et al. Intermittent fasting strategies and their effects on body weight and other cardiometabolic risk factors: systematic review and network meta-analysis. BMJ 2025. doi:10.1136/bmj-2024-082007'),
  'sievert2019': (short: 'Sievert 2019', full: 'Sievert K et al. Effect of breakfast on weight and energy intake: systematic review and meta-analysis of randomised controlled trials. BMJ 2019. doi:10.1136/bmj.l42'),
  'schoenfeld2018': (short: 'Schoenfeld 2018', full: 'Schoenfeld BJ, Aragon AA. How much protein can the body use in a single meal for muscle-building? J Int Soc Sports Nutr 2018. doi:10.1186/s12970-018-0215-1'),
  'nunes2022': (short: 'Nunes 2022', full: 'Nunes EA et al. Systematic review and meta-analysis of protein intake to support muscle mass and function in healthy adults. J Cachexia Sarcopenia Muscle 2022. doi:10.1002/jcsm.12922'),
  'henselmans2022': (short: 'Henselmans 2022', full: 'Henselmans M et al. The effect of carbohydrate intake on strength and resistance training performance: a systematic review. Nutrients 2022. doi:10.3390/nu14040856'),
  'lim2021': (short: 'Lim 2021', full: 'Lim MT et al. Animal protein versus plant protein in supporting lean mass and muscle strength: a systematic review and meta-analysis. Nutrients 2021. doi:10.3390/nu13020661'),
  'hevia2021': (short: 'Hevia-Larraín 2021', full: 'Hevia-Larraín V et al. High-protein plant-based diet versus a protein-matched omnivorous diet to support resistance training adaptations. Sports Med 2021. doi:10.1007/s40279-021-01434-9'),
  'batsis2021': (short: 'Batsis 2021', full: 'Batsis JA et al. A systematic review of dietary supplements and alternative therapies for weight loss. Obesity 2021. doi:10.1002/oby.23110'),
  'koncz2022': (short: 'Koncz 2022', full: 'Koncz D et al. The safety and efficacy of bitter orange and p-synephrine: a systematic review and meta-analysis. Nutrients 2022. doi:10.3390/nu14194019'),
  'fuzi2017': (short: 'Ahmad Fuzi 2017', full: 'Ahmad Fuzi SF et al. A 1-h time interval between a meal containing iron and consumption of tea attenuates the inhibitory effects on iron absorption. Am J Clin Nutr 2017. doi:10.3945/ajcn.117.161364'),
  'icmr2024': (short: 'India 2024 (ICMR-NIN)', full: 'Dietary Guidelines for Indians, 2024: the summary booklet. ICMR-National Institute of Nutrition, Hyderabad. https://nin.res.in/downloads/DGI_Booklet_English_CMYK.pdf'),
};

/// The groups of the page, in order.
const trainingEvidence = <(String, List<HybridRule>)>[
  (
    'Your strength sessions',
    [
      (
        title: 'Strength training at least twice a week',
        body: 'Lifting each week on 2 or more days builds strength better than one day. With two training days or more, your plan has strength work at least twice, counting short blocks after a run.',
        evidence: Evidence.cited,
        refs: ['acsm2026', 'who2020'],
      ),
      (
        title: 'Muscle grows with weekly sets',
        body: 'About 4 sets a week for a muscle already build it. 5 to 10 give the most for your time, and 10 or more give more growth, each set a little less. In a gym, Muscle building from Level 2 gives every big muscle 12 or more with 4 sessions of 60 minutes. A set that only helps a muscle counts as half. Fewer or shorter sessions give less, and without equipment the back and the backs of the thighs get less.',
        evidence: Evidence.cited,
        refs: ['acsm2026', 'pelland2026'],
      ),
      (
        title: 'Strength comes from heavy sets',
        body: 'Weights of about 80% of your best or more, for 2 to 3 sets, built the most strength. With a barbell, the main lifts go to 3 to 6 reps from Level 3 when you train for strength or fitness, and from Level 2 in Powerlifting. Muscle building and Aesthetic physique stay at 8 to 12, because muscle grows with light and heavy weights alike.',
        evidence: Evidence.cited,
        refs: ['acsm2026', 'schoenfeld2017'],
      ),
      (
        title: 'More reps, then more weight',
        body: 'When every set reaches the top of its reps, the app adds weight. Muscles grew more that way than with the same weight for 8 weeks, and adding reps worked about as well as adding weight. Each of these was one study of 8 weeks.',
        evidence: Evidence.limited,
        refs: ['kassiano2026', 'plotkin2022'],
      ),
      (
        title: 'Stop a few reps before you fail',
        body: 'Strength grew about the same whether people stopped early or late. For muscle size, stopping closer to the last rep may help a little, but the reviews do not agree. The app asks for 2 to 3 left at first, then 1 to 3, and 1 to 2 when a move has no weight, because light work needs to end closer to your limit.',
        evidence: Evidence.contested,
        refs: ['refalo2023', 'robinson2024', 'kikuchi2017'],
      ),
      (
        title: 'You say how much was left',
        body: 'After the last set of a lift the app asks how many more reps you could have done. People guess about one too few on average, beginners as well as trained people, and better near the limit. So 4 or more left is a safe sign that the weight is too light. Choosing weights by feel built about as much strength as fixed percentages. The exact step is our own rule.',
        evidence: Evidence.limited,
        refs: ['halperin2022', 'hickmott2022'],
      ),
      (
        title: '2 minutes of rest on big lifts',
        body: 'One review found that trained people gain most strength with 2 minutes or more between sets. A newer one found no sure difference. For muscle size, more than 60 seconds may help a little and more than 90 adds nothing, so the smaller moves get 90 seconds.',
        evidence: Evidence.contested,
        refs: ['grgic2018', 'acsm2026', 'singer2024'],
      ),
      (
        title: 'A day between hard sessions',
        body: 'ACSM advises at least 48 hours before the same muscles train hard again. Your week keeps that where your days allow it, and tells you when two hard days have to touch.',
        evidence: Evidence.cited,
        refs: ['acsm2011'],
      ),
      (
        title: 'Balance work from 65 on',
        body: 'WHO advises balance and strength work on 3 or more days a week from 65, because balance work prevents falls. From that age your warm-up has two short balance drills, unless you told us about dizziness or fainting.',
        evidence: Evidence.cited,
        refs: ['who2020', 'acsm2011'],
      ),
      (
        title: 'Warm up first',
        body: 'A warm-up improved performance in 79% of what 32 studies measured. Moving stretches helped jumps and sprints, long still ones did not. Nobody has shown that it prevents injuries in the gym.',
        evidence: Evidence.cited,
        refs: ['fradkin2010', 'li2023'],
      ),
      (
        title: 'Barbell, dumbbells or your own body',
        body: 'Across 137 reviews, the kind of equipment made no steady difference. What counts is that the work gets harder over time. Training with no equipment at all has been studied much less.',
        evidence: Evidence.cited,
        refs: ['acsm2026'],
      ),
    ],
  ),
  (
    'From beginner to advanced',
    [
      (
        title: 'Several goals in the same sessions',
        body: 'With the same number of weekly sets, it made no difference to muscle growth on how many days people did them. So your strength goals can share sessions. Nobody has tested this exact mix of goals: how the moves are shared out is our own choice.',
        evidence: Evidence.limited,
        refs: ['schoenfeld2019'],
      ),
      (
        title: 'More work for muscle from Level 3',
        body: 'More weekly sets give more growth. An extra day has no value of its own, it only makes room for more sets. So Muscle building and Aesthetic physique get a fifth session if you have five days and do not run, and with weights one more small exercise a session if the time allows.',
        evidence: Evidence.cited,
        refs: ['pelland2026'],
      ),
      (
        title: 'Harder versions when there is no weight to add',
        body: 'In 4 weeks, harder and harder push-ups raised bench press strength as much as bench pressing did. It was one study with 23 men.',
        evidence: Evidence.limited,
        refs: ['kotarsky2018'],
      ),
      (
        title: 'Kettlebell training',
        body: 'It counts as strength training. Little good research has tested kettlebells themselves, so nothing more is promised.',
        evidence: Evidence.limited,
        refs: ['meigh2019'],
      ),
      (
        title: 'Levels 4 and 5',
        body: 'Research gives no special method for these levels. You keep the training of Level 3 and go on with more weight, more reps and harder versions. Some skills, such as the planche, need a coach who sees you.',
        evidence: Evidence.tip,
        refs: [],
      ),
    ],
  ),
  (
    'Running and hybrid training',
    [
      (
        title: 'Lifting and running together work',
        body: 'Across 43 studies, adding cardio took little or nothing from muscle size or maximal strength. In middle-aged and older adults, doing both lowered body fat like cardio and built muscle like lifting. Men may gain a little less leg strength.',
        evidence: Evidence.cited,
        refs: ['schumann2022', 'khalafi2025', 'huiberts2024'],
      ),
      (
        title: 'Strength training helps runners',
        body: 'Lifting heavy made people who already ran a little faster, so every running plan has strength work in it. New runners were not tested. It does not raise fitness by itself: the runs do that.',
        evidence: Evidence.cited,
        refs: ['llanoslagos2024', 'blagrove2018'],
      ),
      (
        title: 'The longest run grows in small steps',
        body: 'In 5,205 mostly experienced runners, a run more than 10% longer than the longest of the last 30 days went with more injuries. In new runners, a slower build-up did not prevent them: about 1 in 5 got hurt either way. Once you can run 30 minutes, the app adds 10% at most, to be careful.',
        evidence: Evidence.limited,
        refs: ['frandsen2025', 'buist2008'],
      ),
      (
        title: 'One run a week with fast parts',
        body: 'Steady training alone already raises fitness a lot. Hard intervals raised it a little more, and longer ones worked better than short ones. How much of your running should be fast is not settled, so it is one run a week, and only once you can run 30 minutes.',
        evidence: Evidence.contested,
        refs: ['milanovic2015', 'rosenblat2025', 'silva2024'],
      ),
    ],
  ),
  (
    'Losing fat, tiredness and breaks',
    [
      (
        title: 'Lift while you lose fat',
        body: 'Lifting with less food lowered body fat the most and kept the muscle. With too little food, about 500 kcal a day under what you use, muscle stops growing, but you can still get stronger. Most of the people studied were beginners, many over 50.',
        evidence: Evidence.cited,
        refs: ['lopez2022', 'murphy2022'],
      ),
      (
        title: 'A lighter week only when you need it',
        body: 'Two studies tested planned lighter weeks. Neither found more muscle, and a full week off may have cost a little strength. So the app offers one only when your sessions, sleep or soreness say you are worn out. Coaches agree on that, but no study has tested it.',
        evidence: Evidence.limited,
        refs: ['coleman2024', 'pancar2026', 'bell2023'],
      ),
      (
        title: 'Start lighter after a break',
        body: 'Strength falls when you stop training, and more the longer you stop. After two weeks or more away, two associations of strength coaches advise two easier weeks, with half the running in the first and about a third less in the second. They wrote it for college athletes. The app follows that. How much lighter each lift starts is our own number.',
        evidence: Evidence.limited,
        refs: ['caterisano2019', 'bosquet2013'],
      ),
    ],
  ),
  (
    'Your food',
    [
      (
        title: 'Training builds the muscle, protein adds a little',
        body: 'In 49 studies, lifting alone brought about 1.1 kg of lean mass in 13 weeks, and extra protein 0.3 kg on top. Beginners did not clearly gain from the extra. Above about 1.6 g for each kg you weigh, nothing more was seen, though that line is not exact. The plan aims there, or lower when your food cannot bring it.',
        evidence: Evidence.cited,
        refs: ['morton2018', 'jager2017'],
      ),
      (
        title: 'The whole day first, the hour last',
        body: 'What you eat in the day counts most. Spreading your protein over your meals, 20 to 40 g each, comes second; one review suggests about 0.4 g for each kg you weigh in each of 4 meals. Muscles stay ready for protein for at least a day after lifting, so there is no window to miss. Two, three or six meals gave the same weight loss for the same calories.',
        evidence: Evidence.cited,
        refs: ['kerksick2017', 'jager2017', 'schoenfeld2018'],
      ),
      (
        title: 'Lose 0.5 to 1% of your weight a week',
        body: 'Losing 0.7% a week kept more muscle than losing 1.4%. Low carb, low fat and fasting take off about the same fat when calories and protein are the same, so you can keep your rice and roti. The studies on muscle were small, in trained people.',
        evidence: Evidence.cited,
        refs: ['aragon2017', 'helms2014'],
      ),
      (
        title: 'Gain slowly',
        body: 'About 0.25 to 0.5% of your weight a week, and the low end when you are advanced. Trained people who ate more extra food mostly put on more fat, with no sure gain in muscle. Few studies have tested this, so how much extra is right is our own careful choice.',
        evidence: Evidence.limited,
        refs: ['iraki2019', 'aragon2017', 'helms2023'],
      ),
      (
        title: 'Vegetarian protein works too',
        body: 'In nine studies with lifting, soya built as much muscle and strength as whey and other animal protein. The main author of that review is paid by the soya trade. In 18 other studies, animal and plant protein built the same muscle in people who lifted, and 38 young men gained the same on vegan food with 1.6 g for each kg. Grains alone lack one part of protein, so eat dal with your rice or roti, and curd, milk, soya or eggs.',
        evidence: Evidence.cited,
        refs: ['messina2022', 'lim2021', 'hevia2021', 'shivakumar2018'],
      ),
      (
        title: 'At most 500 kcal a day less',
        body: 'If your body mass index is under 30, the plan takes at most 500 kcal a day off what you use, also at the fastest pace. In pooled studies a bigger gap cost people muscle even though they lifted. Most of them were inactive before and 50 to 60 years old, so for you the line may lie elsewhere.',
        evidence: Evidence.limited,
        refs: ['murphy2022'],
      ),
      (
        title: 'Fasting and breakfast are your choice',
        body: 'In 99 studies, fasting took off about as much weight as eating a little less every day. Eating breakfast did not help people lose weight either, though most of those studies were weak. The app plans normal meals and never asks you to fast.',
        evidence: Evidence.cited,
        refs: ['semnani2025', 'sievert2019'],
      ),
      (
        title: 'A break from dieting is allowed, not magic',
        body: 'In one study, men with obesity lost more with breaks of 2 weeks, but it took them 30 weeks in place of 16. In trained women, breaks took off no more fat and made eating a little easier to control. The app offers a break after 12 weeks. That number is our own.',
        evidence: Evidence.contested,
        refs: ['byrne2018', 'siedler2023'],
      ),
      (
        title: 'No low-carb or high-carb plan for lifting',
        body: 'In most of 49 studies, more carbohydrate did not make lifting better. It may help with very long sessions, or when you have not eaten. Your protein is set first, and rice, roti and other staples fill the rest.',
        evidence: Evidence.cited,
        refs: ['henselmans2022'],
      ),
      (
        title: 'Breakfast cereals are a convenience',
        body: 'India counts breakfast cereals, biscuits, packed juice and health drinks as ultra-processed food and advises little of them. Levlofit still plans corn flakes and muesli on some days, because they are quick. That is our choice, not the guideline. Swap them for oats, poha or daliya when you can.',
        evidence: Evidence.cited,
        refs: ['icmr2024'],
      ),
      (
        title: 'Protein powder is never needed',
        body: 'India advises healthy people against protein powder for building muscle. In 74 studies, more protein from food or powder added about half a kilo of muscle in people who lifted, and little strength. So food comes first, and a powder is in your plan only if you chose it.',
        evidence: Evidence.contested,
        refs: ['icmr2024', 'nunes2022'],
      ),
      (
        title: 'No fat burners',
        body: 'In 315 studies of weight-loss products, few good ones found any effect, and it was mostly small. Bitter orange, which many fat burners contain, took off no weight and raised blood pressure. The app never suggests one.',
        evidence: Evidence.cited,
        refs: ['batsis2021', 'koncz2022'],
      ),
      (
        title: 'Tea and coffee an hour away from meals',
        body: 'Waiting an hour roughly halved what tea takes away from the iron in a meal. It was one study with 12 women, so this is a careful habit, not a proven limit.',
        evidence: Evidence.limited,
        refs: ['fuzi2017'],
      ),
      (
        title: 'Weigh yourself if you like, and look at the week',
        body: 'Weighing alone changed little. Together with a plan for food and movement, people lost 1.7 kg more. Daily was not clearly better than weekly, so you choose, and the app uses your average.',
        evidence: Evidence.cited,
        refs: ['madigan2015'],
      ),
      (
        title: 'Creatine and caffeine are optional',
        body: 'Creatine, 3 to 5 g a day, helps with short, hard work. Caffeine helps endurance by 2 to 4% on average and strength by a little, and it can cost you sleep. Your plan works without both. Several authors of these reviews have ties to supplement companies.',
        evidence: Evidence.cited,
        refs: ['kreider2017', 'guest2021'],
      ),
    ],
  ),
  (
    'What no study can tell us',
    [
      (
        title: 'Where one level ends',
        body: 'The numbers in the level tests, such as how many push-ups make Level 2, are our own careful choice. So is starting with 2 sets and going to 3 at Level 2.',
        evidence: Evidence.tip,
        refs: [],
      ),
      (
        title: 'Which exercises, and in which order',
        body: 'Research covers the kind of training, not our exact lists. When your time is short, the big lifts stay and the small ones go.',
        evidence: Evidence.tip,
        refs: [],
      ),
      (
        title: 'When not to add weight',
        body: 'After a session you rate 9 or 10 out of 10, or with pain, the app does not add weight. No study gives that number. It is there to be careful.',
        evidence: Evidence.tip,
        refs: [],
      ),
      (
        title: 'How much soya, paneer and egg',
        body: 'At most 50 g of dry soya chunks a day, one helping of paneer, and usually about one whole egg a day. No study sets these lines for healthy people. They leave room for other foods.',
        evidence: Evidence.tip,
        refs: [],
      ),
      (
        title: 'When the coach steps in',
        body: 'Which signs start a change, such as two short weeks or five days with too little food, is our own choice. So are the dishes and the days they come on.',
        evidence: Evidence.tip,
        refs: [],
      ),
      (
        title: 'Training and food need two different yeses',
        body: 'If you told us about a condition, your training stays light until your doctor allows normal training. Eating less or more needs its own yes. Doctors advise asking first. That we ask twice is our own rule.',
        evidence: Evidence.tip,
        refs: [],
      ),
    ],
  ),
];

/// Full citations in first-use order.
List<String> trainingSourceList() => [for (final k in {for (final (_, rules) in trainingEvidence) for (final r in rules) ...r.refs}) trainingCitations[k]!.full];

const trainingEvidenceNote = 'Most of these studies were read in full or in their main parts. For the others we found no free copy that we could open, so only their published summaries were used. No doctor or dietitian has checked this list. Nobody has tested this app itself, and it is not medical advice.';
