// Level up: XP, a level, four ratings and an optional 66-day challenge, all worked out from what the person logged
// (sessions, active minutes, water, the daily goal). Nothing here is stored except the challenge start date.
import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:google_fonts/google_fonts.dart';

import 'icons.dart';
import 'main.dart' show prefs;
import 'mark.dart';
import 'theme.dart';

/// 66 days: the median time to automaticity in Lally et al., Eur J Soc Psychol 2010;40:998 (range 18 to 254 days).
const challengeDays = 66;
const challengeSource = 'Lally et al., European Journal of Social Psychology, 2010';
const challengeStartKey = 'challenge_start';

/// Days of history the dashboard loads for this card (a full challenge).
const levelUpWindow = challengeDays;

DateTime _d(DateTime t) => DateTime(t.year, t.month, t.day);

/// Points per thing done. Levlofit's own scale: a session is worth most, a complete day next, water least.
const xpSession = 50, xpCompleteDay = 20, xpWaterDay = 10, xpPer10Minutes = 1;

int xpFor({required int sessions, required int completeDays, required int waterDays, required int activeMinutes}) =>
    sessions * xpSession + completeDays * xpCompleteDay + waterDays * xpWaterDay + (activeMinutes ~/ 10) * xpPer10Minutes;

/// Level from XP: level n starts at 50 x (n - 1)^2 XP, so early levels come quickly and later ones take longer.
int levelFor(int xp) => 1 + math.sqrt(math.max(0, xp) / 50).floor();
int xpForLevel(int level) => 50 * (level - 1) * (level - 1);

/// Progress through the current level, 0 to 1.
double levelProgress(int xp) {
  final l = levelFor(xp);
  final from = xpForLevel(l), to = xpForLevel(l + 1);
  return ((xp - from) / (to - from)).clamp(0.0, 1.0);
}

typedef Ratings = ({int training, int movement, int hydration, int consistency});

int overall(Ratings r) => ((r.training + r.movement + r.hydration + r.consistency) / 4).round();

/// Ratings out of 100 over the last 28 days. Training: sessions against the plan; movement: active minutes against
/// WHO's 150 a week; hydration: days at the water target; consistency: days the daily goal was complete.
Ratings ratingsFor({
  required DateTime today,
  required Set<DateTime> trained,
  required Map<DateTime, int> minutes,
  required int sessionsPerWeek,
  required bool Function(DateTime) waterMet,
  required bool Function(DateTime) dayComplete,
}) {
  final days = [for (var i = 0; i < 28; i++) _d(today).subtract(Duration(days: i))];
  int pct(num part, num whole) => whole <= 0 ? 0 : (100 * part / whole).clamp(0, 100).round();
  return (
    training: pct(days.where(trained.contains).length, sessionsPerWeek * 4),
    movement: pct(days.fold<int>(0, (s, d) => s + (minutes[d] ?? 0)), 150 * 4),
    hydration: pct(days.where(waterMet).length, 28),
    consistency: pct(days.where(dayComplete).length, 28),
  );
}

/// Where a challenge started on [start] stands on [today]: the day number (1 to 66, past 66 when over) and the
/// complete days so far. Missed days do not reset it: in Lally 2010 one missed day did not set habits back.
({int day, int complete, bool over}) challengeStatus(DateTime start, DateTime today, bool Function(DateTime) dayComplete) {
  final s = _d(start), t = _d(today);
  final day = t.difference(s).inDays + 1;
  final last = day > challengeDays ? s.add(const Duration(days: challengeDays - 1)) : t;
  var complete = 0;
  for (var d = s; !d.isAfter(last); d = d.add(const Duration(days: 1))) {
    if (dayComplete(d)) complete++;
  }
  return (day: day, complete: complete, over: day > challengeDays);
}

DateTime? readChallengeStart() {
  try {
    final v = prefs.getString(challengeStartKey);
    return v == null ? null : DateTime.tryParse(v);
  } catch (_) {
    return null;
  }
}

class LevelUpCard extends StatefulWidget {
  const LevelUpCard({super.key, required this.xp, required this.ratings, required this.dayComplete, this.today});
  final int xp;
  final Ratings ratings;
  final bool Function(DateTime) dayComplete;
  final DateTime? today; // tests

