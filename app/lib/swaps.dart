// Coach action "swap today's exercise" (batch 3a; table exercise_swaps). Levlofit AI can propose replacing one move
// of today's session; the server checks it against the catalogue, the person's equipment and their injuries, and
// the app shows a Swap / Not now card. Today's session changes only after Swap, which the server checks again before
// confirming. The app can read and delete its own swaps but never write them.
import 'package:flutter/material.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

import 'food_diary.dart' show isoDay;
import 'game.dart' show bumpGame;
import 'main.dart';
import 'supplement_guide.dart' show suppGuide;

typedef SwapProposal = ({int id, String day, String fromId, String fromName, String toId, String toName});

/// The proposal in a coach-chat reply, or null when there is none or it is malformed.
SwapProposal? swapFromJson(Object? j) {
  if (j is! Map) return null;
  final from = j['from'], to = j['to'];
  if (j['id'] is! int || j['day'] is! String || from is! Map || to is! Map) return null;
  if (from['id'] is! String || to['id'] is! String) return null;
  return (
    id: j['id'] as int,
    day: j['day'] as String,
    fromId: from['id'] as String,
    fromName: (from['name'] ?? from['id']) as String,
    toId: to['id'] as String,
    toName: (to['name'] ?? to['id']) as String,
  );
}

/// [ids] with each confirmed swap applied (from -> to), keeping order and dropping a repeat a swap would create.
List<String> applySwaps(List<String> ids, Map<String, String> swaps) {
  if (swaps.isEmpty) return ids;
  final out = <String>[];
  for (final id in ids) {
    final use = swaps[id] ?? id;
    if (!out.contains(use)) out.add(use);
  }
  return out;
}

/// Today's session as the dashboard last built it (before swaps): sent with chat messages so the coach can offer
/// swaps for exactly these moves, or a move to one of [restDays] (later free days this week). Null until the
/// dashboard has shown a training day.
({String day, List<String> ids, List<String> restDays})? todaySession;

/// Bumped after a swap is confirmed, so the dashboard reloads today's session.
final swapsChanged = ValueNotifier<int>(0);

/// Data access. Widgets take it as a parameter so tests can supply their own. [confirm] returns null when the swap
/// was made, else the reason to show.
typedef SwapApi = ({
  Future<String?> Function(int id) confirm,
  Future<void> Function(int id) dismiss,
  Future<String?> Function(int id) confirmChange,
  Future<void> Function(int id) dismissChange,
  Future<void> Function(MealProposal meal) logMeal, // writes the person's own diary entries, after Log it
});

/// This phone's calendar day as YYYY-MM-DD, sent to coach-chat so its "today" is the person's (audit F7).
String localDayNow([DateTime? now]) => isoDay(now ?? DateTime.now());

/// Asks coach-chat to confirm a proposal ({'confirmSwap': id} or {'confirmChange': id}); null when done.
Future<String?> _confirmOnServer(Map<String, Object> body) async {
  try {
    await supabase.functions.invoke('coach-chat', body: {...body, 'localDay': localDayNow()});
    swapsChanged.value++;
    return null;
  } on FunctionException catch (e) {
    final d = e.details;
    return d is Map && d['error'] is String ? d['error'] as String : 'Could not make the change. Try again.';
  }
}

final SwapApi supabaseSwaps = (
  confirm: (id) => _confirmOnServer({'confirmSwap': id}),
  dismiss: (id) => supabase.from('exercise_swaps').delete().eq('id', id),
  confirmChange: (id) => _confirmOnServer({'confirmChange': id}),
  dismissChange: (id) => supabase.from('session_changes').delete().eq('id', id),
  // Today on this phone: the diary day the person sees.
  logMeal: (m) => supabase.from('food_log').insert([
        for (final i in m.items) {'day': isoDay(DateTime.now()), 'meal': m.meal, 'food_code': i.code, 'grams': i.grams},
      ]).then((_) => bumpGame()),
);

