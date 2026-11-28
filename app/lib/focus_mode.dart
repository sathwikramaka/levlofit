// Focus mode for a session: one set fills the screen in big type, swipe to the next, last time's numbers sit faintly
// beneath, and rest runs as a large ring. Dark, like a gym display, whatever the app theme. A plate calculator says
// which plates go on each side of the bar. The session screen keeps the data; this screen only reads it and calls back.
import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:google_fonts/google_fonts.dart';

import 'icons.dart';
import 'motion_widgets.dart' show RestRing;
import 'theme.dart';

typedef FocusSet = ({String id, String name, int setNo, int of, String dose, bool lift});
typedef SetLogEntry = ({int reps, double? kg});

/// Plates for one side of the bar, heaviest first, for [total] kg on a [bar] kg bar. [left] is what the plates cannot
/// make (more than zero when the weight is not reachable with these plates). Indian gyms: 25 down to 1.25 kg.
({List<double> plates, double left}) platesPerSide(double total, {double bar = 20, List<double> plates = const [25, 20, 15, 10, 5, 2.5, 1.25]}) {
  var side = (total - bar) / 2;
  if (side <= 0) return (plates: const [], left: 0);
  final out = <double>[];
  for (final p in plates) {
    while (side >= p - 1e-9) {
      out.add(p);
      side -= p;
    }
  }
  return (plates: out, left: (side * 2 * 100).roundToDouble() / 100);
}

/// One set's target from a dose line: "3 sets × 8–12 reps, ..." gives "8–12 reps"; null when the dose has no reps.
String? perSetTarget(String dose) => RegExp(r'(\d+(?:[–-]\d+)?) reps').firstMatch(dose)?.group(0);

String kgText(double kg) => kg % 1 == 0 ? '${kg.toInt()}' : '$kg';

class FocusMode extends StatefulWidget {
  const FocusMode({
    super.key,
    required this.sets,
    required this.ticked,
    required this.logged,
    required this.last,
    required this.onSet,
    required this.restLeft,
    required this.restTotal,
    this.demo,
  });
  final List<FocusSet> sets;
  final int Function(String id) ticked; // sets done for a move
  final List<SetLogEntry> Function(String id) logged; // today's sets for a move
  final List<SetLogEntry> Function(String id) last; // last session's sets for a move
  final Future<void> Function(String id, int setNo) onSet; // logs (or, for a ticked set, undoes) through the session
  final int Function() restLeft, restTotal; // seconds
  final Widget Function(String id)? demo; // the move's animation or drawing, shown above the numbers

  @override
  State<FocusMode> createState() => _FocusModeState();
}

class _FocusModeState extends State<FocusMode> {
  late final PageController _pages = PageController(initialPage: _firstOpen);
  Timer? _tick;

  int get _firstOpen {
    final i = widget.sets.indexWhere((s) => widget.ticked(s.id) < s.setNo);
    return i < 0 ? widget.sets.length - 1 : i;
  }

  @override
  void initState() {
    super.initState();
    // The session owns the clock and the log; this screen redraws a few times a second to follow both.
    _tick = Timer.periodic(const Duration(milliseconds: 250), (_) => mounted ? setState(() {}) : null);
  }

  @override
  void dispose() {
    _tick?.cancel();
    _pages.dispose();
    super.dispose();
  }

  Future<void> _log(int i) async {
    final s = widget.sets[i];
    final before = widget.ticked(s.id);
    await widget.onSet(s.id, s.setNo);
    if (!mounted) return;
    // Logged (not undone): move on to the next set by itself.
    if (widget.ticked(s.id) > before && i + 1 < widget.sets.length) {
      _pages.animateToPage(i + 1, duration: motion(context, Motion.long), curve: spring);
    }
  }

