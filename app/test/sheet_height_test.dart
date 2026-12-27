import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:levlo/session.dart';
import 'package:levlo/theme.dart';

// Found on an Android 15 emulator (2026-12-03): Flutter caps a plain bottom sheet at 9/16 of the screen, so on a tall
// phone the "How did it go?" sheet showed its chips but Save was below the fold with nothing to say so. It clipped Save
// by a few pixels on the emulator (866 dp of app height) and by far more on a 360 x 800 dp phone, the common size in
// India. Widget tests on the default 800 x 600 surface and theme never hit that cap, so this one uses a 360 x 800 dp
// screen and the app's own theme and fonts.
void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  GoogleFonts.config.allowRuntimeFetching = false;

  Future<double> saveBottom(WidgetTester tester, {required bool controlled}) async {
    tester.view.physicalSize = const Size(1080, 2400); // 360 x 800 dp
    tester.view.devicePixelRatio = 3;
    addTearDown(tester.view.reset);
    await tester.pumpWidget(MaterialApp(
      theme: lightTheme,
      home: Builder(
        builder: (context) => Scaffold(
          body: TextButton(
            onPressed: () => controlled
                ? showHowItWentSheet(context)
                : showModalBottomSheet<void>(context: context, builder: (_) => const HowItWentSheet()),
            child: const Text('open'),
          ),
        ),
      ),
    ));
    await tester.tap(find.text('open'));
    await tester.pumpAndSettle();
    return tester.getRect(find.text('Save')).bottom;
  }

  test('every bottom sheet in lib opens with isScrollControlled, so none is left on the 9/16 height cap', () {
    final missing = <String>[];
    for (final f in Directory('lib').listSync(recursive: true).whereType<File>().where((f) => f.path.endsWith('.dart'))) {
      final lines = f.readAsLinesSync();
      for (var i = 0; i < lines.length; i++) {
        final window = lines.skip(i).take(4).join(' ');
        if (lines[i].contains('showModalBottomSheet') && !window.contains('isScrollControlled: true')) missing.add('${f.path}:${i + 1}');
      }
    }
    expect(missing, isEmpty, reason: 'add isScrollControlled: true (and let the content scroll)');
  });

  testWidgets('the how-it-went sheet shows Save on screen on a 360 x 800 dp phone', (tester) async {
    final bottom = await saveBottom(tester, controlled: true);
    expect(bottom, lessThanOrEqualTo(800), reason: 'Save must be inside the screen without scrolling the sheet');
  });

  testWidgets('control: a plain bottom sheet is capped and pushes Save below the fold (why showHowItWentSheet exists)', (tester) async {
    final bottom = await saveBottom(tester, controlled: false);
    expect(bottom, greaterThan(800));
  });
}
