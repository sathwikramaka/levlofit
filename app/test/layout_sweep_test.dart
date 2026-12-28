import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:levlo/dashboard.dart';
import 'package:levlo/main.dart' show prefs;
import 'package:levlo/reminders.dart' show Reminders;
import 'package:levlo/run_plan.dart';
import 'package:levlo/run_screen.dart';
import 'package:levlo/theme.dart';
import 'package:shared_preferences/shared_preferences.dart';

// Layout sweep: every screen the test hooks can render, at the narrowest supported width (320 dp) and the largest text
// (200%), in both themes. A RenderFlex overflow or any thrown error fails the test. Found by running Workout at 2x
// text: the day picker's fixed 60 dp cells overflowed (fixed in 1.1.9).
Map<String, dynamic> _goal(String goal, String kind, int sessions, {String status = 'active'}) => {
      'goal': goal,
      'name': goal[0].toUpperCase() + goal.substring(1),
      'kind': kind,
      'startLevel': 1,
      'experience': 'beginner',
      'sessionsPerWeek': sessions,
      'addOnBlocksPerWeek': 0,
      'status': status,
      'unlockWhen': 'Strength reaches Level 2',
    };

final _plan = <String, dynamic>{
  'trainingDaysPerWeek': 4,
  'extraStrengthSessions': 0,
  'strengthAddOns': 0,
  'goals': [_goal('strength', 'strength', 3), _goal('running', 'endurance', 1)],
  'phase': {'id': 'foundation', 'title': 'Foundation phase', 'why': 'Basics first.', 'source': 'Curriculum'},
  'roadmap': {
    'intro': 'Start with the basics.',
    'steps': [
      {'title': 'Learn the patterns', 'focus': 'Squat, hinge, push, pull.', 'moveOnWhen': 'Clean reps on all four.'},
    ],
  },
  'nutrition': {
    'energyKcal': 2350,
    'proteinG': 150,
    'proteinPerKg': 2.0,
    'maxSoyaChunksDryG': 50,
    'excludedFoodTags': <String>['beef', 'pork'],
    'supplements': <Map<String, dynamic>>[],
  },
  'bmi': {'value': 22.4, 'category': 'normal'},
  'review': <Map<String, dynamic>>[
    {'level': 'change', 'title': 'Cutting became maintenance', 'why': 'BMI under 18.', 'source': 'Misra 2009'},
  ],
  'sources': ['WHO 2020', 'ISSN 2017'],
};

// Three strength goals in the same sessions and a run (plan engine 3.15), stored by an older engine so the update card shows too.
final _sharedPlan = <String, dynamic>{
  ..._plan,
  'engineVersion': '3.14.0',
  'goals': [
    {..._goal('calisthenics', 'strength', 3), 'startLevel': 2, 'blend': [_goal('bodybuilding', 'strength', 0), _goal('powerlifting', 'strength', 0)]},
    {..._goal('bodybuilding', 'strength', 0), 'within': 'calisthenics'},
    {..._goal('powerlifting', 'strength', 0), 'within': 'calisthenics'},
    _goal('running', 'endurance', 1),
  ],
};

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  GoogleFonts.config.allowRuntimeFetching = false;
  setUpAll(() async {
    SharedPreferences.setMockInitialValues({});
    prefs = await SharedPreferences.getInstance();
    // The loaded Reminders screen with every part open; without it the sweep only saw "could not be loaded".
    Reminders.prefsOverride = (enabled: true, workout: const TimeOfDay(hour: 18, minute: 0), waterEveryH: 2, weighInWeekday: 3, waterWindow: null);
  });

  Future<void> sweep(WidgetTester tester, Widget page, {required double scale, required bool dark}) async {
    tester.view.physicalSize = const Size(320, 640) * 2;
    tester.view.devicePixelRatio = 2;
    addTearDown(tester.view.reset);
    // Print every framework error in full (it names the widget and its file) before the test records it.
    final previous = FlutterError.onError;
    FlutterError.onError = (d) {
      FlutterError.dumpErrorToConsole(d, forceReport: true);
      previous?.call(d);
    };
    addTearDown(() => FlutterError.onError = previous);
    await tester.pumpWidget(MaterialApp(
      theme: dark ? darkTheme : lightTheme,
      builder: (context, child) => MediaQuery(data: MediaQuery.of(context).copyWith(textScaler: TextScaler.linear(scale)), child: child!),
      home: page,
    ));
    await tester.pump(const Duration(seconds: 2));
    expect(tester.takeException(), isNull, reason: 'first frame');
    final list = find.byType(Scrollable).first;
    var last = -1.0;
    for (var i = 0; i < 60; i++) {
      await tester.drag(list, const Offset(0, -500));
      await tester.pump(const Duration(milliseconds: 300));
      expect(tester.takeException(), isNull, reason: 'after scroll ${i + 1}');
      final at = tester.state<ScrollableState>(list).position.pixels;
      if (at == last) break; // the end of the page
      last = at;
    }
  }

  for (final dark in [false, true]) {
    for (final scale in [1.0, 2.0]) {
      for (final tab in ['workout', 'hybrid', 'more', 'hydration', 'habits', 'foods', 'reminders', 'settings']) {
        testWidgets('$tab at 320 dp, ${scale}x text, ${dark ? 'dark' : 'light'}', (tester) => sweep(tester, tabForTest(tab, _plan), scale: scale, dark: dark));
      }
      testWidgets('workout with shared goals at 320 dp, ${scale}x text, ${dark ? 'dark' : 'light'}', (tester) => sweep(tester, tabForTest('workout', _sharedPlan), scale: scale, dark: dark));
      testWidgets('Today at 320 dp, ${scale}x text, ${dark ? 'dark' : 'light'}', (tester) => sweep(tester, Scaffold(body: todayForTest(_plan)), scale: scale, dark: dark));
      testWidgets('Guided run at 320 dp, ${scale}x text, ${dark ? 'dark' : 'light'}', (tester) async {
        await sweep(tester, RunScreen(run: runSteps[1]), scale: scale, dark: dark);
        await tester.drag(find.byType(Scrollable).first, const Offset(0, 5000));
        await tester.pump(const Duration(seconds: 2));
        await tester.tap(find.text('Start'));
        await tester.pump(const Duration(milliseconds: 600));
        expect(tester.takeException(), isNull, reason: 'running');
        await tester.pumpWidget(const SizedBox());
        await prefs.clear();
      });
    }
  }
}
