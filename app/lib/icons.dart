// Phosphor Light (MIT, assets/fonts/PHOSPHOR-LICENSE), bundled directly because
// phosphor_flutter 2.1.0 subclasses IconData, which is final since Flutter 3.47.
// Add icons as needed: codepoints are in phosphor_flutter's phosphor_icons_light.dart.
import 'package:flutter/widgets.dart';

abstract final class LvIcons {
  static const _f = 'PhosphorLight';

  static const _ff = 'PhosphorFill';

  /// The same icon in Phosphor Fill (assets/fonts/Phosphor-Fill.ttf, MIT, same licence file). Phosphor keeps one
  /// codepoint per icon across weights; the twins are constants so release builds can still tree-shake the fonts.
  /// Used for selected tabs and icon tiles. An icon missing here falls back to its line weight.
  static IconData filled(IconData i) => _filled[i.codePoint] ?? i;

  static const _filled = <int, IconData>{
    0xe058: IconData(0xe058, fontFamily: _ff, matchTextDirection: true),
    0xe08e: IconData(0xe08e, fontFamily: _ff),
    0xe094: IconData(0xe094, fontFamily: _ff),
    0xe0b6: IconData(0xe0b6, fontFamily: _ff),
    0xe0e6: IconData(0xe0e6, fontFamily: _ff),
    0xe10a: IconData(0xe10a, fontFamily: _ff),
    0xe10e: IconData(0xe10e, fontFamily: _ff),
    0xe138: IconData(0xe138, fontFamily: _ff, matchTextDirection: true),
    0xe13a: IconData(0xe13a, fontFamily: _ff, matchTextDirection: true),
    0xe156: IconData(0xe156, fontFamily: _ff),
    0xe168: IconData(0xe168, fontFamily: _ff),
    0xe182: IconData(0xe182, fontFamily: _ff),
    0xe184: IconData(0xe184, fontFamily: _ff),
    0xe1ca: IconData(0xe1ca, fontFamily: _ff),
    0xe210: IconData(0xe210, fontFamily: _ff),
    0xe220: IconData(0xe220, fontFamily: _ff),
    0xe224: IconData(0xe224, fontFamily: _ff),
    0xe262: IconData(0xe262, fontFamily: _ff),
    0xe270: IconData(0xe270, fontFamily: _ff),
    0xe2a8: IconData(0xe2a8, fontFamily: _ff),
    0xe2c2: IconData(0xe2c2, fontFamily: _ff),
    0xe2dc: IconData(0xe2dc, fontFamily: _ff),
    0xe2de: IconData(0xe2de, fontFamily: _ff),
    0xe2f0: IconData(0xe2f0, fontFamily: _ff),
    0xe30c: IconData(0xe30c, fontFamily: _ff),
    0xe320: IconData(0xe320, fontFamily: _ff),
    0xe32a: IconData(0xe32a, fontFamily: _ff),
    0xe34c: IconData(0xe34c, fontFamily: _ff),
    0xe3b4: IconData(0xe3b4, fontFamily: _ff),
    0xe3d0: IconData(0xe3d0, fontFamily: _ff),
    0xe3d4: IconData(0xe3d4, fontFamily: _ff),
    0xe408: IconData(0xe408, fontFamily: _ff),
    0xe42a: IconData(0xe42a, fontFamily: _ff, matchTextDirection: true),
    0xe492: IconData(0xe492, fontFamily: _ff),
    0xe4a6: IconData(0xe4a6, fontFamily: _ff),
    0xe4ac: IconData(0xe4ac, fontFamily: _ff),
    0xe4ae: IconData(0xe4ae, fontFamily: _ff),
    0xe4c4: IconData(0xe4c4, fontFamily: _ff),
    0xe4e2: IconData(0xe4e2, fontFamily: _ff),
    0xe4f6: IconData(0xe4f6, fontFamily: _ff),
    0xe538: IconData(0xe538, fontFamily: _ff),
    0xe58e: IconData(0xe58e, fontFamily: _ff),
    0xe624: IconData(0xe624, fontFamily: _ff),
    0xe67e: IconData(0xe67e, fontFamily: _ff),
    0xe6a2: IconData(0xe6a2, fontFamily: _ff),
    0xe6b8: IconData(0xe6b8, fontFamily: _ff),
    0xe700: IconData(0xe700, fontFamily: _ff),
    0xe730: IconData(0xe730, fontFamily: _ff),
    0xe734: IconData(0xe734, fontFamily: _ff),
    0xe736: IconData(0xe736, fontFamily: _ff),
    0xe73a: IconData(0xe73a, fontFamily: _ff),
    0xe74e: IconData(0xe74e, fontFamily: _ff),
    0xe750: IconData(0xe750, fontFamily: _ff),
    0xe7ae: IconData(0xe7ae, fontFamily: _ff),
    0xe812: IconData(0xe812, fontFamily: _ff),
    0xeaa4: IconData(0xeaa4, fontFamily: _ff),
    0xed60: IconData(0xed60, fontFamily: _ff),
  };

