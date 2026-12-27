// Coach check-ins on Today (owner decision 2026-12-22). The server (coach-chat, _shared/checkins.ts) decides from the
// person's own logs whether the coach has a question today and sends the card: title, why now, and the questions.
// The app only draws them, so a new kind of check-in needs no app release. At most one a day; "Not now" waits.
// Drawn as a talk (owner request 2026-12-26): one question at a time, their answers kept beside it, the reply in the same
// place. Only the quick test stays a list: it is done in the middle of a session, with a timer.
// Answers are checked again on the server; a change that affects the plan rebuilds it with generate-plan.
import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

import 'coach_chat.dart' show FitBot, coachFoodNote;
import 'icons.dart';
import 'main.dart';
import 'swaps.dart' show localDayNow;
import 'tab_names.dart';
import 'theme.dart';

typedef CoachCheckin = Map<String, dynamic>; // { id, kind, title, intro, reason, questions: [{ id, text, type, options, unit, min, max, help, optional }] }
typedef CheckinResult = ({String note, bool rebuild, String? next});

/// What the card needs from the server; tests pass a fake.
typedef CoachCheckinApi = ({
  Future<CoachCheckin?> Function() due,
  Future<CheckinResult> Function(int id, Map<String, Object?> answers) answer,
  Future<void> Function(int id) dismiss,
  Future<void> Function() rebuild,
});

Map<String, dynamic> _data(FunctionResponse r) => (r.data as Map).cast<String, dynamic>();

final CoachCheckinApi supabaseCoachCheckins = (
  due: () async {
    final r = _data(await supabase.functions.invoke('coach-chat', body: {'checkin': 'due', 'localDay': localDayNow()}));
    final c = r['checkin'];
    return c is Map ? c.cast<String, dynamic>() : null;
  },
  answer: (id, answers) async {
    final r = _data(await supabase.functions.invoke('coach-chat', body: {'answerCheckin': {'id': id, 'answers': answers}, 'localDay': localDayNow()}));
    return (note: newTabNames((r['note'] as String?) ?? 'Saved.'), rebuild: r['rebuild'] == true, next: r['next'] as String?);
  },
  dismiss: (id) async {
    await supabase.functions.invoke('coach-chat', body: {'dismissCheckin': id});
  },
  rebuild: () async {
    await supabase.functions.invoke('generate-plan');
  },
);

/// The Today card: nothing at all when the coach has no question today (or the check could not run).
class CoachCheckinCard extends StatefulWidget {
  const CoachCheckinCard({super.key, required this.api, required this.onPlanChanged, this.onEditGoals, this.onLogWorkout, this.onPhotos});
  final CoachCheckinApi api;
  final VoidCallback onPlanChanged;
  final VoidCallback? onEditGoals;
  final VoidCallback? onPhotos; // Progress, where the start photos go
  final VoidCallback? onLogWorkout;

  @override
  State<CoachCheckinCard> createState() => _CoachCheckinCardState();
}

