// Daily check-in (roadmap Stage 3, brief 5.2): how today went, every answer optional and editable. One row per day in
// daily_checkins (migration 20261103300000), own-row only. The day after a bad day it changes the advice: dayAfterAdvice
// here, and dayAdvice in supabase/functions/_shared/checkins.ts for the chat (change them together). Never sent to the
// AI provider.
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import 'game.dart' show bumpGame;
import 'icons.dart';
import 'kept_logs.dart';
import 'main.dart';
import 'theme.dart';

typedef CheckIn = Map<String, dynamic>; // keys: workout, food, energy, sleep, soreness, note (any may be missing)
typedef CheckInStore = ({Future<CheckIn?> Function(String day) load, Future<void> Function(String day, CheckIn answers) save});

String _isoDay(DateTime d) => '${d.year}-${d.month.toString().padLeft(2, '0')}-${d.day.toString().padLeft(2, '0')}';

final CheckInStore supabaseCheckIns = (
  load: (day) async => await keptCheckIn(supabase.auth.currentUser!.id, day) ?? await supabase.from('daily_checkins').select('workout, food, energy, sleep, soreness, note').eq('day', day).maybeSingle(),
  // One row a day: a second save the same day edits it.
  save: (day, answers) async {
    if (!await saveLog(supabase.auth.currentUser!.id, {'kind': 'checkin', 'day': day, 'answers': answers})) throw StateError('check-in refused');
  },
);

const workoutAnswers = [('done', 'Trained'), ('partly', 'Partly'), ('skipped', 'Skipped'), ('rest', 'Rest day')];
const foodAnswers = [('followed', 'Followed it'), ('partly', 'Partly'), ('not', 'Not today')];
const sorenessAnswers = [(0, 'None'), (1, 'A little'), (2, 'Sore'), (3, 'Very sore')];

/// One line for the card, from whatever was answered. Neutral wording: a skipped day is a fact, not a failure.
String checkInSummary(CheckIn? c) {
  if (c == null) return '';
  String? label<T>(List<(T, String)> options, Object? v) => options.where((o) => o.$1 == v).firstOrNull?.$2;
  return [
    if (label(workoutAnswers, c['workout']) case final w?) 'Training: ${w.toLowerCase()}',
    if (label(foodAnswers, c['food']) case final f?) 'Food plan: ${f.toLowerCase()}',
    if (c['energy'] != null) 'Energy ${c['energy']}/5',
    if (c['sleep'] != null) 'Sleep ${c['sleep']}/5',
    if (label(sorenessAnswers, c['soreness']) case final s?) 'Soreness: ${s.toLowerCase()}',
  ].join(', ');
}

/// Why the session after [y] is a lighter one, or null for a normal day.
String? roughDay(CheckIn? y) {
  if (y == null) return null;
  final sleep = y['sleep'] as num? ?? 5, energy = y['energy'] as num? ?? 5;
  return y['soreness'] == 3
      ? 'you were very sore'
      : sleep <= 2 && energy <= 2
          ? 'sleep and energy were low'
          : sleep == 1
              ? 'you slept very badly'
              : energy == 1
                  ? 'you had very little energy'
                  : null;
}

/// [roughDay] for a check-in made today before training: it is about the session still to come (new-user walk 2026-12-30:
/// the coach said "stop with 3 or more left" and the session still said 2 to 3).
String? roughToday(CheckIn? t) => t?['workout'] == null ? roughDay(t) : null;

