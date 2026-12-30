import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:levlo/coach_chat.dart' show coachWeekSheet;
import 'package:levlo/dashboard.dart';
import 'package:levlo/level.dart';
import 'package:levlo/main.dart' show prefs;
import 'package:levlo/session.dart' show clearable, clearedFlags, doctorFirst, lockedNotice;
import 'package:levlo/theme.dart';
import 'package:shared_preferences/shared_preferences.dart';

// Today on the level (redesign 2026-12-24). Three strength days: Monday, Wednesday and Friday.
Map<String, dynamic> _plan({bool hold = false}) => {
      'trainingDaysPerWeek': 3,
      if (hold) 'medicalHold': true,
      'goals': [
        {'goal': 'strength', 'name': 'Strength', 'kind': 'strength', 'startLevel': 1, 'sessionsPerWeek': 3, 'experience': 'beginner', 'status': 'active'},
      ],
      'nutrition': {'energyKcal': 2350, 'proteinG': 150, 'proteinPerKg': 2.0, 'maxSoyaChunksDryG': 50, 'excludedFoodTags': <String>[], 'supplements': <Map<String, dynamic>>[]},
      'review': [
        if (hold) {'level': 'stop', 'title': 'See a doctor first', 'why': 'Heart condition.', 'source': 'ACSM'},
      ],
      'sources': <String>[],
    };