  @override
  Widget build(BuildContext context) {
    final left = widget.restLeft();
    return Theme(
      data: darkTheme,
      child: Builder(builder: (context) {
        final c = Theme.of(context).colorScheme;
        return Scaffold(
          backgroundColor: graphite,
          body: SafeArea(
            child: Column(children: [
              Padding(
                padding: const EdgeInsets.fromLTRB(8, 4, 8, 0),
                child: Row(children: [
                  IconButton(tooltip: 'Close focus mode', icon: const Icon(LvIcons.x, size: 22), onPressed: () => Navigator.pop(context)),
                  Expanded(
                    child: AnimatedBuilder(
                      animation: _pages,
                      builder: (_, _) {
                        final at = _pages.hasClients ? (_pages.page ?? _firstOpen.toDouble()).round() : _firstOpen;
                        return Text('SET ${at + 1} OF ${widget.sets.length}', textAlign: TextAlign.center, style: monoLabel(context));
                      },
                    ),
                  ),
                  IconButton(tooltip: 'Plate calculator', icon: const Icon(LvIcons.calculator, size: 22), onPressed: () => showPlateSheet(context, _targetFor(widget.sets[_current]))),
                ]),
              ),
              Expanded(
                child: PageView.builder(
                  controller: _pages,
                  itemCount: widget.sets.length,
                  itemBuilder: (context, i) => _SetPage(
                    set: widget.sets[i],
                    done: widget.ticked(widget.sets[i].id) >= widget.sets[i].setNo,
                    target: _targetFor(widget.sets[i]),
                    lastTime: widget.last(widget.sets[i].id).elementAtOrNull(widget.sets[i].setNo - 1) ?? widget.last(widget.sets[i].id).lastOrNull,
                    demo: widget.demo?.call(widget.sets[i].id),
                    onLog: () => _log(i),
                  ),
                ),
              ),
              AnimatedSwitcher(
                duration: motion(context, Motion.medium),
                child: left > 0
                    ? Padding(
                        key: const ValueKey('rest'),
                        padding: const EdgeInsets.only(bottom: 16),
                        child: Column(children: [
                          Text('REST', style: monoLabel(context)),
                          const SizedBox(height: 8),
                          Semantics(
                            label: 'Rest, $left seconds left',
                            excludeSemantics: true,
                            child: RestRing(left: left, total: widget.restTotal(), label: '${left ~/ 60}:${(left % 60).toString().padLeft(2, '0')}', size: 120, color: accent, track: c.surfaceContainerHighest),
                          ),
                        ]),
                      )
                    : const SizedBox(key: ValueKey('none'), height: 16),
              ),
            ]),
          ),
        );
      }),
    );
  }

  int get _current => _pages.hasClients ? (_pages.page ?? _firstOpen.toDouble()).round().clamp(0, widget.sets.length - 1) : _firstOpen;

  /// What to aim for on a lift's set: the weight already used today on this move, else the same set last time.
  double? _targetFor(FocusSet s) {
    final today = widget.logged(s.id).lastOrNull?.kg;
    final last = widget.last(s.id).elementAtOrNull(s.setNo - 1)?.kg ?? widget.last(s.id).lastOrNull?.kg;
    return today ?? last;
  }
}

class _SetPage extends StatelessWidget {
  const _SetPage({required this.set, required this.done, required this.target, required this.lastTime, required this.onLog, this.demo});
  final FocusSet set;
  final bool done;
  final double? target;
  final SetLogEntry? lastTime;
  final VoidCallback onLog;
  final Widget? demo;

  @override
  Widget build(BuildContext context) {
    final c = Theme.of(context).colorScheme;
    final t = Theme.of(context).textTheme;
    final big = GoogleFonts.unbounded(fontSize: 64, fontWeight: FontWeight.w700, letterSpacing: -2, height: 1, color: cloud);
    // The number to beat: the weight when there is one, else this set's reps ("8–12 reps"), never the whole dose again.
    final headline = set.lift && target != null && target! > 0 ? '${kgText(target!)} kg' : (perSetTarget(set.dose) ?? set.dose.split(',').first);
    return Padding(
      padding: const EdgeInsets.fromLTRB(24, 12, 24, 12),
      child: FillOrScroll(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Text(set.name, maxLines: 2, overflow: TextOverflow.ellipsis, style: t.headlineMedium?.copyWith(color: cloud)),
        const SizedBox(height: 8),
        Text('SET ${set.setNo} OF ${set.of}', style: monoLabel(context).copyWith(color: c.tertiary)),
        const Spacer(),
        if (demo != null)
          Center(
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxHeight: 240, maxWidth: 240),
              child: AspectRatio(
                aspectRatio: 1,
                // The demonstrations are drawn on white: a light tile keeps them true on the dark screen.
                child: ClipRRect(borderRadius: BorderRadius.circular(28), child: ColoredBox(color: Colors.white, child: Padding(padding: const EdgeInsets.all(12), child: demo))),
              ),
            ),
          ),
        if (demo != null) const SizedBox(height: 24),
        // The number to beat, huge; last time's numbers faintly under it.
        FittedBox(fit: BoxFit.scaleDown, alignment: Alignment.centerLeft, child: Text(headline, style: big)),
        const SizedBox(height: 12),
        if (lastTime != null)
          Text('LAST TIME  ${lastTime!.kg == null || lastTime!.kg == 0 ? '${lastTime!.reps} reps' : '${kgText(lastTime!.kg!)} kg × ${lastTime!.reps}'}',
              style: monoLabel(context).copyWith(color: cloud.withValues(alpha: 0.4), fontSize: 14)),
        const SizedBox(height: 8),
        Text(set.dose, style: t.bodyMedium?.copyWith(color: cloud.withValues(alpha: 0.6))),
        const Spacer(),
        SizedBox(
          width: double.infinity,
          height: 64,
          child: done
              ? OutlinedButton.icon(
                  onPressed: () {
                    HapticFeedback.selectionClick();
                    onLog(); // a ticked set: undo
                  },
                  style: OutlinedButton.styleFrom(foregroundColor: cloud, side: BorderSide(color: cloud.withValues(alpha: 0.3))),
                  icon: Icon(LvIcons.check, color: progressColor(context)),
                  label: const Text('Logged. Tap to undo'),
                )
              : FilledButton(
                  onPressed: () {
                    HapticFeedback.mediumImpact();
                    onLog();
                  },
                  style: FilledButton.styleFrom(textStyle: GoogleFonts.geist(fontSize: 18, fontWeight: FontWeight.w700)),
                  child: Text(set.lift ? 'Log set' : 'Done'),
                ),
        ),
        const SizedBox(height: 8),
        Center(child: Text('Swipe for the next set', style: t.bodySmall?.copyWith(color: cloud.withValues(alpha: 0.4)))),
      ])),
    );
  }
}

