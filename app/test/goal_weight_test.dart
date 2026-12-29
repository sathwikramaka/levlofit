import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:levlo/dashboard.dart';
import 'package:levlo/main.dart' show prefs;
import 'package:levlo/theme.dart';
import 'package:shared_preferences/shared_preferences.dart';

/// Saving a goal weight broke the whole page (emulator walk 2026-12-29).
void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  GoogleFonts.config.allowRuntimeFetching = false;

  testWidgets('a goal weight can be set, changed and removed', (tester) async {
    SharedPreferences.setMockInitialValues({});
    prefs = await SharedPreferences.getInstance();
    tester.view.physicalSize = const Size(360, 1800) * 2;
    tester.view.devicePixelRatio = 2;
    addTearDown(tester.view.reset);
    final body = <Map<String, dynamic>>[for (final (d, kg) in [('2026-12-07', 66.0), ('2026-12-22', 65.9), ('2026-12-28', 66.0)]) {'measured_on': d, 'weight_kg': kg}];
    await tester.pumpWidget(MaterialApp(theme: darkTheme, home: progressBodyForTest(const {'trainingDaysPerWeek': 3, 'weightGoal': 'maintain'}, const [], body)));
    await tester.pumpAndSettle();
    if (find.text('Weight and measurements').evaluate().isNotEmpty) {
      await tester.tap(find.text('Weight and measurements'));
      await tester.pumpAndSettle();
    }
    for (final (open, type, press, left) in [('Goal', '62', 'Save', 62.0), ('Goal 62.0', '61', 'Save', 61.0), ('Goal 61.0', '', 'Remove', null)]) {
      await tester.ensureVisible(find.text(open));
      await tester.tap(find.text(open));
      await tester.pumpAndSettle();
      if (type.isNotEmpty) await tester.enterText(find.byType(TextField), type);
      await tester.tap(find.text(press));
      await tester.pumpAndSettle();
      expect(tester.takeException(), isNull);
      expect(prefs.getDouble('goal_weight_kg'), left);
    }
  });
}
