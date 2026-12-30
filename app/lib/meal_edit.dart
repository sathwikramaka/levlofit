// Change a planned meal to what was really cooked (owner request 2026-12-27): another amount, a like-for-like swap, a food
// taken out, or any other food put in. The Food page then fits the rest of the day around it (diet_plan.dart rebalanceDay).
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import 'diet_plan.dart';
import 'food_diary.dart' show FoodRow, matchesFoodQuery, pickTableFood;
import 'icons.dart';
import 'level.dart';
import 'theme.dart';

/// A meal as the person set it. [micros]: per 100 g in the order of [microKeys], for foods that are not the planner's own.
typedef MealEdit = ({List<PlanItem> items, Map<String, List<double?>> micros});

Map<String, dynamic> mealEditJson(MealEdit e) => {
      'items': [
        for (final i in e.items) {'code': i.code, 'name': i.name, 'grams': i.grams, 'unit': i.unit, 'kcal': i.kcal, 'protein': i.protein, 'carb': i.carb, 'fat': i.fat, 'fiber': i.fiber},
      ],
      'micros': e.micros,
    };

MealEdit mealEditFrom(Map<String, dynamic> j) {
  double n(Object? v) => (v as num).toDouble();
  return (
    items: [
      for (final i in (j['items'] as List).cast<Map<String, dynamic>>())
        (code: i['code'] as String, name: i['name'] as String, grams: n(i['grams']), unit: i['unit'] as String, kcal: n(i['kcal']), protein: n(i['protein']), carb: n(i['carb']), fat: n(i['fat']), fiber: n(i['fiber'])),
    ],
    micros: {
      for (final e in ((j['micros'] as Map?) ?? const {}).entries) e.key as String: [for (final v in e.value as List) (v as num?)?.toDouble()],
    },
  );
}

/// The person's own changes, by day (yyyy-mm-dd) and meal name. Days before [today] are dropped: they are in the diary.
Map<String, Map<String, MealEdit>> mealEditsFrom(Map<String, dynamic> j, String today) => {
      for (final d in j.entries)
        if (d.key.compareTo(today) >= 0) d.key: {for (final m in (d.value as Map<String, dynamic>).entries) m.key: mealEditFrom(m.value as Map<String, dynamic>)},
    };

/// Opens the sheet. Null: closed without a change. An empty list of items: back to the planned meal.
/// [tagsOf] reads a table food's tags, so an allergy is caught in a food the planner does not know.
Future<MealEdit?> showMealEdit(
  BuildContext context, {
  required WeekRequest request,
  required PlanMeal meal,
  required PlanMeal planned,
  MealEdit? edited,
  required Future<List<FoodRow>> Function(String) search,
  required Future<List<String>> Function(String code) tagsOf,
}) =>
    showModalBottomSheet<MealEdit>(
      context: context,
      isScrollControlled: true,
      showDragHandle: true,
      useSafeArea: true,
      builder: (_) => MealEditSheet(request: request, meal: meal, planned: planned, edited: edited, search: search, tagsOf: tagsOf),
    );

class MealEditSheet extends StatefulWidget {
  const MealEditSheet({super.key, required this.request, required this.meal, required this.planned, this.edited, required this.search, required this.tagsOf});
  final WeekRequest request;
  final PlanMeal meal, planned;
  final MealEdit? edited;
  final Future<List<FoodRow>> Function(String) search;
  final Future<List<String>> Function(String code) tagsOf;

  @override
  State<MealEditSheet> createState() => _MealEditSheetState();
}

class _MealEditSheetState extends State<MealEditSheet> {
  // Shakes are set in Build my plate and stay where they are; everything else can change.
  late final List<PlanItem> _items = [for (final i in widget.meal.items) if (i.unit != 'scoop') i];
  late final Map<String, List<double?>> _micros = {...?widget.edited?.micros};
  final _query = TextEditingController();
  int? _swapping; // the food whose swap ideas are open
  bool _adding = false;
  String? _warning;

  @override
  void dispose() {
    _query.dispose();
    super.dispose();
  }

  void _change(VoidCallback f) {
    HapticFeedback.selectionClick();
    setState(f);
  }

  void _put(PlanItem i) => _change(() {
        final at = _items.indexWhere((x) => x.code == i.code);
        at < 0 ? _items.add(i) : _items[at] = inGrams(_items[at], _items[at].grams + i.grams);
        _adding = false;
        _query.clear();
      });