final _wed = DateTime(2026, 12, 23, 9), _thu = DateTime(2026, 12, 24, 9), _fri = DateTime(2026, 12, 25, 9);
final _mon = DateTime(2026, 12, 21), _old = DateTime(2026, 11, 1);

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  GoogleFonts.config.allowRuntimeFetching = false;
  setUpAll(() async {
    SharedPreferences.setMockInitialValues({});
    prefs = await SharedPreferences.getInstance();
  });

  Future<void> show(WidgetTester tester, Widget today, {double width = 360, double scale = 1, bool dark = false}) async {
    tester.view.physicalSize = Size(width, 1800) * 2;
    tester.view.devicePixelRatio = 2;
    addTearDown(tester.view.reset);
    await tester.pumpWidget(MaterialApp(
      theme: dark ? darkTheme : lightTheme,
      builder: (context, child) => MediaQuery(data: MediaQuery.of(context).copyWith(textScaler: TextScaler.linear(scale)), child: child!),
      home: Scaffold(body: today),
    ));
    await tester.pumpAndSettle();
    expect(tester.takeException(), isNull);
  }

  double off(WidgetTester tester) => tester.widget<LevelField>(find.byType(LevelField)).off;
  LevelTone tone(WidgetTester tester) => tester.widget<LevelField>(find.byType(LevelField)).tone;

  testWidgets('training day: the plan in the heading, one button, three open steps', (tester) async {
    await show(tester, todayForTest(_plan(), logged: {_mon}, planSince: _old, now: _wed, facts: (today: null, yesterday: null, last: '12.5 kg × 10', eaten: const {})));
    expect(find.text('Strength today, 45\u00a0minutes'), findsOneWidget);
    expect(find.textContaining('comes first. Last time: 12.5\u00A0kg\u00A0×\u00A010.'), findsOneWidget);
    expect(find.text('Start workout'), findsOneWidget);
    expect(find.text('Only 25 min?'), findsOneWidget);
    expect(find.text('Move'), findsOneWidget);
    expect(find.text('1 of 3 sessions'), findsOneWidget);
    expect(tone(tester), LevelTone.today);
    expect(off(tester), 1);
    // Never on this page: weight, calories, streaks or a zero.
    for (final word in ['kcal', 'streak', 'BMI', 'EXP']) {
      expect(find.textContaining(word), findsNothing, reason: word);
    }
  });

  testWidgets('back from a finished session: the coach is asked again and the plan is read again (pain is saved after the session)', (tester) async {
    var asked = 0, read = 0;
    Widget today(Set<DateTime> logged) => todayForTest(_plan(), logged: logged, planSince: _old, now: _wed, onPlanChanged: () => read++, checkins: (
          due: () async {
            asked++;
            return null;
          },
          answer: (_, _) async => throw StateError('not asked'),
          dismiss: (_) async {},
          rebuild: () async {},
        ));
    for (final finished in [false, true]) {
      await show(tester, today({_mon}));
      final before = asked;
      await tester.tap(find.textContaining(RegExp(r'^(Start workout|Continue)$')));
      await tester.pump();
      await tester.pump(const Duration(seconds: 1)); // the session's picture placeholder never settles
      await tester.pumpWidget(MaterialApp(theme: lightTheme, builder: (context, child) => MediaQuery(data: MediaQuery.of(context).copyWith(textScaler: TextScaler.noScaling), child: child!), home: Scaffold(body: today({_mon, if (finished) DateTime(2026, 12, 23)}))));
      tester.state<NavigatorState>(find.byType(Navigator).first).pop();
      await tester.pumpAndSettle();
      expect((asked - before, read), finished ? (1, 1) : (0, 0));
    }
  });

  testWidgets('each step ticks what is logged; Recover offers more than a good night', (tester) async {
    final habits = <String>[], minutes = <int?>[];
    await show(tester, todayForTest(_plan(), logged: {_mon}, planSince: _old, now: _wed, onHabit: habits.add, onToggleToday: (g, m) async {
      minutes.add(m);
      return true;
    }));
    await tester.tap(find.bySemanticsLabel('Mark Eat done'));
    await tester.tap(find.bySemanticsLabel('Mark Move done'));
    expect(habits, ['protein']);
    expect(minutes, [45], reason: 'a tick without a session logs the planned length');
    await tester.tap(find.bySemanticsLabel('Mark Recover done'));
    await tester.pumpAndSettle();
    expect(find.text('How is today going?'), findsOneWidget, reason: 'the daily check-in is on the page, not inside this sheet');
    await tester.tap(find.text('I stretched for a few minutes'));
    expect(habits, ['protein', 'mobility']);
  });

  testWidgets('a finished day is level and has nothing left to press', (tester) async {
    final d = DateTime(2026, 12, 23);
    await show(tester, todayForTest(_plan(), logged: {_mon, d}, habits: {(d, 'protein'), (d, 'sleep')}, planSince: _old, now: _wed));
    expect(find.text('Level. That is today done.'), findsOneWidget);
    expect(find.text('Nothing left to do here. Next: Strength on Friday.'), findsOneWidget);
    expect(off(tester), 0);
    expect(find.byType(LevelButton), findsNothing);
  });

  testWidgets('removing a logged session asks first', (tester) async {
    var calls = 0;
    final d = DateTime(2026, 12, 23);
    await show(tester, todayForTest(_plan(), logged: {d}, planSince: _old, now: _wed, onToggleToday: (_, _) async {
      calls++;
      return true;
    }));
    await tester.tap(find.bySemanticsLabel('Move, done'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Keep it'));
    await tester.pumpAndSettle();
    expect(calls, 0);
    await tester.tap(find.bySemanticsLabel('Move, done'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Remove'));
    await tester.pumpAndSettle();
    expect(calls, 1);
  });

  testWidgets('rest day: green, counted as kept, with a way to move', (tester) async {
    await show(tester, todayForTest(_plan(), logged: {_mon, DateTime(2026, 12, 23)}, planSince: _old, now: _thu));
    expect(find.text('Rest is the plan today'), findsOneWidget);
    expect(find.textContaining('Next: Strength tomorrow.'), findsOneWidget);
    expect(find.text('I feel like moving'), findsOneWidget);
    expect(find.bySemanticsLabel('Rest, done'), findsOneWidget);
    expect(find.bySemanticsLabel('Tuesday, rested'), findsOneWidget);
    expect(tone(tester), LevelTone.food);
  });

  testWidgets('a rest day before the first session: how we start, not how a body recovers', (tester) async {
    await show(tester, todayForTest(_plan(), planSince: _wed, now: _thu));
    expect(find.textContaining('that is how we start'), findsOneWidget);
    expect(find.textContaining('adapts between sessions'), findsNothing);
  });

  testWidgets('joined on a rest day: a light start is offered, never on a medical hold', (tester) async {
    await show(tester, todayForTest(_plan(), planSince: _thu, now: _thu));
    expect(find.text('Start light today, or rest'), findsOneWidget);
    expect(find.text('Start 25 minutes'), findsOneWidget);
    await show(tester, todayForTest({..._plan(), 'medicalHold': true}, planSince: _thu, now: _thu));
    expect(find.text('Rest is the plan today'), findsOneWidget);
    expect(find.text('Start 25 minutes'), findsNothing);
  });

  testWidgets('the day after a miss: a smaller start, and no scolding', (tester) async {
    // Two sessions a week for five weeks: one missed every week, and every week kept.
    final logged = {for (var w = 1; w <= 5; w++) for (final d in [0, 2]) DateTime(2026, 12, 21 - 7 * w + d), _mon};
    await show(tester, todayForTest(_plan(), logged: logged, planSince: _old, now: _fri));
    expect(find.text('Start small today.'), findsOneWidget);
    expect(find.text('Strength, 25 minutes is enough'), findsOneWidget, reason: 'the same number as the button');
    expect(find.text('All 45 minutes'), findsOneWidget);
    expect(find.text('A short session is enough. Nothing from Wednesday is added on top.'), findsOneWidget);
    expect(find.text('Start 25 minutes'), findsOneWidget);
    expect(find.text('Five weeks kept. One missed day a week never breaks it.'), findsOneWidget);
    expect(find.bySemanticsLabel('Wednesday, missed'), findsOneWidget);
    expect(find.text('I am unwell'), findsNothing, reason: 'two choices, never three');
  });

  testWidgets('a session done on another day of the week is not a miss', (tester) async {
    await show(tester, todayForTest(_plan(), logged: {_mon, DateTime(2026, 12, 22)}, planSince: _old, now: _fri));
    expect(find.text('Start small today.'), findsNothing);
    expect(find.text('Start workout'), findsOneWidget);
    expect(find.bySemanticsLabel('Wednesday, missed'), findsNothing);
  });

  testWidgets('after a long break: welcome, a lighter start, and unwell goes to the coach', (tester) async {
    final asked = <String>[];
    await show(tester, todayForTest(_plan(), logged: {DateTime(2026, 12, 3)}, planSince: _old, now: _wed, onAskCoach: asked.add));
    expect(find.text('Good to see you. Start small today.'), findsOneWidget);
    expect(find.textContaining('Your last session was 20 days ago. Go lighter than last time'), findsOneWidget);
    expect(find.textContaining('Switch to'), findsNothing, reason: 'the fewer-days offer waits');
    await tester.tap(find.text('I am unwell'));
    expect(asked.single, contains('unwell'));
  });

  testWidgets('a new plan: an easy first session, and no miss from before it', (tester) async {
    await show(tester, todayForTest(_plan(), planSince: DateTime(2026, 12, 22), now: _wed));
    expect(find.textContaining('Your first session. It is easy on purpose'), findsOneWidget);
    expect(find.textContaining('slipped'), findsNothing);
  });

  testWidgets('what was agreed stands on Today, but not over pain, a pregnancy or a doctor\'s hold', (tester) async {
    final talks = [{'kind': 'weekly_review', 'created_at': '2026-12-21T06:00:00Z', 'answered_at': '2026-12-21T06:05:00Z', 'dismissed_at': null, 'answers': {'focus': '3 sessions.'}}];
    Finder agreed() => find.text('What we agreed: 3 sessions.');
    await show(tester, todayForTest(_plan(), logged: {_mon}, planSince: _old, now: _wed, talks: talks));
    expect(agreed(), findsOneWidget);
    for (final (plan, profile) in [
      (_plan(), const {'recent_pain': true}),
      (_plan(), const {'health_flags': ['pregnancy']}),
      ({..._plan(), 'medicalHold': true}, const <String, dynamic>{}),
    ]) {
      await tester.pumpWidget(const SizedBox());
      await show(tester, todayForTest(plan, logged: {_mon}, planSince: _old, now: _wed, talks: talks, profile: profile));
      expect(agreed(), findsNothing);
      expect(find.textContaining('We look back at your week'), findsOneWidget);
    }
  });

  testWidgets('medical hold: the safety note leads, and nothing pushes', (tester) async {
    await show(tester, todayForTest(_plan(hold: true), logged: {DateTime(2026, 12, 18)}, planSince: _old, now: _fri, facts: (today: null, yesterday: {'workout': 'skipped'}, last: '40 kg × 5', eaten: const {})));
    expect(find.text('See a doctor first. Light only until they have cleared you.'), findsOneWidget);
    expect(find.text('See a doctor first. Tap for why.'), findsOneWidget);
    expect(find.textContaining('slipped'), findsNothing);
    expect(find.textContaining('40 kg'), findsNothing);
    expect(tester.getTopLeft(find.text('See a doctor first. Tap for why.')).dy, lessThan(tester.getTopLeft(find.text('Move')).dy));
  });

  testWidgets('warning signs lock every session, on Today and on Train, until a doctor has cleared them', (tester) async {
    for (final flag in ['chest_pain', 'dizziness', 'breathless', 'supervised_only']) {
      for (final day in [_wed, _thu]) { // a training day and a rest day
        await tester.pumpWidget(const SizedBox());
        await show(tester, todayForTest(_plan(hold: true), logged: {_mon}, planSince: _old, now: day, profile: {'health_flags': [flag]}));
        expect(find.text(lockedNotice), findsOneWidget, reason: flag);
        expect(find.text('A doctor has cleared me'), findsOneWidget);
        for (final way in ['Start workout', 'Continue', 'Only 25 min?', 'Start 25 minutes', 'I feel like moving']) {
          expect(find.text(way), findsNothing, reason: '$flag: $way');
        }
        expect(find.bySemanticsLabel('Mark Move done'), findsNothing);
        expect(find.textContaining('Every session counts'), findsNothing);
        expect(find.textContaining('sessions'), findsOneWidget, reason: 'only the lock line itself');
      }
      await tester.pumpWidget(const SizedBox());
      // Seven sessions a week: today is a training day whatever day the test runs. Its pictures keep loading, so no settle.
      await tester.pumpWidget(MaterialApp(home: Scaffold(body: tabForTest('workout', {..._plan(hold: true), 'trainingDaysPerWeek': 7, 'goals': [{...(_plan()['goals'] as List).first as Map<String, dynamic>, 'sessionsPerWeek': 7}]}, flags: [flag]))));
      await tester.pump(const Duration(seconds: 1));
      expect(find.text('View session'), findsOneWidget, reason: 'to read and show the doctor');
      expect(find.text(lockedNotice), findsOneWidget);
      expect(find.text('A doctor has cleared me'), findsOneWidget);
      expect(find.text('Start workout'), findsNothing);
    }
    // A day without a session says it too, never "walk, stretch".
    await tester.pumpWidget(MaterialApp(home: Scaffold(body: tabForTest('workout', {..._plan(hold: true), 'goals': <Map<String, dynamic>>[]}, flags: const ['dizziness']))));
    await tester.pump(const Duration(seconds: 1));
    expect(find.text(lockedNotice), findsOneWidget);
    expect(find.textContaining('Walk, stretch'), findsNothing);
    // A long-term condition keeps its light sessions.
    await tester.pumpWidget(const SizedBox());
    await show(tester, todayForTest(_plan(hold: true), logged: {_mon}, planSince: _old, now: _wed, profile: const {'health_flags': ['diabetes']}));
    expect(find.text('Start workout'), findsOneWidget);
    expect(find.text('A doctor has cleared me'), findsNothing);
  });

  testWidgets('light training has a way up: the doctor question, with food asked apart', (tester) async {
    Future<void> train(List<String> flags) async {
      await tester.pumpWidget(const SizedBox());
      await tester.pumpWidget(MaterialApp(home: Scaffold(body: tabForTest('workout', {..._plan(hold: true), 'trainingDaysPerWeek': 7, 'goals': [{...(_plan()['goals'] as List).first as Map<String, dynamic>, 'sessionsPerWeek': 7}]}, flags: flags))));
      await tester.pump(const Duration(seconds: 1));
    }

    const ask = 'My doctor allows normal training';
    await train(['diabetes']);
    expect(find.text(ask), findsOneWidget);
    await tester.tap(find.text(ask));
    await tester.pump(const Duration(seconds: 1));
    expect(find.text('What does your doctor allow?'), findsOneWidget);
    expect(find.text('Normal training'), findsOneWidget);
    await tester.tap(find.text('Not yet'));
    await tester.pump(const Duration(seconds: 1));
    expect(find.text(ask), findsOneWidget);
    for (final flags in [['chest_pain'], ['unplanned_loss'], ['diabetes', 'dizziness']]) {
      await train(flags);
      expect(find.text(ask), findsNothing, reason: '$flags');
    }
    // A day without a session shows it too.
    await tester.pumpWidget(const SizedBox());
    await tester.pumpWidget(MaterialApp(home: Scaffold(body: tabForTest('workout', {..._plan(hold: true), 'goals': <Map<String, dynamic>>[]}, flags: const ['diabetes']))));
    await tester.pump(const Duration(seconds: 1));
    expect(find.text(ask), findsOneWidget);
    expect(clearable(['diabetes', 'pregnancy'], 24), ['diabetes']);
    expect(clearable([], 42), ['high_bmi']);
    expect(clearable(['diabetes'], 16), isEmpty);
    expect(clearable(['diabetes', 'chest_pain'], 24), isEmpty);
  });

  testWidgets('"not yet" changes nothing; what the doctor allowed decides which answers stay', (tester) async {
    await show(tester, todayForTest(_plan(hold: true), logged: {_mon}, planSince: _old, now: _wed, profile: const {'health_flags': ['chest_pain']}));
    await tester.tap(find.text('A doctor has cleared me'));
    await tester.pumpAndSettle();
    expect(find.text('Light training only'), findsOneWidget);
    await tester.tap(find.text('I have not been yet'));
    await tester.pumpAndSettle();
    expect(find.text(lockedNotice), findsOneWidget);
    expect(clearedFlags(['chest_pain', 'diabetes', 'dizziness'], lightOnly: false), ['diabetes']);
    expect(clearedFlags(['chest_pain'], lightOnly: true), ['other_medical']);
    expect(clearedFlags(['breathless', 'other_medical'], lightOnly: true), ['other_medical']);
    expect(doctorFirst(clearedFlags(['supervised_only'], lightOnly: true)), isFalse);
  });

  testWidgets('a rest day offers no moving and no walk to someone with warning signs', (tester) async {
    for (final (flag, offered) in [('dizziness', findsNothing), ('diabetes', findsOneWidget)]) {
      await tester.pumpWidget(const SizedBox());
      await show(tester, todayForTest(_plan(hold: true), logged: {_mon}, planSince: _old, now: _thu, profile: {'health_flags': [flag]}));
      expect(find.text('I feel like moving'), offered);
      expect(find.textContaining('easy walk'), offered);
    }
  });

  testWidgets('yesterday\'s check-in changes today\'s line; recent pain replaces it', (tester) async {
    const sore = (today: null, yesterday: {'soreness': 3}, last: null, eaten: <String>{});
    await show(tester, todayForTest(_plan(), logged: {_mon}, planSince: _old, now: _wed, facts: sore));
    expect(find.textContaining('Yesterday you were very sore. Go lighter today'), findsOneWidget);
    await show(tester, todayForTest(_plan(), logged: {_mon}, planSince: _old, now: _wed, facts: sore, profile: const {'recent_pain': true}));
    expect(find.textContaining('Go lighter today'), findsNothing);
    expect(find.textContaining('Stop any move that hurts'), findsOneWidget);
  });

  testWidgets('after a bad night the lighter session is the plan, and the full one is a choice', (tester) async {
    const tired = (today: null, yesterday: {'sleep': 1}, last: null, eaten: <String>{});
    await show(tester, todayForTest(_plan(), logged: {_mon}, planSince: _old, now: _wed, facts: tired));
    expect(find.textContaining('Your session is set that way'), findsOneWidget);
    expect(find.text('Full session'), findsOneWidget);
    await show(tester, todayForTest(_plan(), logged: {_mon}, planSince: _old, now: _wed));
    expect(find.text('Full session'), findsNothing);
  });

  testWidgets('a rough check-in today: the coach reads out the lighter session too, and the full one once they choose it', (tester) async {
    // The real date, as the session itself uses it; seven training days, so today is always one.
    final now = DateTime.now(), plan = {..._plan(), 'trainingDaysPerWeek': 7}..['goals'] = [{...(_plan()['goals'] as List).first as Map<String, dynamic>, 'sessionsPerWeek': 7}];
    String today() => coachWeekSheet!.split(RegExp(r'\n(?=[A-Z]{3} )')).firstWhere((d) => d.contains('(today)'));
    await show(tester, todayForTest(plan, logged: {for (var i = 1; i <= 8; i++) DateTime(now.year, now.month, now.day - i)}, planSince: _old, now: now, facts: (today: {'soreness': 3}, yesterday: null, last: null, eaten: const {})));
    expect(find.text('Full session'), findsOneWidget);
    expect(today(), contains('3 or more left'));
    expect(coachWeekSheet!.replaceFirst(today(), ''), isNot(contains('3 or more left')), reason: 'the other days stay as planned');
  });

  testWidgets('a weigh-in is asked for on a morning it is due, and never over pain', (tester) async {
    final plan = {..._plan(), 'weightGoal': 'cut'}, morning = DateTime(_wed.year, _wed.month, _wed.day, 7);
    await show(tester, todayForTest(plan, logged: {_mon}, planSince: _old, now: morning, weighed: [DateTime(_wed.year, _wed.month, _wed.day - 3)]));
    expect(find.text('Weigh in this morning'), findsOneWidget);
    await tester.pumpWidget(const SizedBox());
    await show(tester, todayForTest(plan, logged: {_mon}, planSince: _old, now: morning, weighed: [_wed]));
    expect(find.text('Weigh in this morning'), findsNothing);
    await show(tester, todayForTest(plan, logged: {_mon}, planSince: _old, now: morning, weighed: [DateTime(_wed.year, _wed.month, _wed.day - 3)], profile: const {'recent_pain': true}));
    expect(find.text('Weigh in this morning'), findsNothing);
  });

  test('the week: an extra session covers a missed day, and days before joining are not judged', () {
    const k = DayMark.kept, r = DayMark.rest, m = DayMark.missed, n = DayMark.now, o = DayMark.open, b = DayMark.before;
    expect(weekMarksForTest({_mon}, {1, 3, 5}, _fri), [k, r, m, r, n, o, o]);
    expect(weekMarksForTest({_mon, DateTime(2026, 12, 24)}, {1, 3, 5}, _fri), [k, r, r, k, n, o, o]);
    expect(weekMarksForTest({_mon, DateTime(2026, 12, 22)}, {1, 3, 5}, _fri), [k, k, r, r, n, o, o], reason: 'done a day early');
    expect(weekMarksForTest({DateTime(2026, 12, 22)}, {1, 3, 5}, _fri), [r, k, m, r, n, o, o], reason: 'one session covers one');
    expect(weekMarksForTest({}, {1, 3, 5}, _fri, since: DateTime(2026, 12, 24, 18)), [b, b, b, r, n, o, o]);
  });

  for (final dark in [false, true]) {
    for (final (name, now) in [('training', _wed), ('rest', _thu), ('comeback', _fri)]) {
      testWidgets('$name day fits 320 dp at 200 % text, ${dark ? 'dark' : 'light'}', (tester) async {
        await show(tester, todayForTest(_plan(), logged: {_mon}, planSince: _old, now: now), width: 320, scale: 2, dark: dark);
        await tester.drag(find.byType(Scrollable).first, const Offset(0, -2000));
        await tester.pumpAndSettle();
        expect(tester.takeException(), isNull);
      });
    }
  }

  testWidgets('the clock stays readable: dark on orange, and on the page once it has scrolled up', (tester) async {
    await show(tester, todayForTest(_plan(), logged: {_mon}, planSince: _old, now: _wed));
    AnnotatedRegion<SystemUiOverlayStyle> bar() => tester.widget(find.descendant(of: find.byType(LevelPage), matching: find.byType(AnnotatedRegion<SystemUiOverlayStyle>)));
    expect(bar().value.statusBarIconBrightness, Brightness.dark);
    await show(tester, todayForTest(_plan(), logged: {_mon}, planSince: _old, now: _wed), dark: true);
    expect(bar().value.statusBarIconBrightness, Brightness.dark);
  });

  testWidgets('Eat and Recover say the next step of this day, and a doctor\'s meals stay the doctor\'s', (tester) async {
    const meals = {'Breakfast': 'poha and curd', 'Lunch': 'rotis, dal and salad'};
    const facts = (today: {'sleep': 2, 'energy': 4}, yesterday: null, last: null, eaten: {'breakfast'});
    await show(tester, todayForTest(_plan(), meals: meals, logged: {_mon}, planSince: _old, now: _wed, facts: facts), width: 320, scale: 1.3);
    expect(find.text('Lunch next: rotis, dal and salad.'), findsOneWidget);
    expect(find.textContaining('A nap early in the afternoon'), findsOneWidget, reason: 'said once: by the coach, not by Recover as well');
    expect(find.text('Told the coach how today went'), findsOneWidget);
    expect(find.textContaining('30 minutes earlier tonight'), findsOneWidget);
    final kidney = {..._plan(), 'review': [{'id': 'kidney_protein', 'level': 'stop', 'title': 'Kidney disease', 'why': 'Protein.', 'source': 'KDIGO'}]};
    await show(tester, todayForTest(kidney, meals: meals, logged: {_mon}, planSince: _old, now: _wed, facts: facts));
    expect(find.text('The meals your doctor or dietitian gave you'), findsOneWidget);
    expect(find.textContaining('Lunch next'), findsNothing);
  });
}
