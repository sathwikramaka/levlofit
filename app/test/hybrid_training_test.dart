import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:levlo/dashboard.dart';
import 'package:levlo/main.dart' show prefs;
import 'package:levlo/onboarding.dart' show isStrengthRunning, strengthRunningGoals;
import 'package:levlo/theme.dart';
import 'package:levlo/week_schedule.dart';
import 'package:shared_preferences/shared_preferences.dart';

// Strength + running (owner decision 2026-12-02). Plans are shaped like plan-engine 3.6.0 output for a beginner
// (supabase/functions/_shared/plan-engine.test.ts, "3.6 strength plus running"). Synthetic, no real user data.
Json _goal(String goal, String kind, int sessions, {String status = 'active', int addOnBlocks = 0}) => {
      'goal': goal,
      'name': goal[0].toUpperCase() + goal.substring(1),
      'kind': kind,
      'startLevel': 1,
      'sessionsPerWeek': sessions,
      'addOnBlocksPerWeek': addOnBlocks,
      'status': status,
    };

Json _plan(int days, List<Json> goals, {int extra = 0}) =>
    {'trainingDaysPerWeek': days, 'extraStrengthSessions': extra, 'strengthAddOns': 0, 'goals': goals};

final beginnerHybrid = _plan(4, [_goal('strength', 'strength', 3), _goal('running', 'endurance', 1)]);

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  GoogleFonts.config.allowRuntimeFetching = false;
  setUpAll(() async {
    SharedPreferences.setMockInitialValues({});
    prefs = await SharedPreferences.getInstance();
  });

  group('week', () {
    test('a beginner hybrid week schedules every session: 3 strength days and 1 run, four different days', () {
      final w = weekPlan(beginnerHybrid);
      expect(w.days.length, 4);
      expect(w.days.values.where((s) => s['goal'] == 'running').length, 1);
      expect(w.days.values.where((s) => s['goal'] == 'strength').length, 3);
    });

    test('the easy run is light: it is never counted as a hard day, so it can be the buffer between lifting days', () {
      final w = weekPlan(beginnerHybrid);
      final run = w.days.entries.firstWhere((e) => e.value['goal'] == 'running').key;
      expect(hardKinds.contains('endurance'), isFalse);
      // 4 sessions in 4 days (1, 2, 4, 5): lifting days 1/2 and 4/5 share a pair each, the run takes one of them.
      final hardNext = {for (final e in w.days.entries) if (hardKinds.contains(e.value['kind'])) e.key};
      expect(hardNext.contains(run), isFalse);
    });

    test('a run block on a strength day comes with "lift first, then run", citing Eddens and Murlasits', () {
      final plan = _plan(3, [_goal('strength', 'strength', 3), _goal('running', 'endurance', 0, addOnBlocks: 1)]);
      final w = weekPlan(plan, sessionMinutes: 60, estimate: (s, n) => 30);
      final run = w.addOns.firstWhere((a) => a.kind == 'endurance');
      expect(run.standalone, isFalse);
      final line = w.notices.firstWhere((n) => n.contains('lift first, then run'));
      expect(line, contains('Eddens 2018'));
      expect(line, contains('Murlasits 2018'));
    });

    test('no ordering note when there is no run, or when the add-on is a strength block on a strength day', () {
      final lifting = _plan(3, [_goal('strength', 'strength', 3, addOnBlocks: 1)]);
      expect(weekPlan(lifting, sessionMinutes: 60, estimate: (s, n) => 30).notices.where((n) => n.contains('lift first')), isEmpty);
      expect(weekPlan(beginnerHybrid).notices.where((n) => n.contains('lift first')), isEmpty);
    });
  });

  group('balance', () {
    test('null unless the plan has an active strength goal and an active running goal', () {
      expect(hybridBalance(_plan(3, [_goal('strength', 'strength', 3)]), const []), isNull);
      expect(hybridBalance(_plan(1, [_goal('running', 'endurance', 1)]), const []), isNull);
      final queued = _plan(3, [_goal('strength', 'strength', 3), _goal('running', 'endurance', 0, status: 'queued')]);
      expect(hybridBalance(queued, const []), isNull);
    });

    test('counts planned strength (extra sessions included) and logged strength and runs with their minutes', () {
      final plan = _plan(4, [_goal('strength', 'strength', 2), _goal('running', 'endurance', 1)], extra: 1);
      final b = hybridBalance(plan, const [(goal: 'strength', minutes: 45), (goal: 'running', minutes: 25), (goal: 'strength', minutes: null)])!;
      expect(b.strengthPlanned, 3);
      expect(b.strengthDone, 2);
      expect(b.runPlanned, 1);
      expect(b.runDone, 1);
      expect(b.runMinutes, 25);
    });

    test('a log for a goal no longer in the plan counts as strength; mobility and other kinds count as neither', () {
      final plan = _plan(4, [_goal('strength', 'strength', 3), _goal('running', 'endurance', 1), _goal('yoga', 'mobility', 1)]);
      final b = hybridBalance(plan, const [(goal: 'old_goal', minutes: 30), (goal: 'yoga', minutes: 30)])!;
      expect(b.strengthDone, 1);
      expect(b.runDone, 0);
    });
  });

  test('the onboarding preset is Strength with Running, and only that pair counts as selected', () {
    expect(strengthRunningGoals, ['strength', 'running']);
    expect(isStrengthRunning(['strength', 'running']), isTrue);
    expect(isStrengthRunning(['running', 'strength']), isFalse);
    expect(isStrengthRunning(['strength', 'running', 'yoga']), isFalse);
    expect(isStrengthRunning(['strength']), isFalse);
  });

  for (final scale in [1.0, 1.5, 2.0]) {
    testWidgets('the Workout tab shows the strength and running card with its labelled tips at ${scale}x text, no overflow', (tester) async {
      tester.view.physicalSize = const Size(360, 844) * 3;
      tester.view.devicePixelRatio = 3;
      addTearDown(tester.view.reset);
      final plan = {
        ...beginnerHybrid,
        'phase': {'id': 'foundation', 'title': 'Foundation phase', 'why': 'Basics first.', 'source': 'Curriculum'},
        'nutrition': {'energyKcal': 2350, 'proteinG': 150, 'proteinPerKg': 2.0, 'maxSoyaChunksDryG': 50, 'excludedFoodTags': <String>[], 'supplements': <Map<String, dynamic>>[]},
        'bmi': {'value': 22.4, 'category': 'normal'},
        'review': <Map<String, dynamic>>[],
        'sources': ['WHO 2020'],
      };
      await tester.pumpWidget(MaterialApp(
        theme: lightTheme,
        builder: (context, child) => MediaQuery(data: MediaQuery.of(context).copyWith(textScaler: TextScaler.linear(scale)), child: child!),
        home: tabForTest('workout', plan),
      ));
      await tester.pump(const Duration(seconds: 2));
      expect(tester.takeException(), isNull);
      await tester.scrollUntilVisible(find.text('STRENGTH + RUNNING'), 300, scrollable: find.byType(Scrollable).first);
      await tester.pump(const Duration(milliseconds: 300));
      expect(tester.takeException(), isNull);
      expect(find.text('STRENGTH + RUNNING'), findsOneWidget);
      expect(find.text('Strength: 0 of 3 sessions'), findsOneWidget);
      expect(find.text('Running: 0 of 1 run'), findsOneWidget);
      expect(find.textContaining('Levlofit tips'), findsOneWidget);
      expect(find.textContaining('ACSM'), findsOneWidget);
    });
  }
}
