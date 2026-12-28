// The goal screen (owner request 2026-12-25: "you're only having lose fat and strength plus running"): every main goal on
// screen without scrolling, each saying what the weight should do, and nothing left behind when someone changes their mind.
// No server: the list of sports cannot load here, and the goals must work without it.
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:levlo/dashboard.dart' show verdict;
import 'package:levlo/diet_plan.dart' show energyWorking;
import 'package:levlo/onboarding.dart';
import 'package:levlo/theme.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

void main() {
  setUpAll(() async {
    TestWidgetsFlutterBinding.ensureInitialized();
    GoogleFonts.config.allowRuntimeFetching = false;
    SharedPreferences.setMockInitialValues({});
    await Supabase.initialize(url: 'https://levlofit-test.invalid', publishableKey: 'test-publishable-key');
  });

  final cont = find.widgetWithText(FilledButton, 'Continue');
  Future<void> next(WidgetTester tester) async {
    await tester.tap(cont);
    await tester.pump(const Duration(milliseconds: 600));
  }

  Future<void> pick(WidgetTester tester, String title) async {
    final tiles = find.widgetWithText(ChoiceTile, title);
    if (tiles.evaluate().isEmpty) await tester.scrollUntilVisible(tiles, 150, scrollable: find.byType(Scrollable).first); // the page builds lazily
    final tile = tiles.first;
    await tester.ensureVisible(tile);
    await tester.pump();
    await tester.tap(tile);
    await tester.pump(const Duration(milliseconds: 600));
  }

  Future<void> goalScreen(WidgetTester tester, {Size dp = const Size(360, 800), double scale = 1}) async {
    tester.view.physicalSize = dp * 3;
    tester.view.devicePixelRatio = 3;
    addTearDown(tester.view.reset);
    await tester.pumpWidget(MaterialApp(
      theme: lightTheme,
      builder: (context, child) => MediaQuery(data: MediaQuery.of(context).copyWith(textScaler: TextScaler.linear(scale)), child: child!),
      home: Onboarding(onDone: () {}),
    ));
    await tester.pump(const Duration(milliseconds: 600));
    await tester.enterText(find.byType(TextField).first, 'Asha');
    await tester.pump();
    await next(tester);
  }

  test('the main goals: both ways to go up, one down, one both, and what each means for the plan', () {
    expect({for (final m in mainGoals) m.title: (m.goals.first, m.weight)}, {
      'Lose fat': ('general', 'cut'),
      'Gain muscle': ('bodybuilding', 'bulk'),
      'Gain weight': ('bodybuilding', 'gain'),
      'Lose fat, gain muscle': ('bodybuilding', 'recomp'),
      'Get stronger': ('strength', null),
      'Get fit and healthy': ('general', 'general'),
      'Keep my weight': ('general', 'maintain'),
    });
    for (final m in mainGoals) {
      expect(mainGoalOf(m.goals, m.weight), m, reason: 'a saved ${m.title} shows as itself again');
      expect(mainGoalOf(m.goals, m.weight ?? 'cut'), m);
    }
    expect(mainGoalOf(['calisthenics', 'running'], 'cut')?.title, 'Lose fat', reason: 'the body goal shows whatever the training is');
    expect(mainGoalOf(['strength', 'running'], 'cut')?.title, 'Get stronger');
    expect(mainGoalOf(['calisthenics'], null), isNull);
    expect(mainGoalOf(const [], null), isNull);
  });

  testWidgets('every main goal is on the screen without scrolling, on a common phone', (tester) async {
    await goalScreen(tester);
    final floor = tester.getRect(cont).top;
    for (final m in mainGoals) {
      final r = tester.getRect(find.widgetWithText(ChoiceTile, m.title));
      debugPrint('${m.title}: ${r.top.round()} to ${r.bottom.round()}, button at ${floor.round()}');
      expect(r.bottom, lessThanOrEqualTo(floor), reason: '${m.title} is below the fold');
      expect(r.height, greaterThanOrEqualTo(48));
    }
    expect(tester.takeException(), isNull);
  });

  for (final (dp, scale) in [(const Size(320, 640), 1.0), (const Size(320, 640), 2.0), (const Size(360, 800), 2.0)]) {
    testWidgets('small phone or large text (${dp.width.round()} dp, ${scale}x): nothing overflows and every goal can be reached', (tester) async {
      await goalScreen(tester, dp: dp, scale: scale);
      for (final m in mainGoals) {
        await pick(tester, m.title);
        expect(tester.widget<ChoiceTile>(find.widgetWithText(ChoiceTile, m.title).first).selected, isTrue, reason: m.title);
        expect(tester.takeException(), isNull, reason: m.title);
      }
    });
  }

  testWidgets('a body goal answers the weight question, so it is not asked again; "Get stronger" still asks it', (tester) async {
    await goalScreen(tester);
    expect(find.text('About you, 2 of about 12'), findsOneWidget);
    await pick(tester, 'Gain weight');
    expect(find.text('About you, 2 of about 12'), findsOneWidget, reason: 'the count does not jump under their finger');
    expect(find.textContaining('you are thin and want to weigh more'), findsOneWidget);
    expect(find.text('Gain weight'), findsOneWidget, reason: 'the tile');
    await pick(tester, 'Get stronger');
    expect(find.textContaining('Gain weight,'), findsNothing);
  });

  testWidgets('changing from Lose fat to Get stronger leaves no fat loss behind', (tester) async {
    await goalScreen(tester);
    await pick(tester, 'Lose fat');
    await pick(tester, 'Get stronger');
    await next(tester);
    expect(find.text('How do you want to train?'), findsOneWidget);
    expect(find.textContaining('Get stronger: that is what we build on.'), findsOneWidget);
    await tester.tap(find.widgetWithText(FilledButton, 'Skip'));
    await tester.pump(const Duration(milliseconds: 600));
    await pick(tester, 'None yet');
    await next(tester);
    await _body(tester, pick);
    await next(tester);
    expect(find.text('And your weight?'), findsOneWidget);
    expect(tester.widgetList<ChoiceTile>(find.byType(ChoiceTile)).where((t) => t.selected), isEmpty);
    await next(tester);
    expect(find.text('And your weight?'), findsOneWidget, reason: 'it waits for their own answer');
    expect(find.text('Still to answer: what you want for your weight.'), findsOneWidget);
    await pick(tester, 'Gain weight');
    await next(tester);
    expect(find.text('How much time can you give?'), findsOneWidget);
    expect(find.textContaining(', 7 of 12'), findsOneWidget, reason: 'their own answer keeps its question');
  });

  testWidgets('Gain weight from start to the health check: weight lost without trying is asked; feet and inches become cm', (tester) async {
    await goalScreen(tester);
    await pick(tester, 'Gain weight');
    await next(tester);
    await tester.tap(find.widgetWithText(FilledButton, 'Skip'));
    await tester.pump(const Duration(milliseconds: 600));
    expect(find.text('Strength training'), findsOneWidget);
    await pick(tester, 'None yet');
    await next(tester);
    await _body(tester, pick, feet: true);
    await tester.ensureVisible(find.text('Use cm'));
    await tester.tap(find.text('Use cm'));
    await tester.pump();
    expect(find.widgetWithText(TextFormField, '175.3'), findsOneWidget, reason: '5 ft 9 in');
    await next(tester);
    expect(find.text('How much time can you give?'), findsOneWidget, reason: 'the weight question is skipped');
    for (final label in ['4', '45 min', 'Evening', 'Mostly sitting']) {
      await tester.ensureVisible(find.text(label));
      await tester.tap(find.text(label));
      await tester.pump();
    }
    await next(tester);
    expect(find.text('Lost weight without trying in the last 6 months'), findsOneWidget);
    expect(find.text('Pregnant'), findsNothing);
  });

  test('the plan in a coach\'s words, for each direction', () {
    Map<String, dynamic> plan(String goal, int burn, int eat, {bool hold = false}) => {'weightGoal': goal, 'medicalHold': hold, 'nutrition': {'energyKcal': eat, 'energy': {'maintenanceKcal': burn}}};
    expect(planInWords(plan('gain', 2090, 2490)), allOf(contains('about 2090 kcal'), contains('2490, which is 400 more, so you gain'), contains('every planned meal, the snack too')));
    expect(planInWords({...plan('gain', 2090, 2490), 'review': [{'id': 'kidney_protein'}]}), allOf(contains('kidney doctor'), isNot(contains('every planned meal'))));
    expect(planInWords(plan('cut', 2310, 1960)), contains('350 less, so the fat goes'));
    expect(planInWords(plan('recomp', 2310, 2310)), contains('your weight holds'));
    expect(planInWords(plan('maintain', 2090, 2090, hold: true)), allOf(contains('light'), isNot(contains('weigh yourself'))));
    expect(planInWords(const {}), isNull);
  });

  test('Progress and the energy working know a weight gain', () {
    const band = [0.5, 0.9];
    expect(verdict('gain', 0.7, band: band).title, 'On track');
    expect(verdict('gain', 0.3, band: band).title, 'Slower than planned');
    expect(verdict('gain', 1.2, band: band).title, 'Faster than planned');
    expect(verdict('gain', -0.4, band: band).detail, contains('see a doctor'));
    expect(verdict('bulk', 0.7).title, 'Faster than planned');
    final rows = energyWorking({
      'bmrKcal': 1520, 'energyKcal': 2490,
      'energy': {'maintenanceKcal': 2090, 'activity': {'factor': 1.375, 'from': 'training_days', 'trainingDaysPerWeek': 3}, 'goalFactor': 1.19, 'goalAddKcal': 400, 'floor': null},
    })!;
    expect(rows[3], ('Goal adjustment', 'extra food to gain weight', '+ 400 kcal'));
  });
}

Future<void> _body(WidgetTester tester, Future<void> Function(WidgetTester, String) pick, {bool feet = false}) async {
  await tester.enterText(find.byType(TextFormField).at(0), '2001');
  if (feet) {
    await tester.tap(find.text('Use feet and inches'));
    await tester.pump();
    await tester.enterText(find.byKey(const ValueKey('feet')), '5');
    await tester.enterText(find.byKey(const ValueKey('inches')), '9');
    await tester.enterText(find.byType(TextFormField).at(3), '54');
  } else {
    await tester.enterText(find.byType(TextFormField).at(1), '175');
    await tester.enterText(find.byType(TextFormField).at(2), '54');
  }
  await pick(tester, 'Male');
}
