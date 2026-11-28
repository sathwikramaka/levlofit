import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:levlo/onboarding.dart';
import 'package:levlo/theme.dart';

void main() {
  setUpAll(() => GoogleFonts.config.allowRuntimeFetching = false);

  testWidgets('plan so far: each answer lands as a chip; nothing shows before the first', (tester) async {
    Widget strip(List<String> parts) => MaterialApp(theme: lightTheme, home: Scaffold(body: Align(alignment: Alignment.bottomCenter, child: PlanSoFar(parts: parts))));
    await tester.pumpWidget(strip(const []));
    expect(find.text('YOUR PLAN SO FAR'), findsNothing);
    await tester.pumpWidget(strip(const ['Strength', '4 days × 60 min']));
    await tester.pumpAndSettle();
    expect(find.text('YOUR PLAN SO FAR'), findsOneWidget);
    expect(find.text('4 days × 60 min'), findsOneWidget);
  });
}
