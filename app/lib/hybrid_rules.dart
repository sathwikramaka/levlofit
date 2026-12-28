// Hybrid training section (owner request 2026-12-02): every statement it shows, with its evidence label and sources.
// Research and the checks behind each line: docs/content/HYBRID_TRAINING_RESEARCH.md (what was read in full and
// what only as a summary: docs/content/PAPER_READING_NOTES.md). Plain data, so a test can prove that nothing on the screen is shown
// without a source or a "Levlofit tip" label (owner decision 10, docs/product/OWNER_DECISIONS.md).
// Not reviewed by coaches, a physician or a dietitian yet: the screen says so. Never write "approved" here until
// docs/content/HYBRID_TRAINING_REVIEW_PACKAGE.md has a signed record.

import 'run_plan.dart' show longestRuns, nonstop;

/// How well a line is backed: [cited] by the named sources, [contested] where they disagree, [limited] when it rests on
/// one trial or a small body of work, [tip] when it is Levlofit's own practical advice.
enum Evidence {
  cited('Cited'),
  contested('Experts differ'),
  limited('Limited evidence'),
  tip('Levlofit tip');

  const Evidence(this.label);
  final String label;
}

typedef HybridRule = ({String title, String body, Evidence evidence, List<String> refs});

typedef Citation = ({String short, String full});

