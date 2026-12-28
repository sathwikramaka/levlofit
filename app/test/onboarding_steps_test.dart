// The first two onboarding questions, without a server: the name gate, the way forward and back, the goal list when the
// catalogue cannot load, and both at 320 dp and 200% text. The audit of 2026-12-02 found onboarding.dart at 25% coverage
// and the screens a new user meets first without a test of their own. The Supabase client points at an unreachable
// address, so the goal list fails to load, which is the state under test; nothing reaches a real server.
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:levlo/onboarding.dart';
import 'package:levlo/theme.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

void main() {
  setUpAll(() async {
    TestWidgetsFlutterBinding.ensureInitialized();
    GoogleFonts.config.allowRuntimeFetching = false;
    SharedPreferences.setMockInitialValues({});
    await Supabase.initialize(url: 'https://levlofit-test.invalid', publishableKey: 'test-publishable-key');
  });

  Future<void> open(WidgetTester tester, {double scale = 1.0, bool dark = false, Size dp = const Size(360, 800)}) async {
    tester.view.physicalSize = dp * 3;
    tester.view.devicePixelRatio = 3;
    addTearDown(tester.view.reset);
    await tester.pumpWidget(MaterialApp(
      theme: dark ? darkTheme : lightTheme,
      builder: (context, child) => MediaQuery(data: MediaQuery.of(context).copyWith(textScaler: TextScaler.linear(scale)), child: child!),
      home: Onboarding(onDone: () {}),
    ));
    await tester.pump(const Duration(milliseconds: 600));
  }

  /// The goal list loads over a real (failing) request, which needs real time: wait for its answer, up to 8 seconds.
  Future<void> catalogueFailed(WidgetTester tester) async {
    for (var i = 0; i < 40 && find.text('Try again').evaluate().isEmpty; i++) {
      await tester.runAsync(() => Future<void>.delayed(const Duration(milliseconds: 200)));
      await tester.pump();
    }
  }

  Finder cont() => find.widgetWithText(FilledButton, 'Continue');
  /// Continue always answers: on a page that still needs something it says what, and stays.
  Future<void> asks(WidgetTester tester, String what) async {
    await tester.tap(cont());
    await tester.pump(const Duration(milliseconds: 600));
    expect(find.text('Still to answer: $what.'), findsOneWidget);
  }

  testWidgets('the first question asks for a name, and Continue waits for one (spaces do not count)', (tester) async {
    await open(tester);
    expect(find.text('What should I call you?'), findsOneWidget);
    expect(find.text('About you, 1 of about 12'), findsOneWidget);
    await asks(tester, 'your name');
    await tester.enterText(find.byType(TextField).first, '    ');
    await tester.pump();
    await asks(tester, 'your name');
    await tester.enterText(find.byType(TextField).first, '  Asha  ');
    await tester.pump();
    expect(find.textContaining('Still to answer'), findsNothing, reason: 'gone as soon as it is answered');
  });

  testWidgets('the second question greets the person by name, says so when the goal list cannot load, retries, and Back keeps the name', (tester) async {
    await open(tester);
    await tester.enterText(find.byType(TextField).first, 'Asha');
    await tester.pump();
    await tester.tap(cont());
    await tester.pump(const Duration(milliseconds: 600));
    expect(find.textContaining('Good to meet you, Asha.'), findsOneWidget);
    expect(find.text('About you, 2 of about 12'), findsOneWidget);
    await asks(tester, 'what you want for your body');
    await tester.tap(find.widgetWithText(ChoiceTile, 'Lose fat'));
    await tester.pump();
    await tester.tap(cont());
    await tester.pump(const Duration(milliseconds: 600));
    await catalogueFailed(tester);
    const offline = 'Could not load the training styles. Check your connection, or skip: you can add them later.';
    expect(find.text(offline), findsOneWidget);
    expect(find.widgetWithText(FilledButton, 'Skip'), findsOneWidget, reason: 'the styles are optional');
    await tester.tap(find.text('Try again'));
    await tester.pump();
    await catalogueFailed(tester);
    expect(find.text(offline), findsOneWidget, reason: 'still offline, still honest');
    await tester.tap(find.byTooltip('Back'));
    await tester.pump(const Duration(milliseconds: 600));
    expect(tester.widget<ChoiceTile>(find.widgetWithText(ChoiceTile, 'Lose fat')).selected, isTrue);
    await tester.tap(find.byTooltip('Back'));
    await tester.pump(const Duration(milliseconds: 600));
    expect(find.text('What should I call you?'), findsOneWidget);
    expect(find.widgetWithText(TextField, 'Asha'), findsOneWidget, reason: 'the name is kept');
    expect(tester.takeException(), isNull);
  });

  for (final dark in [false, true]) {
    for (final scale in [1.0, 2.0]) {
      testWidgets('the first questions at 320 dp and ${scale}x text, ${dark ? 'dark' : 'light'}: nothing overflows and Continue is reachable', (tester) async {
        await open(tester, scale: scale, dark: dark, dp: const Size(320, 640));
        expect(tester.takeException(), isNull, reason: 'name step');
        expect(cont(), findsOneWidget);
        await tester.enterText(find.byType(TextField).first, 'Asha');
        await tester.pump();
        await tester.tap(cont());
        await tester.pump(const Duration(milliseconds: 600));
        await tester.scrollUntilVisible(find.widgetWithText(ChoiceTile, 'Lose fat'), 100, scrollable: find.byType(Scrollable).first);
        await tester.pump();
        await tester.tap(find.widgetWithText(ChoiceTile, 'Lose fat'));
        await tester.pump();
        await tester.tap(cont());
        await tester.pump(const Duration(milliseconds: 600));
        await tester.runAsync(() => Future<void>.delayed(const Duration(seconds: 3))); // the request fails in real time
        await tester.pump();
        expect(tester.takeException(), isNull, reason: 'goal step while the list loads or has failed');
        // At large text on a small phone the retry sits below the fold of the list: scroll to it.
        await tester.scrollUntilVisible(find.text('Try again'), 300, scrollable: find.byType(Scrollable).first, maxScrolls: 20);
        expect(tester.takeException(), isNull, reason: 'after scrolling');
        expect(find.text('Try again'), findsOneWidget);
        expect(find.widgetWithText(FilledButton, 'Skip'), findsOneWidget);
      });
    }
  }
}