/// A meal the coach proposes from the person's own diary foods (batch 3d), checked by the server; nothing is
/// written until the person taps Log it.
typedef MealProposal = ({String meal, List<({String code, String name, double grams})> items});

MealProposal? mealFromJson(Object? j) {
  if (j is! Map || j['meal'] is! String || j['items'] is! List) return null;
  if (!const ['breakfast', 'lunch', 'dinner', 'snack'].contains(j['meal'])) return null;
  final items = <({String code, String name, double grams})>[];
  for (final i in j['items'] as List) {
    if (i is! Map || i['code'] is! String || i['name'] is! String || i['grams'] is! num) return null;
    final g = (i['grams'] as num).toDouble();
    if (g <= 0 || g > 2000) return null;
    items.add((code: i['code'] as String, name: i['name'] as String, grams: g));
  }
  return items.isEmpty || items.length > 6 ? null : (meal: j['meal'] as String, items: items);
}

String _grams(double g) => '${g % 1 == 0 ? g.toInt() : g} g';

/// The card for a proposed meal. Nothing is logged until the person taps Log it.
class MealCard extends StatelessWidget {
  const MealCard({super.key, required this.proposal, required this.api});
  final MealProposal proposal;
  final SwapApi api;

  @override
  Widget build(BuildContext context) {
    final meal = '${proposal.meal[0].toUpperCase()}${proposal.meal.substring(1)}';
    return _ActionCard(
      label: 'Log this meal?',
      line: '$meal: ${proposal.items.map((i) => '${i.name} ${_grams(i.grams)}').join(', ')}',
      note: 'Amounts are estimates: change them in your food diary any time.',
      confirmText: 'Log it',
      doneText: 'Logged to today\'s food diary.',
      onConfirm: () async {
        await api.logMeal(proposal);
        return null;
      },
      onDismiss: () async {}, // nothing was stored
    );
  }
}

/// Whether the person confirmed a lighter session for [day]. False when the read fails.
Future<bool> loadLighter(String day) async {
  try {
    final rows = await supabase.from('session_changes').select('id').eq('day', day).eq('kind', 'lighter').eq('status', 'confirmed').limit(1);
    return rows.isNotEmpty;
  } catch (_) {
    return false;
  }
}

/// Confirmed swaps for [day] (YYYY-MM-DD) as from -> to. Empty when the read fails: the session is then shown as planned.
Future<Map<String, String>> loadSwaps(String day) async {
  try {
    final rows = await supabase.from('exercise_swaps').select('from_exercise, to_exercise').eq('day', day).eq('status', 'confirmed');
    return {for (final r in rows) r['from_exercise'] as String: r['to_exercise'] as String};
  } catch (_) {
    return const {};
  }
}

/// The card under a coach reply that proposes a swap. Nothing changes until Swap is tapped.
class SwapCard extends StatelessWidget {
  const SwapCard({super.key, required this.proposal, required this.api});
  final SwapProposal proposal;
  final SwapApi api;

  @override
  Widget build(BuildContext context) => _ActionCard(
        key: ValueKey('swap-${proposal.id}'),
        label: "Swap today's move?",
        was: proposal.fromName,
        line: proposal.toName,
        note: 'Checked against your equipment and injury notes. Stop any move that hurts.',
        confirmText: 'Swap',
        doneText: "Swapped. Today's session now has ${proposal.toName}.",
        onConfirm: () => api.confirm(proposal.id),
        onDismiss: () => api.dismiss(proposal.id),
      );
}

/// A whole-session change the coach proposes (table session_changes): a lighter day, or a move to [toDay].
typedef ChangeProposal = ({int id, String kind, String day, String? toDay});

ChangeProposal? changeFromJson(Object? j) {
  if (j is! Map || j['id'] is! int || j['day'] is! String) return null;
  return switch (j['kind']) {
    'lighter' => (id: j['id'] as int, kind: 'lighter', day: j['day'] as String, toDay: null),
    'move' when j['toDay'] is String => (id: j['id'] as int, kind: 'move', day: j['day'] as String, toDay: j['toDay'] as String),
    _ => null,
  };
}

