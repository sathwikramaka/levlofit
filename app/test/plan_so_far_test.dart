import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:levlo/onboarding.dart';
import 'package:levlo/theme.dart';

void main() {
  setUpAll(() => GoogleFonts.config.allowRuntimeFetching = false);

  testWidgets('plan so far: each answer lands in the line; nothing shows before the first', (tester) async {
    Widget strip(List<String> parts) => MaterialApp(theme: lightTheme, home: Scaffold(body: Align(alignment: Alignment.bottomCenter, child: PlanSoFar(parts: parts))));
    await tester.pumpWidget(strip(const []));
    expect(find.text('Your plan so far'), findsNothing);
    await tester.pumpWidget(strip(const ['Strength', '4 days a week, 60 minutes each']));
    await tester.pumpAndSettle();
    expect(find.text('Your plan so far'), findsOneWidget);
    expect(find.text('Strength, 4 days a week, 60 minutes each'), findsOneWidget);
  });
}
