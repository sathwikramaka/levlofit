import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:levlo/level_up.dart';
import 'package:levlo/main.dart';
import 'package:levlo/theme.dart';
import 'package:shared_preferences/shared_preferences.dart';

void main() {
  setUpAll(() async {
    GoogleFonts.config.allowRuntimeFetching = false;
    SharedPreferences.setMockInitialValues({});
    prefs = await SharedPreferences.getInstance();
  });

  test('66-day challenge: day count, complete days, missed days do not reset, ends after 66', () {
    final start = DateTime(2026, 9, 1);
    final s = challengeStatus(start, DateTime(2026, 9, 10), (d) => d.day != 5);
    expect(s.day, 10);
    expect(s.complete, 9);
    expect(s.over, isFalse);
    final done = challengeStatus(start, start.add(const Duration(days: 80)), (d) => true);
    expect(done.over, isTrue);
    expect(done.complete, challengeDays);
  });

  testWidgets('card: start the challenge, then it shows day 1, at phone width', (tester) async {
    tester.view.physicalSize = const Size(390, 1600) * 3;
    tester.view.devicePixelRatio = 3;
    addTearDown(tester.view.reset);
    final today = DateTime(2026, 10, 27);
    await tester.pumpWidget(MaterialApp(
      theme: darkTheme,
      home: Scaffold(
        body: SingleChildScrollView(
          child: LevelUpCard(
            dayComplete: (_) => false,
            today: today,
          ),
        ),
      ),
    ));
    await tester.tap(find.text('Start the 66 days'));
    await tester.pump();
    expect(find.text('Day 1 of 66, 0 complete'), findsOneWidget);
    expect(prefs.getString(challengeStartKey), '2026-10-27');
    expect(tester.takeException(), isNull);
  });
}
