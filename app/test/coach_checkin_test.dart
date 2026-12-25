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
          {'id': 'waist', 'text': 'Waist at the navel', 'type': 'number', 'unit': 'cm', 'optional': true},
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
    expect(find.text('Why now: You have logged 3 workouts.'), findsOneWidget);
    await tester.tap(find.text('Answer'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Too long'));
    await tester.enterText(find.byType(TextField), '84');
    await tester.pump();
    await tester.ensureVisible(find.text('Save'));
    await tester.tap(find.text('Save'));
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
    await tester.ensureVisible(find.text('Save'));
    await tester.tap(find.text('Save'));
    await tester.pumpAndSettle();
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

  testWidgets('a required question keeps Save off until it is answered', (tester) async {
    final health = {
      ...card(kind: 'health_refresh'),
      'questions': [
        {'id': 'flags', 'text': 'Do any of these apply to you now?', 'type': 'multi', 'optional': false, 'options': [
          {'value': 'diabetes', 'label': 'Diabetes or prediabetes'},
          {'value': 'none', 'label': 'None of these'},
        ]},
      ],
    };
    final r = await pump(tester, due: health);
    await tester.tap(find.text('Answer'));
    await tester.pumpAndSettle();
    FilledButton save() => tester.widget<FilledButton>(find.widgetWithText(FilledButton, 'Save'));
    expect(save().onPressed, isNull);
    await tester.tap(find.text('Diabetes or prediabetes'));
    await tester.pump();
    await tester.tap(find.text('None of these'));
    await tester.pump();
    expect(save().onPressed, isNotNull);
    await tester.tap(find.widgetWithText(FilledButton, 'Save'));
    await tester.pumpAndSettle();
    expect(r.answers.single, {'flags': ['none']}, reason: '"None of these" clears the others');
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