/// What to do today after yesterday's check-in, or null. The rules of dayAdvice in _shared/checkins.ts (which also counts
/// three low days in a row): an easier session
/// after a very sore or run-down day, no doubling up after a missed one, no eating less after a food day that slipped.
/// [training]: a session still to do today, and no medical hold, pregnancy or recent pain.
String? dayAfterAdvice(CheckIn? y, {required bool training, CheckIn? today}) {
  if (training) {
    if (roughToday(today) case final why?) return 'You said $why. Go lighter today: one set fewer on each move, and stop with 3 or more reps left. Your session is set that way.';
  }
  if (y == null) return null;
  if (training) {
    if (roughDay(y) case final why?) return 'Yesterday $why. Go lighter today: one set fewer on each move, and stop with 3 or more reps left. Your session is set that way.';
    if (y['workout'] == 'skipped') return 'Do today\'s session as planned. Nothing from yesterday is added on top.';
  }
  if (y['food'] == 'not' || y['food'] == 'partly') return 'Back to your planned meals today. Do not eat less to make up for yesterday.';
  return null;
}

/// The coach's answer to a check-in, the moment it is saved: a question without a reply is a form. By the rules of
/// [dayAfterAdvice], so tonight and tomorrow never disagree. The note is not read: only the person sees it. [light]: a doctor's hold, pain in a
/// session or a pregnancy, where nothing may push. [ownMeals]: kidney disease, where the app plans no meals.
/// [next]: their next planned session and in how many days; [week]: sessions done and planned this week. With these the
/// answer is about their own week: the same words every evening are what made people stop reading coaching apps.
/// [open]: a session is planned today and not done yet, so the answer is about that one and not about the next.
String? checkInReply(CheckIn? c, {bool light = false, bool nap = true, bool open = false, bool ownMeals = false, ({String name, String when, int days})? next, ({int done, int of})? week}) {
  if (c == null || c.entries.every((e) => e.key == 'note' || e.value == null)) return null;
  final sleep = c['sleep'] as num? ?? 5, energy = c['energy'] as num? ?? 5;
  if (light) return 'Thanks for telling me. We keep it light, and rest is always fine.';
  final up = next == null ? null : 'Next is ${next.name} ${next.when}';
  if (c['soreness'] == 3 || sleep == 1 || energy == 1 || sleep <= 2 && energy <= 2) {
    final early = sleep <= 2 ? ' Make tonight an early one.' : '';
    if (open && c['workout'] == null) return 'Thanks for telling me. Today\'s session is lighter now: one set fewer on each move, and stop with 3 or more reps left. Resting is fine too.$early';
    return next == null
        ? 'Thanks for telling me.$early If you train tomorrow, go lighter.'
        : next.days == 1
            ? 'Thanks for telling me.$early Go lighter tomorrow: one set fewer on each move.'
            : 'Thanks for telling me.$early No session tomorrow, so you have time to recover. $up, and lighter if you still feel it.';
  }
  if (c['workout'] == 'skipped') return 'Thanks for telling me. ${up == null ? 'Tomorrow goes on as planned' : '$up, as planned'}; nothing is added on top.';
  if (!ownMeals && (c['food'] == 'not' || c['food'] == 'partly')) {
    return '${c['workout'] == 'done' ? 'You trained today, and that counts.' : 'Thanks for telling me.'} Tomorrow, back to your planned meals, and no eating less to make up for today.';
  }
  // One of them poor on its own is no reason for a lighter session, but it is one for advice.
  final tip = sleep == 2
      ? 'Sleep was poor. ${nap ? 'A nap early in the afternoon helps, or go' : 'Go'} to bed 30 minutes earlier tonight. No tea or coffee late.'
      : energy == 2
          ? 'Energy was low, so eat your next meal on time and make it an early night.'
          : c['soreness'] == 2
              ? 'You are sore, so walk a little and keep those muscles easy. It should ease in a few days.'
              : null;
  if (c['workout'] == 'done') {
    final count = week == null || week.done < 1 ? ', and that is what moves you on' : week.done >= week.of ? '. That is your week done, ${week.done} of ${week.of}' : '. That is ${week.done} of ${week.of} this week';
    return 'You trained today$count. ${tip ?? (up == null ? 'Rest well.' : '$up, so rest well.')}';
  }
  if (open && c['workout'] == null) return '${tip ?? 'Thanks, I have that.'} Your session is still there today, and a short one counts.';
  if (tip != null) return '$tip${up == null ? '' : ' $up.'}';
  return 'Thanks, I have that. ${up == null ? 'See you tomorrow.' : '$up.'}';
}

