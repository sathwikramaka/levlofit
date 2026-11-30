import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:levlo/game.dart' show RankBadge, RankReveal;
import 'package:levlo/level_up.dart';
import 'package:levlo/theme.dart';

void main() {
  setUpAll(() => GoogleFonts.config.allowRuntimeFetching = false);

  testWidgets('a level-up names the level, the goal and what it trains, and fits a small phone', (tester) async {
    tester.view.physicalSize = const Size(360, 720) * 3;
    tester.view.devicePixelRatio = 3;
    addTearDown(tester.view.reset);
    await tester.pumpWidget(MaterialApp(
      theme: lightTheme,
      home: const LevelUpMoment(goalName: 'Muscle building', level: 2, title: 'Build volume', practice: ['Direct shoulder and arm work', 'Roughly 6 to 15 rep ranges']),
    ));
    await tester.pump(const Duration(seconds: 3));
    expect(find.bySemanticsLabel('Level 2'), findsOneWidget);
    expect(find.text('2'), findsOneWidget, reason: 'the number has rolled up from 1 to 2');
    expect(find.text('Muscle building  ·  Build volume'), findsOneWidget);
    expect(find.text('Direct shoulder and arm work'), findsOneWidget);
    expect(find.text('WHAT YOU TRAIN NOW'), findsOneWidget, reason: 'a level check lists what the level trains');
    expect(find.text('Share'), findsNothing, reason: 'no share button without a share action');
    expect(tester.takeException(), isNull);
  });

  testWidgets('rank-up: the badge draws itself and the moment says so; reduced motion shows it finished', (tester) async {
    for (final still in [false, true]) {
      await tester.pumpWidget(MediaQuery(
        data: MediaQueryData(disableAnimations: still),
        child: MaterialApp(theme: lightTheme, home: LevelUpMoment(goalName: 'Gold rank', level: 20, title: 'New rank', kicker: 'RANK UP', emblem: RankReveal(key: ValueKey(still), rank: 'gold'))),
      ));
      await tester.pump(const Duration(milliseconds: 600)); // the delay before drawing
      await tester.pump(const Duration(seconds: 2));
      expect(find.text('RANK UP'), findsOneWidget);
      expect(find.bySemanticsLabel('Gold rank'), findsOneWidget);
      expect(tester.widget<RankBadge>(find.byType(RankBadge)).progress, 1, reason: 'the badge finishes drawing');
      expect(tester.takeException(), isNull);
    }
  });
}
