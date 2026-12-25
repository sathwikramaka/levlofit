import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:levlo/motion_widgets.dart';
import 'package:levlo/theme.dart';

// Redesign 2026-11-29 (Phase 1): the drawn moments.
void main() {
  setUpAll(() => GoogleFonts.config.allowRuntimeFetching = false);

  Widget app(Widget child, {bool still = false}) =>
      MediaQuery(data: MediaQueryData(disableAnimations: still), child: MaterialApp(theme: lightTheme, home: Scaffold(body: Center(child: child))));

  testWidgets('drawn check: says done or not, animates in, still under reduced motion', (tester) async {
    await tester.pumpWidget(app(const DrawnCheck(done: false)));
    expect(find.bySemanticsLabel('Not done yet'), findsOneWidget);
    await tester.pumpWidget(app(const DrawnCheck(done: true)));
    expect(tester.hasRunningAnimations, isTrue);
    await tester.pumpAndSettle();
    expect(find.bySemanticsLabel('Done'), findsOneWidget);
    await tester.pumpWidget(app(const DrawnCheck(key: ValueKey('s'), done: true), still: true));
    expect(tester.hasRunningAnimations, isFalse);
  });

  testWidgets('water level sloshes after a change, then stands still at the new share', (tester) async {
    await tester.pumpWidget(app(const SizedBox(width: 200, child: WaterLevel(fill: 0.2))));
    await tester.pumpAndSettle();
    await tester.pumpWidget(app(const SizedBox(width: 200, child: WaterLevel(fill: 0.5))));
    expect(tester.hasRunningAnimations, isTrue);
    await tester.pumpAndSettle();
    expect(find.bySemanticsLabel('50% of the water target'), findsOneWidget);
  });

  testWidgets('rest ring shows the clock', (tester) async {
    await tester.pumpWidget(app(const RestRing(left: 45, total: 90, label: '0:45')));
    await tester.pumpAndSettle();
    expect(find.text('0:45'), findsOneWidget);
  });
}
