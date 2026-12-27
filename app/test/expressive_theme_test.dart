import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:levlo/theme.dart';

void main() {
  GoogleFonts.config.allowRuntimeFetching = false;

  testWidgets('buttons are pills at rest and rounded squares while pressed, in both themes', (tester) async {
    for (final theme in [lightTheme, darkTheme]) {
      for (final style in [theme.filledButtonTheme.style!, theme.outlinedButtonTheme.style!, theme.textButtonTheme.style!]) {
        expect(style.shape!.resolve({}), isA<StadiumBorder>());
        expect(style.shape!.resolve({WidgetState.pressed}), isA<RoundedRectangleBorder>());
        expect(style.animationDuration, isNot(Duration.zero));
      }
    }
  });
}