  @override
  State<LevelUpCard> createState() => _LevelUpCardState();
}

class _LevelUpCardState extends State<LevelUpCard> {
  late DateTime? _start = readChallengeStart();

  Future<void> _begin() async {
    final now = _d(widget.today ?? DateTime.now());
    setState(() => _start = now);
    await prefs.setString(challengeStartKey, now.toIso8601String().substring(0, 10));
  }

  @override
  Widget build(BuildContext context) {
    final c = Theme.of(context).colorScheme;
    final t = Theme.of(context).textTheme;
    final level = levelFor(widget.xp);
    final r = widget.ratings;
    final start = _start;
    final status = start == null ? null : challengeStatus(start, widget.today ?? DateTime.now(), widget.dayComplete);

    Widget stat(String label, int v) => Padding(
          padding: const EdgeInsets.only(bottom: 8),
          child: Row(children: [
            SizedBox(width: 96, child: Text(label, style: t.bodyMedium)),
            Expanded(
              child: ClipRRect(
                borderRadius: BorderRadius.circular(4),
                child: LinearProgressIndicator(value: v / 100, minHeight: 6, color: progressColor(context), backgroundColor: c.surfaceContainerHighest),
              ),
            ),
            SizedBox(width: 40, child: Text('$v', textAlign: TextAlign.end, style: monoNumber(context, size: 13))),
          ]),
        );

    return Container(
      padding: const EdgeInsets.all(18),
      decoration: BoxDecoration(color: c.surfaceContainerHigh, borderRadius: BorderRadius.circular(24), border: Border.all(color: c.outline)),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        // XP rank, not a curriculum level: goal Levels 0 to 5 are earned only through level checks (audit F16).
        Text('YOUR RANK', style: monoLabel(context)),
        const SizedBox(height: 12),
        // Wraps at large text instead of overflowing (layout_sweep_test.dart).
        SizedBox(
          width: double.infinity,
          child: Wrap(alignment: WrapAlignment.spaceBetween, crossAxisAlignment: WrapCrossAlignment.end, children: [
            Text('Rank $level', style: t.headlineSmall),
            Text('${widget.xp} XP', style: monoNumber(context, size: 15)),
          ]),
        ),
        const SizedBox(height: 8),
        ClipRRect(
          borderRadius: BorderRadius.circular(4),
          child: LinearProgressIndicator(value: levelProgress(widget.xp), minHeight: 8, backgroundColor: c.surfaceContainerHighest),
        ),
        const SizedBox(height: 4),
        Text('${xpForLevel(level + 1) - widget.xp} XP to rank ${level + 1}. Sessions, complete days, water and active minutes all count; your goal levels move only with level checks.',
            style: t.bodySmall?.copyWith(color: c.onSurfaceVariant)),
        const SizedBox(height: 16),
        SizedBox(
          width: double.infinity,
          child: Wrap(alignment: WrapAlignment.spaceBetween, crossAxisAlignment: WrapCrossAlignment.center, children: [
            Text('YOUR RATING', style: monoLabel(context)),
            Text('${overall(r)}', style: monoNumber(context, size: 22).copyWith(color: c.primary)),
          ]),
        ),
        const SizedBox(height: 12),
        stat('Training', r.training),
        stat('Movement', r.movement),
        stat('Hydration', r.hydration),
        stat('Consistency', r.consistency),
        Text('Last 28 days, out of 100.', style: t.bodySmall?.copyWith(color: c.onSurfaceVariant)),
        const SizedBox(height: 16),
        Text('66-DAY CHALLENGE', style: monoLabel(context)),
        const SizedBox(height: 8),
        if (status == null) ...[
          Text('New habits take about 66 days to feel automatic. Complete your daily goal each day and watch the run fill up.',
              style: t.bodyMedium),
          const SizedBox(height: 12),
          FilledButton(onPressed: _begin, child: const Text('Start the 66 days')),
        ] else ...[
          Text(
            status.over
                ? 'Finished: ${status.complete} of $challengeDays days complete.'
                : 'Day ${status.day} of $challengeDays  ·  ${status.complete} complete',
            style: t.titleMedium,
          ),
          const SizedBox(height: 8),
          ClipRRect(
            borderRadius: BorderRadius.circular(4),
            child: LinearProgressIndicator(
              value: math.min(status.day, challengeDays) / challengeDays,
              minHeight: 8,
              backgroundColor: c.surfaceContainerHighest,
            ),
          ),
          const SizedBox(height: 8),
          Text('A missed day does not reset the run. Just pick it up again tomorrow.', style: t.bodySmall?.copyWith(color: c.onSurfaceVariant)),
          if (status.over) ...[const SizedBox(height: 12), OutlinedButton(onPressed: _begin, child: const Text('Start another 66 days'))],
        ],
        const SizedBox(height: 8),
        Text('Source for 66 days: $challengeSource.', style: t.bodySmall?.copyWith(color: c.onSurfaceVariant)),
      ]),
    );
  }
}

