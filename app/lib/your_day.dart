// "Your day": the day's four small jobs as mini rings in one row on Today (water, food, steps, check-in), in place of
// four separate cards. Each ring opens its screen. Food and the check-in are read here; steps only when Health Connect
// is already allowed (this card never asks); water comes from the dashboard's own load.
import 'package:flutter/material.dart';

import 'checkin.dart' show CheckInSheet, dayAfterAdvice, supabaseCheckIns;
import 'food_diary.dart' show diaryTotals, supabaseDiary;
import 'game.dart' show bumpGame, gameRefresh;
import 'icons.dart';
import 'icon_tile.dart';
import 'steps.dart' show StepsAvailability, healthConnectSteps, isoDate;
import 'theme.dart';

/// What the card reads for today. Null: not known (no food logged reads as 0 kcal, not null).
typedef DayNumbers = ({double? kcal, Map<String, dynamic>? checkIn, int? steps, bool stepsAvailable});

Future<DayNumbers> loadDayNumbers(DateTime today) async {
  final day = isoDate(today);
  Future<T?> safe<T>(Future<T> Function() f) async {
    try {
      return await f();
    } catch (_) {
      return null;
    }
  }

  final food = safe(() async {
    final entries = await supabaseDiary.load(today);
    if (entries.isEmpty) return 0.0;
    return diaryTotals(entries, await supabaseDiary.foods({for (final e in entries) e.foodCode})).kcal;
  });
  final checkIn = safe(() => supabaseCheckIns.load(day));
  final steps = safe<({int? n, bool ok})>(() async {
    if (await healthConnectSteps.availability() != StepsAvailability.available) return (n: null, ok: false);
    if (!await healthConnectSteps.hasPermission()) return (n: null, ok: true);
    return (n: (await healthConnectSteps.readDaily(today, 1))[day], ok: true);
  });
  final s = await steps;
  return (kcal: await food, checkIn: await checkIn, steps: s?.n, stepsAvailable: s?.ok ?? false);
}

class YourDayCard extends StatefulWidget {
  const YourDayCard({
    super.key,
    required this.waterMl,
    required this.waterTarget,
    required this.kcalTarget,
    required this.stepsTarget,
    required this.onWater,
    required this.onFood,
    this.training = false,
    this.load,
    this.loadYesterday,
    this.now,
  });
  final int waterMl, waterTarget, stepsTarget;
  final num? kcalTarget;
  final VoidCallback onWater, onFood;
  final bool training; // a session still to do today; no medical hold, pregnancy or recent pain
  final Future<Map<String, dynamic>?> Function(String day)? loadYesterday; // tests only
  final Future<DayNumbers> Function(DateTime today)? load; // tests only
  final DateTime Function()? now; // tests only

  @override
  State<YourDayCard> createState() => _YourDayCardState();
}

class _YourDayCardState extends State<YourDayCard> with WidgetsBindingObserver {
  DayNumbers? _n;
  Map<String, dynamic>? _yesterday; // yesterday's check-in, for today's advice

