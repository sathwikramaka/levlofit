import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:levlo/weekly_report.dart';

void main() {
  final mon = DateTime(2026, 10, 26); // a Monday
  DateTime day(int i) => mon.add(Duration(days: i));
  WeekReport report({int planned = 3, Set<DateTime>? trained, Set<DateTime>? food, Set<DateTime>? checkins, List<Weigh> weights = const []}) =>
      weeklyReport(monday: mon, plannedPerWeek: planned, trained: trained ?? {}, food: {for (final d in food ?? <DateTime>{}) d: (kcal: 0.0, protein: 0.0, unknown: 0)}, checkinDays: checkins ?? {}, weights: weights);

  test('counts only days inside the week, once each', () {
    final r = report(trained: {day(0), day(0).add(const Duration(hours: 9)), day(2), day(7), day(-1)}, food: {day(1)}, checkins: {day(6)});
    expect(r.done, 2);
    expect(r.foodDays, 1);
    expect(r.checkinDays, 1);
  });

  test('a failed read is reported as unknown, never as zero', () {
    final r = weeklyReport(monday: mon, plannedPerWeek: 3, trained: {}, food: null, checkinDays: null, weights: const []);
    expect(r.foodDays, isNull);
    expect(r.missing, containsAll(['Your food log could not be loaded.', 'Check-ins could not be loaded.']));
  });

  test('nothing logged: neutral observation and a small next step; every gap listed', () {
    final r = report();
    expect(r.observation, 'No training was logged this week.');
    expect(r.nextStep, contains('Twenty minutes'));
    expect(r.missing, hasLength(3));
  });

  test('all planned sessions done; food logging nudged when under 3 days', () {
    expect(report(trained: {day(0), day(2), day(4)}).observation, 'You logged all of your 3 planned sessions.');
    expect(report(trained: {day(0), day(2), day(4)}).nextStep, contains('logging food'));
    expect(report(trained: {day(0), day(2), day(4)}, food: {day(0), day(1), day(2)}).nextStep, contains('Keep the same plan'));
    expect(report(trained: {day(0), day(1), day(2), day(4)}).observation, 'You logged 4 sessions; 3 were planned.');
  });

  test('under half the plan: offers fewer days, never blames', () {
    final r = report(planned: 5, trained: {day(1), day(3)});
    expect(r.observation, 'You logged 2 of 5 planned sessions.');
    expect(r.nextStep, contains('lower training days'));
    expect(report(planned: 3, trained: {day(1), day(3)}).nextStep, contains('fixed days'));
  });

  test('one plan at a time: after the coach\'s review of that week, the report gives none', () {
    WeekReport at(DateTime? coach) => weeklyReport(monday: mon, plannedPerWeek: 5, trained: {day(1)}, food: const {}, checkinDays: const {}, weights: const [], coachAt: coach);
    expect(at(day(6)).nextStep, isNull);
    expect(at(day(9)).nextStep, isNull);
    expect(at(day(-1)).nextStep, contains('lower training days'));
    expect(at(null).nextStep, contains('lower training days'));
  });

  test('weight difference only with 2+ weigh-ins in both weeks; rounded to 0.1 kg', () {
    final prev = [(day: day(-6), kg: 80.0), (day: day(-3), kg: 80.4)];
    expect(report(weights: [...prev, (day: day(1), kg: 79.9)]).weightChangeKg, isNull);
    final r = report(weights: [...prev, (day: day(1), kg: 79.9), (day: day(5), kg: 79.75)]);
    expect(r.weightChangeKg, -0.4);
    expect(r.missing.where((m) => m.startsWith('Weight')), isEmpty);
  });

  testWidgets('card lays out at phone width and leaves weight to its own section', (tester) async {
    tester.view.physicalSize = const Size(360, 900);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);
    final r = report(trained: {day(0)}, weights: [(day: day(-6), kg: 70), (day: day(-2), kg: 70), (day: day(1), kg: 70.5), (day: day(3), kg: 70.5)]);
    await tester.pumpWidget(MaterialApp(home: Scaffold(body: SingleChildScrollView(child: WeeklyReportCard(report: r)))));
    expect(tester.takeException(), isNull);
    expect(find.text('Last week, 26 Oct to 1 Nov'), findsOneWidget);
    expect(find.textContaining('0.5 kg'), findsNothing);
  });

  test('food vs targets: averages only over logged days, only from 3 days, unknown items counted', () {
    WeekReport withFood(Map<int, double> kcalByDay, {int unknown = 0}) => weeklyReport(
        monday: mon, plannedPerWeek: 3, trained: {}, checkinDays: {}, weights: const [], kcalTarget: 2200, proteinTarget: 120,
        food: {for (final e in kcalByDay.entries) day(e.key): (kcal: e.value, protein: e.value / 20, unknown: unknown)});
    final two = withFood({0: 2000, 1: 2400});
    expect(two.intake, isNull);
    expect(two.missing, contains('Food is compared with your targets from 3 logged days; this week had 2.'));
    final r = withFood({0: 2000, 1: 2400, 3: 1600, 9: 5000}, unknown: 1); // day 9 is next week: ignored
    expect(r.intake, (days: 3, kcal: 2000, protein: 100, kcalTarget: 2200, proteinTarget: 120, unknown: 3));
  });

  test('strength: best set this week vs the previous session of the same lift; new lifts not counted', () {
    String iso(DateTime d) => d.toIso8601String().substring(0, 10);
    Map<String, dynamic> set(String id, int dayOffset, int reps, double? kg) => {'exercise_id': id, 'performed_on': iso(day(dayOffset)), 'reps': reps, 'kg': kg};
    final sets = [
      set('squat', -10, 5, 80), set('squat', -3, 5, 82.5), set('squat', 2, 5, 85), // up vs last (82.5)
      set('row', -4, 10, 40), set('row', 1, 8, 40), set('row', 1, 10, 40), // same: best of the day 10 x 40
      set('press', -2, 8, 30), set('press', 3, 6, 30), // down: fewer reps at the same weight
      set('pushup', -5, 12, null), set('pushup', 4, 15, null), // bodyweight: more reps is up
      set('curl', 2, 10, 12), // new this week
      set('deadlift', -6, 5, 100), set('deadlift', 8, 5, 110), // next week only: not this week
    ];
    expect(strengthTrend(sets, mon), (up: 2, same: 1, down: 1));
    expect(strengthTrend([set('curl', 2, 10, 12)], mon), isNull);
  });

  testWidgets('card shows intake against targets, the logging caveat and the lift line', (tester) async {
    final r = weeklyReport(
      monday: mon, plannedPerWeek: 3, trained: {day(0)}, checkinDays: {}, weights: const [], kcalTarget: 2200, proteinTarget: 120,
      food: {for (final i in [0, 1, 2]) day(i): (kcal: 1900.0, protein: 95.0, unknown: 0)},
      sets: [
        {'exercise_id': 'squat', 'performed_on': '2026-10-20', 'reps': 5, 'kg': 80},
        {'exercise_id': 'squat', 'performed_on': '2026-10-27', 'reps': 5, 'kg': 85},
      ],
    );
    await tester.pumpWidget(MaterialApp(home: Scaffold(body: SingleChildScrollView(child: WeeklyReportCard(report: r)))));
    expect(find.text('1900 / 2200 kcal'), findsOneWidget);
    expect(find.text('95 / 120 g'), findsOneWidget);
    expect(find.textContaining('Meals you did not log are not counted'), findsOneWidget);
    expect(find.text('1 up, 0 same, 0 down'), findsOneWidget);
  });
}
