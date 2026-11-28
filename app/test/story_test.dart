import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:levlo/game.dart';
import 'package:levlo/story.dart';
import 'package:levlo/theme.dart';
import 'package:levlo/weekly_report.dart';

void main() {
  setUpAll(() => GoogleFonts.config.allowRuntimeFetching = false);

  WeekReport report({int done = 3}) => weeklyReport(
        monday: DateTime(2026, 11, 23),
        plannedPerWeek: 4,
        trained: {for (var i = 0; i < done; i++) DateTime(2026, 11, 23 + i * 2)},
        food: const {},
        checkinDays: {DateTime(2026, 11, 24)},
        weights: const [],
      );
  final game = GameState({
    'today': '2026-12-02', 'level': 12, 'rank': 'silver', 'streak': {'days': 9, 'freezes': 1},
    'trophies': [{'month': '2026-11-01', 'exp': 3200, 'rank': 'gold'}],
    'badges': [{'code': 'streak_7', 'day': '2026-11-14'}, {'code': 'first_workout', 'day': '2026-10-02'}],
  });

  test('week story: sessions first, then only cards with something to say, ending on the next step', () {
    final cards = weekStory(report(), game: game, weekExp: 640);
    expect(cards.first.big, '3 of 4');
    expect(cards.map((c) => c.kicker), containsAllInOrder(['CHECK-INS', 'STREAK', 'WHERE YOU ARE', 'NEXT WEEK']));
    expect(cards.where((c) => c.kicker == 'LIFTS'), isEmpty, reason: 'no lifts to compare');
    expect(cards.firstWhere((c) => c.kicker == 'WHERE YOU ARE').line, contains('+640 EXP'));
    expect(weekStory(report(), game: null).where((c) => c.kicker == 'STREAK'), isEmpty);
  });

  test('season story: the month EXP, its rank and only that month\'s badges', () {
    final cards = seasonStory(game, '2026-11-01');
    expect(cards.map((c) => c.big), ['3200 EXP', 'Gold', '1 new']);
    expect(cards.last.line, '7-day streak');
    expect(seasonStory(game, '2026-09-01'), isEmpty);
  });

  testWidgets('story viewer: advances by itself, taps step, closes after the last card', (tester) async {
    tester.view.physicalSize = const Size(360, 780) * 3;
    tester.view.devicePixelRatio = 3;
    addTearDown(tester.view.reset);
    await tester.pumpWidget(MaterialApp(
      theme: lightTheme,
      home: Builder(builder: (context) => Scaffold(body: Center(child: TextButton(
        onPressed: () => Navigator.push(context, MaterialPageRoute<void>(builder: (_) => StoryViewer(cards: weekStory(report(), game: game)))),
        child: const Text('open'),
      )))),
    ));
    await tester.tap(find.text('open'));
    await tester.pump();
    await tester.pump(const Duration(seconds: 1));
    expect(find.text('3 of 4'), findsOneWidget);
    await tester.pump(const Duration(seconds: 5));
    await tester.pump(const Duration(seconds: 1));
    expect(find.text('1 of 7'), findsOneWidget, reason: 'moved to the check-ins card');
    await tester.tapAt(const Offset(20, 400));
    await tester.pump(const Duration(seconds: 1));
    expect(find.text('3 of 4'), findsOneWidget, reason: 'a tap on the left goes back');
    for (var i = 0; i < 6; i++) {
      await tester.tapAt(const Offset(340, 400));
      await tester.pump(const Duration(seconds: 1));
    }
    expect(find.text('open'), findsOneWidget, reason: 'closed after the last card');
    expect(tester.takeException(), isNull);
  });
}
