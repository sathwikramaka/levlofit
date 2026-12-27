// A guided run: says when to run and when to walk, with a sound and a buzz at each change, so nobody has to watch a clock.
// Everything comes from the time since the start (run_plan.dart runAt), so a call or a closed app loses nothing.
import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:wakelock_plus/wakelock_plus.dart';

import 'icons.dart';
import 'level.dart';
import 'main.dart' show prefs;
import 'reminders.dart';
import 'run_plan.dart';
import 'theme.dart';
import 'workout_prefs.dart';

const _clockKey = 'run_clock';

/// The clock of a run as kept on the phone: when it was started (empty: paused), the seconds before that, and its run.
@visibleForTesting
String packRun(DateTime? started, int banked, RunStep run) => '${started?.toIso8601String() ?? ''}|$banked|${runShape(run)}|${runDay(DateTime.now())}';

/// The kept clock, when it is of today and of the same run.
@visibleForTesting
({DateTime? started, int banked})? unpackRun(String? saved, RunStep run, DateTime now) {
  final p = (saved ?? '').split('|');
  if (p.length != 4 || p[2] != runShape(run) || p[3] != runDay(now)) return null;
  final banked = int.tryParse(p[1]);
  return banked == null ? null : (started: DateTime.tryParse(p[0]), banked: banked);
}

/// Pops true when the whole run was done, false when it was ended early or a part of it was skipped, null when it never began.
class RunScreen extends StatefulWidget {
  const RunScreen({super.key, required this.run, this.now = DateTime.now});
  final RunStep run;
  final DateTime Function() now; // tests only

  @override
  State<RunScreen> createState() => _RunScreenState();
}

class _RunScreenState extends State<RunScreen> {
  late final List<Part> _parts = runParts(widget.run);
  late final int _total = _parts.fold(0, (s, p) => s + p.seconds);
  final WorkoutPrefs _wp = loadWorkoutPrefs();
  DateTime? _started; // running since; null while paused or not begun
  int _banked = 0; // seconds before that
  int _index = 0; // the part last announced
  int _beat = 0; // the last countdown second that ticked
  bool _skipped = false; // a part of the running was skipped
  Timer? _tick;

  int get _elapsed => (_banked + (_started == null ? 0 : widget.now().difference(_started!).inSeconds)).clamp(0, _total);
  bool get _hasFast => widget.run.easy > 0;
  bool get _begun => _started != null || _banked > 0;

  @override
  void initState() {
    super.initState();
    try {
      final kept = unpackRun(prefs.getString(_clockKey), widget.run, widget.now());
      if (kept != null) {
        _banked = kept.banked;
        _started = kept.started;
      }
    } catch (_) {} // no local storage (tests)
    _index = runAt(_parts, _elapsed).index;
    if (_started != null) _go();
  }

  void _keep() {
    try {
      unawaited(_begun ? prefs.setString(_clockKey, packRun(_started, _banked, widget.run)) : prefs.remove(_clockKey));
    } catch (_) {}
  }

  void _go() {
    _started ??= widget.now();
    WakelockPlus.enable().catchError((Object _) {}); // the sounds stop when the phone locks, so it stays awake whatever the setting
    _tick?.cancel();
    _tick = Timer.periodic(const Duration(milliseconds: 250), (_) => _onTick());
    _keep();
  }

  void _onTick() {
    if (!mounted) return;
    final at = runAt(_parts, _elapsed);
    if (at.index != _index) {
      _index = at.index;
      _beat = 0;
      _cue(); // once, however many parts went by while the phone was away
    } else if (at.left <= 3 && at.left != _beat) {
      _beat = at.left;
      HapticFeedback.selectionClick();
    }
    if (at.index >= _parts.length) return _end(!_skipped);
    setState(() {});
  }

  /// Two buzzes to run (or run fast), one to walk (or run easy again), so it can be told apart without looking.
  void _cue() {
    HapticFeedback.heavyImpact();
    if (_index < _parts.length && _parts[_index].kind == (_hasFast ? RunPart.fast : RunPart.run)) {
      Timer(const Duration(milliseconds: 250), HapticFeedback.heavyImpact);
    }
    if (_wp.sounds) Reminders.chime();
  }

  void _pause() {
    HapticFeedback.selectionClick();
    _tick?.cancel();
    setState(() {
      _banked = _elapsed;
      _started = null;
    });
    _keep();
  }

  void _skip() {
    final at = runAt(_parts, _elapsed);
    if (at.index >= _parts.length) return;
    if ((_parts[at.index].kind == RunPart.run || _parts[at.index].kind == RunPart.fast) && at.left > 10) _skipped = true;
    setState(() {
      _banked = _elapsed + at.left;
      if (_started != null) _started = widget.now();
      _index = runAt(_parts, _banked).index;
      _beat = 0;
    });
    if (_index >= _parts.length) return _end(!_skipped);
    _cue();
    _keep();
  }

  void _end(bool whole) {
    _tick?.cancel();
    try {
      unawaited(prefs.remove(_clockKey));
    } catch (_) {}
    if (mounted) Navigator.pop(context, whole);
  }

