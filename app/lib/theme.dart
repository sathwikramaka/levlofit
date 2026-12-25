// Levlofit theme. Values come from DESIGN.md sections 2 and 3; change them there first.
import 'package:flutter/cupertino.dart' show CupertinoPageTransitionsBuilder;
import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';

import 'icons.dart';

const accent = Color(0xFFFF6A1A); // Levlofit Orange: fills only
const graphite = Color(0xFF0E0E10);
const cloud = Color(0xFFF0EEE9);
const softGrey = Color(0xFFECECEE); // light page background (soft card look, owner request 2026-11-07)
const charcoal = Color(0xFF3A3A3E);
const cardRadius = 20.0;

/// Progress and done fills: green, the one colour beside the orange. Pair it with a number or label.
Color progressColor(BuildContext context) => Theme.of(context).brightness == Brightness.dark ? const Color(0xFF8CC67A) : const Color(0xFF7DB86A);

/// Done as text or a small mark (DESIGN.md `success`): readable where the progress green is too light for text.
Color successColor(BuildContext context) => Theme.of(context).brightness == Brightness.dark ? const Color(0xFF5FB482) : const Color(0xFF2F7D4F);

// Role mapping: primary = accent, secondary = ink, tertiary = accent-text,
// surfaceContainerHighest = surface-2, onSurfaceVariant = muted, outline = border.
const _light = ColorScheme(
  brightness: Brightness.light,
  primary: accent,
  onPrimary: graphite,
  secondary: charcoal,
  onSecondary: cloud,
  tertiary: Color(0xFFB8420B),
  onTertiary: cloud,
  error: Color(0xFFB3261E),
  onError: Colors.white,
  surface: Colors.white,
  onSurface: graphite,
  surfaceContainerHighest: Color(0xFFE1E1E4),
  onSurfaceVariant: Color(0xFF5C5C63),
  outline: Color(0xFFE6E6E9),
  outlineVariant: Color(0xFFE6E6E9),
);

const _dark = ColorScheme(
  brightness: Brightness.dark,
  primary: accent,
  onPrimary: graphite,
  secondary: cloud,
  onSecondary: graphite,
  tertiary: Color(0xFFFF8A4C),
  onTertiary: graphite,
  error: Color(0xFFF2766B),
  onError: graphite,
  surface: Color(0xFF18181B),
  onSurface: cloud,
  surfaceContainerHighest: Color(0xFF222226),
  onSurfaceVariant: Color(0xFF9A9690),
  outline: Color(0xFF2A2A2E),
  outlineVariant: Color(0xFF2A2A2E),
);

final lightTheme = _build(_light, softGrey);
final darkTheme = _build(_dark, graphite);

/// A text button that starts at its card's text edge: the default 12 dp side padding pushed "Check my real level" and
/// "Open hybrid training" in from the text above them (seen on an emulator, 2026-12-03). Height stays 44 dp.
final flushTextButton = TextButton.styleFrom(padding: const EdgeInsets.symmetric(vertical: 8));

/// Small section label: sentence case, never capitals (redesign 2026-12-24).
TextStyle monoLabel(BuildContext context) =>
    GoogleFonts.geist(fontSize: 13, fontWeight: FontWeight.w600, color: Theme.of(context).colorScheme.onSurfaceVariant);

/// Geist with tabular figures, for numbers that change.
TextStyle monoNumber(BuildContext context, {double size = 28}) => GoogleFonts.geist(
  fontSize: size,
  fontWeight: FontWeight.w500,
  color: Theme.of(context).colorScheme.onSurface,
  fontFeatures: const [FontFeature.tabularFigures()],
);

/// Choices on one line that scrolls sideways, so filters never push the list they filter off the screen.
class ChipRow extends StatelessWidget {
  const ChipRow({super.key, required this.children});
  final List<Widget> children;