/// The references the rules point to, by key: a short name for the rule's line and the full citation for the list.
const hybridCitations = <String, Citation>{
  'who2020': (short: 'WHO 2020', full: 'Bull FC et al. World Health Organization 2020 guidelines on physical activity and sedentary behaviour. Br J Sports Med 2020;54(24):1451-1462. doi:10.1136/bjsports-2020-102955'),
  'acsm2011': (short: 'ACSM 2011', full: 'Garber CE et al. American College of Sports Medicine position stand: quantity and quality of exercise for developing and maintaining cardiorespiratory, musculoskeletal, and neuromotor fitness in apparently healthy adults. Med Sci Sports Exerc 2011;43(7):1334-1359. doi:10.1249/MSS.0b013e318213fefb'),
  'schumann2022': (short: 'Schumann 2022', full: 'Schumann M et al. Compatibility of concurrent aerobic and strength training for skeletal muscle size and function: an updated systematic review and meta-analysis. Sports Med 2022;52(3):601-612. doi:10.1007/s40279-021-01587-7'),
  'lundberg2022': (short: 'Lundberg 2022', full: 'Lundberg TR et al. The effects of concurrent aerobic and strength training on muscle fiber hypertrophy: a systematic review and meta-analysis. Sports Med 2022;52(10):2391-2403. doi:10.1007/s40279-022-01688-x'),
  'wilson2012': (short: 'Wilson 2012', full: 'Wilson JM et al. Concurrent training: a meta-analysis examining interference of aerobic and resistance exercises. J Strength Cond Res 2012;26(8):2293-2307. doi:10.1519/JSC.0b013e31823a3e2d'),
  'eddens2018': (short: 'Eddens 2018', full: 'Eddens L, van Someren K, Howatson G. The role of intra-session exercise sequence in the interference effect: a systematic review with meta-analysis. Sports Med 2018;48(1):177-188. doi:10.1007/s40279-017-0784-1'),
  'murlasits2018': (short: 'Murlasits 2018', full: 'Murlasits Z, Kneffel Z, Thalib L. The physiological effects of concurrent strength and endurance training sequence: a systematic review and meta-analysis. J Sports Sci 2018;36(11):1212-1219. doi:10.1080/02640414.2017.1364405'),
  'robineau2016': (short: 'Robineau 2016', full: 'Robineau J et al. Specific training effects of concurrent aerobic and strength exercises depend on recovery duration. J Strength Cond Res 2016;30(3):672-683. doi:10.1519/JSC.0000000000000798'),
  'blagrove2018': (short: 'Blagrove 2018', full: 'Blagrove RC, Howatson G, Hayes PR. Effects of strength training on the physiological determinants of middle- and long-distance running performance: a systematic review. Sports Med 2018;48(5):1117-1149. doi:10.1007/s40279-017-0835-7'),
  'berryman2018': (short: 'Berryman 2018', full: 'Berryman N et al. Strength training for middle- and long-distance performance: a meta-analysis. Int J Sports Physiol Perform 2018;13(1):57-63. doi:10.1123/ijspp.2017-0032'),
  'rosenblat2025': (short: 'Rosenblat 2025', full: 'Rosenblat MA et al. Which training intensity distribution intervention will produce the greatest improvements in maximal oxygen uptake and time-trial performance in endurance athletes? Sports Med 2025;55(3):655-673. doi:10.1007/s40279-024-02149-3'),
  'buist2008': (short: 'Buist 2008', full: 'Buist I et al. No effect of a graded training program on the number of running-related injuries in novice runners: a randomized controlled trial. Am J Sports Med 2008;36(1):33-39. doi:10.1177/0363546507307505'),
  'nielsen2014': (short: 'Nielsen 2014', full: 'Nielsen RO et al. Excessive progression in weekly running distance and risk of running-related injuries: an association which varies according to type of injury. J Orthop Sports Phys Ther 2014;44(10):739-747. doi:10.2519/jospt.2014.5164'),
  'gonzalez2025': (short: 'González-Rojas 2025', full: 'González-Rojas S et al. Air pollution and endurance exercise: a systematic review of the potential effects on cardiopulmonary health. Life (Basel) 2025;15(4):595. doi:10.3390/life15040595'),
  'watson2015': (short: 'Watson 2015', full: 'Watson NF et al. Recommended amount of sleep for a healthy adult: a joint consensus statement of the American Academy of Sleep Medicine and Sleep Research Society. J Clin Sleep Med 2015;11(6):591-592. doi:10.5664/jcsm.4758'),
  'jager2017': (short: 'ISSN, Jäger 2017', full: 'Jäger R et al. International Society of Sports Nutrition position stand: protein and exercise. J Int Soc Sports Nutr 2017;14:20. doi:10.1186/s12970-017-0177-8'),
  'racinais2015': (short: 'Racinais 2015', full: 'Racinais S et al. Consensus recommendations on training and competing in the heat. Br J Sports Med 2015;49(18):1164-1173. doi:10.1136/bjsports-2015-094915'),
  'sawka2007': (short: 'ACSM, Sawka 2007', full: 'Sawka MN et al. American College of Sports Medicine position stand. Exercise and fluid replacement. Med Sci Sports Exerc 2007;39(2):377-390. doi:10.1249/MSS.0b013e31802ca597'),
  'roberts2021': (short: 'ACSM, Roberts 2021', full: 'Roberts WO et al. ACSM expert consensus statement on exertional heat illness: recognition, management, and return to activity. Curr Sports Med Rep 2021;20(9):470-484. doi:10.1249/JSR.0000000000000878'),
  'tainio2016': (short: 'Tainio 2016', full: 'Tainio M et al. Can air pollution negate the health benefits of cycling and walking? Prev Med 2016;87:233-236. doi:10.1016/j.ypmed.2016.02.002'),
  'burke2011': (short: 'Burke 2011', full: 'Burke LM, Hawley JA, Wong SH, Jeukendrup AE. Carbohydrates for training and competition. J Sports Sci 2011;29(Suppl 1):S17-S27. doi:10.1080/02640414.2011.585473'),
  'huiberts2024': (short: 'Huiberts 2024', full: 'Huiberts RO et al. Concurrent Strength and Endurance Training: A Systematic Review and Meta-Analysis on the Impact of Sex and Training Status. Sports Med 2024;54(2):485-503. doi:10.1007/s40279-023-01943-9'),
  'petre2021': (short: 'Petré 2021', full: 'Petré H et al. Development of maximal dynamic strength during concurrent resistance and endurance training in untrained, moderately trained, and trained individuals: a systematic review and meta-analysis. Sports Med 2021;51(5):991-1010. doi:10.1007/s40279-021-01426-9'),
  'gao2023': (short: 'Gao 2023', full: 'Gao J et al. Effects of concurrent training sequence on VO2max and lower limb strength performance: a systematic review and meta-analysis. Front Physiol 2023;14:1072679. doi:10.3389/fphys.2023.1072679'),
  'llanoslagos2024': (short: 'Llanos-Lagos 2024', full: 'Llanos-Lagos C et al. The Effect of Strength Training Methods on Middle-Distance and Long-Distance Runners\' Athletic Performance: A Systematic Review with Meta-analysis. Sports Med 2024;54(7):1801-1833. doi:10.1007/s40279-024-02018-z'),
  'eihara2022': (short: 'Eihara 2022', full: 'Eihara Y et al. Heavy Resistance Training Versus Plyometric Training for Improving Running Economy and Running Time Trial Performance: A Systematic Review and Meta-analysis. Sports Med Open 2022;8:138. doi:10.1186/s40798-022-00511-1'),
  'carvalho2022': (short: 'de Carvalho e Silva 2022', full: 'de Carvalho e Silva GI et al. Acute Neuromuscular, Physiological and Performance Responses After Strength Training in Runners: A Systematic Review and Meta-Analysis. Sports Med Open 2022;8:105. doi:10.1186/s40798-022-00497-w'),
  'frandsen2025': (short: 'Schuster Brandt Frandsen 2025', full: 'Schuster Brandt Frandsen J et al. How much running is too much? Identifying high-risk running sessions in a 5200-person cohort study. Br J Sports Med 2025;59(17):1203-1210. doi:10.1136/bjsports-2024-109380'),
  'silva2024': (short: 'Silva Oliveira 2024', full: 'Silva Oliveira P, Boppre G, Fonseca H. Comparison of polarized versus other types of endurance training intensity distribution on athletes\' endurance performance: a systematic review with meta-analysis. Sports Med 2024;54(8):2071-2095. doi:10.1007/s40279-024-02034-z'),
  'riebe2015': (short: 'ACSM, Riebe 2015', full: 'Riebe D et al. Updating ACSM\'s recommendations for exercise preparticipation health screening. Med Sci Sports Exerc 2015;47(11):2473-2479. doi:10.1249/MSS.0000000000000664'),
};