/// A passed level check, or a new level in the game, shown as an event on a graphite stage (a whole screen, like the
/// week story; DESIGN.md allows orange for reward moments). The bubble drops into the L and settles like a spirit
/// level (with a haptic tap as it lands), the level number rolls up to the new one and a ring of orange strokes bursts
/// once around it. An optional [emblem] (the rank badge drawing itself) takes the L's place and bursts as it finishes;
/// [footer] (the rank ladder) shows where this sits; then what is new appears line by line. Only for moving up; a lower
/// result is just saved. Everything is in place at once, with no burst, under reduced motion.
class LevelUpMoment extends StatefulWidget {
  const LevelUpMoment({
    super.key,
    required this.goalName,
    required this.level,
    this.title,
    this.practice = const [],
    this.onShare,
    this.emblem,
    this.kicker = 'LEVEL UP',
    this.practiceLabel = 'WHAT YOU TRAIN NOW',
    this.footer,
    this.burstAt = const Duration(milliseconds: 520),
  });
  final String goalName;
  final int level;
  final String? title; // the level's name on the curriculum ladder, or "New rank"
  final List<String> practice; // what this level trains, or what is new
  final VoidCallback? onShare;
  final Widget? emblem; // e.g. RankReveal for a rank-up
  final String kicker;
  final String practiceLabel; // the heading over [practice]: a level check lists what it trains, the game what is new
  final Widget? footer; // e.g. the rank ladder
  final Duration burstAt; // when the burst fires: as the bubble lands, or as an [emblem] finishes drawing

  @override
  State<LevelUpMoment> createState() => _LevelUpMomentState();
}