  @override
  Widget build(BuildContext context) => SingleChildScrollView(
    scrollDirection: Axis.horizontal,
    clipBehavior: Clip.none,
    child: Row(children: [for (final x in children) Padding(padding: const EdgeInsets.only(right: 8), child: x)]),
  );
}

/// Inputs get a visible label above them, never placeholder-only.
class FieldLabel extends StatelessWidget {
  const FieldLabel(this.text, {super.key});
  final String text;

  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.only(bottom: 8),
    child: Text(text, style: Theme.of(context).textTheme.labelLarge),
  );
}

/// Error line: icon + text, never colour alone. Announced by screen readers.
class ErrorLine extends StatelessWidget {
  const ErrorLine(this.message, {super.key});
  final String message;

  @override
  Widget build(BuildContext context) {
    final color = Theme.of(context).colorScheme.error;
    return Semantics(
      liveRegion: true,
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Padding(
            padding: const EdgeInsets.only(top: 2),
            child: Icon(LvIcons.warningCircle, size: 18, color: color),
          ),
          const SizedBox(width: 8),
          Expanded(
            child: Text(message, style: TextStyle(color: color, fontSize: 14, height: 1.4)),
          ),
        ],
      ),
    );
  }
}

/// Motion tokens (DESIGN.md 9): every animation picks one of these, so the app moves at one rhythm.
abstract final class Motion {
  static const short = 160; // taps, toggles, small fades
  static const medium = 240; // cards, sheets, screen changes
  static const long = 360; // larger moves, emphasis
  static const reveal = 700; // bars and rings filling
  static const moment = 900; // counts and celebrations
}

/// A duration from [Motion], or none under reduced motion.
Duration motion(BuildContext context, [int ms = Motion.medium]) => MediaQuery.disableAnimationsOf(context) ? Duration.zero : Duration(milliseconds: ms);

/// The brand ease (DESIGN.md, logo motion): fast start, long soft settle.
const spring = Cubic(0.32, 0.72, 0, 1);

/// Fades its child in once. Short on purpose: a long page must never sit empty while sections wait their turn.
class Reveal extends StatelessWidget {
  const Reveal({super.key, required this.child, this.index = 0});
  final Widget child;
  final int index;

  @override
  Widget build(BuildContext context) {
    final d = motion(context, Motion.short);
    if (d == Duration.zero) return child;
    return TweenAnimationBuilder<double>(
      tween: Tween(begin: 0, end: 1),
      duration: d,
      curve: Curves.easeOut,
      builder: (_, v, c) => Opacity(opacity: v, child: c),
      child: child,
    );
  }
}

/// Wraps each item in a [Reveal], skipping plain spacers so the stagger counts only real content.
List<Widget> staggered(List<Widget> items) {
  var i = 0;
  return [for (final w in items) w is SizedBox && w.child == null ? w : Reveal(index: i++, child: w)];
}

/// Counts a number up from zero on first build. Keeps any decimals the value has.
class CountUp extends StatelessWidget {
  const CountUp(this.value, {super.key, required this.style});
  final String value;
  final TextStyle style;

  @override
  Widget build(BuildContext context) {
    final n = num.tryParse(value);
    final d = motion(context, Motion.moment);
    if (n == null || d == Duration.zero) return Text(value, style: style);
    final decimals = value.contains('.') ? value.split('.').last.length : 0;
    return TweenAnimationBuilder<double>(
      tween: Tween(begin: 0, end: n.toDouble()),
      duration: d,
      curve: spring,
      builder: (_, v, _) => Text(v.toStringAsFixed(decimals), style: style.copyWith(fontFeatures: const [FontFeature.tabularFigures()])),
    );
  }
}

/// A full-height column with Spacers that still fits when it cannot: at large text sizes (to 200 %) it scrolls
/// instead of overflowing; otherwise it fills the screen exactly as a plain Column would.
class FillOrScroll extends StatelessWidget {
  const FillOrScroll({super.key, required this.child});
  final Widget child; // a Column, usually with Spacers