/// What the research found, in the order the screen shows it.
const hybridResearch = <HybridRule>[
  (
    title: 'Both kinds, every week',
    body: 'WHO: 150 to 300 minutes of moderate activity a week, or 75 to 150 of vigorous, plus regular muscle-strengthening. ACSM: strength training on 2 to 3 days a week.',
    evidence: Evidence.cited,
    refs: ['who2020', 'acsm2011'],
  ),
  (
    title: 'Adding cardio mostly keeps your strength',
    body: 'Across 43 studies, adding cardio took little or nothing from maximal strength or muscle size. Jumping and other fast strength grew a little less. A later review found slightly less growth of the muscle fibres, and analyses disagree on whether running costs more than cycling.',
    evidence: Evidence.contested,
    refs: ['schumann2022', 'lundberg2022', 'wilson2012'],
  ),
  (
    title: 'If anything slows, it is the legs',
    body: 'Across 59 studies, leg strength grew a little less in men who added cardio, but not in women, and upper-body strength was the same in both. That is why your plan has one faster run a week at most, and keeps the other runs easy.',
    evidence: Evidence.cited,
    refs: ['huiberts2024'],
  ),
  (
    title: 'Lift first, then run',
    body: 'When both fall on one day, lifting first gave slightly bigger leg strength gains in three reviews. Fitness, muscle size and body fat came out the same either way, so the other order is not a mistake.',
    evidence: Evidence.cited,
    refs: ['eddens2018', 'murlasits2018', 'gao2023'],
  ),
  (
    title: 'Give the sessions room',
    body: 'In trained people, leg strength grew less with lifting and cardio straight after each other, and hardly less with 2 hours or more between them. New lifters lost nothing. So a gap of 3 hours is worth it once you lift heavy. If one session is all the time you have, do both in it. The best gap is not settled.',
    evidence: Evidence.limited,
    refs: ['petre2021', 'schumann2022', 'robineau2016'],
  ),
  (
    title: 'Lifting helps your running',
    body: 'People who already ran used less energy at the same speed and got a little faster over a distance when they added strength training, mostly 2 or 3 sessions a week for 6 weeks or more. Their fitness itself did not change, and first-time runners were not tested. Heavy lifting did more than jumps, so your main lifts get heavier as your level goes up.',
    evidence: Evidence.cited,
    refs: ['blagrove2018', 'berryman2018', 'llanoslagos2024', 'eihara2022'],
  ),
  (
    title: 'Sleep and food do the building',
    body: 'Adults aged 18 to 60 should regularly sleep 7 or more hours a night. For building and keeping muscle, about 1.6 g of protein per kg of body weight a day is enough for most people who exercise (up to 2.2 g for experienced lifters cutting, or on a hard cut), and endurance athletes are advised to eat enough carbohydrate too. Your protein target is in Diet.',
    evidence: Evidence.cited,
    refs: ['watson2015', 'jager2017'],
  ),
  (
    title: 'Heat: let your body adapt',
    body: 'Repeated sessions in the heat over 1 to 2 weeks are the most important way to cope with it. Start well hydrated and try not to lose more than about 2% of your body weight as sweat. Sweat rates differ a lot, so weigh yourself before and after a run to find yours.',
    evidence: Evidence.cited,
    refs: ['racinais2015', 'sawka2007'],
  ),
  (
    title: 'Fuel the long sessions',
    body: 'In a session longer than about an hour, 30 to 60 g of carbohydrate an hour is an appropriate target. In a hard effort of about an hour, small amounts, even a mouth rinse, can help.',
    evidence: Evidence.cited,
    refs: ['burke2011'],
  ),
];