/// True when nothing in the check-in is answered (an empty save is not worth a row).
bool checkInEmpty(CheckIn c) => c.values.every((v) => v == null || (v is String && v.trim().isEmpty));

class CheckInCard extends StatefulWidget {
  const CheckInCard({super.key, this.store, this.now});
  final CheckInStore? store; // tests only
  final DateTime Function()? now; // tests only

  @override
  State<CheckInCard> createState() => _CheckInCardState();
}

class _CheckInCardState extends State<CheckInCard> {
  late final CheckInStore _store = widget.store ?? supabaseCheckIns;
  // Today is read again on every load and tap: the dashboard can stay open past midnight, and a check-in made at
  // 00:10 belongs to the new day.
  String get _today => _isoDay((widget.now ?? DateTime.now)());
  late String _day = _today;
  CheckIn? _answers;
  bool _loading = true;
  bool _failed = false;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    _day = _today;
    setState(() {
      _loading = true;
      _failed = false;
    });
    try {
      final a = await _store.load(_day);
      if (mounted) setState(() => _answers = a);
    } catch (_) {
      if (mounted) setState(() => _failed = true);
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _open() async {
    if (_today != _day) await _load(); // a new day: start from that day's answers (usually none)
    if (!mounted || _failed) return;
    final day = _day;
    final saved = await showModalBottomSheet<CheckIn>(
      context: context,
      isScrollControlled: true,
      builder: (_) => CheckInSheet(initial: _answers, onSave: (a) => _store.save(day, a)),
    );
    if (saved != null && mounted) setState(() => _answers = saved);
  }

  @override
  Widget build(BuildContext context) {
    final c = Theme.of(context).colorScheme;
    final t = Theme.of(context).textTheme;
    final summary = checkInSummary(_answers);
    final body = Padding(
      padding: const EdgeInsets.symmetric(vertical: 14),
      child: Row(children: [
        Expanded(
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text('Daily check-in', style: t.titleMedium),
            const SizedBox(height: 2),
            if (_loading)
              Text('Loading…', style: t.bodySmall?.copyWith(color: c.onSurfaceVariant))
            else if (_failed)
              Text('Could not load. Tap to try again.', style: t.bodySmall?.copyWith(color: c.error))
            else if (summary.isEmpty)
              Text('How did today go? Optional, takes 20 seconds.', style: t.bodyMedium)
            else
              Text(summary, style: t.bodySmall?.copyWith(color: c.onSurfaceVariant)),
          ]),
        ),
        Icon(summary.isEmpty ? LvIcons.caretRight : LvIcons.pencilSimple, size: 16, color: c.onSurfaceVariant),
      ]),
    );
    return InkWell(
      onTap: _loading ? null : (_failed ? _load : _open),
      child: Semantics(button: true, label: 'Daily check-in', child: Container(decoration: BoxDecoration(border: Border(bottom: BorderSide(color: c.outline))), child: body)),
    );
  }
}

class CheckInSheet extends StatefulWidget {
  const CheckInSheet({super.key, this.initial, this.trained = false, required this.onSave});
  final CheckIn? initial;
  final bool trained; // a session is logged today: the coach saw it, so that answer is already filled in
  final Future<void> Function(CheckIn answers) onSave;

  @override
  State<CheckInSheet> createState() => _CheckInSheetState();
}

class _CheckInSheetState extends State<CheckInSheet> {
  late final CheckIn _a = {
    for (final k in const ['workout', 'food', 'energy', 'sleep', 'soreness']) k: widget.initial?[k],
    if (widget.trained && widget.initial?['workout'] == null) 'workout': 'done',
  };
  late final _note = TextEditingController(text: widget.initial?['note'] as String? ?? '');
  bool _saving = false;
  String? _error;

  @override
  void dispose() {
    _note.dispose();
    super.dispose();
  }