  @override
  Widget build(BuildContext context) => LayoutBuilder(
        builder: (context, box) => SingleChildScrollView(
          child: ConstrainedBox(constraints: BoxConstraints(minHeight: box.maxHeight), child: IntrinsicHeight(child: child)),
        ),
      );
}

/// A number that rolls like an odometer when it changes: each digit that differs slides up out of view and the new
/// one slides in under it. Tabular figures keep the width steady. Still under reduced motion.
class RollingNumber extends StatelessWidget {
  const RollingNumber(this.value, {super.key, required this.style, this.prefix = ''});
  final int value;
  final TextStyle style;
  final String prefix; // e.g. '+', not animated

  @override
  Widget build(BuildContext context) {
    final s = style.copyWith(fontFeatures: const [FontFeature.tabularFigures()]);
    final d = motion(context, Motion.long);
    final digits = value.abs().toString().split('');
    return Semantics(
      label: '$prefix${value < 0 ? '-' : ''}${digits.join()}',
      excludeSemantics: true,
      child: Row(mainAxisSize: MainAxisSize.min, children: [
        if (prefix.isNotEmpty || value < 0) Text('$prefix${value < 0 ? '-' : ''}', style: s),
        for (final (i, ch) in digits.indexed)
          ClipRect(
            key: ValueKey('place-${digits.length - i}'),
            child: AnimatedSwitcher(
              duration: d,
              switchInCurve: spring,
              switchOutCurve: Curves.easeInCubic,
              // Keyed by place from the right, so 9 -> 10 rolls the ones and adds a tens digit.
              transitionBuilder: (child, a) {
                final incoming = child.key == ValueKey('${digits.length - i}:$ch');
                return SlideTransition(
                  position: Tween(begin: Offset(0, incoming ? 1 : -1), end: Offset.zero).animate(a),
                  child: FadeTransition(opacity: a, child: child),
                );
              },
              child: Text(ch, key: ValueKey('${digits.length - i}:$ch'), style: s),
            ),
          ),
      ]),
    );
  }
}

/// The word on a [ButtonSegment]: at large text it shrinks to fit instead of breaking in the middle.
class SegmentLabel extends StatelessWidget {
  const SegmentLabel(this.text, {super.key});
  final String text;

  @override
  Widget build(BuildContext context) => FittedBox(fit: BoxFit.scaleDown, child: Text(text, maxLines: 1));
}

/// Presses in slightly under the finger, like a physical key.
class Pressable extends StatefulWidget {
  const Pressable({super.key, required this.child});
  final Widget child;

  @override
  State<Pressable> createState() => _PressableState();
}

class _PressableState extends State<Pressable> {
  bool _down = false;

  void _set(bool v) => setState(() => _down = v);

  @override
  Widget build(BuildContext context) => Listener(
    onPointerDown: (_) => _set(true),
    onPointerUp: (_) => _set(false),
    onPointerCancel: (_) => _set(false),
    child: AnimatedScale(scale: _down ? 0.98 : 1, duration: motion(context, Motion.short), curve: Curves.easeOutCubic, child: widget.child),
  );
}

/// Page change: the new page rises a few pixels and fades in on the brand ease; no sideways slide.
class _RiseTransitions extends PageTransitionsBuilder {
  const _RiseTransitions();

  @override
  Widget buildTransitions<T>(PageRoute<T> route, BuildContext context, Animation<double> a, Animation<double> b, Widget child) {
    final inCurve = CurvedAnimation(parent: a, curve: spring, reverseCurve: Curves.easeInCubic);
    final outCurve = CurvedAnimation(parent: b, curve: spring);
    return FadeTransition(
      opacity: Tween(begin: 1.0, end: 0.6).animate(outCurve),
      child: FadeTransition(
        opacity: inCurve,
        child: SlideTransition(
          position: Tween(begin: const Offset(0, 0.03), end: Offset.zero).animate(inCurve),
          child: child,
        ),
      ),
    );
  }
}

