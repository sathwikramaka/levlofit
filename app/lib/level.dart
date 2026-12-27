// The level (redesign 2026-12-24, docs/design/APP_REDESIGN_2027.md): a coloured area that ends in a level, with a ball
// resting on it. Every finished step brings it closer to level; a missed day tilts it a little and never resets it.
// One flat shape turns and one ball moves: no blur, shadow or gradient, so it stays cheap on slow phones.
import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:flutter/services.dart' show SystemUiOverlayStyle;

import 'theme.dart';

/// The colour of the area: orange for today, graphite for training and the coach, green for food and rest.
enum LevelTone {
  today(accent, Color(0xFFE05A10), graphite, cloud),
  train(graphite, Color(0xFF2A2A2E), cloud, accent),
  food(Color(0xFF7DB86A), Color(0xFF5E9A4C), graphite, graphite);

  const LevelTone(this.light, this.dark, this.ink, this.ball);
  final Color light, dark; // the area, per theme: a little dimmer in the dark, and graphite lifts off a graphite page
  final Color ink; // text on it (4.5 : 1 or more on both)
  final Color ball;

  Color of(BuildContext context) => Theme.of(context).brightness == Brightness.dark ? dark : light;
}

/// The coloured area. [off] is how far from level it is: 0 is level, 1 the most it ever tilts.
class LevelField extends StatelessWidget {
  const LevelField({super.key, required this.tone, required this.off, required this.child, this.top = 0, this.band});
  final LevelTone tone;
  final double off;
  final double top; // the status bar's height, which the area fills
  final ({double from, double to})? band; // a stretch marked on the level, as shares of its width (Food's "enough")
  final Widget child;

  static const _ball = 15.0, _foot = 22.0; // the ball's radius; the most the edge may drop at the side

  @override
  Widget build(BuildContext context) {
    final color = tone.of(context);
    // The marked stretch lies between the area and the page, so it takes the colour that shows on both.
    final mark = Theme.of(context).brightness == Brightness.dark ? cloud : tone.ink;
    return Semantics(
      container: true,
      child: TweenAnimationBuilder<double>(
        tween: Tween(begin: off, end: off),
        duration: motion(context, 450),
        curve: const Cubic(0.2, 0, 0, 1),
        builder: (_, v, child) => CustomPaint(painter: _LevelPainter(color, tone.ball, mark, v, band), child: child),
        child: DefaultTextStyle.merge(
          style: TextStyle(color: tone.ink),
          child: IconTheme.merge(
            data: IconThemeData(color: tone.ink),
            child: Padding(padding: EdgeInsets.fromLTRB(20, top + 8, 20, _ball * 2 + _foot * 2 + 8), child: child),
          ),
        ),
      ),
    );
  }
}

class _LevelPainter extends CustomPainter {
  _LevelPainter(this.color, this.ball, this.mark, this.off, this.band);
  final Color color, ball, mark;
  final double off;
  final ({double from, double to})? band;

  @override
  void paint(Canvas canvas, Size s) {
    final drop = math.min(LevelField._foot, s.width / 2 * math.tan(off * 6 * math.pi / 180)); // up to 6 degrees
    final mid = s.height - LevelField._foot;
    double edge(double x) => mid + drop * (1 - 2 * x / s.width); // the left side hangs lower
    canvas.drawPath(
      Path()
        ..lineTo(s.width, 0)
        ..lineTo(s.width, edge(s.width))
        ..lineTo(0, edge(0))
        ..close(),
      Paint()..color = color,
    );
    if (band case final b?) {
      final a = s.width * b.from, z = s.width * b.to;
      canvas.drawPath(
        Path()
          ..moveTo(a, edge(a) - 6)
          ..lineTo(z, edge(z) - 6)
          ..lineTo(z, edge(z))
          ..lineTo(a, edge(a))
          ..close(),
        Paint()..color = mark,
      );
    }
    final x = s.width * (0.5 - 0.28 * off);
    canvas.drawCircle(Offset(x, edge(x) - LevelField._ball), LevelField._ball, Paint()..color = ball);
  }

  @override
  bool shouldRepaint(_LevelPainter o) => o.off != off || o.color != color || o.ball != ball || o.mark != mark || o.band != band;
}