class _CoachCheckinCardState extends State<CoachCheckinCard> {
  CoachCheckin? _checkin;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    try {
      final c = await widget.api.due();
      if (mounted) setState(() => _checkin = c);
    } catch (_) {
      // Optional: a failed check shows no card rather than an error on Today.
    }
  }

  Future<void> _answer() async {
    final c = _checkin;
    if (c == null) return;
    CheckinResult? result; // kept here: the reply is read inside the sheet, which can also be swiped away
    final api = widget.api, onPlanChanged = widget.onPlanChanged;
    final next = {'edit_goals': widget.onEditGoals, 'start_photos': widget.onPhotos, 'log_workout': widget.onLogWorkout};
    final go = await showModalBottomSheet<String>(
      context: context,
      isScrollControlled: true,
      builder: (_) => CoachCheckinSheet(
        checkin: c,
        can: {for (final e in next.entries) if (e.value != null) e.key},
        onSave: (answers) async => result = await api.answer(c['id'] as int, answers),
      ),
    );
    final done = result;
    if (done == null) return;
    if (mounted) setState(() => _checkin = null);
    next[go]?.call();
    if (done.rebuild) {
      try {
        await api.rebuild();
      } catch (_) {
        // The answers are saved; the plan is rebuilt the next time anything changes it.
      }
    }
    // A review can make the week lighter or save a weight without a new plan, and Today uses what the first talk agreed.
    if (done.rebuild || '${c['kind']}'.endsWith('_review') || c['kind'] == 'about_you') onPlanChanged();
  }

  Future<void> _notNow() async {
    final c = _checkin;
    if (c == null) return;
    setState(() => _checkin = null);
    try {
      await widget.api.dismiss(c['id'] as int);
    } catch (_) {
      // Hidden either way; the server asks again tomorrow if the dismissal did not reach it.
    }
  }

  @override
  Widget build(BuildContext context) {
    final c = Theme.of(context).colorScheme;
    final t = Theme.of(context).textTheme;
    final checkin = _checkin;
    if (checkin == null) return const SizedBox.shrink();
    final body = Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
              const FitBot(size: 40),
              const SizedBox(width: 12),
              Expanded(
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Text('From your coach', style: t.bodySmall?.copyWith(fontSize: 14, color: c.onSurfaceVariant)),
                  const SizedBox(height: 2),
                  Text(checkin['title'] as String? ?? 'A quick question', style: t.titleMedium),
                  if (checkin['reason'] case final String why when why.isNotEmpty) ...[
                    const SizedBox(height: 4),
                    Text(why, style: t.bodyMedium?.copyWith(color: c.onSurfaceVariant)),
                  ],
                ]),
              ),
            ]),
            const SizedBox(height: 8),
            // Side by side, or one under the other when large text leaves no room. From the left: the coach button floats on the right.
            OverflowBar(spacing: 8, children: [
              FilledButton(onPressed: _answer, child: Text(checkin['kind'] == 'level_test' || checkin['kind'] == 'retest' ? 'Start the test' : 'Answer')),
              if (checkin['kind'] != 'health_refresh') TextButton(onPressed: _notNow, child: const Text('Not now')),
            ]),
          ]);
    // The gap above is part of the card, so Today has no empty space on the days the coach has nothing to ask.
    return Padding(
      padding: const EdgeInsets.only(top: 12),
      child: Material(
        color: c.surfaceContainerHighest,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
        clipBehavior: Clip.antiAlias,
        child: Padding(padding: const EdgeInsets.fromLTRB(16, 14, 16, 8), child: body),
      ),
    );
  }
}

/// The questions of one check-in, drawn from the server's card, then the coach's reply in the same place. Only the
/// health screen must be answered. Closes with the next step the person chose, if any.
class CoachCheckinSheet extends StatefulWidget {
  const CoachCheckinSheet({super.key, required this.checkin, required this.onSave, this.can = const {}});
  final CoachCheckin checkin;
  final Set<String> can; // the next steps this screen can open
  final Future<CheckinResult> Function(Map<String, Object?> answers) onSave;

  @override
  State<CoachCheckinSheet> createState() => _CoachCheckinSheetState();
}

class _CoachCheckinSheetState extends State<CoachCheckinSheet> {
  // What was answered stays until it is sent: in a talk an answer looks given, so closing the sheet must not lose it.
  static final _drafts = <Object, ({Map<String, Object?> answers, Set<int> done})>{};
  late final _draft = _drafts.putIfAbsent(widget.checkin['id'] as Object? ?? widget.checkin, () => (answers: {}, done: {}));
  late final _answers = _draft.answers;
  late final _done = _draft.done; // questions answered or skipped, by place
  final _fields = <String, TextEditingController>{};
  final _scroll = ScrollController();
  bool _saving = false;
  String? _error;
  CheckinResult? _reply;

  /// The quick test is done during a session, in any order and with a timer: it stays a list.
  bool get _list => widget.checkin['kind'] == 'level_test' || widget.checkin['kind'] == 'retest';

  List<Map<String, dynamic>> get _questions => [for (final q in (widget.checkin['questions'] as List? ?? const [])) (q as Map).cast<String, dynamic>()];

  @override
  void dispose() {
    _scroll.dispose();
    for (final f in _fields.values) {
      f.dispose();
    }
    super.dispose();
  }

  bool get _complete => _questions.every((q) => q['optional'] != false || _answers[q['id']] != null);