  /// Any food of the food table, by weight. One that breaks their diet or an allergy is asked about first.
  Future<void> _fromTable() async {
    final picked = await pickTableFood(context, search: widget.search, mealName: widget.meal.name);
    if (picked == null || !mounted) return;
    final (f, grams) = picked;
    List<String>? tags;
    try {
      tags = await widget.tagsOf(f.code);
    } catch (_) {} // said below: not checked
    if (!mounted) return;
    final clash = tags?.where(widget.request.excluded.contains).toList();
    if (clash == null || clash.isNotEmpty) {
      final add = await showDialog<bool>(
        context: context,
        builder: (dialog) => AlertDialog(
          title: Text(clash == null ? 'Not checked' : 'Not on your food list'),
          content: Text(clash == null
              ? 'I could not check ${f.name} against your diet and allergies. Read what is in it before you eat it.'
              : '${f.name} contains ${clash.join(', ')}, which you asked me to keep out.'),
          actions: [
            TextButton(onPressed: () => Navigator.pop(dialog, true), child: const Text('Add it anyway')),
            FilledButton(onPressed: () => Navigator.pop(dialog, false), child: const Text('Leave it out')),
          ],
        ),
      );
      if (add != true || !mounted) return;
    }
    _micros[f.code] = [for (final k in microKeys) f.micros[k]];
    _put(ownItem(code: f.code, name: f.name, grams: grams, kcal: f.kcal, protein: f.protein, carb: f.carb, fat: f.fat, fiber: f.fiber));
  }

  void _save() {
    final soya = _items.where((i) => i.code == 'X001').fold(0.0, (s, i) => s + i.grams);
    if (soya > widget.request.soyaCapG) return setState(() => _warning = 'Keep soya chunks to ${widget.request.soyaCapG.round()} g dry a day.');
    Navigator.pop<MealEdit>(context, (items: _items, micros: {for (final i in _items) i.code: ?_micros[i.code]}));
  }

  @override
  Widget build(BuildContext context) {
    final c = Theme.of(context).colorScheme;
    final t = Theme.of(context).textTheme;
    final muted = t.bodySmall?.copyWith(fontSize: 14, color: c.onSurfaceVariant);
    double sum(List<PlanItem> xs, double Function(PlanItem) f) => xs.fold(0.0, (s, i) => s + f(i));
    final plan = [for (final i in widget.planned.items) if (i.unit != 'scoop') i];
    final food = [for (final (n, i) in _items.indexed) if (i.unit != 'oil') (n, i)];
    Widget round(IconData icon, String label, VoidCallback? onTap) => IconButton(onPressed: onTap, icon: Icon(icon, size: 20), tooltip: label, constraints: const BoxConstraints(minWidth: 48, minHeight: 48));

    final list = <Widget>[
      Text('Change ${widget.meal.name.toLowerCase()}', style: t.titleLarge),
      const SizedBox(height: 4),
      Text('Set it to what you cooked. The meals you have not eaten yet change with it, so the day still gives you enough.', style: muted),
      const SizedBox(height: 10),
      for (final (n, i) in food) ...[
        Padding(padding: const EdgeInsets.only(top: 10), child: Text(servingLabel(i), style: t.titleSmall)),
        Text('${exactLabel(i)}, ${i.kcal.round()} kcal, ${i.protein.round()} g protein', style: muted),
        Row(children: [
          round(LvIcons.minus, 'Less ${foodName(i)}', i.grams <= kitchenStep(i) ? null : () => _change(() => _items[n] = inGrams(i, i.grams - kitchenStep(i)))),
          round(LvIcons.plus, 'More ${foodName(i)}', i.grams >= 1000 ? null : () => _change(() => _items[n] = inGrams(i, i.grams + kitchenStep(i)))),
          if (alternatives(widget.request, widget.meal.name, i).isNotEmpty) LevelLink(_swapping == n ? 'Close' : 'Swap', onPressed: () => _change(() => _swapping = _swapping == n ? null : n)),
          const Spacer(),
          round(LvIcons.x, 'Take out ${foodName(i)}', () => _change(() {
                _items.removeAt(n);
                _swapping = null;
              })),
        ]),
        if (_swapping == n)
          Wrap(spacing: 8, runSpacing: 4, children: [
            for (final a in alternatives(widget.request, widget.meal.name, i))
              ActionChip(
                label: Text(servingLabel(a)),
                onPressed: () => _change(() {
                  _items[n] = a;
                  _swapping = null;
                }),
              ),
          ]),
      ],
      const SizedBox(height: 12),
      if (!_adding)
        OutlinedButton.icon(onPressed: () => _change(() => _adding = true), icon: const Icon(LvIcons.plus, size: 18), label: const Text('Add something else'))
      else ...[
        TextField(
          controller: _query,
          autofocus: true,
          decoration: const InputDecoration(labelText: 'What did you cook?', hintText: 'rajma, paneer, roti, egg'),
          onChanged: (_) => setState(() {}),
        ),
        const SizedBox(height: 8),
        Wrap(spacing: 8, runSpacing: 4, children: [
          for (final i in cookable(widget.request).where((i) => matchesFoodQuery('${foodName(i)} ${i.name}', _query.text)).take(_query.text.trim().isEmpty ? 8 : 12))
            ActionChip(label: Text(servingLabel(i)), onPressed: () => _put(i)),
        ]),
        LevelLink('Not here? Search every food', onPressed: _fromTable),
      ],
      const SizedBox(height: 16),
      Text('${sum(_items, (i) => i.kcal).round()} kcal and ${sum(_items, (i) => i.protein).round()} g protein. The plan had ${sum(plan, (i) => i.kcal).round()} kcal and ${sum(plan, (i) => i.protein).round()} g.', style: t.bodyMedium),
      if (_warning != null) Padding(padding: const EdgeInsets.only(top: 6), child: Text(_warning!, style: t.bodyMedium?.copyWith(color: c.error))),
      const SizedBox(height: 12),
      Row(children: [
        if (widget.edited != null) LevelLink('Back to the plan', onPressed: () => Navigator.pop<MealEdit>(context, (items: const [], micros: const {}))),
        const Spacer(),
        FilledButton(onPressed: food.isEmpty ? null : _save, child: const Text('Save this meal')),
      ]),
    ];
    return Padding(
      padding: EdgeInsets.only(bottom: MediaQuery.viewInsetsOf(context).bottom),
      child: ListView(shrinkWrap: true, padding: EdgeInsets.fromLTRB(20, 0, 20, 20 + MediaQuery.paddingOf(context).bottom), children: list),
    );
  }
}

