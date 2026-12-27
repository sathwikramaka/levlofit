import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:levlo/dashboard.dart' show foodHead;
import 'package:levlo/diet_plan.dart';
import 'package:levlo/diet_view.dart';
import 'package:levlo/theme.dart';

// The simpler Diet tab (2026-11-03): plate shares, Ate it diary rows, and the plate card at phone width.
void main() {
  setUpAll(() => GoogleFonts.config.allowRuntimeFetching = false);

  PlanItem item(String code, String name, double g, String unit, double kcal, [double protein = 0]) =>
      (code: code, name: name, grams: g, unit: unit, kcal: kcal, protein: protein, carb: 0, fat: 0, fiber: 0);
  final PlanMeal breakfast = (name: 'Breakfast', time: '8 am', items: [
    item('oats', 'Rolled oats', 40, 'dry', 152, 5.3),
    item('L002', 'Cow milk', 200, 'ml', 122, 6.3),
    item('E012', 'Banana', 120, 'raw', 107, 1.3),
    item('T012', 'Sunflower oil', 5, 'oil', 44),
  ]);
  final PlanMeal lunch = (name: 'Lunch', time: '1 pm', items: [
    item('dish:besan-chilla', 'Besan chilla', 60, 'dry', 232, 13.4),
    item('B010', 'Moong dal', 30, 'dry', 104, 7.2),
    item('C033', 'Spinach', 150, 'raw', 35, 4.3),
    item('supp:whey', 'Whey', 30, 'scoop', 120, 24),
  ]);

  test('the Food page on top: a range called enough, never a zero, a limit or a word against eating', () {
    head({String? day, double? eaten, double left = 60, bool plain = false}) =>
        foodHead(day: day, meals: 4, kcal: 2000, protein: 88, target: 90, eaten: eaten, left: left, plain: plain);
    expect(head(), (title: 'Four meals planned today', line: 'Enough protein for you is about 81 to 90 g. The meals below bring 88 g.', off: 1.0, band: true));
    expect(head(eaten: 0).title, 'Four meals planned today');
    expect(head(eaten: 28).title, '28 g protein so far');
    expect(head(eaten: 28).line, endsWith('The meals still to come take you to 88 g.'));
    expect(head(eaten: 28, left: 20).line, 'Enough protein for you is about 81 to 90 g.', reason: 'no promise the plan cannot keep');
    expect(head(eaten: 28).off, inExclusiveRange(0, 1));
    expect(head(eaten: 130), (title: 'Enough protein today', line: '130 g so far. Enough protein for you is about 81 to 90 g. Eat the rest of your meals as planned.', off: 0.0, band: true));
    expect(head(day: 'Friday', eaten: 28).title, 'Four meals for Friday');
    final hold = head(eaten: 130, plain: true); // kidney disease, a pregnancy or a doctor's hold
    expect((hold.title, hold.band), ('Four meals planned today', false));
    expect(hold.line, isNot(contains('nough')));
  });

  test('healthy plate check: by weight, milk, oil and shakes beside the plate', () {
    final p = plateCheck([breakfast, lunch]);
    // breakfast: oats 40 grain, banana 120 fruit; lunch: chilla 60 grain, dal 30 protein, spinach 150 veg.
    expect(p.vegFruit, closeTo(270 / 400, 1e-9));
    expect(p.grains, closeTo(100 / 400, 1e-9));
    expect(p.protein, closeTo(30 / 400, 1e-9));
    expect(plateCheck(const []).vegFruit, 0);
  });

  testWidgets('healthy plate check fits a 320-wide phone and names the fix when vegetables are short', (tester) async {
    tester.view.physicalSize = const Size(320, 1600); // tall: the test font is wide, so text wraps a lot
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);
    final PlanMeal noVeg = (name: 'Lunch', time: '1 pm', items: [item('A015', 'Rice', 150, 'dry', 520, 10), item('B010', 'Moong dal', 60, 'dry', 208, 14)]);
    await tester.pumpWidget(MaterialApp(theme: lightTheme, home: Scaffold(body: SingleChildScrollView(padding: const EdgeInsets.all(16), child: HealthyPlateCheck(meals: [noVeg])))));
    expect(find.textContaining('Vegetables and fruit', findRichText: true), findsOneWidget);
    expect(find.text('0%'), findsOneWidget);
    expect(find.text('71%'), findsOneWidget, reason: 'rice 150 of 210 g');
    expect(find.text('29%'), findsOneWidget, reason: 'dal 60 of 210 g');
    expect(find.textContaining('Add a vegetable side'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });

  test('Ate it rows: planned rows, dishes as ingredients, shakes left out', () {
    final codes = plannerRowCodes([
      {'code': 'FDC173904'}, {'code': 'FDC174288'}, {'code': 'FDC174256'}, {'code': 'L002'},
    ]);
    expect(codes['oats'], 'FDC173904');
    expect(codes['B001'], 'FDC174288');
    expect(codes['L002'], 'L002', reason: 'no USDA row fetched: the planner code is its own row');
    expect(diaryItems(lunch, (c) => codes[c] ?? c), [('FDC174288', 60.0), ('FDC174256', 30.0), ('C033', 150.0)]);
    expect(diaryItems(breakfast, (c) => c).map((r) => r.$1), ['oats', 'L002', 'E012', 'T012'], reason: 'oil is logged too');
  });

  test('cereal servings read as bowls', () {
    expect(servingLabel(item('oats', 'Rolled oats', 40, 'dry', 152)), '1 bowl oats porridge (40 g dry)');
    expect(servingLabel(item('cornflakes', 'Corn flakes', 60, 'raw', 230)), '2 bowls corn flakes (30 g each)');
    expect(mealTitle(breakfast), 'Oats porridge + Milk + Banana');
  });

  testWidgets('plate card at phone width: servings, Swap and Ate it; a tap shows grams', (tester) async {
    tester.view.physicalSize = const Size(375, 1400) * 3; // phone width; tall enough for both cards with their tables
    tester.view.devicePixelRatio = 3;
    addTearDown(tester.view.reset);
    var swapped = 0, ate = 0;
    await tester.pumpWidget(MaterialApp(
      theme: lightTheme,
      home: Scaffold(
        body: ListView(padding: const EdgeInsets.all(24), children: [
          PlateMealCard(
            meal: breakfast,
            tag: 'after training, from the mess',
            notes: const ['Take the closest items at the mess. Short on protein? Add an extra serving of dal, paneer, curd or soya chunks if served.'],
            onSwap: () => swapped++,
            onAte: () async => ate++,
          ),
          const PlateMealCard(meal: (name: 'Dinner', time: '8 pm', items: []), logged: true),
        ]),
      ),
    ));
    expect(tester.takeException(), isNull);
    expect(find.text('1 bowl oats porridge (40 g dry)'), findsOneWidget);
    expect(find.text('In your diary'), findsOneWidget);
    expect(find.text('Ate it'), findsOneWidget, reason: 'only the card with onAte offers it');
    expect(find.textContaining('40 g dry rolled oats'), findsNothing);
    expect(find.text('Carb'), findsNothing, reason: 'closed, a meal lists food and energy only');
    await tester.tap(find.text('Swap'));
    await tester.tap(find.text('Ate it'));
    await tester.pump();
    expect((swapped, ate), (1, 1));
    await tester.tap(find.text('Breakfast'));
    await tester.pump();
    expect(find.textContaining('40 g dry rolled oats'), findsOneWidget);
    expect(find.text('Carb'), findsOneWidget, reason: 'open, the full table with macros');
    expect(tester.takeException(), isNull);
  });
}
