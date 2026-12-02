import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:google_fonts/google_fonts.dart';

// The fonts the app uses ship inside it (assets/google_fonts, read first by the google_fonts package), so the first
// launch works offline and no phone asks Google's servers for them. google_fonts names a file Family-Weight.ttf, so a
// weight used in the code without a file here would silently fall back to a download.
void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  const weightNames = {400: 'Regular', 500: 'Medium', 600: 'SemiBold', 700: 'Bold', 800: 'ExtraBold'};

  test('every weight the code asks of Geist has a bundled file, and Unbounded and Noto Serif have theirs', () {
    final used = <int>{};
    for (final f in Directory('lib').listSync(recursive: true).whereType<File>().where((f) => f.path.endsWith('.dart'))) {
      for (final m in RegExp(r'FontWeight\.w(\d00)').allMatches(f.readAsStringSync())) {
        used.add(int.parse(m.group(1)!));
      }
    }
    used.add(400); // the default weight
    for (final w in used) {
      expect(weightNames.containsKey(w), isTrue, reason: 'w$w is used in lib/ but no file is bundled for it: add Geist-<name>.ttf');
      expect(File('assets/google_fonts/Geist-${weightNames[w]}.ttf').existsSync(), isTrue, reason: 'Geist w$w');
    }
    expect(File('assets/google_fonts/Unbounded-Bold.ttf').existsSync(), isTrue);
    expect(File('assets/google_fonts/NotoSerif-Regular.ttf').existsSync(), isTrue);
    expect(File('assets/google_fonts/NotoSerif-Bold.ttf').existsSync(), isTrue);
  });

  test('the files are TrueType fonts, static (no variable axes), and small enough to ship', () {
    var total = 0;
    for (final f in Directory('assets/google_fonts').listSync().whereType<File>()) {
      final bytes = f.readAsBytesSync();
      total += bytes.length;
      expect(bytes.sublist(0, 4), [0, 1, 0, 0], reason: '${f.path} is not a TrueType file');
      // A variable font carries an "fvar" table; the package loads each file as one fixed weight.
      expect(String.fromCharCodes(bytes.sublist(0, bytes.length < 4000 ? bytes.length : 4000)).contains('fvar'), isFalse, reason: '${f.path} looks variable');
    }
    expect(total, lessThan(3 * 1024 * 1024), reason: 'bundled fonts should stay under 3 MB');
  });

  test('the pubspec lists the fonts and an Open Font Licence for each family, and the licence page shows them', () {
    final pubspec = File('pubspec.yaml').readAsStringSync();
    expect(pubspec, contains('- assets/google_fonts/'));
    for (final l in ['Geist', 'Unbounded', 'NotoSerif']) {
      expect(pubspec, contains('assets/licenses/$l-OFL.txt'));
      expect(File('assets/licenses/$l-OFL.txt').readAsStringSync(), contains('SIL OPEN FONT LICENSE'));
    }
    final main = File('lib/main.dart').readAsStringSync();
    for (final l in ['Geist-OFL.txt', 'Unbounded-OFL.txt', 'NotoSerif-OFL.txt']) {
      expect(main, contains('assets/licenses/$l'));
    }
  });

  testWidgets('google_fonts finds every bundled style without a network (fetching is switched off here)', (tester) async {
    GoogleFonts.config.allowRuntimeFetching = false;
    final styles = [
      for (final w in [FontWeight.w400, FontWeight.w500, FontWeight.w600, FontWeight.w700, FontWeight.w800]) GoogleFonts.geist(fontWeight: w),
      GoogleFonts.unbounded(fontWeight: FontWeight.w700),
      GoogleFonts.notoSerif(),
      GoogleFonts.notoSerif(fontWeight: FontWeight.w700),
    ];
    await tester.runAsync(() => GoogleFonts.pendingFonts(styles)); // throws if a file is missing and fetching is off
    expect(styles.length, 8);
  });
}