/// Levlofit's practical advice. Where research bears on it, the line says how far it goes.
const hybridTips = <HybridRule>[
  (
    title: 'Keep most running easy',
    body: 'Run at a pace where you can still talk. The best runners do most of their running that way, but that is a habit, not proof: for recreational runners, two reviews found no clear winner among the ways to split easy and hard running.',
    evidence: Evidence.tip,
    refs: ['rosenblat2025', 'silva2024'],
  ),
  (
    title: 'Raise run time in small steps',
    body: 'Add a little each week. In a trial with 532 new runners, building up slowly by the 10% rule did not prevent injuries: about 1 in 5 got hurt either way. A rise of over 30% in two weeks may bring more knee and shin trouble, but that is not proven. So act early on knee or shin pain, however small your steps are.',
    evidence: Evidence.tip,
    refs: ['buist2008', 'nielsen2014'],
  ),
  (
    title: 'Let the long run grow slowly',
    body: 'In 5,205 mostly experienced runners, overuse injuries were more common when one run was over 10% longer than the longest of the past 30 days. Once you can run 30 minutes, your long run grows by no more than that. It lowers a risk; it does not remove it.',
    evidence: Evidence.tip,
    refs: ['frandsen2025'],
  ),
  (
    title: 'Fast running on fresh legs',
    body: 'After lifting, runners are sorer and tire sooner in hard efforts, also a day later. Easy runs feel harder but cost the body no more. If your run with fast parts lands the day after lifting, run it easy, or trade days with your next run.',
    evidence: Evidence.tip,
    refs: ['carvalho2022', 'blagrove2018'],
  ),
  (
    title: 'Keep hard days apart',
    body: 'Put a hard leg day and your longest run on different days, and lift and run on separate days when your week allows.',
    evidence: Evidence.tip,
    refs: [],
  ),
  (
    title: 'Poor air today? Run indoors',
    body: 'Endurance exercise in polluted air can affect the heart and lungs. Over years, moving usually does more good than the air does harm: in a calculation for cycling, that turned only in very dirty air (about 100 \u00b5g/m3 of fine particles all year), after about an hour and a quarter a day. Runners breathe harder, and no study sets a safe level for one day. So when your air quality app rates the air as poor or worse, swap the run for an indoor session.',
    evidence: Evidence.tip,
    refs: ['gonzalez2025', 'tainio2016'],
  ),
  (
    title: 'Run in the cooler hours, or indoors',
    body: 'On a very hot day, run early or late, or inside. Your body needs 1 to 2 weeks to get used to heat, so go shorter and easier at the start of the hot season. Do not run in the heat with a fever or a bad stomach, or just after one.',
    evidence: Evidence.tip,
    refs: ['racinais2015'],
  ),
  (
    title: 'Eat for the running you do',
    body: 'Your calorie target counts training days, not running minutes, so a heavy running week can need more food than the plan shows. If you feel flat, or your weight falls faster than planned, eat a little more.',
    evidence: Evidence.tip,
    refs: [],
  ),
];

