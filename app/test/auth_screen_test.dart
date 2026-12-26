// The sign-in screen: what a person sees and what each field accepts, without a network (the audit of 2026-12-02 found
// auth_screen.dart at 0.5% coverage, and it is the first screen a new user sees). Nothing here reaches Supabase: the
// validators stop a bad form before any call, and a good form meets the missing client, which must read as "could not
// reach Levlofit" and leave the person able to try again.
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:levlo/auth_screen.dart';
import 'package:levlo/theme.dart';
import 'package:supabase_flutter/supabase_flutter.dart' show AuthException, AuthRetryableFetchException;

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  GoogleFonts.config.allowRuntimeFetching = false;

  Future<void> open(WidgetTester tester, {double scale = 1.0, bool dark = false, Size dp = const Size(360, 800)}) async {
    tester.view.physicalSize = dp * 3;
    tester.view.devicePixelRatio = 3;
    addTearDown(tester.view.reset);
    await tester.pumpWidget(MaterialApp(
      theme: dark ? darkTheme : lightTheme,
      builder: (context, child) => MediaQuery(data: MediaQuery.of(context).copyWith(textScaler: TextScaler.linear(scale)), child: child!),
      home: const AuthScreen(),
    ));
    await tester.pump(const Duration(seconds: 2));
  }

  Finder emailField() => find.byType(TextFormField).first;
  Finder passwordField() => find.byType(TextFormField).last;

  testWidgets('sign in is the first view: Google, email and password, the sign-up switch, and the legal links', (tester) async {
    await open(tester);
    expect(find.text('Welcome back'), findsOneWidget);
    expect(find.text('Continue with Google'), findsOneWidget);
    expect(find.text('Or use email'), findsOneWidget);
    expect(find.text('Sign in'), findsOneWidget);
    expect(find.text('Forgot password?'), findsOneWidget);
    expect(find.text('New to Levlofit? Create an account'), findsOneWidget);
    expect(find.text('Terms of service'), findsOneWidget);
    expect(find.text('Privacy policy'), findsOneWidget);
    expect(find.text('Create your account'), findsNothing);
  });

  testWidgets('an empty form says what is missing and goes nowhere', (tester) async {
    await open(tester);
    await tester.tap(find.text('Sign in'));
    await tester.pump();
    expect(find.text('Enter a valid email address'), findsOneWidget);
    expect(find.text('Enter your password'), findsOneWidget);
    expect(find.textContaining('Could not reach'), findsNothing, reason: 'validation stops it before any call');
  });

  testWidgets('an email needs an @ and a dot after it; spaces around it are fine', (tester) async {
    await open(tester);
    for (final bad in ['asha', 'asha@', 'asha@example', 'as ha@example.com', '@example.com']) {
      await tester.enterText(emailField(), bad);
      await tester.tap(find.text('Sign in'));
      await tester.pump();
      expect(find.text('Enter a valid email address'), findsOneWidget, reason: bad);
    }
    await tester.enterText(emailField(), '  asha@example.com  ');
    await tester.tap(find.text('Sign in'));
    await tester.pump();
    expect(find.text('Enter a valid email address'), findsNothing);
    expect(find.text('Enter your password'), findsOneWidget, reason: 'the email passed; the password is still empty');
  });

  testWidgets('a good form with no server to reach reads as offline, not as a crash, and can be tried again', (tester) async {
    await open(tester);
    await tester.enterText(emailField(), 'asha@example.com');
    await tester.enterText(passwordField(), 'LocalTest#2026');
    await tester.tap(find.text('Sign in'));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 50));
    expect(find.text('Could not reach Levlofit. Check your connection and try again.'), findsOneWidget);
    expect(tester.takeException(), isNull);
    expect(tester.widget<FilledButton>(find.widgetWithText(FilledButton, 'Sign in')).onPressed, isNotNull, reason: 'not stuck busy');
  });

  testWidgets('creating an account: eight characters, a helper line, the consent line, and a way back', (tester) async {
    await open(tester);
    await tester.tap(find.text('New to Levlofit? Create an account'));
    await tester.pump();
    expect(find.text('Create your account'), findsOneWidget);
    expect(find.text('At least 8 characters'), findsOneWidget);
    expect(find.text('Forgot password?'), findsNothing, reason: 'a new account has no password to forget');
    expect(find.textContaining('By creating an account you agree'), findsOneWidget);
    await tester.enterText(emailField(), 'asha@example.com');
    await tester.enterText(passwordField(), 'short7!');
    await tester.ensureVisible(find.widgetWithText(FilledButton, 'Create account'));
    await tester.tap(find.widgetWithText(FilledButton, 'Create account'));
    await tester.pump();
    expect(find.text('Use at least 8 characters'), findsOneWidget);
    await tester.ensureVisible(find.text('I already have an account'));
    await tester.tap(find.text('I already have an account'));
    await tester.pump();
    expect(find.text('Welcome back'), findsOneWidget);
  });

  testWidgets('the password is hidden until the eye is tapped', (tester) async {
    await open(tester);
    expect(find.byTooltip('Show password'), findsOneWidget);
    expect(tester.widget<EditableText>(find.descendant(of: passwordField(), matching: find.byType(EditableText))).obscureText, isTrue);
    await tester.tap(find.byTooltip('Show password'));
    await tester.pump();
    expect(find.byTooltip('Hide password'), findsOneWidget);
    expect(tester.widget<EditableText>(find.descendant(of: passwordField(), matching: find.byType(EditableText))).obscureText, isFalse);
  });

  test('errors: a refusal shows the server\'s words; anything else reads as offline, never a raw client error', () {
    const offline = 'Could not reach Levlofit. Check your connection and try again.';
    expect(authError(const AuthException('Invalid login credentials')), 'Invalid login credentials');
    expect(authError(AuthRetryableFetchException(message: 'SocketException: 10.0.0.1')), offline);
    expect(authError(Exception('ClientException: https://secret.example/auth')), offline);
    expect(authError(StateError('late')), offline);
  });

  for (final dark in [false, true]) {
    for (final scale in [1.0, 2.0]) {
      testWidgets('sign in and sign up at 320 dp and ${scale}x text, ${dark ? 'dark' : 'light'}: nothing overflows and every button is reachable', (tester) async {
        await open(tester, scale: scale, dark: dark, dp: const Size(320, 640));
        for (final signUp in [false, true]) {
          if (signUp) {
            await tester.scrollUntilVisible(find.text('New to Levlofit? Create an account'), 200, scrollable: find.byType(Scrollable).first);
            await tester.tap(find.text('New to Levlofit? Create an account'));
            await tester.pump();
          }
          expect(tester.takeException(), isNull, reason: 'first frame, ${signUp ? 'sign up' : 'sign in'}');
          await tester.scrollUntilVisible(find.text('Privacy policy'), 200, scrollable: find.byType(Scrollable).first);
          expect(tester.takeException(), isNull);
          expect(find.text('Privacy policy'), findsOneWidget);
          await tester.scrollUntilVisible(find.text('Continue with Google'), -200, scrollable: find.byType(Scrollable).first);
          expect(find.text('Continue with Google'), findsOneWidget);
        }
      });
    }
  }
}