/// A main page: the level on top with one plain sentence and one action, then the page. The area scrolls away with it;
/// the strip behind the clock changes colour with what is under it.
class LevelPage extends StatefulWidget {
  const LevelPage({
    super.key,
    required this.tone,
    required this.off,
    required this.kicker,
    required this.title,
    this.subtitle,
    this.leading,
    this.trailing,
    this.aside,
    this.actions = const [],
    this.header = const [],
    this.band,
    this.banner,
    required this.children,
    this.controller,
    this.live = false,
    this.small = false,
  });
  final LevelTone tone;
  final double off;
  final String kicker; // the day or the page's name, small, above the title
  final String title; // says the point in words
  final String? subtitle;
  final Widget? leading, trailing; // a back arrow; a page's own small control
  final Widget? aside; // right of the title, such as a move's picture
  final List<Widget> actions, header; // the one action; anything else inside the area
  final ({double from, double to})? band;
  final Widget? banner; // above everything, such as "no connection"
  final List<Widget> children;
  final ScrollController? controller;
  final bool small; // a smaller title, where the answers below matter more than the point on top (sign-up)
  final bool live; // read the title out when it changes in place, as onboarding's questions do

  @override
  State<LevelPage> createState() => _LevelPageState();
}

class _LevelPageState extends State<LevelPage> {
  final _over = ValueNotifier(true); // the coloured area is still under the clock
  final _field = GlobalKey();

  @override
  void dispose() {
    _over.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final t = Theme.of(context).textTheme;
    final top = MediaQuery.paddingOf(context).top;
    final page = Theme.of(context).scaffoldBackgroundColor;
    final ink = widget.tone.ink;
    return Material(
      color: page,
      child: Stack(children: [
        NotificationListener<ScrollUpdateNotification>(
          onNotification: (n) {
            if (n.depth == 0 && n.metrics.axis == Axis.vertical) {
              final h = (_field.currentContext?.findRenderObject() as RenderBox?)?.size.height;
              _over.value = h != null && n.metrics.pixels < h - LevelField._foot * 2 - top;
            }
            return false;
          },
          child: ListView(
            controller: widget.controller,
            padding: const EdgeInsets.only(bottom: 96), // the last row clears the coach's button
            children: [
              KeyedSubtree(
                key: _field,
                child: LevelField(
                  tone: widget.tone,
                  off: widget.off,
                  top: top,
                  band: widget.band,
                  child: _readable(Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    ?widget.banner,
                    ConstrainedBox(
                      constraints: const BoxConstraints(minHeight: 44),
                      child: Row(children: [
                        ?widget.leading,
                        Expanded(child: Text(widget.kicker, style: t.bodyMedium?.copyWith(fontWeight: FontWeight.w600, color: ink))),
                        // Large text wraps the words, not the buttons: capped here, or they run off a small phone.
                        if (widget.trailing case final w?) MediaQuery.withClampedTextScaling(maxScaleFactor: 1.3, child: w),
                      ]),
                    ),
                    const SizedBox(height: 6),
                    Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
                      Expanded(
                        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                          Semantics(container: true, header: true, liveRegion: widget.live, child: Text(widget.title, style: t.headlineMedium?.copyWith(fontSize: widget.small ? 26 : 32, height: 1.06, color: ink))),
                          if (widget.subtitle case final s?) ...[
                            const SizedBox(height: 10),
                            Text(s, style: t.bodyMedium?.copyWith(height: 1.42, color: ink)),
                          ],
                        ]),
                      ),
                      if (widget.aside case final a?) ...[const SizedBox(width: 14), a],
                    ]),
                    ...widget.header,
                    if (widget.actions.isNotEmpty) ...[
                      const SizedBox(height: 18),
                      Wrap(spacing: 8, runSpacing: 6, crossAxisAlignment: WrapCrossAlignment.center, children: widget.actions),
                    ],
                  ])),
                ),
              ),
              Padding(
                padding: const EdgeInsets.fromLTRB(20, 14, 20, 0),
                child: _readable(Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: widget.children)),
              ),
            ],
          ),
        ),
        // Text must not run into the clock once the coloured area has scrolled away.
        ValueListenableBuilder(
          valueListenable: _over,
          builder: (context, over, _) => AnnotatedRegion<SystemUiOverlayStyle>(
            value: levelBars(context, over ? widget.tone : null),
            child: ColoredBox(color: over ? widget.tone.of(context) : page, child: SizedBox(height: top, width: double.infinity)),
          ),
        ),
      ]),
    );
  }

  Widget _readable(Widget child) => Align(
        alignment: Alignment.topCenter,
        child: ConstrainedBox(constraints: const BoxConstraints(maxWidth: 720), child: child),
      );
}

