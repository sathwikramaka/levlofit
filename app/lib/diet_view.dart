// The Food page's meals (redesign 2026-12-24): the food in household servings and two actions, Ate it and Swap. Grams
// and nutrients wait behind a tap.
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import 'diet_plan.dart';
import 'icons.dart';
import 'level.dart';
import 'theme.dart';

/// One row of a [MacroTable]: what it is, an optional exact amount under it, energy and grams of macros.
typedef MacroRow = ({String label, String? detail, double kcal, double protein, double carb, double fat});

/// Item, kcal, protein, carbs and fat in columns, with a total row: the meal table from the owner's own plan sheet
/// (owner request 2026-11-12). Numbers right-aligned with tabular figures so the columns line up.
class MacroTable extends StatelessWidget {
  const MacroTable({super.key, required this.rows, this.totalLabel = 'Total'});
  final List<MacroRow> rows;
  final String totalLabel;

  @override
  Widget build(BuildContext context) {
    final c = Theme.of(context).colorScheme;
    final t = Theme.of(context).textTheme;
    final digits = monoNumber(context, size: 13);
    String g(double v) => v.toStringAsFixed(v < 10 ? 1 : 0);
    TableRow line(MacroRow r, {bool total = false}) => TableRow(
          decoration: total ? BoxDecoration(color: c.primary.withValues(alpha: 0.08)) : null,
          children: [
            Padding(
              padding: const EdgeInsets.fromLTRB(4, 6, 4, 6),
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text(r.label, style: total ? t.labelLarge?.copyWith(fontWeight: FontWeight.w700) : t.bodyMedium),
                if (r.detail != null) Text(r.detail!, style: t.bodySmall?.copyWith(color: c.onSurfaceVariant)),
              ]),
            ),
            for (final v in ['${r.kcal.round()}', g(r.protein), g(r.carb), g(r.fat)])
              Padding(
                padding: const EdgeInsets.fromLTRB(0, 6, 4, 6),
                child: Text(v, textAlign: TextAlign.right, style: total ? digits.copyWith(fontWeight: FontWeight.w700, color: c.tertiary) : digits),
              ),
          ],
        );
    double sum(double Function(MacroRow) f) => rows.fold(0.0, (s, r) => s + f(r));
    return Table(
      columnWidths: const {0: FlexColumnWidth(), 1: FixedColumnWidth(48), 2: FixedColumnWidth(42), 3: FixedColumnWidth(42), 4: FixedColumnWidth(40)},
      border: TableBorder(horizontalInside: BorderSide(color: c.outline)),
      children: [
        TableRow(children: [
          for (final (i, h) in ['Item', 'kcal', 'Pro', 'Carb', 'Fat'].indexed)
            Padding(
              padding: const EdgeInsets.fromLTRB(4, 0, 4, 4),
              child: Text(h, textAlign: i == 0 ? TextAlign.left : TextAlign.right, style: monoLabel(context).copyWith(fontSize: 10)),
            ),
        ]),
        for (final r in rows) line(r),
        line((label: totalLabel, detail: null, kcal: sum((r) => r.kcal), protein: sum((r) => r.protein), carb: sum((r) => r.carb), fat: sum((r) => r.fat)), total: true),
      ],
    );
  }
}

/// One meal: when, what in household servings, its numbers in one quiet line, Swap and Ate it; a tap opens the grams.
/// [onAte] is null when the meal is not today's (only today can be logged); [logged] once it is in the diary.
class PlateMealCard extends StatefulWidget {
  const PlateMealCard({super.key, required this.meal, this.tag, this.notes = const [], this.onSwap, this.onEdit, this.onAte, this.logged = false});
  final PlanMeal meal;
  final String? tag; // before or after training, from the mess
  final List<String> notes;
  final VoidCallback? onSwap;
  final VoidCallback? onEdit; // they cooked something else, or another amount
  final Future<void> Function()? onAte;
  final bool logged;

  @override
  State<PlateMealCard> createState() => _PlateMealCardState();
}

class _PlateMealCardState extends State<PlateMealCard> {
  bool _open = false, _busy = false;

