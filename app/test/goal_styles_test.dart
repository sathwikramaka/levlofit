// Body goal and training style are two questions (owner request 2026-12-28): what someone wants for their body decides the food, how
// they want to train decides the moves, and picking both kinds never makes "one day weight loss, one day calisthenics".
// The goal catalogue comes from a pretend server here, so the styles screen can be used.
import 'dart:convert';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:levlo/diet_plan.dart' show bodyGoalLine;
import 'package:levlo/onboarding.dart';
import 'package:levlo/session.dart';
import 'package:levlo/theme.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

const _offered = ['strength', 'bodybuilding', 'aesthetic', 'calisthenics', 'powerlifting', 'kettlebell', 'running'];
const _names = {'strength': 'Strength', 'bodybuilding': 'Muscle building', 'aesthetic': 'Aesthetic physique', 'calisthenics': 'Calisthenics', 'powerlifting': 'Powerlifting', 'kettlebell': 'Kettlebell training', 'general': 'General fitness', 'running': 'Running', 'yoga': 'Yoga'};

Map<String, Object> _profile = {}; // what the pretend server holds for the signed-in person

void main() {
  setUpAll(() async {
    TestWidgetsFlutterBinding.ensureInitialized();
    GoogleFonts.config.allowRuntimeFetching = false;
    SharedPreferences.setMockInitialValues({});
    final rows = [for (final e in _names.entries) {'id': e.key, 'name': e.value, 'category': e.key == 'running' ? 'Endurance' : e.key == 'yoga' ? 'Mind and body' : 'Strength and physique'}];
    await Supabase.initialize(
      url: 'https://levlofit-test.invalid',
      publishableKey: 'test-publishable-key',
      httpClient: MockClient((r) async => http.Response(jsonEncode(r.url.path.endsWith('goal_catalog') ? rows : r.url.path.endsWith('profiles') ? _profile : []), 200, request: r, headers: {'content-type': 'application/json'})),
    );
  });

  /// Every order of every subset of up to [most] of [of].
  Iterable<List<String>> orders(List<String> of, int most) sync* {
    yield const [];
    if (most == 0) return;
    for (final x in of) {
      for (final rest in orders([for (final y in of) if (y != x) y], most - 1)) {
        yield [x, ...rest];
      }
    }
  }

  test('every body goal with up to four styles, tapped in any order: lifting leads, nothing is lost, and it reads back the same', () {
    for (final m in mainGoals) {
      final own = m.goals.first;
      // Strength is a style only for "Get stronger", where it is in already.
      for (final styles in orders([for (final s in _offered) if (s != 'strength') s], 4)) {
        final goals = goalsFor(own, styles, add: true), why = '${m.title} + $styles: $goals';
        expect(goals, containsAll(styles), reason: why);
        expect(goals.toSet().length, goals.length, reason: why);
        expect(goals.first, isNot('running'), reason: 'running never leads by accident. $why');
        expect(goals.contains('general'), own == 'general' && !styles.any((s) => s != 'running'), reason: 'General fitness never takes a place. $why');
        if (own != 'general') expect(goals, contains(own), reason: why);
        if (own != 'strength' || goals.first == 'strength') expect(mainGoalOf(goals, m.weight), m, reason: why);
        expect(own != 'strength' || goals.first == 'strength', isTrue, reason: why);
      }
    }
  });

  test('someone who already trains for running stays a runner', () {
    expect(goalsFor('general', ['running'], add: true, lead: 'running'), ['running']);
    expect(goalsFor('bodybuilding', ['running'], add: true, lead: 'running'), ['running', 'bodybuilding']);
    expect(goalsFor('general', ['running', 'calisthenics'], lead: 'running'), ['running', 'calisthenics']);
    expect(goalsFor('general', const [], lead: 'running'), ['general'], reason: 'they unticked it themselves');
  });

  test('no two styles are the same training under two names: at Levels 2 and 3, in 45 minutes, with the kit each needs, every pair differs', () {
    for (final (tier, level) in [for (final t in Tier.values) ...[(t, 2), (t, 3)]]) {
      String week(String g) => [for (var i = 0; i < 3; i++) fitToTime(sessionIds('strength', tier, level, i, goal: g), level, 45).ids].toString();
      final styles = [for (final s in _offered) if (s != 'running' && (tier == Tier.gym || s != 'powerlifting') && (tier != Tier.none || s != 'kettlebell')) s];
      expect({for (final s in styles) week(s)}.length, styles.length, reason: '$tier');
    }
    expect(styleWhat.keys.toSet(), {..._offered, 'hybrid'}, reason: 'every style says what it is');
  });

  test('the plan says the body goal has no day of its own', () {
    expect(bodyGoalLine({'weightGoal': 'recomp'}), startsWith('Lose fat, gain muscle: your food works on this every day'));
    expect(bodyGoalLine({'weightGoal': 'maintain'}), isNull);
  });

  Finder tile(String title) => find.widgetWithText(ChoiceTile, title);
  bool on(WidgetTester t, String title) => t.widget<ChoiceTile>(tile(title)).selected;
  Future<void> settle(WidgetTester t) => t.pump(const Duration(milliseconds: 600));
  Future<void> tap(WidgetTester t, Finder f) async {
    if (f.evaluate().isEmpty) await t.scrollUntilVisible(f, 150, scrollable: find.byType(Scrollable).first); // the page builds lazily
    await t.ensureVisible(f.first);
    await t.pump();
    await t.tap(f.first);
    await settle(t);
  }

  Future<void> styles(WidgetTester t, String bodyGoal, {Size dp = const Size(360, 1400), double scale = 1, bool dark = false}) async {
    t.view.physicalSize = dp * 3;
    t.view.devicePixelRatio = 3;
    addTearDown(t.view.reset);
    await t.pumpWidget(MaterialApp(
      theme: dark ? darkTheme : lightTheme,
      builder: (context, child) => MediaQuery(data: MediaQuery.of(context).copyWith(textScaler: TextScaler.linear(scale)), child: child!),
      home: Onboarding(onDone: () {}),
    ));
    await t.runAsync(() => Future<void>.delayed(const Duration(milliseconds: 100)));
    await settle(t);
    await t.enterText(find.byType(TextField).first, 'Asha');
    await t.pump();
    await tap(t, find.widgetWithText(FilledButton, 'Continue'));
    await tap(t, tile(bodyGoal));
    await tap(t, find.widgetWithText(FilledButton, 'Continue'));
    expect(find.text('How do you want to train?'), findsOneWidget);
  }

  testWidgets('the owner\'s example: lose fat and gain muscle, with calisthenics and muscle building', (t) async {
    await styles(t, 'Lose fat, gain muscle');
    expect(on(t, 'Muscle building'), isTrue, reason: 'it is what trains this goal, and it shows');
    expect(tile('General fitness'), findsNothing);
    expect(tile('Yoga'), findsNothing);
    await tap(t, tile('Calisthenics'));
    expect(on(t, 'Calisthenics') && on(t, 'Muscle building'), isTrue);
    await tap(t, find.widgetWithText(FilledButton, 'Continue'));
    expect(find.textContaining('Muscle building and Calisthenics: we build them together.'), findsOneWidget);
    expect(find.text('How much have you trained?'), findsOneWidget);
    expect(find.text('Calisthenics'), findsOneWidget, reason: 'the level is asked for each');
  });

  testWidgets('a missing level: Continue shows the sport that still needs one, not the top of the page', (t) async {
    await styles(t, 'Lose fat', dp: const Size(360, 700));
    await tap(t, tile('Muscle building'));
    await tap(t, tile('Calisthenics'));
    await tap(t, find.widgetWithText(FilledButton, 'Continue'));
    await tap(t, tile('Beginner')); // the first sport only
    await tap(t, find.widgetWithText(FilledButton, 'Continue'));
    expect(find.textContaining('Still to answer: your level in Calisthenics'), findsOneWidget);
    expect(t.getTopLeft(find.text('Calisthenics')).dy, inInclusiveRange(0, 500));
  });

  test('hybrid is lifting and running, running is the runs alone', () {
    expect(isHybrid(['general', 'running']) && isHybrid(['running', 'calisthenics']), isTrue);
    expect(isHybrid(['running']) || isHybrid(['strength']) || runsOnly(['general', 'running']) || runsOnly(['general']), isFalse);
    expect(runsOnly(['running']), isTrue);
  });

  testWidgets('hybrid and running are two choices, none is picked for them, and a lifting style beside running makes it hybrid', (t) async {
    await styles(t, 'Lose fat');
    expect(on(t, 'Hybrid training') || on(t, 'Running'), isFalse);
    await tap(t, tile('Running'));
    expect(on(t, 'Running') && !on(t, 'Hybrid training'), isTrue);
    await tap(t, tile('Hybrid training'));
    expect(on(t, 'Hybrid training') && !on(t, 'Running'), isTrue);
    await tap(t, tile('Hybrid training'));
    expect(on(t, 'Hybrid training') || on(t, 'Running'), isFalse);
    await tap(t, tile('Running'));
    await tap(t, tile('Calisthenics'));
    expect(on(t, 'Hybrid training') && !on(t, 'Running'), isTrue);
    expect(t.widget<ChoiceTile>(tile('Running')).enabled, isFalse, reason: 'running alone means no lifting style');
    // Another body goal and back: someone who chose running alone keeps it, and one about muscle makes it hybrid.
    await tap(t, tile('Calisthenics'));
    expect(on(t, 'Hybrid training'), isTrue);
    await tap(t, tile('Hybrid training'));
    await tap(t, tile('Running'));
    await tap(t, find.byTooltip('Back'));
    await tap(t, tile('Keep my weight'));
    await tap(t, find.widgetWithText(FilledButton, 'Continue'));
    expect(on(t, 'Running'), isTrue);
    await tap(t, find.byTooltip('Back'));
    await tap(t, tile('Gain muscle'));
    await tap(t, find.widgetWithText(FilledButton, 'Continue'));
    expect(on(t, 'Hybrid training') && on(t, 'Muscle building'), isTrue);
    expect(tile('Running'), findsNothing);
  });

  testWidgets('lose fat with calisthenics trains calisthenics, not General fitness; hybrid alone keeps the lifting', (t) async {
    await styles(t, 'Lose fat');
    expect(find.widgetWithText(FilledButton, 'Skip'), findsOneWidget);
    await tap(t, tile('Hybrid training'));
    await tap(t, find.widgetWithText(FilledButton, 'Continue'));
    expect(find.textContaining('Strength training and Running: we build them together.'), findsOneWidget);
    await tap(t, find.byTooltip('Back'));
    await tap(t, tile('Hybrid training'));
    await tap(t, tile('Calisthenics'));
    await tap(t, find.widgetWithText(FilledButton, 'Continue'));
    expect(find.text('Calisthenics'), findsOneWidget);
    expect(find.text('Strength training'), findsNothing);
  });

  testWidgets('hybrid tapped before Calisthenics: Calisthenics still leads', (t) async {
    await styles(t, 'Lose fat');
    await tap(t, tile('Hybrid training'));
    await tap(t, tile('Calisthenics'));
    expect(t.widget<ChoiceTile>(tile('Calisthenics')).tag, 'Leads');
    expect(t.widget<ChoiceTile>(tile('Hybrid training')).tag, isNull);
  });

  for (final (saved, weight, shown, to, after) in [
    (['strength'], 'maintain', 'Get stronger', 'Lose fat', <String>[]),
    (['bodybuilding', 'calisthenics'], 'bulk', 'Gain muscle', 'Get stronger', ['Strength', 'Calisthenics']),
    (['running'], 'general', 'Get fit and healthy', 'Lose fat', ['Running']),
    (['running'], 'bulk', 'Gain muscle', '', ['Running']), // no other body goal: what is saved must show as ticked
    (['running'], 'bulk', 'Gain muscle', 'Gain muscle', ['Muscle building', 'Hybrid training']),
    (['running', 'calisthenics'], 'cut', 'Lose fat', 'Keep my weight', ['Calisthenics', 'Hybrid training']),
    (['yoga', 'calisthenics'], 'cut', 'Lose fat', 'Gain muscle', ['Muscle building', 'Calisthenics', 'Yoga']),
  ]) {
    testWidgets('Edit goals, $saved with $weight: shows $shown, and $to replaces it cleanly', (t) async {
      _profile = {'weight_goal': weight};
      t.view.physicalSize = const Size(360, 1600) * 3;
      t.view.devicePixelRatio = 3;
      addTearDown(t.view.reset);
      String part(Map<String, Object> m) => base64Url.encode(utf8.encode(jsonEncode(m))).replaceAll('=', '');
      final exp = DateTime.now().millisecondsSinceEpoch ~/ 1000 + 86400;
      await t.runAsync(() => Supabase.instance.client.auth.recoverSession(jsonEncode({
            'access_token': '${part({'alg': 'HS256', 'typ': 'JWT'})}.${part({'sub': 'u1', 'exp': exp})}.x', 'token_type': 'bearer', 'expires_in': 86400, 'expires_at': exp, 'refresh_token': 'r',
            'user': {'id': 'u1', 'aud': 'authenticated', 'created_at': '2026-01-01T00:00:00Z', 'app_metadata': <String, Object>{}, 'user_metadata': <String, Object>{}},
          })));
      await t.pumpWidget(MaterialApp(theme: lightTheme, home: Onboarding(goalsOnly: true, initialGoals: saved, initialLevels: {for (final g in saved) g: 'beginner'}, onDone: () {})));
      await t.runAsync(() => Future<void>.delayed(const Duration(milliseconds: 200)));
      await settle(t);
      expect(on(t, shown), isTrue);
      if (to.isNotEmpty) await tap(t, tile(to));
      await tap(t, find.widgetWithText(FilledButton, 'Continue'));
      if (find.text('And your weight?').evaluate().isNotEmpty) {
        await tap(t, find.byType(ChoiceTile));
        await tap(t, find.widgetWithText(FilledButton, 'Continue'));
      }
      expect({for (final x in t.widgetList<ChoiceTile>(find.byType(ChoiceTile))) if (x.selected) x.title}, after.toSet());
    });
  }

  testWidgets('three strength styles at most, running beside them, and another body goal takes its own training back', (t) async {
    await styles(t, 'Gain muscle');
    await tap(t, tile('Calisthenics'));
    await tap(t, tile('Powerlifting'));
    expect(t.widget<ChoiceTile>(tile('Kettlebell training')).enabled, isFalse);
    expect(t.widget<ChoiceTile>(tile('Hybrid training')).enabled, isTrue);
    await tap(t, find.byTooltip('Back'));
    await tap(t, tile('Lose fat'));
    await tap(t, find.widgetWithText(FilledButton, 'Continue'));
    expect(on(t, 'Muscle building'), isFalse, reason: 'it came with Gain muscle and leaves with it');
    expect(on(t, 'Calisthenics') && on(t, 'Powerlifting'), isTrue);
  });

  for (final (dark, scale) in [(false, 1.0), (false, 2.0), (true, 1.0), (true, 2.0)]) {
    testWidgets('the styles at 320 dp, ${scale}x, ${dark ? 'dark' : 'light'}: nothing overflows', (t) async {
      await styles(t, 'Lose fat', dp: const Size(320, 640), scale: scale, dark: dark);
      await t.scrollUntilVisible(tile('Running'), 200, scrollable: find.byType(Scrollable).first);
      expect(t.takeException(), isNull);
    });
  }

  for (final scale in [1.0, 2.0]) {
    testWidgets('an injury in another script brings its box back, and an allergy typed without Add still counts (emulator walk 2026-12-30), ${scale}x', (t) async {
      final cont = find.widgetWithText(FilledButton, 'Continue');
      await styles(t, 'Get fit and healthy', dp: const Size(360, 800), scale: scale);
      await tap(t, find.widgetWithText(FilledButton, 'Skip'));
      await tap(t, tile('Beginner'));
      await tap(t, cont);
      for (final (i, v) in ['1996', '162', '58'].indexed) {
        await t.enterText(find.byType(TextFormField).at(i), v);
        await settle(t); // the page moves to the box being typed in
      }
      for (final x in ['Female', 'Continue', '3', '45 min', 'Evening', 'Lightly active', 'Continue', 'None of these conditions']) {
        await tap(t, find.text(x));
      }
      final injury = find.widgetWithText(TextField, 'Write this in English, for example: left knee hurts.');
      await t.scrollUntilVisible(find.byType(TextField), 150, scrollable: find.byType(Scrollable).first);
      await t.enterText(find.byType(TextField), 'घुटने में दर्द');
      await t.drag(find.byType(Scrollable).first, const Offset(0, 300));
      await settle(t);
      await t.tap(cont);
      await settle(t);
      await settle(t);
      expect(find.text('Still to answer: your injury or pain, in English.'), findsOneWidget);
      expect(t.getRect(injury).bottom, lessThan(t.getRect(cont).top), reason: 'the box and its hint are on the screen');
      await t.enterText(find.byType(TextField), 'left knee hurts');
      await tap(t, cont);
      for (final x in ['No equipment', 'Continue', 'Eggitarian', 'North Indian', 'Peanuts']) {
        await tap(t, find.text(x));
      }
      final other = find.byType(TextField);
      await t.scrollUntilVisible(other, 150, scrollable: find.byType(Scrollable).first);
      for (final (typed, says) in [('तिल', 'Still to answer: the food you typed, in English.'), ('verkadalai', 'I do not know "verkadalai"')]) {
        await t.enterText(other, typed);
        await t.pump();
        await t.tap(cont);
        await settle(t);
        expect(find.textContaining(says), findsOneWidget);
        expect(find.text('Something else?'), findsOneWidget, reason: 'still on this page');
      }
      await tap(t, find.byTooltip('Remove verkadalai'));
      await t.enterText(other, 'sesame');
      await t.pump();
      await t.tap(cont);
      await settle(t);
      expect(find.text('Where does your food come from?'), findsOneWidget);
      await tap(t, find.byTooltip('Back'));
      await t.scrollUntilVisible(find.widgetWithText(InputChip, 'sesame'), 150, scrollable: find.byType(Scrollable).first);
    });
  }
}
