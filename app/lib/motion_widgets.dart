// Small drawn moments shared by several screens: a check that draws itself, a water level that sloshes as it rises,
// and the rest countdown ring. Each settles at once under reduced motion.
import 'dart:math' as math;

import 'package:flutter/material.dart';

import 'theme.dart';

/// A ring that closes, then a check that strokes in, when [done] turns true (or on first build, after [delay]).
/// Not done: an empty ring.
class DrawnCheck extends StatefulWidget {
  const DrawnCheck({super.key, required this.done, this.size = 20, this.delay = Duration.zero});
  final bool done;
  final double size;
  final Duration delay;

  @override
  State<DrawnCheck> createState() => _DrawnCheckState();
}

class _DrawnCheckState extends State<DrawnCheck> with SingleTickerProviderStateMixin {
  late final _c = AnimationController(vsync: this, duration: const Duration(milliseconds: Motion.long + 200));
  bool _started = false;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_started) return;
    _started = true;
    if (!widget.done) return;
    if (MediaQuery.disableAnimationsOf(context)) {
      _c.value = 1;
    } else {
      Future<void>.delayed(widget.delay, () => mounted ? _c.forward() : null);
    }
  }

  @override
  void didUpdateWidget(DrawnCheck old) {
    super.didUpdateWidget(old);
    if (widget.done == old.done) return;
    if (MediaQuery.disableAnimationsOf(context)) {
      _c.value = widget.done ? 1 : 0;
    } else {
      widget.done ? _c.forward(from: 0) : _c.value = 0;
    }
  }

  @override
  void dispose() {
    _c.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final c = Theme.of(context).colorScheme;
    return Semantics(
      label: widget.done ? 'Done' : 'Not done yet',
      excludeSemantics: true,
      child: SizedBox.square(
        dimension: widget.size,
        child: AnimatedBuilder(
          animation: _c,
          builder: (_, _) => CustomPaint(painter: _CheckPainter(_c.value, progressColor(context), c.onSurfaceVariant)),
        ),
      ),
    );
  }
}

class _CheckPainter extends CustomPainter {
  _CheckPainter(this.p, this.on, this.off);
  final double p;
  final Color on, off;

  @override
  void paint(Canvas canvas, Size s) {
    final r = s.width / 2 - 1;
    final centre = s.center(Offset.zero);
    final stroke = (s.width * 0.09).clamp(1.4, 2.2);
    canvas.drawCircle(centre, r, Paint()
      ..color = off.withValues(alpha: 0.5)
      ..style = PaintingStyle.stroke
      ..strokeWidth = stroke);
    if (p == 0) return;
    final ring = (p / 0.55).clamp(0.0, 1.0);
    final tick = ((p - 0.45) / 0.55).clamp(0.0, 1.0);
    canvas.drawArc(Rect.fromCircle(center: centre, radius: r), -math.pi / 2, 2 * math.pi * spring.transform(ring), false, Paint()
      ..color = on
      ..style = PaintingStyle.stroke
      ..strokeWidth = stroke
      ..strokeCap = StrokeCap.round);
    if (ring >= 1) canvas.drawCircle(centre, r, Paint()..color = on);
    if (tick > 0) {
      final path = Path()
        ..moveTo(s.width * 0.28, s.height * 0.52)
        ..lineTo(s.width * 0.44, s.height * 0.67)
        ..lineTo(s.width * 0.73, s.height * 0.36);
      final m = path.computeMetrics().first;
      canvas.drawPath(m.extractPath(0, m.length * spring.transform(tick)), Paint()
        ..color = graphite
        ..style = PaintingStyle.stroke
        ..strokeWidth = stroke * 1.1
        ..strokeCap = StrokeCap.round
        ..strokeJoin = StrokeJoin.round);
    }
  }

  @override
  bool shouldRepaint(_CheckPainter o) => o.p != p || o.on != on || o.off != off;
}

/// A water level: the bar fills to [fill] and its leading edge sloshes as a wave that dies down after each change.
class WaterLevel extends StatefulWidget {
  const WaterLevel({super.key, required this.fill, this.height = 10});
  final double fill; // 0 to 1
  final double height;

  @override
  State<WaterLevel> createState() => _WaterLevelState();
}