/// One line of the day's fibre, vitamins and minerals against the average need, for Levlofit AI.
String nutrientLine(List<PlanMeal> meals, WeekRequest r, {Map<String, List<double?>> own = const {}}) {
  final need = needsOf(r.sex).enough, got = dayMicros(meals, (code) => r.foods[code]?.micros ?? own[code]);
  final fiber = meals.expand((m) => m.items).fold(0.0, (s, i) => s + i.fiber);
  return 'Fibre ${fiber.round()} g (25 or more). Of the average need: ${[for (var i = 0; i < got.length; i++) '${_nutrientNames[i].toLowerCase()} ${(got[i] / need[i] * 100).round()}%'].join(', ')}.';
}

/// For the monthly food talk: what the planned week as a whole is short of, at most two, and a food for each. Averaged over
/// the seven days, because needs are met over a week, not a day. From the planned meals, not from what was eaten.
String weekShortNote(List<DayPlan> week, WeekRequest r) {
  final need = needsOf(r.sex).enough, days = [for (final d in week) dayMicros(d.meals, (code) => r.foods[code]?.micros)];
  final share = [for (var k = 0; k < need.length; k++) days.fold(0.0, (s, d) => s + d[k]) / week.length / need[k]];
  final short = [for (var k = 0; k < share.length; k++) if (share[k] < 0.95) k]..sort((a, b) => share[a].compareTo(share[b]));
  if (short.isEmpty) return 'I looked at your planned week: it covers the vitamins and minerals I can count.';
  String name(int k) => microKeys[k].startsWith('vitamin') ? _nutrientNames[k] : _nutrientNames[k].toLowerCase();
  final two = short.take(2).toList();
  return 'I looked at your planned week. ${two.map((k) => '${k == two.first ? _nutrientNames[k] : name(k)} reaches ${(share[k] * 100).round()}%').join(' and ')} of what an adult needs. ${[
    for (final k in two)
      if (richIn(r, k) case final from when from.isNotEmpty)
        'For ${name(k)}, have one of these more often, in place of a similar food: ${from.take(2).map(servingLabel).join(' or ')}.'
      else if (microKeys[k] == 'vitamin_b12_ug')
        'Plants hardly have vitamin B12: ask a doctor or pharmacist about a supplement, or choose foods with B12 added.',
  ].join(' ')}'.trim();
}

const _nutrientNames = ['Calcium', 'Iron', 'Zinc', 'Magnesium', 'Vitamin C', 'Folate', 'Vitamin A', 'Vitamin B12'];

/// What a dietitian adds to any plan and no planned gram can show: WHO's limits for salt and sugar, and omega-3 for those
/// who eat no fish. Vitamin D is in the supplements right below (sources in docs/content/NUTRITION_AND_COACHING_EVIDENCE.md).
List<String> beyondTheCount(Set<String> excluded) => [
      'Salt: less than 5 g a day in all your food, just under a teaspoon. Use iodised salt.',
      'Sugar in tea, sweets and soft drinks: 50 g a day at most, and 25 g is better. That is 12 and 6 level teaspoons.',
      if (excluded.contains('dairy') && !excluded.contains('soy')) 'Tofu: pick one with calcium among its ingredients (calcium sulphate). The calcium counted here comes from that kind.',
      if (excluded.contains('fish')) 'Omega-3 without fish: a spoon of ground flaxseed or a few walnuts on most days, unless you are allergic to them.',
    ];