  Future<void> _save() async {
    final note = _note.text.trim();
    final answers = {..._a, 'note': note.isEmpty ? null : note};
    // Only what the coach filled in itself is no answer from the person.
    final told = widget.trained && answers['workout'] == 'done' ? ({...answers}..remove('workout')) : answers;
    if (checkInEmpty(told) && widget.initial == null) return Navigator.pop(context);
    setState(() {
      _saving = true;
      _error = null;
    });
    try {
      // An empty answer clears one only if it was shown here: without a signal the sheet opens blank, whatever was said earlier.
      await widget.onSave({for (final e in answers.entries) if (e.value != null || widget.initial?[e.key] != null) e.key: e.value});
      bumpGame();
      HapticFeedback.selectionClick();
      if (mounted) Navigator.pop(context, answers);
    } catch (_) {
      if (mounted) setState(() => _error = 'Could not save. Check your connection and try again.');
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  Widget _chips<T>(String key, List<(T, String)> options) => Wrap(spacing: 6, runSpacing: 6, children: [
        for (final (v, label) in options)
          ChoiceChip(label: Text(label), selected: _a[key] == v, onSelected: (on) => setState(() => _a[key] = on ? v : null)),
      ]);

  /// 1 to 5 in one row, with the ends named in the question above it.
  Widget _scale(String key, String what) => Row(children: [
        for (var i = 1; i <= 5; i++) ...[
          if (i > 1) const SizedBox(width: 6),
          Expanded(
            child: Semantics(
              label: '$what $i of 5',
              excludeSemantics: true,
              button: true,
              selected: _a[key] == i,
              onTap: () => setState(() => _a[key] = _a[key] == i ? null : i),
              child: ChoiceChip(
                label: SizedBox(width: double.infinity, child: Text('$i', textAlign: TextAlign.center)),
                showCheckmark: false,
                selected: _a[key] == i,
                onSelected: (on) => setState(() => _a[key] = on ? i : null),
              ),
            ),
          ),
        ],
      ]);

  @override
  Widget build(BuildContext context) {
    final t = Theme.of(context).textTheme;
    final c = Theme.of(context).colorScheme;
    Widget q(String text) => Padding(padding: const EdgeInsets.only(top: 16, bottom: 8), child: Text(text, style: t.bodyMedium));
    return SafeArea(
      child: SingleChildScrollView(
        padding: EdgeInsets.fromLTRB(20, 8, 20, 16 + MediaQuery.viewInsetsOf(context).bottom),
        child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.start, children: [
          Text('How did today go?', style: t.titleLarge),
          const SizedBox(height: 4),
          Text('Answer any, skip any. You can change it later today.', style: t.bodySmall),
          q('Training'),
          _chips('workout', workoutAnswers),
          q('Food plan'),
          _chips('food', foodAnswers),
          q('Energy, from 1 low to 5 high'),
          _scale('energy', 'Energy'),
          q('Sleep last night, from 1 poor to 5 great'),
          _scale('sleep', 'Sleep'),
          q('Muscle soreness'),
          _chips('soreness', sorenessAnswers),
          if (_a['soreness'] == 3)
            Padding(
              padding: const EdgeInsets.only(top: 8),
              child: Text('Go easier today. Sharp pain, swelling, or pain that lasts more than a few days is worth showing a physiotherapist or doctor.',
                  style: t.bodySmall?.copyWith(color: c.onSurfaceVariant)),
            ),
          q('Note (only you see it)'),
          TextField(controller: _note, maxLength: 500, maxLines: 2, minLines: 1, decoration: const InputDecoration(hintText: 'Optional')),
          if (_error != null) ErrorLine(_error!),
          const SizedBox(height: 8),
          Row(children: [
            TextButton(onPressed: _saving ? null : () => Navigator.pop(context), child: const Text('Cancel')),
            const Spacer(),
            FilledButton(onPressed: _saving ? null : _save, child: Text(_saving ? 'Saving…' : 'Save')),
          ]),
        ]),
      ),
    );
  }
}