/// A plan change the coach proposes (table plan_changes, B5): body goal, diet pace or training days. [preview] holds
/// the plan engine's numbers for the changed plan, computed on the server; the model never sets them.
typedef PlanChangeProposal = ({int id, String field, String value, String? from, int? energyKcal, int? proteinG, int? trainingDays});

PlanChangeProposal? planChangeFromJson(Object? j) {
  if (j is! Map || j['id'] is! int || j['value'] is! String || !planFieldNames.containsKey(j['field'])) return null;
  final p = j['preview'] is Map ? j['preview'] as Map : const {};
  int? n(Object? v) => v is num ? v.round() : null;
  return (
    id: j['id'] as int, field: j['field'] as String, value: j['value'] as String, from: j['from'] as String?,
    energyKcal: n(p['energyKcal']), proteinG: n(p['proteinG']), trainingDays: n(p['trainingDaysPerWeek']),
  );
}

const planFieldNames = {
  'weight_goal': 'Body goal', 'diet_pace': 'Pace', 'days_per_week': 'Training days a week', 'session_minutes': 'Minutes a session',
  'equipment': 'Equipment', 'daily_activity': 'Daily activity', 'diet_type': 'Diet', 'training_time': 'When you train',
  'budget_tier': 'Food budget', 'cook_time': 'Cooking time', 'water_target_ml': 'Daily water target', 'protein_powder': 'Protein powder',
  'supplement_add': 'Add supplement', 'supplement_remove': 'Remove supplement',
};
const _planValueNames = {
  'cut': 'Cut (lose fat)', 'bulk': 'Bulk (gain muscle)', 'gain': 'Gain weight', 'recomp': 'Recomposition', 'maintain': 'Maintain', 'general': 'General fitness',
  'easy': 'Easy', 'balanced': 'Balanced', 'hard': 'Hard',
  'none': 'None', 'home': 'Home dumbbells', 'gym': 'Gym',
  'sedentary': 'Mostly sitting', 'light': 'Light', 'active': 'On my feet', 'very_active': 'Very active',
  'vegan': 'Vegan', 'vegetarian': 'Vegetarian', 'eggitarian': 'Eggitarian', 'non_vegetarian': 'Non-veg',
  'early_morning': 'Early morning', 'morning': 'Morning', 'midday': 'Midday', 'evening': 'Evening', 'night': 'Night', 'varies': 'It varies',
  'low': 'Under Rs 4,500 a month', 'medium': 'Rs 4,500 to 9,000 a month', 'high': 'Over Rs 9,000 a month',
  'plenty': 'I can plan ahead', 'short': 'About 30 minutes', 'minimal': 'Under 10 minutes', 'auto': 'Auto',
  'whey': 'Whey', 'plant': 'Plant', 'yeast': 'Yeast', 'soy': 'Soy', 'pea': 'Pea', 'egg': 'Egg white',
};
String planValueName(String field, String? v) => v == null
    ? (field == 'protein_powder' ? 'by your diet' : 'not set')
    : switch (field) {
        'days_per_week' => '$v ${v == '1' ? 'day' : 'days'}',
        'session_minutes' => '$v min',
        'water_target_ml' => v == 'auto' ? 'Auto' : '$v ml',
        'supplement_add' || 'supplement_remove' => suppGuide.items.where((s) => s.id == v).firstOrNull?.name ?? v.replaceAll('_', ' '),
        _ => _planValueNames[v] ?? v,
      };

/// Confirms on the server (which checks it again and writes the setting), then rebuilds the plan with generate-plan
/// and refreshes the app. Null when done, else the reason to show.
Future<String?> confirmPlanChangeOnServer(int id) async {
  try {
    await supabase.functions.invoke('coach-chat', body: {'confirmPlanChange': id});
  } on FunctionException catch (e) {
    final d = e.details;
    return d is Map && d['error'] is String ? d['error'] as String : 'Could not change your plan. Try again.';
  }
  try {
    await supabase.functions.invoke('generate-plan');
  } catch (_) {
    swapsChanged.value++;
    return 'Your setting is saved, but the plan could not be rebuilt. Open Your plan and save to rebuild it.';
  }
  swapsChanged.value++;
  return null;
}

