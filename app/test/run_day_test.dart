import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:levlo/dashboard.dart';
import 'package:levlo/main.dart' show prefs;
import 'package:levlo/progression.dart' show Pain, painNote;
import 'package:levlo/run_plan.dart';
import 'package:levlo/run_screen.dart';
import 'package:levlo/session.dart';
import 'package:shared_preferences/shared_preferences.dart';

const _ids = ['ealLwvX', 'oLrKqDH', 'bJYHBIN', '0mB6wHO'];

Future<Moves> _moves(List<String> ids) async => (found: [for (final id in ids) {'id': id, 'name': id, 'gif_url': null}], missing: const <String>[]);

Future<void> _tall(WidgetTester t) async {
  t.view.physicalSize = const Size(400, 2600);
  t.view.devicePixelRatio = 1;
  addTearDown(t.view.reset);
}

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  GoogleFonts.config.allowRuntimeFetching = false;

  testWidgets('a run day opens on the run, with the planned run and a start button', (t) async {
    await _tall(t);
    await t.pumpWidget(MaterialApp(home: SessionScreen(title: 'Running', ids: _ids, level: 0, kind: 'endurance', run: runSteps[1], onFinish: (_) async => true, moves: _moves)));
    await t.pump(const Duration(milliseconds: 600));
    expect(find.text('Start the run'), findsOneWidget);
    expect(find.text('${runWords(runSteps[1])}.'), findsOneWidget);
    expect(find.text('0 of 3 done'), findsOneWidget, reason: 'the run and two sets of calf raises');
    await t.tap(find.text('I ran it without the timer'));
    await t.pump(const Duration(milliseconds: 600));
    expect(find.text('Start the run'), findsNothing);
    expect(find.text('1 of 3 done'), findsOneWidget);
    expect(find.textContaining('Skip rest'), findsNothing);
    await t.pumpWidget(const SizedBox());
  });

  testWidgets('the rest countdown fits a small phone with large text', (t) async {
    t.view.physicalSize = const Size(320, 640);
    t.view.devicePixelRatio = 1;
    addTearDown(t.view.reset);
    await t.pumpWidget(MaterialApp(
      builder: (c, child) => MediaQuery(data: MediaQuery.of(c).copyWith(textScaler: const TextScaler.linear(2)), child: child!),
      home: SessionScreen(title: 'Core', ids: const ['bJYHBIN', 'iny3m5y'], level: 0, onFinish: (_) async => true, moves: _moves),
    ));
    await t.pump(const Duration(milliseconds: 600));
    await t.ensureVisible(find.text('Set done'));
    await t.pump(const Duration(milliseconds: 300));
    await t.tap(find.text('Set done')); // the calf raise asks for its numbers the first time
    await t.pump(const Duration(milliseconds: 600));
    expect(find.text('Log set'), findsOneWidget);
    expect(t.takeException(), isNull, reason: 'the sheet for a set');
    Navigator.pop(t.element(find.text('Log set')));
    await t.pump(const Duration(milliseconds: 600));
    await t.ensureVisible(find.text('Next move'));
    await t.pump(const Duration(milliseconds: 300));
    await t.tap(find.text('Next move'));
    await t.pump(const Duration(milliseconds: 600));
    await t.ensureVisible(find.text('Set done'));
    await t.pump(const Duration(milliseconds: 300));
    await t.tap(find.text('Set done'));
    await t.pump(const Duration(milliseconds: 400));
    expect(find.text('Skip'), findsOneWidget);
    expect(t.takeException(), isNull);
    await t.pumpWidget(const SizedBox());
  });

  test('a run that was cut short stays so when its effort is edited later', () {
    expect(sessionNotes(Pain.none, short: true), allOf(contains(painNote(Pain.none)), contains(runShortNote)));
    expect(sessionNotes(null, short: true), runShortNote);
    expect(sessionNotes(null), isNull);
  });

  testWidgets('a run ended early is still a short one after leaving the session and coming back', (t) async {
    SharedPreferences.setMockInitialValues({});
    prefs = await SharedPreferences.getInstance();
    await _tall(t);
    Widget screen() => MaterialApp(home: SessionScreen(title: 'Running', ids: _ids, level: 0, kind: 'endurance', run: runSteps[1], onFinish: (_) async => true, moves: _moves));
    await t.pumpWidget(screen());
    await t.pump(const Duration(milliseconds: 600));
    Future<void> wait() async {
      for (var i = 0; i < 4; i++) {
        await t.pump(const Duration(milliseconds: 400));
      }
    }

    await t.tap(find.text('Start the run'));
    await wait();
    Navigator.pop(t.element(find.byType(RunScreen)), false); // ended early
    await wait();
    expect(find.text('1 of 3 done'), findsOneWidget);
    expect(prefs.getString('session_run_cut'), runDay(DateTime.now()));

    await t.pumpWidget(const SizedBox()); // Back
    await t.pumpWidget(screen());
    await t.pump(const Duration(milliseconds: 600));
    expect(find.text('1 of 3 done'), findsOneWidget);
    await t.tap(find.text('Finish and log session'));
    await wait();
    await t.tap(find.text('Skip').last); // how it went
    await wait();
    expect(find.textContaining('You stopped early, and that is fine.'), findsOneWidget);
    expect(prefs.getString('session_run_cut'), isNull, reason: 'a finished session leaves nothing behind');
    await t.pumpWidget(const SizedBox());
  });

  testWidgets('without a planned run the session is as before', (t) async {
    await _tall(t);
    await t.pumpWidget(MaterialApp(home: SessionScreen(title: 'Running', ids: _ids, level: 0, kind: 'endurance', moves: _moves)));
    await t.pump(const Duration(milliseconds: 600));
    expect(find.text('Start the run'), findsNothing);
    expect(find.text('0 of 2 sets'), findsOneWidget);
    await t.pumpWidget(const SizedBox());
  });

  testWidgets('the guided run goes from walking to running and back by the clock, and ends in full', (t) async {
    await _tall(t);
    var now = DateTime(2027, 1, 4, 7);
    bool? result;
    await t.pumpWidget(MaterialApp(
      home: Builder(builder: (c) => TextButton(onPressed: () async => result = await Navigator.push<bool>(c, MaterialPageRoute(builder: (_) => RunScreen(run: runSteps[0], now: () => now))), child: const Text('open'))),
    ));
    Future<void> after(int seconds) async {
      now = now.add(Duration(seconds: seconds));
      await t.pump(const Duration(milliseconds: 300));
      await t.pump(const Duration(milliseconds: 300));
    }

    await t.tap(find.text('open'));
    await t.pumpAndSettle();
    expect(find.text('Run 1 minute, walk 2 minutes, 7 times'), findsOneWidget);
    await t.tap(find.text('Start'));
    await after(1);
    expect(find.text('Walk to warm up'), findsOneWidget);
    await after(300);
    expect((find.text('Run').evaluate().length, find.text('Run 1 of 7').evaluate().length), (1, 1));
    await t.tap(find.text('Pause'));
    await after(500);
    expect(find.text('Run 1 of 7'), findsOneWidget, reason: 'a pause stops the clock');
    await t.tap(find.text('Go on'));
    await after(65);
    expect(find.text('Walk'), findsOneWidget);
    // A phone call: six minutes later it is simply where it should be.
    await after(360);
    expect(find.text('Run 3 of 7'), findsOneWidget);
    await after(60 * 60);
    await t.pumpAndSettle();
    expect(result, isTrue);
  });

  testWidgets('a run ended early or with a skipped run is not a full one', (t) async {
    await _tall(t);
    var now = DateTime(2027, 1, 4, 7);
    bool? result;
    await t.pumpWidget(MaterialApp(
      home: Builder(builder: (c) => TextButton(onPressed: () async => result = await Navigator.push<bool>(c, MaterialPageRoute(builder: (_) => RunScreen(run: runSteps.last, now: () => now))), child: const Text('open'))),
    ));
    await t.tap(find.text('open'));
    await t.pumpAndSettle();
    await t.tap(find.text('Start'));
    await t.pump(const Duration(milliseconds: 300));
    await t.tap(find.text('Skip this part')); // the warm-up
    now = now.add(const Duration(minutes: 10));
    await t.pump(const Duration(milliseconds: 300));
    await t.pump(const Duration(milliseconds: 300));
    expect(find.text('Run'), findsOneWidget);
    await t.tap(find.text('End the run'));
    await t.pump(const Duration(milliseconds: 400));
    expect(find.text('End the run here?'), findsOneWidget);
    await t.tap(find.widgetWithText(TextButton, 'Keep going'));
    await t.pump(const Duration(milliseconds: 400));
    await t.tap(find.text('Skip this part'));
    await t.pump(const Duration(milliseconds: 300));
    await t.pump(const Duration(milliseconds: 300));
    expect(find.text('Walk to cool down'), findsOneWidget);
    await t.tap(find.text('Finish'));
    await t.pumpAndSettle();
    expect(result, isFalse);
  });

  test('a run clock kept on the phone comes back the same day only, for the same run', () {
    final now = DateTime.now(), kept = packRun(now, 42, runSteps[2]);
    expect(unpackRun(kept, runSteps[2], now)?.banked, 42);
    expect(unpackRun(kept, runSteps[2], now)?.started, now);
    expect(unpackRun(packRun(null, 42, runSteps[2]), runSteps[2], now)?.started, isNull);
    expect(unpackRun(kept, runSteps[3], now), isNull);
    expect(unpackRun(kept, runSteps[2], now.add(const Duration(days: 1))), isNull);
    expect(unpackRun(null, runSteps[2], now), isNull);
  });

  Map<String, dynamic> plan({bool hold = false}) => {
        'trainingDaysPerWeek': 3,
        'medicalHold': hold,
        'goals': [
          {'goal': 'running', 'name': 'Running', 'kind': 'endurance', 'status': 'active', 'startLevel': 0, 'sessionsPerWeek': 3, 'run': {'step': 2, 'done': 1, 'first': '2027-01-04', 'last': '2027-01-04', 'hard': 0, 'at': '2027-01-05'}},
        ],
      };

  test('the coach reads the same run as the person', () {
    final sheet = weekSheetForTest(plan());
    expect(sheet, isNot(contains('6 to 8 times')));
    expect(sheet, contains('Run | '));
    expect(weekSheetForTest(plan(hold: true)), contains('repeat 6 to 8 times'), reason: 'no ladder on a hold');
    final locked = weekSheetForTest(plan(hold: true), flags: ['chest_pain']);
    expect(locked, startsWith('Sessions are locked'));
    expect(locked, isNot(contains('Run | ')), reason: 'no session to read out');
    expect(File('../supabase/functions/_shared/health.ts').readAsStringSync(), contains(locked), reason: 'the coach has the same line');
  });

  testWidgets('Today names the run and how long it really takes', (t) async {
    await _tall(t);
    await t.pumpWidget(MaterialApp(home: Scaffold(body: todayForTest(plan(), now: DateTime(2027, 1, 6, 9)))));
    await t.pump(const Duration(milliseconds: 500));
    expect(find.text('${runWords(runSteps[2])}.'), findsOneWidget);
    expect(find.textContaining('Running today, '), findsOneWidget);
    expect(find.textContaining('45'), findsNothing);
  });
}