/// Fibre, vitamins and minerals of the day against what an adult needs (ICMR-NIN 2020), and what to eat for the ones it
/// is short of. Never shown in a pregnancy or on a doctor's hold: their needs are not these.
class NutrientCheck extends StatelessWidget {
  const NutrientCheck({super.key, required this.request, required this.meals, this.own = const {}});
  final WeekRequest request;
  final List<PlanMeal> meals;
  final Map<String, List<double?>> own; // vitamins and minerals of foods the person added

  @override
  Widget build(BuildContext context) {
    final c = Theme.of(context).colorScheme;
    final t = Theme.of(context).textTheme;
    final muted = t.bodySmall?.copyWith(color: c.onSurfaceVariant);
    final need = needsOf(request.sex);
    final got = dayMicros(meals, (code) => request.foods[code]?.micros ?? own[code]);
    final fiber = meals.expand((m) => m.items).fold(0.0, (s, i) => s + i.fiber);
    String n(double v) => v.toStringAsFixed(v < 10 ? 1 : 0);
    Widget row(String name, double have, double enough, String unit) {
      final ok = have >= enough * 0.95;
      return Semantics(
        container: true,
        excludeSemantics: true,
        label: '$name: ${n(have)} $unit, ${ok ? 'enough' : 'short of'} ${n(enough)} $unit',
        child: Padding(
          padding: const EdgeInsets.symmetric(vertical: 5),
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Row(children: [
              Expanded(child: Text(name, style: t.bodyMedium)),
              Text('${n(have)} of ${n(enough)} $unit', style: monoNumber(context, size: 13)),
              const SizedBox(width: 10),
              SizedBox(width: 54, child: Text(ok ? 'Enough' : 'Short', textAlign: TextAlign.right, style: t.labelMedium?.copyWith(color: ok ? successColor(context) : c.onSurface, fontWeight: ok ? null : FontWeight.w700))),
            ]),
            const SizedBox(height: 3),
            ClipRRect(
              borderRadius: BorderRadius.circular(4),
              child: LinearProgressIndicator(value: (have / enough).clamp(0.0, 1.0), minHeight: 6, backgroundColor: c.surfaceContainerHighest, color: ok ? progressColor(context) : c.primary),
            ),
          ]),
        ),
      );
    }

    final short = [for (var i = 0; i < got.length; i++) if (got[i] < need.enough[i] * 0.95) i]..sort((a, b) => (got[a] / need.enough[a]).compareTo(got[b] / need.enough[b]));
    String fix(int k) {
      final name = _nutrientNames[k], from = richIn(request, k);
      if (microKeys[k] == 'vitamin_b12_ug' && from.isEmpty) {
        return '$name is hardly found in plant foods. Ask a doctor or pharmacist about a B12 supplement, or choose foods with B12 added.';
      }
      if (from.isEmpty) return '$name is low today.';
      return '$name is short. One of these a day helps: ${from.map(servingLabel).join('; ')}.${microKeys[k] == 'iron_mg' ? ' Have lemon or a fruit with it, and tea or coffee an hour apart: that helps your body take in the iron.' : ''}';
    }

    return Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
      Text('Fibre, vitamins and minerals', style: t.titleSmall),
      const SizedBox(height: 4),
      Text(short.isEmpty && fiber >= fiberFloor ? 'This day covers them all.' : 'This day covers ${got.length + 1 - short.length - (fiber < fiberFloor ? 1 : 0)} of ${got.length + 1}.', style: t.bodyMedium),
      const SizedBox(height: 6),
      row('Fibre', fiber, fiberFloor, 'g'),
      for (var i = 0; i < got.length; i++) row(_nutrientNames[i], got[i], need.enough[i], microKeys[i].endsWith('ug') ? 'µg' : 'mg'),
      if (fiber < fiberFloor) Padding(padding: const EdgeInsets.only(top: 6), child: Text('Fibre is short. Whole grains, dal, vegetables and fruit bring it.', style: t.bodyMedium)),
      for (final k in short.take(2)) Padding(padding: const EdgeInsets.only(top: 6), child: Text(fix(k), style: t.bodyMedium)),
      const SizedBox(height: 8),
      Text('"Enough" is the average need of an adult (ICMR-NIN 2020; fibre from the WHO). Counted from the raw foods, with half the vitamin C and folate left out for cooking. '
          'Added salt and shakes are not counted.', style: muted),
      const SizedBox(height: 14),
      Text('What I cannot count for you', style: t.titleSmall),
      const SizedBox(height: 4),
      for (final line in beyondTheCount(request.excluded)) Padding(padding: const EdgeInsets.only(top: 6), child: Text(line, style: t.bodyMedium)),
    ]);
  }
}