/// The card for a plan change. Nothing changes until the person taps Change plan; Not now removes the proposal.
class PlanChangeCard extends StatelessWidget {
  const PlanChangeCard({super.key, required this.proposal, this.confirm, this.dismiss});
  final PlanChangeProposal proposal;
  final Future<String?> Function(int id)? confirm; // tests; the app confirms on the server
  final Future<void> Function(int id)? dismiss;

  @override
  Widget build(BuildContext context) {
    final p = proposal;
    final numbers = [
      if (p.energyKcal != null) '${p.energyKcal} kcal a day',
      if (p.proteinG != null) '${p.proteinG} g protein a day',
      if (p.trainingDays != null) '${p.trainingDays} training days a week',
    ].join(', ');
    return _ActionCard(
      key: ValueKey('plan-change-${p.id}'),
      label: 'Change your plan?',
      was: p.field.startsWith('supplement_') ? null : '${planFieldNames[p.field]}: ${planValueName(p.field, p.from)}',
      line: '${planFieldNames[p.field]}: ${planValueName(p.field, p.value)}',
      note: '${numbers.isEmpty ? '' : 'New plan: $numbers, worked out by the plan engine. '}Your plan is rebuilt only if you tap Change plan.',
      confirmText: 'Change plan',
      doneText: 'Done. Your plan is rebuilt.',
      onConfirm: () => (confirm ?? confirmPlanChangeOnServer)(p.id),
      onDismiss: () => (dismiss ?? (id) => supabase.from('plan_changes').delete().eq('id', id))(p.id),
    );
  }
}

const _weekdayNames = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

/// "Thursday" for a YYYY-MM-DD date.
String weekdayName(String day) => _weekdayNames[DateTime.parse(day).weekday - 1];

/// The card for a lighter day or a moved session. Nothing changes until the person confirms.
class LighterCard extends StatelessWidget {
  const LighterCard({super.key, required this.proposal, required this.api});
  final ChangeProposal proposal;
  final SwapApi api;

  @override
  Widget build(BuildContext context) => proposal.kind == 'move'
      ? _ActionCard(
          key: ValueKey('change-${proposal.id}'),
          label: "Move today's session?",
          line: 'Train on ${weekdayName(proposal.toDay!)} instead; today becomes a rest day.',
          note: 'Only this week changes. Your reminders keep the usual days.',
          confirmText: 'Move',
          doneText: "Moved to ${weekdayName(proposal.toDay!)}.",
          onConfirm: () => api.confirmChange(proposal.id),
          onDismiss: () => api.dismissChange(proposal.id),
        )
      : _ActionCard(
          key: ValueKey('change-${proposal.id}'),
          label: 'Make today lighter?',
          line: 'One set fewer on each move, 3 or more reps in reserve.',
          note: 'Pain, dizziness or feeling ill: rest instead and see a doctor.',
          confirmText: 'Make it lighter',
          doneText: "Done. Today's session is lighter.",
          onConfirm: () => api.confirmChange(proposal.id),
          onDismiss: () => api.dismissChange(proposal.id),
        );
}

/// Confirmed moves of this week's sessions as (from weekday, to weekday), 1 = Monday. Empty when the read fails.
Future<List<(int, int)>> loadSessionMoves(String monday, String sunday) async {
  try {
    final rows = await supabase.from('session_changes').select('day, to_day').eq('kind', 'move').eq('status', 'confirmed').gte('day', monday).lte('day', sunday);
    return [for (final r in rows) if (r['to_day'] is String) (DateTime.parse(r['day'] as String).weekday, DateTime.parse(r['to_day'] as String).weekday)];
  } catch (_) {
    return const [];
  }
}

