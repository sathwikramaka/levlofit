import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:levlo/icon_tile.dart';
import 'package:levlo/icons.dart';
import 'package:levlo/theme.dart' show graphite;

// Icon tiles: every icon has a filled twin, and the set renders in light and dark without errors.
void main() {
  setUpAll(() async {
    GoogleFonts.config.allowRuntimeFetching = false;
    for (final (family, file) in [('PhosphorFill', 'Phosphor-Fill.ttf'), ('PhosphorLight', 'Phosphor-Light.ttf')]) {
      await (FontLoader(family)..addFont(rootBundle.load('assets/fonts/$file'))).load();
    }
  });

  test('every Levlofit icon has a filled twin in the Fill font', () {
    for (final i in [LvIcons.drop, LvIcons.forkKnife, LvIcons.sneakerMove, LvIcons.medal, LvIcons.house, LvIcons.barbell]) {
      expect(LvIcons.filled(i).fontFamily, 'PhosphorFill');
      expect(LvIcons.filled(i).codePoint, i.codePoint);
    }
  });

  for (final dark in [false, true]) {
    testWidgets('icon tiles render in ${dark ? 'dark' : 'light'}', (tester) async {
      tester.view.physicalSize = const Size(360, 200) * 2;
      tester.view.devicePixelRatio = 2;
      addTearDown(tester.view.reset);
      const set = [
        (LvIcons.drop, Area.water),
        (LvIcons.forkKnife, Area.food),
        (LvIcons.sneakerMove, Area.move),
        (LvIcons.notePencil, Area.mind),
        (LvIcons.moonStars, Area.sleep),
        (LvIcons.medal, Area.reward),
        (LvIcons.barbell, Area.move),
        (LvIcons.bookOpen, Area.sleep),
        (LvIcons.bowlFood, Area.food),
        (LvIcons.trophy, Area.reward),
        (LvIcons.scales, Area.water),
        (LvIcons.gear, Area.neutral),
      ];
      await tester.pumpWidget(MaterialApp(
        debugShowCheckedModeBanner: false,
        theme: ThemeData(brightness: dark ? Brightness.dark : Brightness.light), // no Google Fonts needed here
        home: Scaffold(
          body: RepaintBoundary(
            key: const ValueKey('tiles'),
            child: Container(
              color: dark ? graphite : Colors.white,
              padding: const EdgeInsets.all(16),
              child: Wrap(spacing: 14, runSpacing: 14, children: [for (final (i, a) in set) IconTile(i, area: a, size: 44)]),
            ),
          ),
        ),
      ));
      await tester.pump();
      expect(find.byType(IconTile), findsNWidgets(set.length));
      expect(tester.takeException(), isNull);
    });
  }
}