  Future<void> _save() async {
    final outOfRange = checkinRangeProblem(_questions, _answers);
    if (outOfRange != null) {
      setState(() => _error = outOfRange);
      return;
    }
    setState(() {
      _saving = true;
      _error = null;
    });
    try {
      final result = await widget.onSave({for (final e in _answers.entries) if (e.value != null) e.key: e.value});
      HapticFeedback.selectionClick();
      _drafts.removeWhere((_, d) => identical(d.answers, _answers));
      if (mounted) setState(() => _reply = result);
      _toEnd();
    } catch (_) {
      if (mounted) setState(() => _error = 'Could not save. Check your connection and try again.');
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  List<(String, String)> _options(Map<String, dynamic> q) => [
        for (final o in (q['options'] as List? ?? const [])) ((o as Map)['value'] as String, o['label'] as String),
      ];

  /// The newest line stays in view, as in any chat.
  void _toEnd() => WidgetsBinding.instance.addPostFrameCallback((_) {
        if (!mounted || !_scroll.hasClients) return;
        final to = _scroll.position.maxScrollExtent, slow = motion(context);
        slow == Duration.zero ? _scroll.jumpTo(to) : _scroll.animateTo(to, duration: slow, curve: spring);
      });

  /// On to the next question; a number outside its range is said right here, not at the end.
  void _next(int i) {
    final wrong = checkinRangeProblem([_questions[i]], _answers);
    setState(() {
      _error = wrong;
      if (wrong == null) _done.add(i);
    });
    if (wrong != null) return;
    FocusScope.of(context).unfocus();
    HapticFeedback.selectionClick();
    _toEnd();
  }

  void _skip(int i) {
    _answers.remove(_questions[i]['id']);
    _fields[_questions[i]['id']]?.clear();
    _next(i);
  }

  /// Their answer in words, as it stands in the thread.
  String _said(Map<String, dynamic> q) {
    final v = _answers[q['id']];
    if (v == null) return 'Skipped';
    if (v is num) return '$v${q['unit'] is String ? ' ${q['unit']}' : ''}';
    final picked = v is List ? v : [v], names = [for (final (o, label) in _options(q)) if (picked.contains(o)) label];
    return names.isEmpty ? '$v' : names.join(', ');
  }

  /// One line of the coach.
  Widget _coach(String text, {String? help, bool live = false}) {
    final t = Theme.of(context).textTheme, c = Theme.of(context).colorScheme;
    return Reveal(
      child: Padding(
        padding: const EdgeInsets.only(top: 10, right: 32),
        child: Semantics(
          liveRegion: live,
          child: DecoratedBox(
            decoration: BoxDecoration(color: c.surfaceContainerHighest, borderRadius: const BorderRadius.only(topLeft: Radius.circular(4), topRight: Radius.circular(16), bottomLeft: Radius.circular(16), bottomRight: Radius.circular(16))),
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, mainAxisSize: MainAxisSize.min, children: [
                Text(text, style: t.bodyLarge),
                if (help != null) ...[const SizedBox(height: 4), Text(help, style: t.bodyMedium?.copyWith(color: c.onSurfaceVariant))],
              ]),
            ),
          ),
        ),
      ),
    );
  }

