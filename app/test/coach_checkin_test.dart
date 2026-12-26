// Coach check-ins on Today (coach_checkin.dart) with a fake server: nothing shows when the coach has no question,
// a card from the server is drawn as sent, answers go back by question id, and a plan-changing answer rebuilds the plan.
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:levlo/coach_checkin.dart';

void main() {
  CoachCheckin card({String kind = 'week_one'}) => {
        'id': 7,
        'kind': kind,
        'title': 'How did your first week go?',
        'intro': 'Three answers so your sessions fit your real week.',
        'reason': 'You have logged 3 workouts.',
        'questions': [
          {'id': 'length', 'text': 'Was the session length right?', 'type': 'choice', 'optional': true, 'options': [
            {'value': 'right', 'label': 'About right'},
            {'value': 'too_long', 'label': 'Too long'},
          ]},
          {'id': 'waist', 'text': 'Waist at the navel', 'type': 'number', 'unit': 'cm', 'min': 40, 'max': 200, 'optional': true},
        ],
      };

  Future<({List<Map<String, Object?>> answers, List<int> dismissed, List<bool> rebuilt, List<bool> changed})> pump(
    WidgetTester tester, {
    CoachCheckin? due,
    bool rebuild = false,
  }) async {
    final answers = <Map<String, Object?>>[];
    final dismissed = <int>[];
    final rebuilt = <bool>[];
    final changed = <bool>[];
    final CoachCheckinApi api = (
      due: () async => due,
      answer: (id, a) async {
        answers.add(a);
        return (note: 'Saved. Your sessions are now 30 minutes.', rebuild: rebuild, next: null);
      },
      dismiss: (id) async => dismissed.add(id),
      rebuild: () async => rebuilt.add(true),
    );
    await tester.pumpWidget(MaterialApp(home: Scaffold(body: ListView(children: [CoachCheckinCard(api: api, onPlanChanged: () => changed.add(true))]))));
    await tester.pumpAndSettle();
    return (answers: answers, dismissed: dismissed, rebuilt: rebuilt, changed: changed);
  }

  testWidgets('no question from the coach: nothing on Today', (tester) async {
    await pump(tester);
    expect(find.text('From your coach'), findsNothing);
    expect(tester.takeException(), isNull);
  });

  testWidgets('the card shows the title and why now; answers go back by question id and the plan is rebuilt', (tester) async {
    final r = await pump(tester, due: card(), rebuild: true);
    expect(find.text('How did your first week go?'), findsOneWidget);
    expect(find.text('You have logged 3 workouts.'), findsOneWidget);
    await tester.tap(find.text('Answer'));
    await tester.pumpAndSettle();
    // One question at a time; the answer stays in the talk and can be changed.
    expect(find.text('Waist at the navel'), findsNothing);
    await tester.tap(find.text('About right'));
    await tester.pumpAndSettle();
    expect(find.text('Too long'), findsNothing);
    await tester.tap(find.text('About right'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Too long'));
    await tester.pumpAndSettle();
    await tester.enterText(find.byType(TextField), '840');
    await tester.pump();
    await tester.tap(find.text('Next'));
    await tester.pumpAndSettle();
    expect(find.textContaining('enter 40 to 200 cm'), findsOneWidget, reason: 'said right there');
    await tester.enterText(find.byType(TextField), '84');
    await tester.pump();
    await tester.tap(find.text('Next'));
    await tester.pumpAndSettle();
    expect(find.text('84 cm'), findsOneWidget);
    await tester.tap(find.text('Send'));
    await tester.pumpAndSettle();
    expect(r.answers.single, {'length': 'too_long', 'waist': 84});
    // The reply is read in the sheet first; the plan is rebuilt once it is closed.
    expect(find.text('Saved. Your sessions are now 30 minutes.'), findsOneWidget);
    expect(r.rebuilt, isEmpty);
    await tester.tap(find.text('Got it'));
    await tester.pumpAndSettle();
    expect(r.rebuilt, [true]);
    expect(r.changed, [true]);
    expect(find.text('From your coach'), findsNothing);
  });

  testWidgets('a weekly review reads Today again without a new plan', (tester) async {
    final r = await pump(tester, due: card(kind: 'weekly_review'));
    await tester.tap(find.text('Answer'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Skip'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Skip'));
    await tester.pumpAndSettle();
    expect(find.text('Skipped'), findsNWidgets(2));
    await tester.tap(find.text('Send'));
    await tester.pumpAndSettle();
    expect(r.answers.single, isEmpty);
    await tester.tapAt(const Offset(20, 20)); // closed by tapping outside, not with "Got it"
    await tester.pumpAndSettle();
    expect(r.rebuilt, isEmpty);
    expect(r.changed, [true]);
    expect(find.text('From your coach'), findsNothing);
  });

  testWidgets('Not now hides the card and tells the server; the health check has no Not now', (tester) async {
    final r = await pump(tester, due: card());
    await tester.tap(find.text('Not now'));
    await tester.pumpAndSettle();
    expect(r.dismissed, [7]);
    expect(find.text('From your coach'), findsNothing);
    await pump(tester, due: card(kind: 'health_refresh'));
    expect(find.text('Not now'), findsNothing);
  });

  testWidgets('a required question has no Skip and waits for an answer', (tester) async {
    final health = {
      ...card(kind: 'health_refresh'),
      'questions': [
        {'id': 'flags', 'text': 'Do any of these apply to you now?', 'type': 'multi', 'optional': false, 'options': [
          {'value': 'diabetes', 'label': 'Diabetes or prediabetes'},
          {'value': 'heart', 'label': 'Heart condition or high blood pressure diagnosed by a doctor'},
          {'value': 'none', 'label': 'None of these'},
        ]},
      ],
    };
    final r = await pump(tester, due: health);
    await tester.tap(find.text('Answer'));
    await tester.pumpAndSettle();
    FilledButton next() => tester.widget<FilledButton>(find.widgetWithText(FilledButton, 'Next'));
    expect(find.text('Skip'), findsNothing);
    expect(find.byType(FilterChip), findsNothing, reason: 'a chip cuts "Heart condition or high blood pressure diag…" off');
    expect(next().onPressed, isNull);
    await tester.tap(find.text('Diabetes or prediabetes'));
    await tester.pump();
    await tester.tap(find.text('None of these'));
    await tester.pump();
    await tester.tap(find.widgetWithText(FilledButton, 'Next'));
    await tester.pumpAndSettle();
    await tester.tap(find.widgetWithText(FilledButton, 'Send'));
    await tester.pumpAndSettle();
    expect(r.answers.single, {'flags': ['none']}, reason: '"None of these" clears the others');
  });

  testWidgets('closing the talk halfway keeps the answers for the next time', (tester) async {
    final r = await pump(tester, due: {...card(), 'id': 70});
    await tester.tap(find.text('Answer'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Too long'));
    await tester.pumpAndSettle();
    await tester.tap(find.byTooltip('Close'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Answer'));
    await tester.pumpAndSettle();
    expect(find.text('Too long'), findsOneWidget, reason: 'their answer, still there');
    expect(find.text('Waist at the navel'), findsOneWidget, reason: 'and the next question open');
    await tester.tap(find.text('Skip'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Send'));
    await tester.pumpAndSettle();
    expect(r.answers.single['length'], isNotNull);
  });

  testWidgets('the quick test stays a list, with its timer: it is done during a session', (tester) async {
    await pump(tester, due: {...card(kind: 'level_test'), 'questions': [
      {'id': 'plank_hold', 'text': 'Front plank hold', 'type': 'number', 'unit': 'seconds', 'optional': true},
      {'id': 'pushup_max', 'text': 'Push-ups', 'type': 'number', 'unit': 'reps', 'optional': true},
    ]});
    await tester.tap(find.text('Start the test'));
    await tester.pumpAndSettle();
    expect(find.byType(TextField), findsNWidgets(2));
    expect(find.text('Start timer'), findsOneWidget);
    expect(find.text('Save'), findsOneWidget);
  });

  testWidgets('the whole talk fits a small phone with text at 200%, and each line of the reply stands alone', (tester) async {
    tester.view.physicalSize = const Size(320, 568);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);
    await tester.pumpWidget(MaterialApp(
      builder: (context, child) => MediaQuery(data: MediaQuery.of(context).copyWith(textScaler: const TextScaler.linear(2)), child: child!),
      home: Builder(builder: (context) => Scaffold(body: TextButton(onPressed: () => showModalBottomSheet<String>(context: context, isScrollControlled: true, builder: (_) => CoachCheckinSheet(
        checkin: card(), onSave: (_) async => (note: 'So you want to be strong.\nWhen you are too tired: do only the first move.', rebuild: false, next: null))), child: const Text('open')))),
    ));
    await tester.tap(find.text('open'));
    await tester.pumpAndSettle();
    for (final label in ['About right', 'Skip', 'Send', 'Got it']) {
      await tester.ensureVisible(find.text(label));
      await tester.pumpAndSettle();
      if (label == 'Got it') {
        expect(find.text('So you want to be strong.'), findsOneWidget);
        expect(find.text('When you are too tired: do only the first move.'), findsOneWidget);
      }
      await tester.tap(find.text(label));
      await tester.pumpAndSettle();
      expect(tester.takeException(), isNull, reason: label);
    }
  });

  test('a number outside its range is reported, not dropped', () {
    final qs = [
      {'id': 'plank_hold', 'type': 'number', 'text': 'Front plank hold', 'unit': 'seconds', 'min': 0, 'max': 900},
    ];
    expect(checkinRangeProblem(qs, {'plank_hold': 1200}), 'Front plank hold: enter 0 to 900 seconds. Check the number and try again.');
    expect(checkinRangeProblem(qs, {'plank_hold': 95}), isNull);
    expect(checkinRangeProblem(qs, {}), isNull);
  });
}
