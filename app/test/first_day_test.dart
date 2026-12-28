// The first day, from the walk of 2026-12-25 as four new people: the plan page says which days, what to expect and the
// first step; the sheet offers only moves the person has the kit for; the food page speaks up for a condition.
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:levlo/dashboard.dart';
import 'package:levlo/onboarding.dart';
import 'package:levlo/session.dart';
import 'package:levlo/theme.dart';

Map<String, dynamic> _plan({Map<String, dynamic>? change}) => {
      'goals': [
        {'goal': 'general', 'name': 'General fitness', 'kind': 'strength', 'status': 'active', 'startLevel': 1, 'sessionsPerWeek': 3, 'levelAssessed': true},
      ],
      'trainingDaysPerWeek': 3,
      'extraStrengthSessions': 0,
      'timeline': {
        'weightChange': change,
        'expectations': [
          {'id': 'habit', 'text': 'Training often takes two to five months to feel automatic, and people differ a lot.'},
        ],
      },
      'roadmap': {
        'steps': [
          {'title': 'Level 1', 'focus': 'Learn the basic moves.', 'moveOnWhen': 'you can do 3 sets of 10.'},
        ],
      },
    };

void main() {
  setUpAll(() => GoogleFonts.config.allowRuntimeFetching = false);

  Future<void> show(WidgetTester tester, Map<String, dynamic> plan, {double scale = 1}) async {
    tester.view.physicalSize = const Size(320, 700) * 3;
    tester.view.devicePixelRatio = 3;
    addTearDown(tester.view.reset);
    await tester.pumpWidget(MaterialApp(
      theme: lightTheme,
      builder: (context, child) => MediaQuery(data: MediaQuery.of(context).copyWith(textScaler: TextScaler.linear(scale)), child: child!),
      home: Scaffold(body: SingleChildScrollView(padding: const EdgeInsets.all(20), child: Column(children: [PlanWeek(plan: plan, minutes: 30, equipment: 'none'), PlanAhead(plan: plan)]))),
    ));
  }

  testWidgets('the plan page gives the training days, the weekly weight range and the first step', (tester) async {
    await show(tester, _plan(change: {'direction': 'loss', 'kgPerWeek': [0.33, 0.66], 'why': 'Judge it on your seven-day weight average.'}));
    for (final d in ['Monday', 'Wednesday', 'Friday']) {
      expect(find.text(d), findsOneWidget);
    }
    expect(find.text('Tuesday'), findsNothing);
    expect(find.text('General fitness, 30 min'), findsNWidgets(3));
    expect(find.textContaining('about 0.3 to 0.7 kg down a week'), findsOneWidget);
    expect(find.textContaining('two to five months'), findsOneWidget);
    expect(find.text('You move on when: you can do 3 sets of 10.'), findsOneWidget);
  });

  testWidgets('without a weight aim (a doctor first, maintenance) no weight is promised; nothing overflows at 200% text', (tester) async {
    await show(tester, _plan(), scale: 2);
    expect(find.textContaining('kg'), findsNothing);
    expect(find.text('What to expect'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });

  testWidgets('before a doctor has cleared them, the first step is the doctor, not adding more', (tester) async {
    await show(tester, {..._plan(), 'medicalHold': true});
    expect(find.textContaining('Ask your doctor which training is safe'), findsOneWidget);
    expect(find.textContaining('You move on when'), findsNothing);
  });

  test('other ways to do a move need only the kit the person has', () {
    for (final id in ['fUBheHs', 'BJ0Hz5L', 'yn8yg1r', 'EIeI8Vf', 'RVwzP10', 'lBDjFxJ']) {
      expect(canDoMove(id, Tier.none, const {}), isFalse, reason: '$id without equipment');
      expect(canDoMove(id, Tier.gym, null), isTrue, reason: '$id in a gym');
    }
    for (final id in ['I4hDWkc', 'bZGHsAZ', 'wd4ds3s', 'QChZi3x', 'IZVHb27']) {
      expect(canDoMove(id, Tier.none, const {}), isTrue, reason: id);
    }
    expect(canDoMove('BJ0Hz5L', Tier.home, null), isTrue, reason: 'dumbbell row at home');
    for (final id in ['qPEzJjA', 'kont8Ut']) {
      expect([canDoMove(id, Tier.home, null), canDoMove(id, Tier.home, {Kit.dumbbells}), canDoMove(id, Tier.none, const {})], [true, true, false], reason: 'the carry and the triceps extension need dumbbells only');
    }
    expect(canDoMove('fUBheHs', Tier.home, null), isFalse, reason: 'cable row at home');
    expect(canDoMove('SpYC0Kp', Tier.home, {Kit.dumbbells}), isFalse, reason: 'bench press without a bench');
  });

  testWidgets('a sore knee is named under the squat before the session starts, and only there', (tester) async {
    await tester.pumpWidget(MaterialApp(
      theme: lightTheme,
      home: const Scaffold(body: SingleChildScrollView(child: SessionPlanList(ids: ['QChZi3x', 'iny3m5y'], level: 0, kind: 'strength', tier: Tier.none, injury: 'left knee hurts on stairs', lighter: true))),
    ));
    await tester.pump(const Duration(seconds: 1));
    expect(find.text('Loads your knee: use a pain-free range, or skip it.'), findsOneWidget);
    expect(find.textContaining('3 minutes'), findsOneWidget);
    expect(find.textContaining('3–3'), findsNothing);
  });

  test('the health check at sign-up reaches the food page', () {
    expect(foodConditionsOf({}, {'health_flags': ['diabetes', 'chronic_medicine']}), ['diabetes']);
    expect(foodConditionsOf({'health_conditions': ['diabetes', 'ibs']}, {'health_flags': ['diabetes']}), ['diabetes', 'ibs']);
    expect(foodConditionsOf({}, {}), isEmpty);
    expect(conditionLine(['diabetes']), startsWith('You told me about diabetes. These meals are a general plan, not made for it:'));
  });

  test('a beginner is not sent to read about a deload or a plateau in the first weeks', () {
    expect(readsFor(trainingDay: true, fresh: true).toSet().intersection({'deload-week', 'plateaus'}), isEmpty);
    expect(readsFor(trainingDay: true), containsAll(['deload-week', 'plateaus']));
    // With kidney disease a doctor sets the protein.
    for (final day in [true, false]) {
      expect(readsFor(trainingDay: day, ownMeals: true).toSet().intersection({'protein', 'supplements-guide'}), isEmpty);
    }
  });
}