class _LevelUpMomentState extends State<LevelUpMoment> with SingleTickerProviderStateMixin {
  late int _shown = widget.level; // rolls from the level below once the bubble has landed
  late final _burst = AnimationController(vsync: this, duration: const Duration(milliseconds: Motion.moment));
  bool _started = false;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_started || MediaQuery.disableAnimationsOf(context)) return;
    _started = true;
    _shown = math.max(0, widget.level - 1);
    HapticFeedback.heavyImpact();
    Future<void>.delayed(const Duration(milliseconds: 520), () {
      if (!mounted) return;
      HapticFeedback.mediumImpact(); // the bubble lands
      setState(() => _shown = widget.level);
    });
    Future<void>.delayed(widget.burstAt, () {
      if (mounted) _burst.forward();
    });
  }

  @override
  void dispose() {
    _burst.dispose();
    super.dispose();
  }

  // Each line after the headline fades and rises in on its own beat.
  Widget _beat(int i, Widget child) {
    final d = motion(context, 1400 + 120 * i);
    if (d == Duration.zero) return child;
    final start = (700 + 120 * i) / d.inMilliseconds;
    return TweenAnimationBuilder<double>(
      tween: Tween(begin: 0, end: 1),
      duration: d,
      curve: Interval(start.clamp(0.0, 0.95), 1, curve: spring),
      builder: (_, v, c) => Opacity(opacity: v, child: Transform.translate(offset: Offset(0, 12 * (1 - v)), child: c)),
      child: child,
    );
  }

  @override
  Widget build(BuildContext context) => Theme(data: darkTheme, child: Builder(builder: _stage));

  Widget _stage(BuildContext context) {
    final c = Theme.of(context).colorScheme;
    final t = Theme.of(context).textTheme;
    final big = GoogleFonts.unbounded(fontSize: 56, fontWeight: FontWeight.w700, letterSpacing: -1.5, height: 1.05, color: c.onSurface);
    var i = 0;
    return Scaffold(
      body: SafeArea(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: FillOrScroll(child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
            const Spacer(),
            SizedBox(
              height: 200,
              child: Stack(alignment: Alignment.center, children: [
                Positioned.fill(child: IgnorePointer(child: AnimatedBuilder(animation: _burst, builder: (_, _) => CustomPaint(painter: _BurstPainter(_burst.value))))),
                widget.emblem ?? const LevloMark(size: 96, animate: true, drop: true),
              ]),
            ),
            const SizedBox(height: 20),
            Text(widget.kicker, textAlign: TextAlign.center, style: monoLabel(context).copyWith(color: accent, letterSpacing: 2)),
            const SizedBox(height: 10),
            Semantics(
              label: 'Level ${widget.level}',
              excludeSemantics: true,
              child: FittedBox(fit: BoxFit.scaleDown, child: Row(mainAxisSize: MainAxisSize.min, children: [Text('Level ', style: big), RollingNumber(_shown, style: big)])),
            ),
            const SizedBox(height: 10),
            _beat(i++, Text([widget.goalName, ?widget.title].join('  ·  '), textAlign: TextAlign.center, style: t.titleMedium?.copyWith(color: c.onSurfaceVariant))),
            if (widget.footer != null) ...[const SizedBox(height: 24), _beat(i++, Center(child: widget.footer!))],
            if (widget.practice.isNotEmpty) ...[
              const SizedBox(height: 28),
              _beat(
                i++,
                DecoratedBox(
                  decoration: BoxDecoration(color: c.surface, borderRadius: BorderRadius.circular(cardRadius)),
                  child: Padding(
                    padding: const EdgeInsets.fromLTRB(18, 16, 18, 10),
                    child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                      Text(widget.practiceLabel, style: monoLabel(context)),
                      const SizedBox(height: 10),
                      for (final p in widget.practice)
                        Padding(
                          padding: const EdgeInsets.only(bottom: 8),
                          child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
                            Padding(padding: const EdgeInsets.only(top: 3), child: Icon(LvIcons.check, size: 16, color: progressColor(context))),
                            const SizedBox(width: 12),
                            Expanded(child: Text(p, style: t.bodyMedium)),
                          ]),
                        ),
                    ]),
                  ),
                ),
              ),
            ],
            const Spacer(),
            const SizedBox(height: 24),
            if (widget.onShare != null) ...[
              OutlinedButton.icon(onPressed: widget.onShare, icon: const Icon(LvIcons.shareNetwork, size: 18), label: const Text('Share')),
              const SizedBox(height: 12),
            ],
            FilledButton(onPressed: () => Navigator.pop(context), child: const Text('Continue')),
          ])),
        ),
      ),
    );
  }
}

/// One ring of short orange strokes that bursts out from the centre and fades, once. Flat strokes in the one accent:
/// no gradient and no glow (DESIGN.md).
class _BurstPainter extends CustomPainter {
  _BurstPainter(this.t);
  final double t; // 0 to 1 over the burst; nothing is drawn at 0 or 1

  @override
  void paint(Canvas canvas, Size s) {
    if (t <= 0 || t >= 1) return;
    final e = Curves.easeOutCubic.transform(t);
    final r = s.shortestSide / 2;
    final o = s.center(Offset.zero);
    final pen = Paint()
      ..color = accent.withValues(alpha: 1 - Curves.easeIn.transform(t))
      ..strokeWidth = 4
      ..strokeCap = StrokeCap.round;
    const n = 12;
    for (var k = 0; k < n; k++) {
      final a = 2 * math.pi * k / n - math.pi / 2;
      final d = Offset(math.cos(a), math.sin(a));
      final long = k.isEven ? 1.0 : 0.6; // alternating lengths read as a burst, not a clock face
      canvas.drawLine(o + d * r * (0.62 + 0.3 * e), o + d * r * (0.62 + (0.3 + 0.24 * long) * e), pen);
    }
    canvas.drawCircle(
        o,
        r * (0.5 + 0.45 * e),
        Paint()
          ..color = accent.withValues(alpha: 0.6 * (1 - e))
          ..style = PaintingStyle.stroke
          ..strokeWidth = 2);
  }

  @override
  bool shouldRepaint(_BurstPainter o) => o.t != t;
}