  static const sneakerMove = IconData(0xed60, fontFamily: _f);
  static const medal = IconData(0xe320, fontFamily: _f);
  static const bowlFood = IconData(0xeaa4, fontFamily: _f);
  static const egg = IconData(0xe812, fontFamily: _f);
  static const moonStars = IconData(0xe58e, fontFamily: _f);
  static const heart = IconData(0xe2a8, fontFamily: _f);
  static const personSimpleWalk = IconData(0xe73a, fontFamily: _f);
  static const eye = IconData(0xe220, fontFamily: _f);
  static const gear = IconData(0xe270, fontFamily: _f);
  static const pill = IconData(0xe700, fontFamily: _f);
  static const personSimpleBike = IconData(0xe734, fontFamily: _f);
  static const personSimpleSwim = IconData(0xe736, fontFamily: _f);
  static const lightning = IconData(0xe2de, fontFamily: _f);
  static const mountains = IconData(0xe7ae, fontFamily: _f);
  static const trophy = IconData(0xe67e, fontFamily: _f);
  static const shareNetwork = IconData(0xe408, fontFamily: _f);
  static const eyeSlash = IconData(0xe224, fontFamily: _f);
  static const check = IconData(0xe182, fontFamily: _f);
  static const arrowLeft = IconData(0xe058, fontFamily: _f, matchTextDirection: true);
  static const warningCircle = IconData(0xe4e2, fontFamily: _f);
  static const userCircle = IconData(0xe4c4, fontFamily: _f);
  static const signOut = IconData(0xe42a, fontFamily: _f, matchTextDirection: true);
  static const trash = IconData(0xe4a6, fontFamily: _f);
  static const x = IconData(0xe4f6, fontFamily: _f);
  static const magnifyingGlass = IconData(0xe30c, fontFamily: _f);
  static const pencilSimple = IconData(0xe3b4, fontFamily: _f);
  static const caretRight = IconData(0xe13a, fontFamily: _f, matchTextDirection: true);
  static const bookOpen = IconData(0xe0e6, fontFamily: _f);
  static const barbell = IconData(0xe0b6, fontFamily: _f);
  static const list = IconData(0xe2f0, fontFamily: _f);
  static const house = IconData(0xe2c2, fontFamily: _f);
  static const forkKnife = IconData(0xe262, fontFamily: _f);
  static const calendarBlank = IconData(0xe10a, fontFamily: _f);
  static const chartLineUp = IconData(0xe156, fontFamily: _f);
  static const calculator = IconData(0xe538, fontFamily: _f);
  static const drop = IconData(0xe210, fontFamily: _f);
  static const sparkle = IconData(0xe6a2, fontFamily: _f);
  static const caretLeft = IconData(0xe138, fontFamily: _f, matchTextDirection: true);
  static const plus = IconData(0xe3d4, fontFamily: _f);
  static const scales = IconData(0xe750, fontFamily: _f);
  static const personSimpleRun = IconData(0xe730, fontFamily: _f);
  static const flame = IconData(0xe624, fontFamily: _f);
  static const arrowUp = IconData(0xe08e, fontFamily: _f);
  static const arrowsClockwise = IconData(0xe094, fontFamily: _f);
  static const brain = IconData(0xe74e, fontFamily: _f);
  static const camera = IconData(0xe10e, fontFamily: _f);
  static const clockCounterClockwise = IconData(0xe1a0, fontFamily: _f);
  static const chatCircle = IconData(0xe168, fontFamily: _f);
  static const checkCircle = IconData(0xe184, fontFamily: _f);
  static const copy = IconData(0xe1ca, fontFamily: _f);
  static const notePencil = IconData(0xe34c, fontFamily: _f);
  static const play = IconData(0xe3d0, fontFamily: _f);
  static const ruler = IconData(0xe6b8, fontFamily: _f);
  static const timer = IconData(0xe492, fontFamily: _f);
  static const trendDown = IconData(0xe4ac, fontFamily: _f);
  static const trendUp = IconData(0xe4ae, fontFamily: _f);
  static const lightbulb = IconData(0xe2dc, fontFamily: _f);
  static const minus = IconData(0xe32a, fontFamily: _f);
}
