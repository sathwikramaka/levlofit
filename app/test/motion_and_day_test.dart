import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:levlo/motion_widgets.dart';
import 'package:levlo/theme.dart';
import 'package:levlo/your_day.dart';

// Redesign 2026-11-29 (Phase 1): the drawn moments and the "Your day" row on Today.
void main() {
  setUpAll(() => GoogleFonts.config.allowRuntimeFetching = false);

  Widget app(Widget child, {bool still = false}) =>
      MediaQuery(data: MediaQueryData(disableAnimations: still), child: MaterialApp(theme: lightTheme, home: Scaffold(body: Center(child: child))));

  testWidgets('drawn check: says done or not, animates in, still under reduced motion', (tester) async {
    await tester.pumpWidget(app(const DrawnCheck(done: false)));
    expect(find.bySemanticsLabel('Not done yet'), findsOneWidget);
    await tester.pumpWidget(app(const DrawnCheck(done: true)));
    expect(tester.hasRunningAnimations, isTrue);
    await tester.pumpAndSettle();
    expect(find.bySemanticsLabel('Done'), findsOneWidget);
    await tester.pumpWidget(app(const DrawnCheck(key: ValueKey('s'), done: true), still: true));
    expect(tester.hasRunningAnimations, isFalse);
  });

  testWidgets('water level sloshes after a change, then stands still at the new share', (tester) async {
    await tester.pumpWidget(app(const SizedBox(width: 200, child: WaterLevel(fill: 0.2))));
    await tester.pumpAndSettle();
    await tester.pumpWidget(app(const SizedBox(width: 200, child: WaterLevel(fill: 0.5))));
    expect(tester.hasRunningAnimations, isTrue);
    await tester.pumpAndSettle();
    expect(find.bySemanticsLabel('50% of the water target'), findsOneWidget);
  });

  testWidgets('rest ring shows the clock', (tester) async {
    await tester.pumpWidget(app(const RestRing(left: 45, total: 90, label: '0:45')));
    await tester.pumpAndSettle();
    expect(find.text('0:45'), findsOneWidget);
  });

  testWidgets('your day: four rings with their numbers; steps hidden where Health Connect is not there', (tester) async {
    tester.view.physicalSize = const Size(360, 780) * 3;
    tester.view.devicePixelRatio = 3;
    addTearDown(tester.view.reset);
    var opened = '';
    Widget card(DayNumbers n) => YourDayCard(
          waterMl: 1200,
          waterTarget: 2400,
          kcalTarget: 2000,
          stepsTarget: 8000,
          onWater: () => opened = 'water',
          onFood: () => opened = 'food',
          load: (_) async => n,
        );
    await tester.pumpWidget(app(card((kcal: 1450, checkIn: {'energy': 4}, steps: 9200, stepsAvailable: true))));
    await tester.pumpAndSettle();
    expect(find.bySemanticsLabel('Water, 1.2 L'), findsOneWidget);
    expect(find.bySemanticsLabel('Food, 1.4k kcal'), findsOneWidget);
    expect(find.bySemanticsLabel('Steps, 9.2k, done'), findsOneWidget);
    expect(find.bySemanticsLabel('Check-in, Done'), findsOneWidget);
    await tester.tap(find.bySemanticsLabel('Food, 1.4k kcal'));
    expect(opened, 'food');
    expect(tester.takeException(), isNull);

    // Yesterday was very sore: today's advice is under the rings.
    expect(find.textContaining('Go lighter today'), findsNothing);
    await tester.pumpWidget(app(YourDayCard(
      key: const ValueKey('sore'), waterMl: 0, waterTarget: 2400, kcalTarget: 2000, stepsTarget: 8000, onWater: () {}, onFood: () {}, training: true,
      load: (_) async => (kcal: 0.0, checkIn: null, steps: null, stepsAvailable: false),
      now: () => DateTime(2026, 12, 23, 8),
      loadYesterday: (day) async => day == '2026-12-22' ? {'soreness': 3} : null,
    )));
    await tester.pumpAndSettle();
    expect(find.textContaining('Yesterday you were very sore. Go lighter today'), findsOneWidget);
    expect(tester.takeException(), isNull);

    await tester.pumpWidget(app(KeyedSubtree(key: const ValueKey('second day'), child: card((kcal: 0, checkIn: null, steps: null, stepsAvailable: false)))));
    await tester.pumpAndSettle();
    expect(find.textContaining('Steps'), findsNothing);
    expect(find.bySemanticsLabel('Check-in, Add'), findsOneWidget);
  });
}
