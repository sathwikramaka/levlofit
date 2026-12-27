// "I cooked something else" (owner request 2026-12-27): the sheet that changes a planned meal, what is kept of it, and the
// day's vitamins and minerals.
import 'dart:convert';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:levlo/diet_plan.dart';
import 'package:levlo/food_diary.dart' as diary;
import 'package:levlo/meal_edit.dart';
import 'package:levlo/theme.dart';

import 'diet_dietitian_test.dart' show nonVeg, releaseFoods, veg, vegan;

void main() {
  final foods = plannerFoods(releaseFoods());
  WeekRequest req(Set<String> excluded, {String? sex = 'male'}) => WeekRequest(
      foods: foods, kcal: 2300, protein: 110, excluded: excluded, custom: const [], tier: 2, soyaCapG: 50, proteinPowder: false, region: null, mealCodes: null, topUpScoop: false, sex: sex);

  Future<MealEdit? Function()> open(WidgetTester tester, WeekRequest r, PlanMeal meal, {MealEdit? edited, List<String> tags = const [], double scale = 1, Size size = const Size(390, 844), ThemeData? theme}) async {
    tester.view.physicalSize = size;
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);
    MealEdit? result;
    await tester.pumpWidget(MaterialApp(
      theme: theme ?? lightTheme,
      home: MediaQuery(
        data: MediaQueryData(size: size, textScaler: TextScaler.linear(scale)),
        child: Builder(
          builder: (context) => Scaffold(
            body: TextButton(
              onPressed: () async => result = await showMealEdit(context,
                  request: r,
                  meal: meal,
                  planned: meal,
                  edited: edited,
                  search: (q) async => [
                        (code: 'FDC1', name: 'Chole, cooked', nameHi: null, kcal: 160, protein: 8, fat: 4, carb: 22, fiber: 7, micros: const {'iron_mg': 2.5}),
                        (code: 'pkg:1', name: 'Packet', nameHi: null, kcal: 1, protein: 1, fat: 1, carb: 1, fiber: 1, micros: const <String, double>{}),
                      ],
                  tagsOf: (_) async => tags),
              child: const Text('open'),
            ),
          ),
        ),
      ),
    ));
    await tester.tap(find.text('open'));
    await tester.pumpAndSettle();
    return () => result;
  }

  final week = planWeek(req(veg));
  final lunch = week[0].meals.firstWhere((m) => m.name == 'Lunch');
  final dal = lunch.items.firstWhere((i) => itemRole(i) == 'DAL');

  testWidgets('more of a food, a like-for-like swap and a food taken out are kept', (tester) async {
    final result = await open(tester, req(veg), lunch);
    await tester.tap(find.byTooltip('More ${foodName(dal)}'));
    await tester.pumpAndSettle();
    final veggie = lunch.items.firstWhere((i) => itemRole(i) == 'VEGETABLE');
    await tester.ensureVisible(find.byTooltip('Take out ${foodName(veggie)}'));
    await tester.tap(find.byTooltip('Take out ${foodName(veggie)}'));
    await tester.pumpAndSettle();
    await tester.scrollUntilVisible(find.text('Save this meal'), 200, scrollable: find.byType(Scrollable).last);
    await tester.tap(find.text('Save this meal'));
    await tester.pumpAndSettle();
    final items = result()!.items;
    expect(items.firstWhere((i) => i.code == dal.code).grams, dal.grams + kitchenStep(dal));
    expect(items.any((i) => i.code == veggie.code), isFalse);
  });

  testWidgets('something else from the planner foods comes in household servings', (tester) async {
    final result = await open(tester, req(veg), lunch);
    await tester.scrollUntilVisible(find.text('Add something else'), 200, scrollable: find.byType(Scrollable).last);
    await tester.tap(find.text('Add something else'));
    await tester.pumpAndSettle();
    await tester.enterText(find.byType(TextField), 'paneer');
    await tester.pumpAndSettle();
    final paneer = servingLabel(oneServing(foods['L003']!));
    await tester.ensureVisible(find.widgetWithText(ActionChip, paneer));
    await tester.tap(find.widgetWithText(ActionChip, paneer));
    await tester.pumpAndSettle();
    await tester.scrollUntilVisible(find.text('Save this meal'), 200, scrollable: find.byType(Scrollable).last);
    await tester.tap(find.text('Save this meal'));
    await tester.pumpAndSettle();
    expect(result()!.items.last.code, 'L003');
  });

  testWidgets('a table food that breaks the diet is asked about, and left out unless they say so', (tester) async {
    final result = await open(tester, req(vegan), planWeek(req(vegan))[0].meals[1], tags: ['dairy']);
    await tester.scrollUntilVisible(find.text('Add something else'), 200, scrollable: find.byType(Scrollable).last);
    await tester.tap(find.text('Add something else'));
    await tester.pumpAndSettle();
    await tester.scrollUntilVisible(find.text('Not here? Search every food'), 100, scrollable: find.descendant(of: find.byType(ListView), matching: find.byType(Scrollable)).first);
    await tester.tap(find.text('Not here? Search every food'));
    await tester.pumpAndSettle();
    expect(find.text('Packet'), findsNothing, reason: 'packaged products cannot be logged with a planned meal');
    await tester.tap(find.text('Chole, cooked'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Add'));
    await tester.pumpAndSettle();
    expect(find.textContaining('contains dairy'), findsOneWidget);
    await tester.tap(find.text('Leave it out'));
    await tester.pumpAndSettle();
    expect(find.textContaining('chole'), findsNothing);
    expect(result(), isNull);
  });

  testWidgets('fits a small phone with 2.0x text, dark', (tester) async {
    await open(tester, req(nonVeg), lunch, scale: 2, size: const Size(320, 640), theme: darkTheme);
    expect(tester.takeException(), isNull);
  });

  test('a changed meal is kept by day, and a past day is dropped', () {
    final own = ownItem(code: 'FDC1', name: 'Chole, cooked', grams: 200, kcal: 160, protein: 8, carb: 22, fat: 4, fiber: 7);
    final MealEdit e = (items: [dal, own], micros: {'FDC1': [null, 2.5, null, null, null, null, null, null]});
    final saved = jsonDecode(jsonEncode({'2026-12-26': {'Lunch': mealEditJson(e)}, '2026-12-27': {'Lunch': mealEditJson(e)}})) as Map<String, dynamic>;
    final back = mealEditsFrom(saved, '2026-12-27');
    expect(back.keys, ['2026-12-27']);
    expect(back['2026-12-27']!['Lunch']!.items, e.items);
    expect(back['2026-12-27']!['Lunch']!.micros['FDC1']![1], 2.5);
    expect(own.kcal, 320);
    expect(servingLabel(own), '200 g chole, cooked');
    expect(diaryItems((name: 'Lunch', time: '1 pm', items: [own]), (c) => c), [('FDC1', 200.0)]);
  });

  test('a changed day still lands with shakes in the plan, and the shake stays where it was', () {
    final r = req(veg), scoops = 1;
    final days = [for (final d in planWeek(r)) addShake(d, scoops, kcal: r.kcal + scoopKcal, protein: r.protein + scoopProtein, plant: false, powder: 'pea')];
    final small = (name: 'Lunch', time: '1 pm', items: [for (final i in days[0].meals[1].items) if (itemRole(i) == 'GRAIN') i]);
    final fit = rebalanceDay(r, 0, days[0].meals, {'Lunch': small}, scoops: scoops);
    final items = fit.meals.expand((m) => m.items).toList();
    expect(items.where((i) => i.unit == 'scoop').map((i) => i.code), ['supp:pea']);
    expect(fit.onTarget, isTrue);
  });

  test('what brings a nutrient is a food the person can have', () {
    for (final (excluded, k) in [(vegan, 0), (veg, 2), (vegan, 7)]) {
      for (final i in richIn(req(excluded), k)) {
        expect(foods[i.code]!.tags.any(excluded.contains), isFalse, reason: i.name);
      }
    }
    expect(richIn(req(veg), 0), isNotEmpty);
    expect(cookable(req(vegan)).any((i) => i.code == 'L003' || i.code == 'M004'), isFalse);
  });

  testWidgets('vitamins and minerals: what is short comes with a food; a vegan is told about B12', (tester) async {
    tester.view.physicalSize = const Size(320, 2400);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);
    final r = req(vegan);
    await tester.pumpWidget(MaterialApp(theme: lightTheme, home: Scaffold(body: SingleChildScrollView(child: NutrientCheck(request: r, meals: planWeek(r)[0].meals)))));
    expect(tester.takeException(), isNull);
    expect(find.textContaining('Vitamin B12 is hardly found in plant foods'), findsOneWidget);
    expect(find.text('Calcium'), findsOneWidget);
    expect(nutrientLine(planWeek(r)[0].meals, r), contains('vitamin b12 0%'));
    for (final line in beyondTheCount(vegan)) {
      expect(find.text(line), findsOneWidget);
    }
    expect(beyondTheCount(vegan).last, startsWith('Omega-3 without fish'));
    expect(beyondTheCount(nonVeg).any((l) => l.startsWith('Omega-3')), isFalse, reason: 'fish brings it');
  });

  test('the diary counts vitamin A and B12 too', () => expect(diary.diaryMicros.map((m) => m.$1), containsAll(microKeys)));
}