/// The way from a first week to strong on both. Coaching rules: no study tests weekly layouts by level, and the page says so. The
/// weeks are the plan engine's (hybridSplit), the runs the running plan's (run_plan.dart).
typedef HybridStage = ({String title, String week, String lift, String run, String next});
const hybridStages = <HybridStage>[
  (
    title: 'Start: learn both',
    week: '2 strength sessions and 2 easy runs on 4 days, with a third strength session on 5 days from Level 1.',
    lift: 'The basic lifts, 2 sets of 8 to 12, stopping well before your limit.',
    run: 'Run a minute, walk two. Small steps up to 30 minutes without stopping.',
    next: 'Strength Level 2, and 30 minutes of running without stopping.',
  ),
  (
    title: 'Build: more of both',
    week: 'Up to 3 strength sessions and 2 or 3 runs, as your days allow.',
    lift: '3 sets of 8 to 12, and more weight each time every set is full.',
    run: 'One run has short fast parts, the other grows a little longer.',
    next: 'Strength Level 3, and a longest run of 45 minutes.',
  ),
  (
    title: 'Perform: strong and fast',
    week: 'Up to 3 strength sessions and 3 runs, when both are at Level 3. Up to 4 and 2 if muscle size is your main goal.',
    lift: 'Heavy main lifts, 3 to 6 reps, and lighter work around them.',
    run: 'One hard run, one easy, one long, up to 90 minutes if your days allow.',
    next: 'For a race or a lifting meet, work with a coach who sees you train.',
  ),
];

/// Which of [hybridStages] someone is in: the slower of the two sides sets it. [runStep] is the place in the running plan.
int hybridStageOf(int strengthLevel, int? runStep) {
  final run = runStep ?? 0;
  if (strengthLevel < 2 || run < nonstop) return 0;
  return strengthLevel < 3 || longestRuns[run - nonstop] < 45 ? 1 : 2;
}

/// Safety, shown last on the screen.
const hybridSafety = <HybridRule>[
  (
    title: 'Know the warning signs',
    body: 'Warning signs often come before exercise-related heart events. If you get chest pain, dizziness or unusual breathlessness, stop, and see a doctor before you train again. A health flag on your plan keeps training light until a doctor clears you.',
    evidence: Evidence.cited,
    refs: ['riebe2015'],
  ),
  (
    title: 'Heat stroke is an emergency',
    body: 'If someone may have heat stroke, stop the activity, get emergency help and cool the whole body fast. Most heat illness can be prevented by recognising the risk factors, so go easy in the heat.',
    evidence: Evidence.cited,
    refs: ['roberts2021'],
  ),
];

/// Handbook chapters that go deeper (slug, title). All are live in the book.
const hybridReading = <(String, String)>[
  ('combining-training', 'Hybrid training: strength and cardio together'),
  ('running-guide', 'Running'),
  ('building-a-week', 'Putting it all together'),
  ('recovery', 'Recovery'),
  ('sleep-guide', 'Sleep'),
  ('hyrox-guide', 'HYROX'),
];

/// Every rule, in screen order.
const hybridAllRules = <HybridRule>[...hybridResearch, ...hybridTips, ...hybridSafety];

/// Full citations of the references the rules actually use, in first-use order.
List<String> hybridSourceList() {
  final seen = <String>[];
  for (final r in hybridAllRules) {
    for (final k in r.refs) {
      if (!seen.contains(k)) seen.add(k);
    }
  }
  return [for (final k in seen) hybridCitations[k]!.full];
}

/// "Eddens 2018, Murlasits 2018" for a rule's source line; empty when the rule cites nothing.
String hybridRefLine(HybridRule r, [Map<String, Citation> from = hybridCitations]) => r.refs.map((k) => from[k]!.short).join(', ');

/// The line every Hybrid training screen ends with. Honest about who has and has not checked it.
const hybridNotReviewed = 'Built from the sources below. Coaches, a doctor and a dietitian have not reviewed it yet, and it is not medical advice.';
