import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:levlo/dashboard.dart';
import 'package:levlo/hybrid_rules.dart';
import 'package:levlo/main.dart' show prefs;
import 'package:levlo/run_plan.dart' show longestRuns, nonstop;
import 'package:levlo/theme.dart';
import 'package:levlo/week_schedule.dart';
import 'package:shared_preferences/shared_preferences.dart';

// The Hybrid training section (owner request 2026-12-02). Plans are shaped like plan-engine 3.6.0 output; synthetic.
Json _goal(String goal, String kind, int sessions, {String status = 'active', String? unlockWhen}) => {
      'goal': goal,
      'name': goal[0].toUpperCase() + goal.substring(1),
      'kind': kind,
      'startLevel': 1,
      'experience': 'beginner',
      'sessionsPerWeek': sessions,
      'addOnBlocksPerWeek': 0,
      'status': status,
      'unlockWhen': ?unlockWhen,
    };

Json _plan(List<Json> goals, {int days = 4, int extra = 0}) => {
      'trainingDaysPerWeek': days,
      'extraStrengthSessions': extra,
      'strengthAddOns': 0,
      'goals': goals,
      'phase': {'id': 'foundation', 'title': 'Foundation phase', 'why': 'Basics first.', 'source': 'Curriculum'},
      'nutrition': {'energyKcal': 2350, 'proteinG': 150, 'proteinPerKg': 2.0, 'maxSoyaChunksDryG': 50, 'excludedFoodTags': <String>[], 'supplements': <Map<String, dynamic>>[]},
      'bmi': {'value': 22.4, 'category': 'normal'},
      'review': <Map<String, dynamic>>[],
      'sources': ['WHO 2020'],
    };

final hybridPlan = _plan([_goal('strength', 'strength', 3), _goal('running', 'endurance', 1)]);
final waitingPlan = _plan([_goal('strength', 'strength', 3), _goal('running', 'endurance', 0, status: 'queued', unlockWhen: 'Strength reaches Level 2')], days: 3);
final strengthOnly = _plan([_goal('strength', 'strength', 3)], days: 3);
final yogaOnly = _plan([_goal('yoga', 'mobility', 3)], days: 3);

DateTime _monday() {
  final n = DateTime.now();
  return DateTime(n.year, n.month, n.day).subtract(Duration(days: n.weekday - 1));
}