  DateTime get _today {
    final n = (widget.now ?? DateTime.now)();
    return DateTime(n.year, n.month, n.day);
  }

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    gameRefresh.addListener(_read);
    _read();
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    gameRefresh.removeListener(_read);
    super.dispose();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed) _read();
  }

  Future<void> _read() async {
    final n = await (widget.load ?? loadDayNumbers)(_today);
    if (mounted) setState(() => _n = n);
    final y = _today.subtract(const Duration(hours: 12)); // noon the day before, whatever the clock change
    try {
      final c = await (widget.loadYesterday ?? supabaseCheckIns.load)(isoDate(y));
      if (mounted) setState(() => _yesterday = c);
    } catch (_) {} // advice only: without the read there is none
  }

  Future<void> _checkIn() async {
    final day = isoDate(_today);
    final saved = await showModalBottomSheet<Map<String, dynamic>>(
      context: context,
      isScrollControlled: true,
      builder: (_) => CheckInSheet(initial: _n?.checkIn, onSave: (a) => supabaseCheckIns.save(day, a)),
    );
    if (saved != null) {
      bumpGame(); // the card reads again with the game
      if (mounted && _n != null) setState(() => _n = (kcal: _n!.kcal, checkIn: saved, steps: _n!.steps, stepsAvailable: _n!.stepsAvailable));
    }
  }

  String _k(num v) => v >= 1000 ? '${(v / 1000).toStringAsFixed(1)}k' : '${v.round()}';

  @override
  Widget build(BuildContext context) {
    final c = Theme.of(context).colorScheme;
    final n = _n;
    final kcal = n?.kcal;
    final target = widget.kcalTarget;
    final checked = n?.checkIn != null && n!.checkIn!.values.any((v) => v != null);
    final advice = dayAfterAdvice(_yesterday, training: widget.training);
    final rings = <Widget>[
      _MiniRing(
        area: Area.water,
        icon: LvIcons.drop,
        label: 'Water',
        value: '${(widget.waterMl / 1000).toStringAsFixed(1)} L',
        share: widget.waterTarget == 0 ? 0 : widget.waterMl / widget.waterTarget,
        onTap: widget.onWater,
      ),
      _MiniRing(
        area: Area.food,
        icon: LvIcons.forkKnife,
        label: 'Food',
        value: kcal == null ? '-' : '${_k(kcal)} kcal',
        share: kcal == null || target == null || target == 0 ? 0 : kcal / target,
        onTap: widget.onFood,
      ),
      if (n?.stepsAvailable ?? false)
        _MiniRing(
          area: Area.move,
          icon: LvIcons.sneakerMove,
          label: 'Steps',
          value: n!.steps == null ? 'Allow' : _k(n.steps!),
          share: n.steps == null ? 0 : n.steps! / widget.stepsTarget,
        ),
      _MiniRing(area: Area.mind, icon: LvIcons.notePencil, label: 'Check-in', value: checked ? 'Done' : 'Add', share: checked ? 1 : 0, onTap: n == null ? null : _checkIn),
    ];
    return Material(
      color: c.surface,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(cardRadius)),
      child: Padding(
        padding: const EdgeInsets.fromLTRB(12, 16, 12, 14),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Padding(padding: const EdgeInsets.only(left: 6, bottom: 12), child: Text('Your day', style: monoLabel(context))),
          Row(children: [for (final r in rings) Expanded(child: r)]),
          if (advice != null)
            Padding(padding: const EdgeInsets.fromLTRB(6, 12, 6, 2), child: Text(advice, style: Theme.of(context).textTheme.bodyMedium)),
        ]),
      ),
    );
  }
}

class _MiniRing extends StatelessWidget {
  const _MiniRing({required this.icon, required this.label, required this.value, required this.share, required this.area, this.onTap});
  final IconData icon;
  final Area area; // the ring and icon take this area's colour
  final String label, value;
  final double share; // 0 to 1 and over: a full ring at the target
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    final c = Theme.of(context).colorScheme;
    final t = Theme.of(context).textTheme;
    final done = share >= 1;
    return Semantics(
      button: onTap != null,
      label: '$label, $value${done && value != 'Done' ? ', done' : ''}',
      excludeSemantics: true,
      child: InkWell(
        borderRadius: BorderRadius.circular(14),
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.symmetric(vertical: 4),
          child: Column(children: [
            SizedBox.square(
              dimension: 52,
              child: TweenAnimationBuilder<double>(
                tween: Tween(begin: 0, end: share.clamp(0.0, 1.0)),
                duration: motion(context, Motion.reveal),
                curve: spring,
                builder: (_, v, child) => CustomPaint(painter: _RingPainter(v, area.of(context), area.of(context).withValues(alpha: 0.14)), child: child),
                child: Center(child: Icon(LvIcons.filled(icon), size: 20, color: area.of(context))),
              ),
            ),
            const SizedBox(height: 8),
            FittedBox(child: Text(value, style: monoNumber(context, size: 14))),
            Text(label, maxLines: 1, overflow: TextOverflow.ellipsis, style: t.bodySmall?.copyWith(color: c.onSurfaceVariant)),
          ]),
        ),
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
    final pen = Paint()
      ..style = PaintingStyle.stroke
      ..strokeWidth = 5
      ..strokeCap = StrokeCap.round;
    canvas.drawArc(rect, 0, 6.2832, false, pen..color = track);
    if (v > 0) canvas.drawArc(rect, -1.5708, 6.2832 * v, false, pen..color = color);
  }

  @override
  bool shouldRepaint(_RingPainter o) => o.v != v || o.color != color || o.track != track;
}