  /// What they answered; tapping it asks again, until it is sent.
  Widget _mine(int i) {
    final t = Theme.of(context).textTheme, c = Theme.of(context).colorScheme, text = _said(_questions[i]);
    final change = _saving || _reply != null ? null : () => setState(() { _done.remove(i); _error = null; });
    return Align(
      alignment: Alignment.centerRight,
      child: Padding(
        padding: const EdgeInsets.only(top: 8, left: 48),
        child: Semantics(
          button: change != null,
          label: 'Your answer: $text',
          hint: change == null ? null : 'Tap to change',
          excludeSemantics: true,
          onTap: change,
          child: Material(
            color: _answers[_questions[i]['id']] == null ? Colors.transparent : c.secondary,
            shape: RoundedRectangleBorder(
              side: BorderSide(color: _answers[_questions[i]['id']] == null ? c.outline : c.secondary),
              borderRadius: const BorderRadius.only(topLeft: Radius.circular(16), topRight: Radius.circular(4), bottomLeft: Radius.circular(16), bottomRight: Radius.circular(16)),
            ),
            clipBehavior: Clip.antiAlias,
            child: InkWell(
              onTap: change,
              child: ConstrainedBox(
                constraints: const BoxConstraints(minHeight: 48),
                child: Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
                  child: Text(text, style: t.bodyLarge?.copyWith(color: _answers[_questions[i]['id']] == null ? c.onSurfaceVariant : c.onSecondary)),
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }

  /// The question that is open now: tap to answer and go on; several answers or a number need a "Next".
  Widget _open(int i) {
    final q = _questions[i], id = q['id'] as String, type = q['type'] as String? ?? 'choice', has = _answers[id] != null, skip = q['optional'] != false;
    return Padding(
      padding: const EdgeInsets.only(top: 12),
      child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        if (type == 'choice')
          for (final (v, label) in _options(q))
            Padding(
              padding: const EdgeInsets.only(bottom: 8),
              child: _Reply(label, selected: _answers[id] == v, onTap: () {
                _answers[id] = v;
                _next(i);
              }),
            )
        else
          _input(q, onDone: () => _next(i)),
        if (_error != null) ErrorLine(_error!),
        if (type != 'choice') const SizedBox(height: 8),
        // One under the other when large text leaves no room.
        OverflowBar(alignment: MainAxisAlignment.end, overflowAlignment: OverflowBarAlignment.end, spacing: 8, children: [
          if (skip) TextButton(onPressed: () => _skip(i), child: const Text('Skip')),
          if (type != 'choice') FilledButton(onPressed: has ? () => _next(i) : null, child: const Text('Next')),
        ]),
      ]),
    );
  }

  Widget _talk() {
    final t = Theme.of(context).textTheme, qs = _questions, reply = _reply;
    final open = [for (var i = 0; i < qs.length; i++) if (!_done.contains(i)) i].firstOrNull;
    final intro = widget.checkin['intro'] as String? ?? '';
    final step = reply == null || !widget.can.contains(reply.next) ? null : _nextSteps[reply.next];
    return SafeArea(
      child: Padding(
        padding: EdgeInsets.fromLTRB(20, 0, 8, MediaQuery.viewInsetsOf(context).bottom),
        child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.start, children: [
          Row(children: [
            const FitBot(size: 40),
            const SizedBox(width: 12),
            Expanded(
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Semantics(header: true, child: Text(widget.checkin['title'] as String? ?? 'A quick question', style: t.titleLarge)),
                if (open != null && reply == null && qs.length > 1) Text('${open + 1} of ${qs.length}', style: t.bodySmall),
              ]),
            ),
            IconButton(tooltip: 'Close', onPressed: () => Navigator.pop(context), icon: const Icon(LvIcons.x, size: 20)),
          ]),
          Flexible(
            child: SingleChildScrollView(
              controller: _scroll,
              padding: const EdgeInsets.fromLTRB(0, 4, 12, 16),
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                if (intro.isNotEmpty) _coach(intro),
                // The monthly look back at the food (checkins.ts foodReview), not the first food talk.
                if (widget.checkin['kind'] == 'food_setup' && widget.checkin['title'] == 'How is the food going?')
                  if (coachFoodNote case final note?) _coach(note),
                for (var i = 0; i < qs.length; i++)
                  if (i == open || _done.contains(i)) ...[
                    _coach(qs[i]['text'] as String? ?? '', help: qs[i]['help'] as String?, live: i == open),
                    if (i == open) _open(i) else _mine(i),
                  ],
                if (reply != null) ...[
                  // Each line of the reply is one thing the coach says.
                  for (final line in reply.note.split('\n')) if (line.trim().isNotEmpty) _coach(line.trim(), live: true),
                  const SizedBox(height: 16),
                  SizedBox(width: double.infinity, child: FilledButton(onPressed: () => Navigator.pop(context), child: const Text('Got it'))),
                  if (step != null) SizedBox(width: double.infinity, child: TextButton(onPressed: () => Navigator.pop(context, reply.next), child: Text(step))),
                ] else if (open == null) ...[
                  const SizedBox(height: 12),
                  Text('Tap an answer to change it.', style: t.bodySmall),
                  if (_error != null) ErrorLine(_error!),
                  const SizedBox(height: 8),
                  SizedBox(width: double.infinity, child: FilledButton(onPressed: _saving || !_complete ? null : _save, child: Text(_saving ? 'Sending…' : 'Send'))),
                ],
              ]),
            ),
          ),
        ]),
      ),
    );
  }

  static const _nextSteps = {'edit_goals': 'Edit your goals', 'start_photos': 'Add photos', 'log_workout': 'Log a session'};

  Widget _question(Map<String, dynamic> q) {
    final t = Theme.of(context).textTheme;
    final c = Theme.of(context).colorScheme;
    final id = q['id'] as String;
    return Padding(
      padding: const EdgeInsets.only(top: 16),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Text(q['text'] as String? ?? '', style: t.bodyMedium?.copyWith(fontWeight: FontWeight.w600)),
        if (q['help'] is String) ...[
          const SizedBox(height: 2),
          Text(q['help'] as String, style: t.bodySmall?.copyWith(color: c.onSurfaceVariant)),
        ],
        const SizedBox(height: 8),
        _input(q),
        // A timed test gets its own timer, so the person can do it on this screen (on-screen test 2026-12-22).
        if (q['type'] == 'number' && (q['unit'] == 'seconds' || q['id'] == 'sit_to_stand_30s'))
          TestTimer(
            countdown: q['id'] == 'sit_to_stand_30s' ? 30 : null,
            onStop: (seconds) {
              if (q['unit'] != 'seconds') return;
              final f = _fields.putIfAbsent(id, TextEditingController.new)..text = '$seconds';
              setState(() => _answers[id] = num.tryParse(f.text));
            },
          ),
      ]),
    );
  }

  Set<String> _picked(String id) => {...((_answers[id] as List?) ?? const []).cast<String>()};

  /// "None of these" and the others rule each other out.
  void _toggle(String id, String v) => setState(() {
        final picked = _picked(id);
        if (!picked.remove(v)) {
          if (v == 'none') picked.clear();
          picked
            ..remove('none')
            ..add(v);
        }
        _answers[id] = picked.isEmpty ? null : picked.toList();
      });

  /// [onDone]: the keyboard's own tick, the same as "Next".
  Widget _input(Map<String, dynamic> q, {VoidCallback? onDone}) {
    final id = q['id'] as String;
    final type = q['type'] as String? ?? 'choice';
    return switch (type) {
      'choice' => Wrap(spacing: 6, runSpacing: 6, children: [
          for (final (v, label) in _options(q))
            ChoiceChip(label: Text(label), selected: _answers[id] == v, onSelected: (on) => setState(() => _answers[id] = on ? v : null)),
        ]),
      // A chip cuts a long text off, and a health answer has to be read whole: those are rows that wrap.
      'multi' when _options(q).any((o) => o.$2.length > 28) => Column(children: [
          for (final (v, label) in _options(q)) Padding(padding: const EdgeInsets.only(bottom: 8), child: _Reply(label, selected: _picked(id).contains(v), onTap: () => _toggle(id, v))),
        ]),
      'multi' => Wrap(spacing: 6, runSpacing: 6, children: [
          for (final (v, label) in _options(q)) FilterChip(label: Text(label), selected: _picked(id).contains(v), onSelected: (_) => _toggle(id, v)),
        ]),
      'number' => TextField(
          controller: _fields.putIfAbsent(id, () => TextEditingController(text: _answers[id]?.toString())),
          keyboardType: const TextInputType.numberWithOptions(decimal: true),
          inputFormatters: [FilteringTextInputFormatter.allow(RegExp(r'[0-9.]'))],
          decoration: InputDecoration(suffixText: q['unit'] as String?, hintText: _list ? 'Leave empty to skip' : null),
          onSubmitted: onDone == null ? null : (_) => _answers[id] == null ? null : onDone(),
          onChanged: (v) => setState(() => _answers[id] = num.tryParse(v)),
        ),
      _ => TextField(
          controller: _fields.putIfAbsent(id, () => TextEditingController(text: _answers[id]?.toString())),
          maxLength: 200,
          onChanged: (v) => setState(() => _answers[id] = v.trim().isEmpty ? null : v.trim()),
        ),
    };
  }

  @override
  Widget build(BuildContext context) {
    if (!_list) return _talk();
    final t = Theme.of(context).textTheme;
    if (_reply case final reply?) {
      final step = widget.can.contains(reply.next) ? _nextSteps[reply.next] : null;
      return SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.fromLTRB(20, 8, 20, 16),
          child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text('From your coach', style: t.titleLarge),
            const SizedBox(height: 12),
            Semantics(liveRegion: true, child: Text(reply.note, style: t.bodyLarge)),
            const SizedBox(height: 20),
            SizedBox(width: double.infinity, child: FilledButton(onPressed: () => Navigator.pop(context), child: const Text('Got it'))),
            if (step != null) SizedBox(width: double.infinity, child: TextButton(onPressed: () => Navigator.pop(context, reply.next), child: Text(step))),
          ]),
        ),
      );
    }
    return SafeArea(
      child: SingleChildScrollView(
        padding: EdgeInsets.fromLTRB(20, 8, 20, 16 + MediaQuery.viewInsetsOf(context).bottom),
        child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.start, children: [
          Text(widget.checkin['title'] as String? ?? 'A quick question', style: t.titleLarge),
          const SizedBox(height: 4),
          Text(widget.checkin['intro'] as String? ?? '', style: t.bodySmall),
          for (final q in _questions) _question(q),
          if (_error != null) ErrorLine(_error!),
          const SizedBox(height: 12),
          Row(children: [
            TextButton(onPressed: _saving ? null : () => Navigator.pop(context), child: const Text('Cancel')),
            const Spacer(),
            FilledButton(onPressed: _saving || !_complete ? null : _save, child: Text(_saving ? 'Saving…' : 'Save')),
          ]),
        ]),
      ),
    );
  }
}