Future<void> _show(WidgetTester tester, Widget page, {double scale = 1, bool dark = false, double width = 360}) async {
  tester.view.physicalSize = Size(width, 40000);
  tester.view.devicePixelRatio = 1;
  addTearDown(tester.view.reset);
  await tester.pumpWidget(MaterialApp(
    theme: dark ? darkTheme : lightTheme,
    builder: (context, child) => MediaQuery(data: MediaQuery.of(context).copyWith(textScaler: TextScaler.linear(scale)), child: child!),
    home: page,
  ));
  await tester.pump(const Duration(seconds: 2));
}

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  GoogleFonts.config.allowRuntimeFetching = false;
  setUpAll(() async {
    SharedPreferences.setMockInitialValues({});
    prefs = await SharedPreferences.getInstance();
  });

  group('rules data', () {
    test('every cited, contested or limited line names sources that exist; only tips may stand alone', () {
      for (final r in hybridAllRules) {
        expect(r.title.trim(), isNotEmpty);
        expect(r.body.trim(), isNotEmpty);
        if (r.evidence != Evidence.tip) expect(r.refs, isNotEmpty, reason: '${r.title} has no source');
        for (final k in r.refs) {
          expect(hybridCitations.containsKey(k), isTrue, reason: '${r.title} cites unknown $k');
        }
      }
      // The only unsourced line is Levlofit's own advice, and it says so.
      expect({for (final r in hybridAllRules) if (r.refs.isEmpty) r.evidence}, {Evidence.tip});
    });

    test('every citation has a DOI and a year, short names are unique, and the list holds exactly what is used', () {
      for (final c in hybridCitations.values) {
        expect(c.full, contains('doi:10.'));
        expect(c.full, matches(RegExp(r'(19|20)\d\d')));
      }
      expect({for (final c in hybridCitations.values) c.short}.length, hybridCitations.length);
      final used = {for (final r in hybridAllRules) ...r.refs};
      expect(used, hybridCitations.keys.toSet(), reason: 'a citation nothing uses, or a rule citing something missing');
      expect(hybridSourceList().length, used.length);
      expect(hybridSourceList().first, contains('World Health Organization 2020'));
    });

    test('house copy rules: no em dash, no approval or endorsement words, honest about review', () {
      final text = [for (final r in hybridAllRules) '${r.title} ${r.body}', hybridNotReviewed, for (final (_, t) in hybridReading) t].join('\n');
      expect(text, isNot(contains('—')));
      expect(text.toLowerCase(), isNot(matches(RegExp(r'approved|endorsed|guarantee|scientifically proven|clinically proven|coach-reviewed|\bfree\b'))));
      expect(hybridNotReviewed, contains('have not reviewed'));
      expect(hybridNotReviewed, contains('not medical advice'));
    });

    test('the headline numbers match the research notes, and every DOI is in them', () {
      final all = hybridAllRules.map((r) => r.body).join(' ');
      expect(all, contains('43 studies'));
      expect(all, contains('2 to 3 days'));
      expect(all, contains('150 to 300 minutes'));
      final doc = File('../docs/content/HYBRID_TRAINING_RESEARCH.md').readAsStringSync().toLowerCase();
      for (final k in hybridCitations.keys) {
        final doi = RegExp(r'doi:(10\.\S+)').firstMatch(hybridCitations[k]!.full)!.group(1)!.toLowerCase();
        expect(doc, contains(doi), reason: '$k is not in the research notes');
      }
    });

    test('every Handbook chapter the section links to exists in the book, under the title the link shows', () {
      final titles = <String, String>{};
      for (final f in Directory('../data/handbook_book').listSync().whereType<File>().where((f) => f.path.endsWith('.md'))) {
        final text = f.readAsStringSync();
        final slug = RegExp(r'^slug: (.+)$', multiLine: true).firstMatch(text)?.group(1)?.trim();
        final title = RegExp(r'^title: (.+)$', multiLine: true).firstMatch(text)?.group(1)?.trim();
        if (slug != null && title != null) titles[slug] = title;
      }
      for (final (slug, title) in hybridReading) {
        expect(titles, contains(slug));
        expect(titles[slug], title, reason: 'the chapter was renamed: update hybridReading');
      }
    });
  });

  group('switch', () {
    test('a plan with strength and running has nothing to add', () {
      expect(hybridSwitch(hybridPlan), isNull);
      expect(hybridSwitch(waitingPlan), isNull);
    });

    test('strength only: add running to the goals; running only: add strength; neither: the preset', () {
      expect(hybridSwitch(strengthOnly)!.label, 'Add running to my plan');
      expect(hybridSwitch(strengthOnly)!.goals, ['strength', 'running']);
      final runOnly = _plan([_goal('running', 'endurance', 3)], days: 3);
      expect(hybridSwitch(runOnly)!.label, 'Add strength to my plan');
      expect(hybridSwitch(runOnly)!.goals, ['running', 'strength']);
      expect(hybridSwitch(yogaOnly)!.label, 'Switch to Strength + running');
      expect(hybridSwitch(yogaOnly)!.goals, ['strength', 'running']);
    });

    test('keeps the main goal first and every other goal; none when six goals leave no room', () {
      final three = _plan([_goal('bodybuilding', 'strength', 3), _goal('yoga', 'mobility', 1)]);
      expect(hybridSwitch(three)!.goals, ['bodybuilding', 'yoga', 'running']);
      final six = _plan([for (final g in ['a1', 'b1', 'c1', 'd1', 'e1', 'f1']) _goal(g, 'strength', 1)]);
      expect(hybridSwitch(six), isNull);
    });

    test('plans from before the engine stored a kind: Running is endurance, anything else strength', () {
      Json bare(String goal, int sessions) => {'goal': goal, 'name': goal, 'sessionsPerWeek': sessions, 'status': 'active'};
      expect(goalKind(bare('running', 1)), 'endurance');
      expect(goalKind(bare('strength', 3)), 'strength');
      expect(goalKind(bare('yoga', 1)), 'strength');
      final both = _plan([bare('strength', 3), bare('running', 1)]);
      expect(hybridSwitch(both), isNull, reason: 'it already has both; no "Switch to Strength + running"');
      expect(hybridBalance(both, const [(goal: 'running', minutes: 20)])!.runDone, 1);
      expect(hybridSwitch(_plan([bare('strength', 3)]))!.label, 'Add running to my plan');
    });

    test('the stage is set by the slower side: lifting level or running plan', () {
      expect(hybridStageOf(0, null), 0);
      expect(hybridStageOf(4, 3), 0, reason: 'strong, but new to running');
      expect(hybridStageOf(1, 20), 0, reason: 'a runner who is new to lifting');
      expect(hybridStageOf(2, nonstop), 1);
      expect(hybridStageOf(3, nonstop), 1, reason: 'the longest run is still 30 minutes');
      expect(hybridStageOf(3, nonstop + longestRuns.indexWhere((m) => m >= 45)), 2);
    });

    test('one word per session kind', () {
      expect([for (final k in ['strength', 'endurance', 'mobility', 'hybrid', 'skill', null]) kindWord(k)], ['Lift', 'Run', 'Flex', 'Mix', 'Mix', 'Lift']);
    });
  });

  group('screen', () {
    testWidgets("a hybrid plan shows the week strip, this week's balance and every rule group", (tester) async {
      final mon = _monday();
      await _show(tester, tabForTest('hybrid', hybridPlan, logged: {mon}, goalByDay: {mon: 'strength'}));
      expect(find.text('Hybrid training'), findsWidgets);
      expect(find.text('Strength and running in one week.'), findsOneWidget);
      expect(find.text('Your hybrid week'), findsOneWidget);
      expect(find.text('Lift'), findsNWidgets(3));
      expect(find.text('Run'), findsOneWidget);
      expect(find.text('Rest'), findsNWidgets(3));
      expect(find.text('Strength: 1 of 3 sessions'), findsOneWidget);
      expect(find.text('Running: 0 of 1 run'), findsOneWidget);
      for (final g in ['What the research says', 'Levlofit tips', 'Safety', 'Go deeper in the Handbook', 'Sources']) {
        expect(find.text(g), findsOneWidget, reason: g);
      }
      expect(find.text(hybridNotReviewed), findsOneWidget);
      // Evidence tags: 9 cited (7 research and 2 safety lines), 1 experts differ, 1 limited, 8 tips.
      expect(find.text('Cited'), findsNWidgets(9));
      expect(find.text('Experts differ'), findsOneWidget);
      expect(find.text('Limited evidence'), findsOneWidget);
      expect(find.text('Levlofit tip'), findsNWidgets(8));
      expect(find.text('You are here'), findsOneWidget);
      // The hybrid plan offers no switch.
      expect(find.byType(FilledButton), findsNothing);
    });

    testWidgets('strength only: one orange action adds running, and it hands the goals on', (tester) async {
      List<String>? asked;
      await _show(tester, tabForTest('hybrid', strengthOnly, onSwitch: (g) => asked = g));
      expect(find.text('Add running to your strength plan'), findsOneWidget);
      expect(find.textContaining('Running is added to your goals for you.'), findsOneWidget);
      expect(find.text('Your hybrid week'), findsNothing);
      expect(find.byType(FilledButton), findsOneWidget);
      await tester.tap(find.widgetWithText(FilledButton, 'Add running to my plan'));
      expect(asked, ['strength', 'running']);
    });

    testWidgets('a plan with neither offers the preset and says it replaces the goals', (tester) async {
      List<String>? asked;
      await _show(tester, tabForTest('hybrid', yogaOnly, onSwitch: (g) => asked = g));
      expect(find.text('Train strength and running together'), findsOneWidget);
      expect(find.textContaining('replaces your current goals'), findsOneWidget);
      await tester.tap(find.widgetWithText(FilledButton, 'Switch to Strength + running'));
      expect(asked, ['strength', 'running']);
    });

    testWidgets('running waiting for a level says when it starts, with no button', (tester) async {
      await _show(tester, tabForTest('hybrid', waitingPlan));
      expect(find.text('Running is waiting'), findsOneWidget);
      expect(find.textContaining('It starts when Strength reaches Level 2.'), findsOneWidget);
      expect(find.byType(FilledButton), findsNothing);
    });

    testWidgets('six goals without both kinds: says to make room', (tester) async {
      final six = _plan([for (final g in ['a1', 'b1', 'c1', 'd1', 'e1', 'f1']) _goal(g, 'strength', 1)]);
      await _show(tester, tabForTest('hybrid', six));
      expect(find.text('Your plan has six goals'), findsOneWidget);
    });

    testWidgets('the sources list opens with full citations', (tester) async {
      await _show(tester, tabForTest('hybrid', hybridPlan));
      await tester.tap(find.text('Sources'));
      await tester.pump(const Duration(seconds: 1));
      expect(find.textContaining('doi:10.1007/s40279-021-01587-7'), findsOneWidget);
      expect(find.textContaining('doi:10.1136/bjsports-2020-102955'), findsOneWidget);
    });

    testWidgets('More lists Hybrid training under Training', (tester) async {
      await _show(tester, tabForTest('more', hybridPlan));
      expect(find.text('Hybrid training'), findsOneWidget);
    });

    testWidgets('Workout: a plan without both kinds gets a quiet link, a hybrid plan gets the card with its link', (tester) async {
      var opened = 0;
      await _show(tester, tabForTest('workout', yogaOnly, onOpenHybrid: () => opened++));
      await tester.scrollUntilVisible(find.text('Strength and running in one week'), 300, scrollable: find.byType(Scrollable).first);
      await tester.tap(find.text('Strength and running in one week'));
      expect(opened, 1);
      await _show(tester, tabForTest('workout', hybridPlan, onOpenHybrid: () => opened++));
      await tester.scrollUntilVisible(find.text('Open hybrid training'), 300, scrollable: find.byType(Scrollable).first);
      await tester.tap(find.text('Open hybrid training'));
      expect(opened, 2);
    });

    for (final dark in [false, true]) {
      for (final scale in [1.0, 1.5, 2.0]) {
        for (final plan in {'hybrid': hybridPlan, 'strength only': strengthOnly, 'waiting': waitingPlan}.entries) {
          testWidgets('lays out at 360 dp, ${scale}x text, ${dark ? 'dark' : 'light'}: ${plan.key}', (tester) async {
            await _show(tester, tabForTest('hybrid', plan.value), scale: scale, dark: dark);
            expect(tester.takeException(), isNull);
            await tester.tap(find.text('Sources'));
            await tester.pump(const Duration(seconds: 1));
            expect(tester.takeException(), isNull);
          });
        }
      }
    }
  });
}