/// Pill at rest, a rounded square while pressed: the press is felt in the shape, then springs back.
final _pressMorph = WidgetStateProperty.resolveWith<OutlinedBorder>((states) =>
    states.contains(WidgetState.pressed) ? RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)) : const StadiumBorder());

ThemeData _build(ColorScheme c, Color bg) {
  final r12 = BorderRadius.circular(18);
  OutlineInputBorder border(Color color, [double width = 1]) => OutlineInputBorder(
    borderRadius: r12,
    borderSide: BorderSide(color: color, width: width),
  );

  final text = GoogleFonts.geistTextTheme(ThemeData(brightness: c.brightness).textTheme)
      .copyWith(
        // Emphasized (Material 3 Expressive): page titles and big questions heavier and tighter than body headings.
        headlineMedium: GoogleFonts.geist(fontSize: 34, height: 1.05, fontWeight: FontWeight.w800, letterSpacing: -1.2),
        headlineSmall: GoogleFonts.geist(fontSize: 26, height: 1.15, fontWeight: FontWeight.w700, letterSpacing: -0.7),
        titleLarge: GoogleFonts.geist(fontSize: 22, height: 1.2, fontWeight: FontWeight.w700, letterSpacing: -0.5),
        titleMedium: GoogleFonts.geist(fontSize: 17, height: 1.3, fontWeight: FontWeight.w600, letterSpacing: 0),
        titleSmall: GoogleFonts.geist(fontSize: 15, height: 1.3, fontWeight: FontWeight.w600, letterSpacing: 0),
        // Material spaces small text out by up to half a pixel a letter; Geist is drawn to need none.
        bodyLarge: GoogleFonts.geist(fontSize: 16, height: 1.5, letterSpacing: 0),
        bodyMedium: GoogleFonts.geist(fontSize: 15, height: 1.5, letterSpacing: 0),
        labelLarge: GoogleFonts.geist(fontSize: 14, height: 1.3, fontWeight: FontWeight.w600, letterSpacing: 0),
        bodySmall: GoogleFonts.geist(fontSize: 13, height: 1.45, letterSpacing: 0),
      )
      .apply(bodyColor: c.onSurface, displayColor: c.onSurface);

  return ThemeData(
    colorScheme: c,
    pageTransitionsTheme: const PageTransitionsTheme(
      builders: {
        // Android: the system back gesture previews the screen underneath (predictive back); taps and buttons use
        // the platform's fade-forwards move.
        TargetPlatform.android: PredictiveBackPageTransitionsBuilder(),
        TargetPlatform.iOS: CupertinoPageTransitionsBuilder(), // keeps the iOS back swipe
        TargetPlatform.windows: _RiseTransitions(),
        TargetPlatform.macOS: _RiseTransitions(),
        TargetPlatform.linux: _RiseTransitions(),
        TargetPlatform.fuchsia: _RiseTransitions(),
      },
    ),
    scaffoldBackgroundColor: bg,
    textTheme: text,
    appBarTheme: AppBarTheme(backgroundColor: bg, foregroundColor: c.onSurface, elevation: 0, scrolledUnderElevation: 0),
    filledButtonTheme: FilledButtonThemeData(
      style: FilledButton.styleFrom(
        backgroundColor: c.primary,
        foregroundColor: c.onPrimary,
        disabledBackgroundColor: c.surfaceContainerHighest,
        disabledForegroundColor: c.onSurfaceVariant,
        minimumSize: const Size(64, 52),
        textStyle: GoogleFonts.geist(fontSize: 16, fontWeight: FontWeight.w700),
      ).copyWith(shape: _pressMorph, animationDuration: const Duration(milliseconds: Motion.short)),
    ),
    outlinedButtonTheme: OutlinedButtonThemeData(
      style: OutlinedButton.styleFrom(
        foregroundColor: c.onSurface,
        side: BorderSide(color: c.onSurface.withValues(alpha: 0.25)),
        minimumSize: const Size(64, 52),
        textStyle: GoogleFonts.geist(fontSize: 16, fontWeight: FontWeight.w600),
      ).copyWith(shape: _pressMorph, animationDuration: const Duration(milliseconds: Motion.short)),
    ),
    textButtonTheme: TextButtonThemeData(
      style: TextButton.styleFrom(
        foregroundColor: c.onSurface,
        minimumSize: const Size(44, 44),
        textStyle: GoogleFonts.geist(fontSize: 15, fontWeight: FontWeight.w600),
      ).copyWith(shape: _pressMorph, animationDuration: const Duration(milliseconds: Motion.short)),
    ),
    inputDecorationTheme: InputDecorationTheme(
      errorMaxLines: 3, // a narrow field (height, weight) says the whole sentence
      filled: true,
      fillColor: c.surface,
      contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
      hintStyle: TextStyle(color: c.onSurfaceVariant),
      floatingLabelStyle: TextStyle(color: c.onSurfaceVariant),
      border: border(c.outline),
      enabledBorder: border(c.outline),
      focusedBorder: border(c.onSurface, 1.5),
      errorBorder: border(c.error, 1.5),
      focusedErrorBorder: border(c.error, 1.5),
      errorStyle: TextStyle(color: c.error, fontSize: 13),
    ),
    cardTheme: CardThemeData(
      color: c.surface,
      elevation: 0,
      margin: EdgeInsets.zero,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(cardRadius),
        side: BorderSide.none,
      ),
    ),
    dialogTheme: DialogThemeData(
      backgroundColor: c.surface,
      titleTextStyle: GoogleFonts.geist(fontSize: 22, height: 1.2, fontWeight: FontWeight.w700, letterSpacing: -0.5, color: c.onSurface),
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(cardRadius)),
    ),
    bottomSheetTheme: BottomSheetThemeData(
      backgroundColor: c.surface,
      showDragHandle: true,
      shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(cardRadius))),
    ),
    // Off must be seen too: a dark ring and thumb, not grey on grey.
    switchTheme: SwitchThemeData(
      thumbColor: WidgetStateProperty.resolveWith((s) => s.contains(WidgetState.selected) ? c.onPrimary : c.onSurfaceVariant),
      trackColor: WidgetStateProperty.resolveWith((s) => s.contains(WidgetState.selected) ? c.primary : Colors.transparent),
      trackOutlineColor: WidgetStateProperty.resolveWith((s) => s.contains(WidgetState.selected) ? c.primary : c.onSurfaceVariant),
    ),
    chipTheme: ChipThemeData(
      shape: const StadiumBorder(),
      side: BorderSide(color: c.outline),
      backgroundColor: c.surface,
      selectedColor: c.secondary,
      secondarySelectedColor: c.secondary,
      checkmarkColor: c.onSecondary,
      // FilterChip reads labelStyle whether selected or not, so the colour follows the state.
      labelStyle: GoogleFonts.geist(fontSize: 14, fontWeight: FontWeight.w500, color: WidgetStateColor.resolveWith((s) => s.contains(WidgetState.selected) ? c.onSecondary : c.onSurface)),
      secondaryLabelStyle: GoogleFonts.geist(fontSize: 14, fontWeight: FontWeight.w600, color: c.onSecondary),
      showCheckmark: false,
    ),
    progressIndicatorTheme: ProgressIndicatorThemeData(color: c.primary, linearTrackColor: c.surfaceContainerHighest),
    dividerTheme: DividerThemeData(color: c.outline, thickness: 1, space: 1),
    snackBarTheme: SnackBarThemeData(
      behavior: SnackBarBehavior.floating,
      backgroundColor: c.onSurface,
      contentTextStyle: GoogleFonts.geist(color: c.surface, fontSize: 14),
      shape: RoundedRectangleBorder(borderRadius: r12),
    ),
  );
}