/// The plate calculator: a weight, a bar, and the plates for each side drawn to scale.
Future<void> showPlateSheet(BuildContext context, double? initial) => showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      builder: (_) => _PlateSheet(initial: initial),
    );

class _PlateSheet extends StatefulWidget {
  const _PlateSheet({this.initial});
  final double? initial;

  @override
  State<_PlateSheet> createState() => _PlateSheetState();
}

class _PlateSheetState extends State<_PlateSheet> {
  late final _kg = TextEditingController(text: widget.initial == null ? '60' : kgText(widget.initial!));
  double _bar = 20;

  @override
  void dispose() {
    _kg.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final c = Theme.of(context).colorScheme;
    final t = Theme.of(context).textTheme;
    final total = double.tryParse(_kg.text) ?? 0;
    final r = platesPerSide(total, bar: _bar);
    return Padding(
      padding: EdgeInsets.only(bottom: MediaQuery.viewInsetsOf(context).bottom),
      child: SafeArea(
        child: Padding(
          padding: const EdgeInsets.fromLTRB(24, 0, 24, 20),
          child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text('PLATE CALCULATOR', style: monoLabel(context)),
            const SizedBox(height: 12),
            TextField(
              controller: _kg,
              keyboardType: const TextInputType.numberWithOptions(decimal: true),
              inputFormatters: [FilteringTextInputFormatter.allow(RegExp(r'^\d{0,3}(\.\d{0,2})?$'))],
              decoration: const InputDecoration(labelText: 'Total weight', suffixText: 'kg'),
              onChanged: (_) => setState(() {}),
            ),
            const SizedBox(height: 12),
            Wrap(spacing: 8, children: [
              for (final b in const [20.0, 15.0, 10.0])
                ChoiceChip(label: Text('${kgText(b)} kg bar'), selected: _bar == b, onSelected: (_) => setState(() => _bar = b)),
            ]),
            const SizedBox(height: 20),
            Semantics(
              label: r.plates.isEmpty ? 'No plates: the bar alone' : 'Each side: ${r.plates.map(kgText).join(', ')} kg',
              excludeSemantics: true,
              child: SizedBox(
                height: 120,
                child: CustomPaint(size: Size.infinite, painter: _BarPainter(r.plates, c.onSurface, c.surfaceContainerHighest, c.surface)),
              ),
            ),
            const SizedBox(height: 12),
            Text(r.plates.isEmpty ? 'Just the bar.' : 'Each side: ${r.plates.map(kgText).join(' + ')} kg', style: t.titleSmall),
            if (r.left > 0) Text('${kgText(r.left)} kg cannot be made with 1.25 kg plates; the nearest is ${kgText(total - r.left)} kg.', style: t.bodySmall?.copyWith(color: c.onSurfaceVariant)),
          ]),
        ),
      ),
    );
  }
}

class _BarPainter extends CustomPainter {
  _BarPainter(this.plates, this.ink, this.track, this.paper);
  final List<double> plates;
  final Color ink, track, paper;

  @override
  void paint(Canvas canvas, Size s) {
    final mid = s.height / 2;
    // The bar's sleeve, then plates sized by weight from the collar outwards (one side; the other mirrors it).
    canvas.drawRRect(RRect.fromRectAndRadius(Rect.fromLTWH(0, mid - 5, s.width, 10), const Radius.circular(3)), Paint()..color = track);
    canvas.drawRect(Rect.fromLTWH(24, mid - 14, 10, 28), Paint()..color = ink.withValues(alpha: 0.6));
    var x = 40.0;
    for (final p in plates) {
      final h = 30 + 80 * (p / 25);
      final w = p >= 10 ? 16.0 : 11.0;
      final rect = RRect.fromRectAndRadius(Rect.fromLTWH(x, mid - h / 2, w, h), const Radius.circular(3));
      canvas.drawRRect(rect, Paint()..color = p == 25 ? accent : ink);
      x += w + 3;
      if (x > s.width - 20) break;
    }
  }

  @override
  bool shouldRepaint(_BarPainter o) => o.plates != plates || o.ink != ink;
}
