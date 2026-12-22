import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:levlo/game.dart';
import 'package:levlo/theme.dart';

// The game layer on the phone only shows what game_sync returns (EXP is worked out on the server, pgTAP tests in
// supabase/tests/database/game_exp.test.sql). These cover reading the answer, the quests, what counts as news, and
// the card and screen at phone width.
void main() {
  setUpAll(() => GoogleFonts.config.allowRuntimeFetching = false);

  GameState state({int level = 12, String rank = 'silver', List<String> badgeCodes = const ['first_workout'], int streak = 9, bool done = true}) => GameState({
        'today': '2026-11-29',
        'total': 5400,
        'level': level,
        'into': 180,
        'need': 750,
        'rank': rank,
        'today_exp': 85,
        'earned': [
          {'action': 'workout', 'ref': '', 'exp': 50},
          {'action': 'habit', 'ref': 'steps', 'exp': 15},
          {'action': 'habit', 'ref': 'sleep', 'exp': 5},
          {'action': 'streak', 'ref': '', 'exp': 7},
        ],
        'streak': {'days': streak, 'freezes': 1, 'best': 21, 'done_today': done},
        'bonus_pct': 10,
        'challenge': {'kind': 'water', 'progress': 3, 'target': 5, 'done': false, 'ends': '2026-11-29'},
        'season': {'month': '2026-11-01', 'exp': 2100, 'rank': 'silver'},
        'trophies': [
          {'month': '2026-10-01', 'exp': 3200, 'rank': 'gold'},
        ],
        'badges': [for (final b in badgeCodes) {'code': b, 'day': '2026-11-20'}],
        'board': null,
      });

  test('a missing or partial answer reads as zero and empty, never a crash', () {
    final s = GameState({});
    expect((s.total, s.level, s.need, s.streak, s.rank), (0, 1, 1, 0, 'iron'));
    expect(s.earned, isEmpty);
    expect(s.board, isNull);
  });

  test('quests count from the day\'s ledger: a session or rest is training, steps are apart from other habits', () {
    final s = state();
    int count(String id) => questCount(quests.firstWhere((q) => q.id == id), s.earned);
    expect(count('train'), 1);
    expect(count('steps'), 1);
    expect(count('habit'), 1);
    expect(count('water'), 0);
    expect(questCount(quests.first, [{'action': 'rest', 'ref': ''}]), 1);
  });

  test('news: nothing on the first look, then level, rank and badges once each', () {
    final s = state(level: 12, rank: 'silver', badgeCodes: ['first_workout', 'streak_7']);
    final first = gameNews(null, s);
    expect((first.levelUp, first.rankUp, first.newBadges.isEmpty), (false, false, true));
    final news = gameNews({'level': 9, 'rank': 'bronze', 'badges': ['first_workout']}, s);
    expect((news.levelUp, news.rankUp), (true, true));
    expect(news.newBadges, ['streak_7']);
    final again = gameNews(seenOf(s), s);
    expect((again.levelUp, again.rankUp, again.newBadges.isEmpty), (false, false, true), reason: 'seen state celebrates nothing again');
  });

  test('ranks: names, order and the level each starts at', () {
    expect(rankOrder.map(rankName).join(' '), 'Iron Bronze Silver Gold Platinum Diamond Elite Legend');
    expect(rankFromLevel.length, rankOrder.length);
    expect(rankIndex('unknown'), 0);
    expect(badges.length, 18, reason: 'the same 18 codes game_sync awards');
  });

  void phone(WidgetTester tester) {
    tester.view.physicalSize = const Size(360, 780) * 3;
    tester.view.devicePixelRatio = 3;
    addTearDown(tester.view.reset);
  }

  testWidgets('Today card: level, rank, EXP to go, streak and quests left at phone width', (tester) async {
    phone(tester);
    final s = state();
    await tester.pumpWidget(MaterialApp(theme: lightTheme, home: Scaffold(body: ListView(children: [GameCard(load: () async => s)]))));
    await tester.pump(const Duration(seconds: 2)); // the lit flame keeps flickering, so the tree never settles
    expect(find.text('EXP LEVEL 12  ·  SILVER'), findsOneWidget);
    expect(find.text('570 EXP to level 13'), findsOneWidget);
    expect(find.text('9'), findsOneWidget);
    expect(find.textContaining('quests left'), findsOneWidget, reason: 'one quiet line points to the quest list');
    expect(find.byType(RankBadge), findsOneWidget);
    expect(tester.takeException(), isNull);
  });

  testWidgets('a streak not yet kept today says so', (tester) async {
    final s = state(done: false);
    await tester.pumpWidget(MaterialApp(theme: lightTheme, home: Scaffold(body: GameCard(load: () async => s))));
    await tester.pumpAndSettle();
    expect(find.textContaining('A freeze covers one missed day'), findsOneWidget);
  });

  testWidgets('flame: still when nothing counts today, flickering when it does, bigger with the streak', (tester) async {
    Widget flame({required bool lit, int days = 9}) => MaterialApp(theme: lightTheme, home: Center(child: StreakFlame(days: days, lit: lit, freezes: 1, now: () => DateTime(2026, 11, 29, 21))));
    await tester.pumpWidget(flame(lit: false));
    expect(tester.hasRunningAnimations, isFalse, reason: 'an unlit flame does not move');
    await tester.pumpWidget(flame(lit: true));
    expect(tester.hasRunningAnimations, isTrue);
    expect(find.bySemanticsLabel(RegExp('9-day streak, 1 freeze held')), findsOneWidget);
    expect(StreakFlame.scaleFor(100) > StreakFlame.scaleFor(7) && StreakFlame.scaleFor(7) > StreakFlame.scaleFor(1), isTrue);
    await tester.pumpWidget(MediaQuery(data: const MediaQueryData(disableAnimations: true), child: flame(lit: true)));
    expect(tester.hasRunningAnimations, isFalse, reason: 'reduced motion keeps it still');
  });

  testWidgets('rolling number: changes digit by digit, settles on the new value', (tester) async {
    Widget n(int v) => MaterialApp(theme: lightTheme, home: Center(child: RollingNumber(v, prefix: '+', style: const TextStyle(fontSize: 20))));
    await tester.pumpWidget(n(9));
    await tester.pumpWidget(n(10));
    await tester.pump(const Duration(milliseconds: 100));
    expect(find.text('9'), findsOneWidget, reason: 'the old digit is still rolling out');
    await tester.pumpAndSettle();
    expect(find.text('9'), findsNothing);
    expect(find.text('1'), findsOneWidget);
    expect(find.text('0'), findsOneWidget);
  });

  testWidgets('level-up moment lists what is new, with or without a new rank', (tester) async {
    for (final rankUp in [false, true]) {
      await tester.pumpWidget(MaterialApp(theme: lightTheme, home: Builder(builder: (c) => gameUpMoment(c, state(), rankUp, const []))));
      await tester.pump(const Duration(seconds: 3));
      expect(find.text('WHAT IS NEW'), findsOneWidget, reason: rankUp ? 'rank-up' : 'level-up without a new rank');
      expect(find.text('WHAT YOU TRAIN NOW'), findsNothing);
    }
  });

  testWidgets('offline: the card disappears instead of showing zeros', (tester) async {
    await tester.pumpWidget(MaterialApp(theme: lightTheme, home: Scaffold(body: GameCard(load: () async => null))));
    await tester.pumpAndSettle();
    expect(find.byType(LinearProgressIndicator), findsNothing);
    expect(find.textContaining('LEVEL'), findsNothing);
  });

  testWidgets('game screen: every section fits at phone width, in light and dark', (tester) async {
    phone(tester);
    for (final theme in [lightTheme, darkTheme]) {
      await tester.pumpWidget(MaterialApp(key: ValueKey(theme.brightness), theme: theme, home: GameScreen(initial: state(rank: 'legend'))));
      await tester.pump(const Duration(seconds: 2));
      expect(tester.takeException(), isNull);
      expect(find.text('Level 12'), findsOneWidget);
      await tester.scrollUntilVisible(find.text('October 2026'), 300);
      await tester.scrollUntilVisible(find.text('Join the board'), 300);
      expect(find.text('FRIENDS BOARD'), findsOneWidget, reason: 'the board is off until joined');
      expect(tester.takeException(), isNull);
    }
  });
}
