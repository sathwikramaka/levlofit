// Icon tiles (owner request 2026-11-29: icons with more life than thin lines): a filled Phosphor icon on a small
// rounded tile tinted in its area's colour, shaded top to bottom in that one hue, with a fine light edge along the top,
// like a pressed enamel badge. Flat enough for the house style, warm enough to read at a glance. Same hue only: no
// rainbow gradients, and colour is never the only signal (every tile sits beside a label).
import 'package:flutter/material.dart';

import 'icons.dart';
import 'theme.dart';

/// Areas of the app, each with one hue (light, dark).
enum Area {
  water(Color(0xFF2F7FC1), Color(0xFF6FB2E8)),
  food(Color(0xFF3E9B5F), Color(0xFF7CCB93)),
  move(Color(0xFF1F8F99), Color(0xFF5CC9D2)),
  mind(Color(0xFFB7791F), Color(0xFFE8B455)),
  sleep(Color(0xFF4F6BB8), Color(0xFF8DA2E0)),
  reward(accent, accent),
  neutral(Color(0xFF5C5C63), Color(0xFF9A9690));

  const Area(this.light, this.dark);
  final Color light, dark;

  Color of(BuildContext context) => Theme.of(context).brightness == Brightness.dark ? dark : light;
}

class IconTile extends StatelessWidget {
  const IconTile(this.icon, {super.key, required this.area, this.size = 40, this.semanticLabel});
  final IconData icon; // any LvIcons icon; drawn in its filled weight
  final Area area;
  final double size;
  final String? semanticLabel;

  @override
  Widget build(BuildContext context) {
    final hue = area.of(context);
    final dark = Theme.of(context).brightness == Brightness.dark;
    final r = BorderRadius.circular(size * 0.3);
    return Semantics(
      label: semanticLabel,
      excludeSemantics: semanticLabel != null,
      child: ClipRRect(
        borderRadius: r,
        child: SizedBox.square(
          dimension: size,
          child: Stack(children: [
            // One hue, a little lighter at the top: depth without a second colour.
            Positioned.fill(
              child: DecoratedBox(
                decoration: BoxDecoration(
                  gradient: LinearGradient(
                    begin: Alignment.topCenter,
                    end: Alignment.bottomCenter,
                    colors: [hue.withValues(alpha: dark ? 0.30 : 0.20), hue.withValues(alpha: dark ? 0.18 : 0.11)],
                  ),
                ),
              ),
            ),
            // A fine light edge along the top, as light catches a pressed badge.
            Positioned(left: 0, right: 0, top: 0, height: 1, child: ColoredBox(color: Colors.white.withValues(alpha: dark ? 0.10 : 0.55))),
            Center(child: Icon(LvIcons.filled(icon), size: size * 0.52, color: hue)),
          ]),
        ),
      ),
    );
  }
}