/// The weekday whose planned session shows on [weekday] after this week's [moves]: the one moved here, none when
/// today's session moved away, else today's own (null on a rest day).
int? sessionDayFor(int weekday, Set<int> trainingDays, List<(int, int)> moves) {
  for (final (from, to) in moves) {
    if (to == weekday) return from;
  }
  if (moves.any((m) => m.$1 == weekday)) return null;
  return trainingDays.contains(weekday) ? weekday : null;
}

class _ActionCard extends StatefulWidget {
  const _ActionCard({
    super.key,
    required this.label,
    this.was,
    required this.line,
    required this.note,
    required this.confirmText,
    required this.doneText,
    required this.onConfirm,
    required this.onDismiss,
  });
  final String label, line, note, confirmText, doneText;
  final String? was; // what it replaces, where the change swaps one thing for another
  final Future<String?> Function() onConfirm; // null when done, else the reason to show
  final Future<void> Function() onDismiss;

  @override
  State<_ActionCard> createState() => _ActionCardState();
}

class _ActionCardState extends State<_ActionCard> {
  String? _outcome; // shown instead of the buttons once answered
  bool _busy = false;

  Future<void> _confirm() async {
    setState(() => _busy = true);
    String? error;
    try {
      error = await widget.onConfirm();
    } catch (_) {
      error = 'Could not make the change. Try again.';
    }
    if (!mounted) return;
    setState(() {
      _busy = false;
      if (error == null) _outcome = widget.doneText;
    });
    if (error != null) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(error)));
  }

  Future<void> _notNow() async {
    setState(() => _busy = true);
    try {
      await widget.onDismiss();
    } catch (_) {
      // An unanswered proposal changes nothing and is replaced by the next one.
    }
    if (mounted) setState(() => (_busy = false, _outcome = 'Kept as planned.'));
  }

  Widget _row(BuildContext context, String label, String text, {bool old = false}) {
    final muted = Theme.of(context).colorScheme.onSurfaceVariant;
    final body = Theme.of(context).textTheme.bodyLarge;
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 3),
      child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
        ConstrainedBox(constraints: const BoxConstraints(minWidth: 48), child: Padding(padding: const EdgeInsets.only(right: 10), child: Text(label, style: body?.copyWith(color: muted)))),
        Expanded(child: Text(text, style: old ? body?.copyWith(color: muted, decoration: TextDecoration.lineThrough) : body?.copyWith(fontWeight: FontWeight.w700))),
      ]),
    );
  }

  @override
  Widget build(BuildContext context) {
    final t = Theme.of(context).textTheme;
    final scheme = Theme.of(context).colorScheme;
    return Container(
      width: double.infinity,
      margin: const EdgeInsets.only(top: 8, bottom: 8),
      padding: const EdgeInsets.fromLTRB(16, 14, 16, 10),
      decoration: BoxDecoration(color: scheme.surface, borderRadius: BorderRadius.circular(16)),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Text(widget.label, style: t.titleMedium),
        const SizedBox(height: 8),
        if (widget.was case final was?) ...[
          _row(context, 'Was', was, old: true),
          _row(context, 'Now', widget.line),
        ] else
          Text(widget.line, style: t.bodyLarge),
        Padding(padding: const EdgeInsets.only(top: 4), child: Text(widget.note, style: t.bodySmall?.copyWith(color: scheme.onSurfaceVariant))),
        if (_outcome case final done?)
          Padding(padding: const EdgeInsets.symmetric(vertical: 8), child: Text(done, style: t.bodySmall?.copyWith(color: scheme.onSurfaceVariant)))
        else
          Padding(
            padding: const EdgeInsets.only(top: 12),
            child: Wrap(spacing: 8, crossAxisAlignment: WrapCrossAlignment.center, children: [
              FilledButton(onPressed: _busy ? null : _confirm, child: Text(widget.confirmText)),
              TextButton(onPressed: _busy ? null : _notNow, child: const Text('Not now')),
            ]),
          ),
      ]),
    );
  }
}