class _WaterLevelState extends State<WaterLevel> with SingleTickerProviderStateMixin {
  late final _c = AnimationController(vsync: this, duration: const Duration(milliseconds: 1400));
  double _from = 0;
  bool _started = false;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_started) return;
    _started = true;
    _go(0);
  }

  @override
  void didUpdateWidget(WaterLevel old) {
    super.didUpdateWidget(old);
    if (widget.fill != old.fill) _go(_level(old.fill));
  }

  double _level(double to) => _from + (to - _from) * spring.transform((_c.value / 0.6).clamp(0.0, 1.0));

  void _go(double from) {
    _from = from;
    if (MediaQuery.disableAnimationsOf(context)) {
      _from = widget.fill;
      _c.value = 1;
    } else {
      _c.forward(from: 0);
    }
  }

  @override
  void dispose() {
    _c.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => Semantics(
        label: '${(widget.fill * 100).round()}% of the water target',
        excludeSemantics: true,
        child: SizedBox(
          height: widget.height,
          width: double.infinity,
          child: AnimatedBuilder(
            animation: _c,
            builder: (_, _) => CustomPaint(
              painter: _WaterPainter(
                level: _level(widget.fill.clamp(0.0, 1.0)),
                slosh: (1 - _c.value) * (1 - _c.value),
                phase: _c.value * 6 * math.pi,
                water: progressColor(context),
                track: Theme.of(context).colorScheme.surfaceContainerHighest,
              ),
            ),
          ),
        ),
      );
}

class _WaterPainter extends CustomPainter {
  _WaterPainter({required this.level, required this.slosh, required this.phase, required this.water, required this.track});
  final double level, slosh, phase;
  final Color water, track;

  @override
  void paint(Canvas canvas, Size s) {
    final r = RRect.fromRectAndRadius(Offset.zero & s, Radius.circular(s.height / 2.5));
    canvas.save();
    canvas.clipRRect(r);
    canvas.drawRRect(r, Paint()..color = track);
    if (level > 0) {
      // The leading edge leans and wobbles, then stands still: water finding its level.
      final x = s.width * level;
      final lean = s.height * 0.9 * slosh * math.sin(phase);
      final path = Path()
        ..moveTo(0, 0)
        ..lineTo(x + lean, 0)
        ..quadraticBezierTo(x - lean, s.height / 2, x + lean, s.height)
        ..lineTo(0, s.height)
        ..close();
      canvas.drawPath(path, Paint()..color = water);
    }
    canvas.restore();
  }

  @override
  bool shouldRepaint(_WaterPainter o) => o.level != level || o.slosh != slosh || o.phase != phase || o.water != water || o.track != track;
}

/// The rest countdown as a ring that empties smoothly, with the seconds inside.
class RestRing extends StatelessWidget {
  const RestRing({super.key, required this.left, required this.total, required this.label, this.size = 56, this.color, this.track});
  final int left, total; // seconds
  final String label; // the clock text
  final double size;
  final Color? color, track;

  @override
  Widget build(BuildContext context) {
    final share = total == 0 ? 0.0 : (left / total).clamp(0.0, 1.0);
    return SizedBox.square(
      dimension: size,
      child: TweenAnimationBuilder<double>(
        tween: Tween(end: share),
        duration: motion(context, 260), // the timer ticks every 250 ms: glide between ticks
        builder: (_, v, child) => CustomPaint(painter: _RingPainter(v, color ?? accent, track ?? Colors.white24), child: child),
        child: Center(child: FittedBox(child: Padding(padding: const EdgeInsets.all(6), child: Text(label, style: monoNumber(context, size: (size * 0.24).clamp(14, 32)).copyWith(color: color == null ? null : cloud))))),
      ),
    );
  }
}

class _RingPainter extends CustomPainter {
  _RingPainter(this.v, this.color, this.track);
  final double v;
  final Color color, track;

  @override
  void paint(Canvas canvas, Size s) {
    final rect = (Offset.zero & s).deflate(3);
    canvas.drawArc(rect, 0, 2 * math.pi, false, Paint()
      ..color = track
      ..style = PaintingStyle.stroke
      ..strokeWidth = 4);
    canvas.drawArc(rect, -math.pi / 2, 2 * math.pi * v, false, Paint()
      ..color = color
      ..style = PaintingStyle.stroke
      ..strokeWidth = 4
      ..strokeCap = StrokeCap.round);
  }

  @override
  bool shouldRepaint(_RingPainter o) => o.v != v || o.color != color || o.track != track;
}

/// Loading placeholder: the shape of what is coming (cards or text lines) in quiet blocks that breathe, instead of a
/// bar. Still under reduced motion. Announced once as "Loading".
class Skeleton extends StatefulWidget {
  const Skeleton({super.key, this.cards = 0, this.lines = 3, this.cardHeight = 76});
  final int cards, lines;
  final double cardHeight;

  @override
  State<Skeleton> createState() => _SkeletonState();
}