/// One answer to tap: a full-width row, easy to hit with a thumb.
class _Reply extends StatelessWidget {
  const _Reply(this.label, {required this.selected, required this.onTap});
  final String label;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final t = Theme.of(context).textTheme, c = Theme.of(context).colorScheme;
    return Semantics(
      button: true,
      selected: selected,
      child: Material(
        color: selected ? c.secondary : c.surface,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14), side: BorderSide(color: selected ? c.secondary : c.outline, width: 1.5)),
        clipBehavior: Clip.antiAlias,
        child: InkWell(
          onTap: onTap,
          child: ConstrainedBox(
            constraints: const BoxConstraints(minHeight: 48),
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
              child: Align(alignment: Alignment.centerLeft, heightFactor: 1, child: Text(label, style: t.titleSmall?.copyWith(fontSize: 16, color: selected ? c.onSecondary : c.onSurface))),
            ),
          ),
        ),
      ),
    );
  }
}

/// A message for the first number outside its question's range, or null. Shown on the card instead of saving, so a
/// typo is never silently dropped as "No results entered" (the server checks the same ranges).
String? checkinRangeProblem(List<Map<String, dynamic>> questions, Map<String, Object?> answers) {
  for (final q in questions) {
    if (q['type'] != 'number') continue;
    final v = answers[q['id']];
    if (v is! num) continue;
    final lo = q['min'] as num?, hi = q['max'] as num?;
    if ((lo != null && v < lo) || (hi != null && v > hi)) {
      final unit = q['unit'] is String ? ' ${q['unit']}' : '';
      return '${q['text']}: enter ${lo ?? 0} to ${hi ?? v}$unit. Check the number and try again.';
    }
  }
  return null;
}

