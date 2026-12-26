// Fixes from the emulator run of 2026-12-03 (docs/operations/AUDIT_2026-12-02.md): each test names the behaviour a phone
// showed and a widget or unit test could not see before.
import 'package:flutter/material.dart';
import 'package:flutter/services.dart' show SystemUiOverlayStyle;
import 'package:flutter_test/flutter_test.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:levlo/dashboard.dart' show litBarTabForTest;
import 'package:levlo/icons.dart';
import 'package:levlo/level.dart';
import 'package:levlo/main.dart' show prefs, systemBars;
import 'package:levlo/session.dart';
import 'package:levlo/theme.dart';
import 'package:levlo/weekly_report.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:supabase_flutter/supabase_flutter.dart' show PostgrestException;

void main() {
  testWidgets('a page with a level keeps Android\'s own buttons readable, light and dark', (tester) async {
    for (final t in [lightTheme, darkTheme]) {
      late SystemUiOverlayStyle bars;
      await tester.pumpWidget(Theme(data: t, child: Builder(builder: (c) {
        bars = levelBars(c, LevelTone.food);
        return const SizedBox();
      })));
      expect(bars.systemNavigationBarIconBrightness, isNot(t.brightness));
    }
  });

  test('the phone\'s button bar follows the app\'s theme, light and dark', () {
    for (final t in [lightTheme, darkTheme]) {
      final bars = systemBars(t);
      expect(bars.systemNavigationBarColor, t.scaffoldBackgroundColor);
      expect(bars.systemNavigationBarIconBrightness, isNot(t.brightness), reason: 'dark buttons on a light bar, light ones on a dark bar');
      expect(bars.statusBarIconBrightness, isNot(t.brightness));
    }
  });

  TestWidgetsFlutterBinding.ensureInitialized();
  GoogleFonts.config.allowRuntimeFetching = false;

  group('ticks on non-lift moves are kept until the session is finished', () {
    final at = DateTime(2026, 12, 3, 10, 0);
    test('pack and restore round-trip; lifts and zero ticks are left out (lift sets are saved set by set)', () {
      final packed = packTicks(at, 'Strength', {'iny3m5y': 2, 'yn8yg1r': 1, 'x': 0});
      expect(restoreTicks(packed, at.add(const Duration(minutes: 40)), 'Strength'), {'iny3m5y': 2});
      expect(packTicks(at, 'Strength', {'yn8yg1r': 2}), isNull, reason: 'nothing to keep');
      expect(packTicks(at, 'Strength', {}), isNull);
    });

    test('another session, another day, over 4 hours old, or unreadable: nothing is restored', () {
      final packed = packTicks(at, 'Strength', {'iny3m5y': 1});
      expect(restoreTicks(packed, at, 'Run'), isEmpty);
      expect(restoreTicks(packed, DateTime(2026, 12, 4, 10, 0), 'Strength'), isEmpty);
      expect(restoreTicks(packed, at.add(const Duration(hours: 4)), 'Strength'), isEmpty);
      expect(restoreTicks(packed, at.subtract(const Duration(minutes: 1)), 'Strength'), isEmpty, reason: 'saved in the future');
      expect(restoreTicks(null, at, 'Strength'), isEmpty);
      expect(restoreTicks('rubbish', at, 'Strength'), isEmpty);
      expect(restoreTicks('{"at":"2026-12-03T10:00:00","title":"Strength","ticks":{"a":"two","b":-1}}', at, 'Strength'), isEmpty);
    });

    testWidgets('a tick on the dead bug is still there after leaving the screen and coming back', (tester) async {
      SharedPreferences.setMockInitialValues({});
      prefs = await SharedPreferences.getInstance();
      tester.view.physicalSize = const Size(390, 1800) * 3;
      tester.view.devicePixelRatio = 3;
      addTearDown(tester.view.reset);
      final ids = sessionIds('strength', Tier.home, 1, 0);
      final rows = {for (final id in ids) id: {'id': id, 'name': 'move $id', 'gif_url': 'https://media.invalid/$id.gif', 'target_muscles': <String>[]}};
      Widget screen() => MaterialApp(home: SessionScreen(title: 'Strength', ids: ids, level: 1, onFinish: (_) async => true, moves: (x) async => resolveMoves(x, rows)));

      await tester.pumpWidget(screen());
      await tester.pump(const Duration(seconds: 2));
      expect(find.text('Mark session done'), findsOneWidget);
      expect(isLift(ids.last), isFalse, reason: 'the last move of the home session is the dead bug');
      await tester.tap(find.text('1').last); // the dead bug's first set
      await tester.pump(const Duration(milliseconds: 300));
      expect(find.text('Finish and log session'), findsOneWidget);
      expect(prefs.getString('session_ticks'), isNotNull);

      await tester.pumpWidget(const SizedBox()); // Back
      await tester.pumpWidget(screen());
      await tester.pump(const Duration(seconds: 2));
      expect(find.text('Finish and log session'), findsOneWidget, reason: 'the set is still ticked');
      expect(find.byIcon(LvIcons.check), findsOneWidget);

      await tester.tap(find.byIcon(LvIcons.check)); // tapping a ticked set undoes it
      await tester.pump(const Duration(milliseconds: 300));
      expect(find.text('Mark session done'), findsOneWidget);
      expect(prefs.getString('session_ticks'), isNull, reason: 'nothing left to keep');

      await tester.tap(find.text('1').last);
      await tester.pump(const Duration(milliseconds: 300));
      expect(find.text('Skip'), findsOneWidget, reason: 'resting after the set');
      await tester.tap(find.byIcon(LvIcons.check));
      await tester.pump(const Duration(milliseconds: 300));
      expect(find.text('Skip'), findsNothing, reason: 'the rest goes with the set it belonged to');
      await tester.pumpWidget(const SizedBox()); // stops the rest timer
    });
  });

  test('the bottom bar lights the page the user came from, and More for the pages listed there', () {
    expect(litBarTabForTest('workout', const []), 'workout');
    expect(litBarTabForTest('hybrid', const ['workout']), 'workout', reason: 'Workout links to Hybrid training');
    expect(litBarTabForTest('coach', const ['diet']), 'diet', reason: 'the coach is beside the page, not a place of its own');
    expect(litBarTabForTest('hybrid', const []), 'more');
    expect(litBarTabForTest('settings', const ['more', 'profile']), 'more');
    expect(litBarTabForTest('hydration', const ['home']), 'home');
  });

  group('a new account is not graded on weeks before it existed', () {

    test('the weekly report is hidden for a week that ended before joining', () {
      final week = DateTime(2026, 11, 23); // 23 to 29 Nov
      expect(weekBeforeJoin(week, DateTime(2026, 12, 3)), isTrue);
      expect(weekBeforeJoin(week, DateTime(2026, 11, 30)), isTrue, reason: 'joined the Monday after the week');
      expect(weekBeforeJoin(week, DateTime(2026, 11, 29)), isFalse, reason: 'joined on that Sunday');
      expect(weekBeforeJoin(week, DateTime(2026, 11, 1)), isFalse);
      expect(weekBeforeJoin(week, null), isFalse, reason: 'unknown join date: show it');
      expect(weekBeforeJoin(week, DateTime(2026, 11, 29), done: 0), isTrue, reason: 'joined on that Sunday and logged nothing: no report');
      expect(weekBeforeJoin(week, DateTime(2026, 11, 23), done: 0), isFalse, reason: 'there from the Monday on');
    });
  });

  test('a failed set save blames the connection only when the connection failed', () {
    expect(setSaveError(PostgrestException(message: 'violates foreign key constraint', code: '23503')), contains('Try again'));
    expect(setSaveError(Exception('SocketException')), contains('connection'));
  });

  testWidgets('a flush text button starts at the card text edge instead of 12 dp in', (tester) async {
    await tester.pumpWidget(MaterialApp(
      theme: lightTheme,
      home: Scaffold(
        body: Padding(
          padding: const EdgeInsets.all(20),
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            const Text('Above'),
            Align(alignment: Alignment.centerLeft, child: TextButton(style: flushTextButton, onPressed: () {}, child: const Text('Check my real level'))),
            Align(alignment: Alignment.centerLeft, child: TextButton(onPressed: () {}, child: const Text('Open hybrid training'))),
          ]),
        ),
      ),
    ));
    expect(tester.getTopLeft(find.text('Check my real level')).dx, tester.getTopLeft(find.text('Above')).dx);
    expect(tester.getTopLeft(find.text('Open hybrid training')).dx, greaterThan(tester.getTopLeft(find.text('Above')).dx + 8), reason: 'the control: the default is inset');
    expect(tester.getSize(find.widgetWithText(TextButton, 'Check my real level')).height, greaterThanOrEqualTo(44), reason: 'the tap target stays 44 dp');
  });
}