/// The clock and battery on [tone] (dark on orange and green, light on graphite), or on the page when null.
SystemUiOverlayStyle levelBars(BuildContext context, LevelTone? tone) {
  final bars = Theme.of(context).brightness == Brightness.light ? SystemUiOverlayStyle.dark : SystemUiOverlayStyle.light;
  final light = tone == null ? bars.statusBarIconBrightness == Brightness.light : tone.ink == cloud;
  return bars.copyWith(
    statusBarColor: Colors.transparent,
    statusBarIconBrightness: light ? Brightness.light : Brightness.dark,
    statusBarBrightness: light ? Brightness.dark : Brightness.light,
    // Android's own buttons sit on the page, not on the field; the preset leaves them pale in both themes.
    systemNavigationBarColor: Theme.of(context).scaffoldBackgroundColor,
    systemNavigationBarIconBrightness: Theme.of(context).brightness == Brightness.light ? Brightness.dark : Brightness.light,
  );
}

/// The one action in the coloured area: black on orange and green, orange on graphite.
class LevelButton extends StatelessWidget {
  const LevelButton(this.label, {super.key, required this.tone, required this.onPressed});
  final String label;
  final LevelTone tone;
  final VoidCallback? onPressed;

  @override
  Widget build(BuildContext context) => FilledButton(
        style: FilledButton.styleFrom(
          backgroundColor: tone == LevelTone.train ? accent : graphite,
          foregroundColor: tone == LevelTone.train ? graphite : Colors.white,
          minimumSize: const Size(64, 50),
          padding: const EdgeInsets.symmetric(horizontal: 22),
        ),
        onPressed: onPressed,
        child: Text(label, textAlign: TextAlign.center),
      );
}

/// The quieter choice beside it: underlined text, a full 48 px to tap.
class LevelLink extends StatelessWidget {
  const LevelLink(this.label, {super.key, this.tone, required this.onPressed});
  final String label;
  final LevelTone? tone; // null: on the page itself
  final VoidCallback? onPressed;

  @override
  Widget build(BuildContext context) {
    final ink = tone?.ink ?? Theme.of(context).colorScheme.onSurface;
    return TextButton(
      style: TextButton.styleFrom(foregroundColor: ink, disabledForegroundColor: ink.withValues(alpha: 0.5), minimumSize: const Size(44, 48), padding: const EdgeInsets.symmetric(horizontal: 10)),
      onPressed: onPressed,
      child: Text(label, style: TextStyle(decoration: TextDecoration.underline, decorationColor: ink, decorationThickness: 1.2)),
    );
  }
}

/// One of the day's steps: the circle ticks it, the words open what it is about.
class LevelStep extends StatelessWidget {
  const LevelStep({super.key, required this.title, required this.detail, required this.done, this.onTick, this.onOpen});
  final String title, detail;
  final bool done;
  final VoidCallback? onTick, onOpen; // null onTick: ticked by what is logged, or cannot be undone here

  @override
  Widget build(BuildContext context) {
    final c = Theme.of(context).colorScheme;
    final t = Theme.of(context).textTheme;
    final circle = AnimatedContainer(
      duration: motion(context, Motion.short),
      width: 30,
      height: 30,
      decoration: BoxDecoration(
        color: done ? progressColor(context) : Colors.transparent,
        shape: BoxShape.circle,
        border: done ? null : Border.all(color: c.onSurface, width: 2),
      ),
      child: done ? const Icon(Icons.check_rounded, size: 20, color: graphite) : null,
    );
    return DecoratedBox(
      decoration: BoxDecoration(border: Border(bottom: BorderSide(color: c.outline))),
      child: Row(children: [
        Semantics(
          button: onTick != null,
          checked: done,
          label: done ? '$title, done' : 'Mark $title done',
          excludeSemantics: true,
          child: InkResponse(radius: 26, onTap: onTick, child: SizedBox(width: 48, height: 60, child: Align(alignment: Alignment.centerLeft, child: circle))),
        ),
        Expanded(
          child: InkWell(
            onTap: onOpen,
            child: Padding(
              padding: const EdgeInsets.symmetric(vertical: 10),
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text(title, style: t.titleMedium),
                Text(detail, style: t.bodySmall?.copyWith(fontSize: 14, color: c.onSurfaceVariant)),
              ]),
            ),
          ),
        ),
      ]),
    );
  }
}