  @override
  Widget build(BuildContext context) {
    final c = Theme.of(context).colorScheme;
    final t = Theme.of(context).textTheme;
    final muted = t.bodySmall?.copyWith(fontSize: 14, color: c.onSurfaceVariant);
    final m = widget.meal;
    final food = m.items.where((i) => i.unit != 'oil').toList(); // oil is shown once for the whole day
    double sum(double Function(PlanItem) f) => m.items.fold(0.0, (s, i) => s + f(i));
    return Container(
      decoration: BoxDecoration(border: Border(bottom: BorderSide(color: c.outline))),
      padding: const EdgeInsets.only(top: 14, bottom: 8),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        InkWell(
          onTap: () {
            HapticFeedback.selectionClick();
            setState(() => _open = !_open);
          },
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Expanded(
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Text(m.name, style: t.titleMedium?.copyWith(fontWeight: FontWeight.w700)),
                  Text([m.time, ?widget.tag].where((s) => s.isNotEmpty).join(', '), style: muted),
                ]),
              ),
              const SizedBox(width: 12),
              if (food.isNotEmpty) Text('${sum((i) => i.protein).round()} g protein', style: t.titleSmall),
            ]),
            const SizedBox(height: 8),
            // Closed: what to eat. Open (a tap): item by item with grams and macros, then the meal's subtotal.
            if (!_open) ...[
              for (final i in food) Padding(padding: const EdgeInsets.only(bottom: 3), child: Text(servingLabel(i), style: t.bodyLarge?.copyWith(height: 1.35))),
              // Every meal's macros at a glance (owner request 2026-12-22, as his own coach's plan sheet showed).
              if (food.isNotEmpty) Text('${sum((i) => i.kcal).round()} kcal, ${sum((i) => i.carb).round()} g carbs, ${sum((i) => i.fat).round()} g fat', style: muted),
            ] else
              MacroTable(
                rows: [
                  for (final i in food) (label: servingLabel(i), detail: exactLabel(i), kcal: i.kcal, protein: i.protein, carb: i.carb, fat: i.fat),
                  if (m.items.where((i) => i.unit == 'oil').toList() case final oil when oil.isNotEmpty)
                    (
                      label: 'Cooking oil',
                      detail: '${oil.fold(0.0, (s, i) => s + i.grams).round()} g',
                      kcal: oil.fold(0.0, (s, i) => s + i.kcal),
                      protein: 0.0,
                      carb: 0.0,
                      fat: oil.fold(0.0, (s, i) => s + i.fat),
                    ),
                ],
                totalLabel: 'Subtotal',
              ),
          ]),
        ),
        for (final n in widget.notes) Padding(padding: const EdgeInsets.only(top: 6), child: Text(n, style: muted)),
        if (widget.logged || widget.onAte != null || widget.onSwap != null || widget.onEdit != null)
          Padding(
            padding: const EdgeInsets.only(top: 6),
            child: Wrap(spacing: 8, crossAxisAlignment: WrapCrossAlignment.center, children: [
              if (widget.logged)
                Padding(
                  padding: const EdgeInsets.symmetric(vertical: 12),
                  child: Row(mainAxisSize: MainAxisSize.min, children: [
                    Icon(LvIcons.checkCircle, size: 20, color: successColor(context)),
                    const SizedBox(width: 6),
                    Text('In your diary', style: t.labelLarge),
                  ]),
                )
              else if (widget.onAte != null)
                // Outlined: it stands under every meal, and the page's one main action is on top.
                OutlinedButton(
                  style: OutlinedButton.styleFrom(minimumSize: const Size(64, 48), padding: const EdgeInsets.symmetric(horizontal: 20)),
                  onPressed: _busy
                      ? null
                      : () async {
                          setState(() => _busy = true);
                          try {
                            await widget.onAte!();
                          } finally {
                            if (mounted) setState(() => _busy = false);
                          }
                        },
                  child: Text(_busy ? 'Logging...' : 'Ate it'),
                ),
              if (widget.onSwap != null)
                LevelLink('Swap', onPressed: () {
                  HapticFeedback.selectionClick();
                  widget.onSwap!();
                }),
              if (widget.onEdit != null) LevelLink('Change', onPressed: widget.onEdit),
            ]),
          ),
      ]),
    );
  }
}

/// The day's food on the healthy plate, by weight (Harvard's Healthy Eating Plate idea, ICMR-NIN 2024 amounts): three
/// bars against about half vegetables and fruit, a quarter grains, a quarter protein foods. Ends Diet's day totals.
class HealthyPlateCheck extends StatelessWidget {
  const HealthyPlateCheck({super.key, required this.meals});
  final List<PlanMeal> meals;

  @override
  Widget build(BuildContext context) {
    final c = Theme.of(context).colorScheme;
    final t = Theme.of(context).textTheme;
    final p = plateCheck(meals);
    Widget bar(String label, double share, double lo, double hi, String aim) {
      final ok = share >= lo && share <= hi;
      return Padding(
        padding: const EdgeInsets.symmetric(vertical: 4),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Row(children: [
            Expanded(
              child: Text.rich(TextSpan(text: label, style: t.bodyMedium, children: [TextSpan(text: ', $aim', style: t.bodySmall?.copyWith(color: c.onSurfaceVariant))])),
            ),
            const SizedBox(width: 8),
            Text('${(share * 100).round()}%', style: monoNumber(context, size: 13)),
          ]),
          const SizedBox(height: 3),
          ClipRRect(
            borderRadius: BorderRadius.circular(4),
            child: LinearProgressIndicator(value: share.clamp(0.0, 1.0), minHeight: 6, backgroundColor: c.surfaceContainerHighest, color: ok ? progressColor(context) : c.primary),
          ),
        ]),
      );
    }

    return Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
      Text('Healthy plate check, by weight', style: t.titleSmall),
      const SizedBox(height: 6),
      bar('Vegetables and fruit', p.vegFruit, 0.4, 1, 'aim about half'),
      bar('Grains', p.grains, 0.15, 0.35, 'aim about a quarter'),
      bar('Protein foods', p.protein, 0.15, 0.4, 'aim about a quarter'),
      if (p.vegFruit < 0.4)
        Padding(
          padding: const EdgeInsets.only(top: 4),
          child: Text('Add a vegetable side or a fruit to a meal; Swap can bring in a meal with more vegetables.', style: t.bodySmall?.copyWith(color: c.onSurfaceVariant)),
        ),
    ]);
  }
}