/// A stopwatch for a hold (fills the seconds in when stopped), or a countdown for a test done in a fixed time.
class TestTimer extends StatefulWidget {
  const TestTimer({super.key, this.countdown, required this.onStop});
  final int? countdown;
  final void Function(int seconds) onStop;

  @override
  State<TestTimer> createState() => _TestTimerState();
}

class _TestTimerState extends State<TestTimer> {
  Timer? _timer;
  int _seconds = 0;

  bool get _running => _timer != null;

  void _start() {
    setState(() => _seconds = widget.countdown ?? 0);
    _timer = Timer.periodic(const Duration(seconds: 1), (_) {
      setState(() => _seconds += widget.countdown == null ? 1 : -1);
      if (widget.countdown != null && _seconds <= 0) _stop();
    });
  }

  void _stop() {
    _timer?.cancel();
    setState(() => _timer = null);
    HapticFeedback.mediumImpact();
    widget.onStop(widget.countdown == null ? _seconds : widget.countdown!);
  }

  @override
  void dispose() {
    _timer?.cancel();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final t = Theme.of(context).textTheme;
    final label = widget.countdown == null ? (_running ? 'Stop at $_seconds s' : 'Start timer') : (_running ? '$_seconds s left' : 'Start 30-second timer');
    return Padding(
      padding: const EdgeInsets.only(top: 6),
      child: Row(children: [
        OutlinedButton.icon(
          onPressed: _running ? (widget.countdown == null ? _stop : null) : _start,
          icon: Icon(_running ? Icons.stop : Icons.timer_outlined, size: 18),
          label: Text(label),
        ),
        if (!_running && _seconds > 0 && widget.countdown == null) ...[
          const SizedBox(width: 8),
          Text('$_seconds s', style: t.bodyMedium),
        ],
      ]),
    );
  }
}