class _SkeletonState extends State<Skeleton> with SingleTickerProviderStateMixin {
  late final _c = AnimationController(vsync: this, duration: const Duration(milliseconds: 1100));

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (MediaQuery.disableAnimationsOf(context)) {
      _c.value = 0.5;
    } else if (!_c.isAnimating) {
      _c.repeat(reverse: true);
    }
  }

  @override
  void dispose() {
    _c.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final block = Theme.of(context).colorScheme.surfaceContainerHighest;
    Widget bar(double w, double h, double r) => FractionallySizedBox(
          widthFactor: w,
          alignment: Alignment.centerLeft,
          child: Container(height: h, decoration: BoxDecoration(color: block, borderRadius: BorderRadius.circular(r))),
        );
    return Semantics(
      label: 'Loading',
      liveRegion: true,
      child: ExcludeSemantics(
        child: FadeTransition(
          opacity: Tween(begin: 0.45, end: 1.0).animate(CurvedAnimation(parent: _c, curve: Curves.easeInOut)),
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            for (var i = 0; i < widget.cards; i++) ...[bar(1, widget.cardHeight, cardRadius), const SizedBox(height: 12)],
            for (var i = 0; i < widget.lines; i++) ...[bar(i == widget.lines - 1 ? 0.6 : (i.isEven ? 1 : 0.85), 12, 6), const SizedBox(height: 12)],
          ]),
        ),
      ),
    );
  }
}

/// What an empty list is about, drawn in thin lines: a plate, a search glass, a camera frame or a speech bubble.
enum EmptyArt { plate, search, photo, chat }

/// An empty state: a small line drawing, one plain line and, if there is one, the next step.
class EmptyState extends StatelessWidget {
  const EmptyState({super.key, required this.art, required this.text, this.action});
  final EmptyArt art;
  final String text;
  final Widget? action;

  @override
  Widget build(BuildContext context) {
    final c = Theme.of(context).colorScheme;
    final t = Theme.of(context).textTheme;
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 16),
      child: Column(children: [
        ExcludeSemantics(child: SizedBox(width: 96, height: 72, child: CustomPaint(painter: _EmptyPainter(art, c.onSurfaceVariant, c.primary)))),
        const SizedBox(height: 16),
        Text(text, textAlign: TextAlign.center, style: t.bodyMedium?.copyWith(color: c.onSurfaceVariant)),
        if (action != null) ...[const SizedBox(height: 12), action!],
      ]),
    );
  }
}

class _EmptyPainter extends CustomPainter {
  _EmptyPainter(this.art, this.line, this.dot);
  final EmptyArt art;
  final Color line, dot;

  @override
  void paint(Canvas canvas, Size s) {
    final pen = Paint()
      ..color = line.withValues(alpha: 0.7)
      ..style = PaintingStyle.stroke
      ..strokeWidth = 1.5
      ..strokeCap = StrokeCap.round
      ..strokeJoin = StrokeJoin.round;
    final cx = s.width / 2, cy = s.height / 2;
    switch (art) {
      case EmptyArt.plate:
        canvas.drawCircle(Offset(cx, cy), 28, pen);
        canvas.drawCircle(Offset(cx, cy), 19, pen);
        canvas.drawLine(Offset(cx - 40, cy - 20), Offset(cx - 40, cy + 26), pen); // fork
        for (final dx in [-44.0, -40.0, -36.0]) {
          canvas.drawLine(Offset(cx + dx, cy - 26), Offset(cx + dx, cy - 14), pen);
        }
        canvas.drawLine(Offset(cx + 40, cy - 26), Offset(cx + 40, cy + 26), pen); // knife
      case EmptyArt.search:
        canvas.drawCircle(Offset(cx - 6, cy - 6), 20, pen);
        canvas.drawLine(Offset(cx + 9, cy + 9), Offset(cx + 26, cy + 26), pen..strokeWidth = 2.5);
      case EmptyArt.photo:
        canvas.drawRRect(RRect.fromRectAndRadius(Rect.fromCenter(center: Offset(cx, cy), width: 64, height: 46), const Radius.circular(8)), pen);
        canvas.drawCircle(Offset(cx, cy + 2), 12, pen);
        canvas.drawLine(Offset(cx - 18, cy - 23), Offset(cx - 10, cy - 30), pen);
        canvas.drawLine(Offset(cx - 10, cy - 30), Offset(cx + 6, cy - 30), pen);
        canvas.drawLine(Offset(cx + 6, cy - 30), Offset(cx + 12, cy - 23), pen);
      case EmptyArt.chat:
        canvas.drawPath(
            Path()
              ..addRRect(RRect.fromRectAndRadius(Rect.fromCenter(center: Offset(cx, cy - 4), width: 64, height: 40), const Radius.circular(12)))
              ..moveTo(cx - 14, cy + 16)
              ..lineTo(cx - 20, cy + 28)
              ..lineTo(cx - 4, cy + 16),
            pen);
    }
    // The brand's one orange touch: the bubble, resting at the drawing's edge.
    canvas.drawCircle(Offset(s.width - 8, 8), 4, Paint()..color = dot);
  }

  @override
  bool shouldRepaint(_EmptyPainter o) => o.art != art || o.line != line || o.dot != dot;
}
