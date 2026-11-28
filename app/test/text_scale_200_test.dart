import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:levlo/focus_mode.dart';
import 'package:levlo/game.dart';
import 'package:levlo/level_up.dart';
import 'package:levlo/session_recap.dart';
import 'package:levlo/story.dart';
import 'package:levlo/theme.dart';
import 'package:levlo/weekly_report.dart';
import 'package:levlo/your_day.dart';

// DESIGN.md 9: text scaling to 200 % without clipping. The screens added in the 2026-11-29 redesign, at 360 dp wide,
// light and dark, with the system text size doubled: nothing may overflow.
void main() {
  setUpAll(() => GoogleFonts.config.allowRuntimeFetching = false);

  final game = GameState({
    'today': '2026-11-29', 'total': 5400, 'level': 12, 'into': 180, 'need': 750, 'rank': 'platinum', 'today_exp': 85,
    'earned': [{'action': 'workout', 'ref': '', 'exp': 50}],
    'streak': {'days': 124, 'freezes': 2, 'best': 124, 'done_today': false}, 'bonus_pct': 50,
    'challenge': {'kind': 'diet', 'progress': 3, 'target': 4, 'done': false},
    'season': {'month': '2026-11-01', 'exp': 2100, 'rank': 'silver'},
    'trophies': [{'month': '2026-10-01', 'exp': 3200, 'rank': 'gold'}],
    'badges': [{'code': 'first_workout', 'day': '2026-11-20'}],
    'board': null,
  });
  final report = weeklyReport(monday: DateTime(2026, 11, 23), plannedPerWeek: 4, trained: {DateTime(2026, 11, 24)}, food: const {}, checkinDays: const {}, weights: const []);

  final screens = <String, Widget Function()>{
    'level card': () => Scaffold(body: ListView(children: [GameCard(load: () async => game)])),
    'game screen': () => GameScreen(initial: game),
    'your day': () => Scaffold(
          body: ListView(children: [
            YourDayCard(waterMl: 1250, waterTarget: 2400, kcalTarget: 2150, stepsTarget: 8000, onWater: () {}, onFood: () {}, load: (_) async => (kcal: 1890.0, checkIn: null, steps: 12400, stepsAvailable: true)),
          ]),
        ),
    'session recap': () => SessionRecap(
          title: 'Strength and conditioning, session B',
          totals: sessionTotals(minutes: 128, today: {'a': [(reps: 12, kg: 142.5)]}, bests: {'a': {1}}, groupOf: (_) => 'Hips and glutes'),
          game: () async => game,
        ),
    'focus mode': () => FocusMode(
          sets: const [(id: 'a', name: 'Romanian deadlift with dumbbells', setNo: 3, of: 4, dose: '4 sets × 8–12 reps, 1–3 left in the tank', lift: true)],
          ticked: (_) => 0,
          logged: (_) => const [(reps: 10, kg: 132.5)],
          last: (_) => const [(reps: 10, kg: 130.0)],
          onSet: (_, _) async {},
          restLeft: () => 75,
          restTotal: () => 120,
        ),
    'week story': () => StoryViewer(cards: weekStory(report, game: game, weekExp: 1240)),
    'level up': () => LevelUpMoment(goalName: 'Platinum rank', level: 35, title: 'New rank', kicker: 'RANK UP', emblem: RankReveal(rank: 'platinum'), practice: const ['Badge: 100-day streak', '12,400 EXP in all, 124-day streak']),
  };

  for (final dark in [false, true]) {
    for (final e in screens.entries) {
      testWidgets('${e.key} fits at 200 % text, ${dark ? 'dark' : 'light'}', (tester) async {
        final theme = dark ? darkTheme : lightTheme;
        tester.view.physicalSize = const Size(360, 780) * 3;
        tester.view.devicePixelRatio = 3;
        addTearDown(tester.view.reset);
        await tester.pumpWidget(MediaQuery(
          data: const MediaQueryData(size: Size(360, 780), textScaler: TextScaler.linear(2)),
          child: MaterialApp(theme: theme, home: e.value()),
        ));
        await tester.pump(const Duration(seconds: 3));
        expect(tester.takeException(), isNull);
      });
    }
  }
}
