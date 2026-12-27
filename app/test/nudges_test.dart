import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:levlo/coach_nudges.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:levlo/dashboard.dart';
import 'package:levlo/main.dart' as app;
import 'package:levlo/reminders.dart';
import 'package:shared_preferences/shared_preferences.dart';

void main() {
  Nudge nudge(NudgeKind k, int day) => (at: DateTime(2027, 1, 4 + day, 7, 30), kind: k, title: 'Asha, rest day | today', body: 'b', buttons: const []);

  test('an unopened message leaves when the next one comes, or after 10 hours', () {
    final l = [nudge(NudgeKind.morning, 0), (at: DateTime(2027, 1, 4, 13), kind: NudgeKind.workout, title: 't', body: 'b', buttons: const <String>[]), nudge(NudgeKind.morning, 1)];
    expect([for (var i = 0; i < 3; i++) nudgeStays(l, i).inMinutes], [330, 600, 600]);
  });


  test('coach messages: a week of every kind has its own ids, clear of the fixed and own reminders', () {
    final ids = [for (var d = 0; d < 7; d++) for (final k in NudgeKind.values) nudgeId(nudge(k, d))];
    expect(ids.toSet().length, ids.length);
    expect(ids.every((id) => isReminderId(id) && isNudgeId(id) && !isCustomReminderId(id)), isTrue);
    expect(slotsFor((enabled: true, workout: null, waterEveryH: 1, weighInWeekday: 1, waterWindow: (from: 0, to: 23))).any((s) => isNudgeId(s.id)), isFalse);
  });

  test('a tapped message says its kind, whatever a name or food holds; one from an older version still says its title', () {
    expect(payloadTitle(nudgeKey(nudge(NudgeKind.dinner, 0), 'Asia/Kolkata')), 'coach:dinner');
    const old = (id: 400, weekday: 7, hour: 19, minute: 0, title: recapTitle, body: 'b');
    expect(payloadTitle(slotKey(old, ReminderTiming.exact, 'Asia/Kolkata')), recapTitle);
    expect(payloadTitle('lvtest|alarmClock|7|30'), isNull);
    expect(payloadTitle(null), isNull);
    final workout = nudgeKey(nudge(NudgeKind.workout, 0), 'Asia/Kolkata');
    expect([tapTarget(workout, null), tapTarget(workout, 'short'), tapTarget(null, 'start')], ['coach:workout', 'coach:workout:short', null]);
  });

  test('nothing saved yet: the workout message comes when they said they train', () {
    expect(firstPrefs('early_morning').workout, const TimeOfDay(hour: 6, minute: 0));
    expect(firstPrefs('night').workout, const TimeOfDay(hour: 20, minute: 30));
    expect((firstPrefs('varies'), firstPrefs(null)), (defaultPrefs, defaultPrefs));
  });

  test('the date is part of what a message stands for, so next week\'s never passes for this week\'s', () {
    expect(nudgeKey(nudge(NudgeKind.morning, 0), 'z'), isNot(nudgeKey(nudge(NudgeKind.morning, 7), 'z')));
  });

  testWidgets('settings: number a day, kinds and quiet hours are the person\'s, kept on the phone, and fit a small phone', (tester) async {
    GoogleFonts.config.allowRuntimeFetching = false;
    SharedPreferences.setMockInitialValues({'notifications_asked': true});
    app.prefs = await SharedPreferences.getInstance();
    Reminders.prefsOverride = defaultPrefs;
    addTearDown(() => Reminders.prefsOverride = null);
    tester.view.physicalSize = const Size(320, 3200);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);
    await tester.pumpWidget(MaterialApp(home: MediaQuery.withClampedTextScaling(minScaleFactor: 1.3, child: tabForTest('reminders', const {'trainingDaysPerWeek': 3, 'goals': []}))));
    await tester.pumpAndSettle();
    expect(tester.widget<ChoiceChip>(find.widgetWithText(ChoiceChip, '2')).selected, isTrue, reason: 'two a day by default');
    for (final (label, _) in nudgeLabels.values) {
      expect(find.text(label), findsOneWidget);
    }
    await tester.tap(find.widgetWithText(ChoiceChip, '3'));
    await tester.tap(find.bySemanticsLabel('Lunch').last);
    await tester.pumpAndSettle();
    expect(loadNudgePrefs().perDay, 3);
    expect(loadNudgePrefs().off, {NudgeKind.lunch});
    await saveNudgePrefs((off: const {}, times: const {}, perDay: 1, from: 8, to: 19));
    expect(loadNudgePrefs().to, 19);
    expect(tester.takeException(), isNull);
  });

  test('older switches carry over: no recap means no weekly check-in, meal nudges on means room for them', () async {
    await app.prefs.clear();
    await app.prefs.setBool('remind_recap', false);
    await app.prefs.setBool('remind_meals', true);
    expect((loadNudgePrefs().off.single, loadNudgePrefs().perDay), (NudgeKind.weekly, maxNudgesPerDay));
  });
}
