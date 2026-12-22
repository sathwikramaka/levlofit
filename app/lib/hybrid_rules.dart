// Hybrid training section (owner request 2026-12-02): every statement it shows, with its evidence label and sources.
// Research and the checks behind each line: docs/content/HYBRID_TRAINING_RESEARCH.md (read in Europe PMC on 2026-12-02;
// Schumann 2022 in full, the rest as abstracts). Plain data, so a test can prove that nothing on the screen is shown
// without a source or a "Levlofit tip" label (owner decision 10, docs/product/OWNER_DECISIONS.md).
// Not reviewed by coaches, a physician or a dietitian yet: the screen says so. Never write "approved" here until
// docs/content/HYBRID_TRAINING_REVIEW_PACKAGE.md has a signed record.

/// How well a line is backed: [cited] by the named sources, [contested] where they disagree, [limited] when it rests on
/// one trial or a small body of work, [tip] when it is Levlofit's own practical advice.
enum Evidence {
  cited('CITED'),
  contested('EXPERTS DIFFER'),
  limited('LIMITED EVIDENCE'),
  tip('LEVLOFIT TIP');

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
    body: 'Across 43 studies, adding cardio did not reduce maximal strength or muscle size, though power gains can fall. A later review found a small loss in muscle fibre size, and analyses disagree on whether running costs more than cycling.',
    evidence: Evidence.contested,
    refs: ['schumann2022', 'lundberg2022', 'wilson2012'],
  ),
  (
    title: 'Lift first, then run',
    body: 'When both fall on one day, lifting first gave slightly bigger lower-body strength gains in two reviews, one pooling 10 trials. Order made no difference to aerobic gains. The effect is small.',
    evidence: Evidence.cited,
    refs: ['eddens2018', 'murlasits2018'],
  ),
  (
    title: 'Give the sessions room',
    body: 'One trial of rugby players found smaller strength gains with no gap between lifting and cardio than with 6 or 24 hours. A larger review found the power cost more clearly when both were in one session. The best gap is not settled.',
    evidence: Evidence.limited,
    refs: ['robineau2016', 'schumann2022'],
  ),
  (
    title: 'Lifting helps your running',
    body: 'In trained runners, adding strength training improved running economy and distance performance; reviewers suggest 2 to 3 strength sessions a week. These studies did not test first-time runners.',
    evidence: Evidence.cited,
    refs: ['blagrove2018', 'berryman2018'],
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
    body: 'Run at a pace where you can still talk. How best to split easy and hard running is still debated for recreational runners: a 2025 analysis found no clear winner between the two common splits.',
    evidence: Evidence.tip,
    refs: ['rosenblat2025'],
  ),
  (
    title: 'Raise run time in small steps',
    body: 'Add a little each week. The old 10% rule did not prevent injuries in a trial of novice runners, and a rise of over 30% in two weeks showed a possible link to some overuse injuries in new runners, not a proven one.',
    evidence: Evidence.tip,
    refs: ['buist2008', 'nielsen2014'],
  ),
  (
    title: 'Keep hard days apart',
    body: 'Put a hard leg day and your longest run on different days, and lift and run on separate days when your week allows.',
    evidence: Evidence.tip,
    refs: [],
  ),
  (
    title: 'Poor air today? Run indoors',
    body: 'Endurance exercise in polluted air affects heart and lung health. Modelling suggests the benefits of activity usually outweigh the risks: only at very high long-term pollution (about 100 \u00b5g/m3 of fine particles) did harm exceed benefit, after around 1.5 hours of cycling a day. No study sets a safe level for one day, so when your air quality app rates the air as poor or worse, swap the run for an indoor session.',
    evidence: Evidence.tip,
    refs: ['gonzalez2025', 'tainio2016'],
  ),
  (
    title: 'Run in the cooler hours, or indoors',
    body: 'On a very hot day, run early or late, or inside. The first hot days of the year are the ones to be most careful on.',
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

/// Safety, shown last on the screen.
const hybridSafety = <HybridRule>[
  (
    title: 'Know the warning signs',
    body: 'Warning signs often come before exercise-related heart events. If you get chest pain or dizziness, stop and see a doctor. A health flag on your plan keeps training light until a doctor clears you.',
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
String hybridRefLine(HybridRule r) => r.refs.map((k) => hybridCitations[k]!.short).join(', ');

/// The line every Hybrid training screen ends with. Honest about who has and has not checked it.
const hybridNotReviewed = 'Built from the sources below. Coaches, a doctor and a dietitian have not reviewed it yet, and it is not medical advice.';
