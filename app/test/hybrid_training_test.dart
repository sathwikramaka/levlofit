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

int _bits(int n) {
  var c = 0;
  for (var m = n; m > 0; m &= m - 1) {
    c++;
  }
  return c;
}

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

    test('with no weekdays chosen the beginner week has no back-to-back hard days: lift, run, lift, rest, lift', () {
      final w = weekPlan(beginnerHybrid);
      expect({for (final e in w.days.entries) e.key: e.value['goal']}, {1: 'strength', 2: 'running', 3: 'strength', 5: 'strength'});
      expect(w.notices.where((n) => n.contains('Back-to-back')), isEmpty);
      // The usual pattern for four days would have put two lifting days side by side.
      expect(trainingDaysFor(4, const []), [1, 2, 4, 5]);
    });

    test('weekdays the person chose are never moved, even when that leaves two hard days together', () {
      final chosen = {...beginnerHybrid, 'schedule': {'preferredDays': [1, 2, 4, 5], 'trainingTime': 'varies'}};
      final w = weekPlan(chosen);
      expect(w.days.keys.toList()..sort(), [1, 2, 4, 5]);
      expect(w.notices.where((n) => n.contains('Back-to-back')), isNotEmpty);
    });

    test('a week of only hard sessions, or only light ones, keeps the usual pattern', () {
      final lifting = _plan(4, [_goal('strength', 'strength', 4)]);
      expect(weekPlan(lifting).days.keys.toList()..sort(), weekPattern[4]);
      final running = _plan(2, [_goal('running', 'endurance', 2)]);
      expect(weekPlan(running).days.keys.toList()..sort(), weekPattern[2]);
    });

    test('two runs or more: a day between them, and the first one, which can have fast parts, never right after lifting', () {
      String week(int lift, int run) {
        final w = weekPlan(_plan(lift + run, [_goal('strength', 'strength', lift), _goal('running', 'endurance', run)]));
        return [for (var d = 1; d <= 7; d++) w.days[d] == null ? '-' : (w.days[d]!['goal'] == 'running' ? 'R' : 'L')].join();
      }

      expect(week(2, 2), 'R-LR-L-');
      expect(week(3, 2), 'L-RL-LR');
      expect(week(3, 3), 'RLRLRL-');
      expect(week(2, 1), 'L-R-L--');
    });

    test('for every mix of lifting and running days: never more hard pairs than the usual pattern, and the pattern when equal', () {
      for (var n = 2; n <= 7; n++) {
        for (var run = 1; run < n; run++) {
          final lift = n - run;
          final w = weekPlan(_plan(n, [_goal('strength', 'strength', lift), _goal('running', 'endurance', run)]));
          final days = w.days.keys.toList()..sort();
          expect(days.length, n, reason: '$lift lifting + $run running');
          expect(days.every((d) => d >= 1 && d <= 7), isTrue);
          final hard = {for (final e in w.days.entries) if (e.value['kind'] == 'strength') e.key};
          int pairs(Set<int> h) => h.where((d) => h.contains(d == 7 ? 1 : d + 1)).length;
          // Best the usual pattern can do: try every placement of the light sessions on its days.
          final pattern = weekPattern[n]!;
          var baseline = 99;
          for (var mask = 0; mask < (1 << n); mask++) {
            if (_bits(mask) != run) continue;
            baseline = [baseline, pairs({for (var i = 0; i < n; i++) if (mask & (1 << i) == 0) pattern[i]})].reduce((a, b) => a < b ? a : b);
          }
          expect(pairs(hard), lessThanOrEqualTo(baseline), reason: '$lift lifting + $run running');
          if (pairs(hard) == baseline && run < 2) expect(days, pattern, reason: 'no better set: the pattern stays ($lift + $run)');
        }
      }
    });

    test('six different goals in a week still place quickly', () {
      final goals = [
        for (final (i, k) in ['strength', 'endurance', 'mobility', 'strength', 'endurance', 'mobility'].indexed) _goal('g$i', k, 1),
      ];
      final t = Stopwatch()..start();
      final w = weekPlan(_plan(6, goals));
      expect(w.days.length, 6);
      expect(t.elapsedMilliseconds, lessThan(1500));
    });

    test('the easy run is light: it is never counted as a hard day, so it can be the buffer between lifting days', () {
      final w = weekPlan(beginnerHybrid);
      final run = w.days.entries.firstWhere((e) => e.value['goal'] == 'running').key;
      expect(hardKinds.contains('endurance'), isFalse);
      // The run sits between lifting days, so no lifting day is next to another.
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
      await tester.scrollUntilVisible(find.text('Strength + running'), 300, scrollable: find.byType(Scrollable).first);
      await tester.pump(const Duration(milliseconds: 300));
      expect(tester.takeException(), isNull);
      expect(find.text('Strength + running'), findsOneWidget);
      expect(find.text('Strength: 0 of 3 sessions'), findsOneWidget);
      expect(find.text('Running: 0 of 1 run'), findsOneWidget);
      expect(find.textContaining('Levlofit tips'), findsOneWidget);
      expect(find.textContaining('ACSM'), findsOneWidget);
    });
  }
}
