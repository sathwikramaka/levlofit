// The plate calculator: which plates go on each side of the bar.
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import 'theme.dart';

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

String kgText(double kg) => kg % 1 == 0 ? '${kg.toInt()}' : '$kg';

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
            Text('Plate calculator', style: monoLabel(context)),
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