  /// Back, or "End the run". The cool-down is not part of the plan's run, so leaving there still counts in full.
  Future<void> _leave() async {
    if (!_begun) return Navigator.pop(context);
    final at = runAt(_parts, _elapsed);
    if (at.index >= _parts.length || _parts[at.index].kind == RunPart.coolDown) return _end(!_skipped);
    final stop = await showDialog<bool>(
      context: context,
      builder: (d) => AlertDialog(
        title: const Text('End the run here?'),
        content: const Text('What you did counts for your week. The plan keeps this run for next time.'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(d, false), child: const Text('Keep going')),
          TextButton(onPressed: () => Navigator.pop(d, true), child: const Text('End the run')),
        ],
      ),
    );
    if (stop == true && mounted) _end(false);
  }

  @override
  void dispose() {
    _tick?.cancel();
    if (!_wp.awake) WakelockPlus.disable().catchError((Object _) {});
    super.dispose();
  }

  static String _clock(int s) => '${s ~/ 60}:${(s % 60).toString().padLeft(2, '0')}';

  String _name(Part p) => switch (p.kind) { RunPart.warmUp => 'Walk to warm up', RunPart.run => _hasFast ? 'Run easy' : 'Run', RunPart.fast => 'Run faster', RunPart.walk => 'Walk', RunPart.coolDown => 'Walk to cool down' };

  @override
  Widget build(BuildContext context) {
    final t = Theme.of(context).textTheme;
    final muted = t.bodyMedium?.copyWith(color: Theme.of(context).colorScheme.onSurfaceVariant);
    final at = runAt(_parts, _elapsed), i = at.index.clamp(0, _parts.length - 1), part = _parts[i];
    final next = i + 1 < _parts.length ? _parts[i + 1] : null;
    final fast = part.kind == RunPart.fast, running = part.kind == RunPart.run || fast;
    final tone = running && _begun ? LevelTone.today : LevelTone.train; // orange to run, dark to walk: seen at arm's length
    return PopScope(
      canPop: !_begun,
      onPopInvokedWithResult: (popped, _) {
        if (!popped) _leave();
      },
      child: Scaffold(
        body: LevelPage(
          tone: tone,
          off: 1 - _elapsed / _total,
          leading: Padding(
            padding: const EdgeInsets.only(right: 4),
            child: IconButton(tooltip: 'Back', color: tone.ink, icon: const Icon(LvIcons.arrowLeft, size: 22), onPressed: _leave),
          ),
          kicker: !_begun ? 'Your run today' : (widget.run.times > 1 && part.nth > 0 && part.kind != RunPart.coolDown ? '${_hasFast ? 'Fast part' : 'Run'} ${part.nth} of ${widget.run.times}' : (_started == null ? 'Paused' : '')),
          title: _begun ? _name(part) : runShape(widget.run),
          subtitle: !_begun
              ? 'Five minutes of walking first. A sound and a buzz tell you when to ${_hasFast ? 'speed up and when to ease off' : 'run and when to walk'}.'
              : fast
                  ? '${fastPace(widget.run)[0].toUpperCase()}${fastPace(widget.run).substring(1)}.'
              : running
                  ? 'Easy pace. You should be able to say a full sentence.'
                  : part.kind == RunPart.walk
                      ? 'Keep walking, let your breath come back.'
                      : part.kind == RunPart.warmUp
                          ? 'Briskly, until you breathe a little faster.'
                          : 'Slowly. The run itself is done.',
          header: [
            const SizedBox(height: 18),
            Semantics(
              label: _begun ? '${at.left ~/ 60} min ${at.left % 60} s left' : 'About ${(_total / 60).round()} minutes in all',
              excludeSemantics: true,
              child: FittedBox(
                fit: BoxFit.scaleDown,
                alignment: Alignment.centerLeft,
                child: Text(_begun ? _clock(at.left) : '${(_total / 60).round()} min in all', style: monoNumber(context, size: _begun ? 88 : 40).copyWith(color: tone.ink)),
              ),
            ),
          ],
          actions: [
            SizedBox(
              width: double.infinity,
              height: MediaQuery.textScalerOf(context).scale(56).clamp(56, 90),
              child: LevelButton(_started != null ? 'Pause' : (_begun ? 'Go on' : 'Start'), tone: tone, onPressed: () => _started != null ? _pause() : setState(_go)),
            ),
            if (_begun) LevelLink(part.kind == RunPart.coolDown ? 'Finish' : 'Skip this part', tone: tone, onPressed: part.kind == RunPart.coolDown ? () => _end(!_skipped) : _skip),
            if (_begun && part.kind != RunPart.coolDown) LevelLink('End the run', tone: tone, onPressed: _leave),
          ],
          children: [
            if (_begun && next != null) ...[
              Text('Then: ${_name(next).toLowerCase()}, ${_clock(next.seconds)}', style: t.titleMedium),
              const SizedBox(height: 4),
              Text('${_clock(_total - _elapsed)} left in all.', style: muted),
              const SizedBox(height: 18),
            ],
            Text(_hasFast ? 'If you cannot hold a fast part to its end, start the next one slower. Between them, run easy enough to talk, or walk.' : 'Too fast to talk is too fast. Slow down, or walk: that is part of the plan.', style: t.bodyMedium),
            const SizedBox(height: 10),
            Text('Stop for chest pain, dizziness or a sharp pain, and get help if it does not pass.', style: t.bodyMedium),
            const SizedBox(height: 10),
            Text('Keep this page open. The screen stays on, because the sounds stop when the phone is locked.', style: muted),
          ],
        ),
      ),
    );
  }
}