/// How a day went, for [LevelWeek].
enum DayMark { kept, rest, missed, now, open, before }

/// The week as seven small levels: flat with a ball is kept, tilted is missed, an empty line is still to come.
class LevelWeek extends StatelessWidget {
  const LevelWeek({super.key, required this.marks, required this.today, this.selected, this.onDay});
  final List<DayMark> marks; // Monday first
  final int today; // 0 to 6
  final int? selected; // the day shown on the page, where one can be picked
  final ValueChanged<int>? onDay;

  static const _letters = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
  static const names = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  static const _say = {DayMark.kept: 'trained', DayMark.rest: 'rested', DayMark.missed: 'missed', DayMark.now: 'today', DayMark.open: 'to come', DayMark.before: 'before you joined'};

  @override
  Widget build(BuildContext context) {
    final c = Theme.of(context).colorScheme;
    return MediaQuery.withClampedTextScaling(
      maxScaleFactor: 1.4,
      child: Row(children: [
        for (final (i, m) in marks.indexed)
          Expanded(
            child: Semantics(
              button: onDay != null,
              selected: selected == null ? null : i == selected,
              label: '${names[i]}, ${_say[m]}',
              excludeSemantics: true,
              child: InkWell(
                borderRadius: BorderRadius.circular(12),
                onTap: onDay == null ? null : () => onDay!(i),
                child: Container(
                  padding: const EdgeInsets.symmetric(vertical: 8),
                  decoration: BoxDecoration(color: i == selected ? c.surface : null, borderRadius: BorderRadius.circular(12)),
                  child: Column(children: [
                    CustomPaint(size: const Size(34, 22), painter: _DayPainter(m, ink: c.onSurface, line: c.outline, rest: progressColor(context))),
                    const SizedBox(height: 7),
                    Text(_letters[i], style: TextStyle(fontSize: 13, fontWeight: i == today ? FontWeight.w800 : FontWeight.w500, color: i == today ? c.onSurface : c.onSurfaceVariant)),
                  ]),
                ),
              ),
            ),
          ),
      ]),
    );
  }
}

class _DayPainter extends CustomPainter {
  _DayPainter(this.mark, {required this.ink, required this.line, required this.rest});
  final DayMark mark;
  final Color ink, line, rest;

  @override
  void paint(Canvas canvas, Size s) {
    final base = Offset(s.width / 2, s.height - 2);
    canvas.save();
    canvas.translate(base.dx, base.dy);
    if (mark == DayMark.missed) canvas.rotate(-14 * math.pi / 180);
    canvas.drawLine(
      Offset(-s.width / 2 + 2, 0),
      Offset(s.width / 2 - 2, 0),
      Paint()
        ..color = mark == DayMark.open || mark == DayMark.before ? line : ink
        ..strokeWidth = 3
        ..strokeCap = StrokeCap.round,
    );
    if (mark != DayMark.open && mark != DayMark.before) {
      canvas.drawCircle(Offset(mark == DayMark.missed ? -9 : 0, -7), 5.5, Paint()..color = mark == DayMark.now ? accent : (mark == DayMark.rest ? rest : ink));
    }
    canvas.restore();
  }

  @override
  bool shouldRepaint(_DayPainter o) => o.mark != mark || o.ink != ink || o.line != line;
}

/// A heading on the page with a small fact at its right; the fact drops below when both do not fit.
class LevelHeading extends StatelessWidget {
  const LevelHeading(this.text, {super.key, this.fact});
  final String text;
  final String? fact;

  @override
  Widget build(BuildContext context) {
    final t = Theme.of(context).textTheme;
    return Padding(
      padding: const EdgeInsets.only(bottom: 8),
      child: Wrap(alignment: WrapAlignment.spaceBetween, crossAxisAlignment: WrapCrossAlignment.center, spacing: 12, children: [
        Semantics(header: true, child: Text(text, style: t.titleMedium?.copyWith(fontWeight: FontWeight.w700))),
        if (fact != null) Text(fact!, style: t.bodySmall?.copyWith(fontSize: 14, color: Theme.of(context).colorScheme.onSurfaceVariant)),
      ]),
    );
  }
}
