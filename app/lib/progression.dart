// Session-to-session coaching: what the last sessions say about today. Pure functions, no database or UI.
//
// Inputs are what the app already stores: workout_logs rows (date, effort 1-10 in `rpe`, and a pain answer kept in
// `notes` as "pain: none|mild|stopped") and each lift's sets from set_logs.
//
// The thresholds below are our careful defaults. No study gives these numbers, and the app says so (training_evidence.dart). The double-progression rule itself (nextStep) follows the Handbook chapter
// "Sets, reps and progress".

import 'session.dart' show Reps, SetLog, heavier, heavyAt, kgLabel, lightAt, nextStep, settled, stepDown, stepUp, tooHeavy, usualReps;

/// How the session felt for pain, asked when it is finished.
enum Pain { none, mild, stopped }

/// The workout_logs.notes value for a pain answer, and back. Unknown or empty notes read as no answer.
String painNote(Pain p) => 'pain: ${p.name}';
Pain? painFromNotes(String? notes) {
  final m = RegExp(r'pain: (none|mild|stopped)').firstMatch(notes ?? '');
  return m == null ? null : Pain.values.byName(m.group(1)!);
}

typedef SessionLog = ({DateTime day, int? rpe, Pain? pain});

/// Whether nothing may push today because of pain: a session of the last 7 days that pain stopped, or soreness or pain in 2 of the
/// last 3 sessions. Some soreness once is normal after training and holds nothing back. The rule of painLately in _shared/checkins.ts.
bool painLately(List<SessionLog> history, DateTime today) {
  final past = [...history]..sort((a, b) => b.day.compareTo(a.day));
  bool week(SessionLog s) => _date(today).difference(_date(s.day)).inDays <= 7;
  final sore = past.take(3).where((s) => s.pain == Pain.mild || s.pain == Pain.stopped);
  return past.any((s) => s.pain == Pain.stopped && week(s)) || sore.length >= 2 && week(sore.first);
}

/// One coaching note for today, most important first.
enum AdviceKind { pain, returning, hardLast }

typedef Advice = ({AdviceKind kind, String text});

/// A break longer than this many days means starting lighter than last time.
const longBreakDays = 14;

/// An effort of this or more (out of 10) last time means holding the weight, not adding.
const veryHardRpe = 9;

DateTime _date(DateTime d) => DateTime(d.year, d.month, d.day);

/// Notes for today's session from earlier sessions (any order; today's own log is ignored).
List<Advice> sessionAdvice(List<SessionLog> history, DateTime today, {bool run = false, bool fast = false}) {
  final day = _date(today);
  final past = history.where((s) => _date(s.day).isBefore(day)).toList()..sort((a, b) => b.day.compareTo(a.day));
  if (past.isEmpty) return const [];
  final last = past.first;
  final gap = day.difference(_date(last.day)).inDays;
  final out = <Advice>[];
  if (last.pain == Pain.stopped) {
    out.add((
      kind: AdviceKind.pain,
      text: 'Last time pain made you stop. Skip any move that hurts today, and see a physiotherapist or doctor if the pain is still there.',
    ));
  }
  if (gap > longBreakDays) {
    out.add((kind: AdviceKind.returning, text: 'Your last session was $gap days ago. Start lighter than last time and build back up over the next sessions.'));
  } else if ((last.rpe ?? 0) >= veryHardRpe) {
    out.add((kind: AdviceKind.hardLast, text: 'Your last session felt very hard (${last.rpe} out of 10). ${fast ? 'Run the fast parts only if your legs feel ready. Taking the whole run easy is a good choice too.' : run ? 'Take this run slowly, and walk whenever you need to.' : 'Keep the same weights today rather than adding.'}'));
  }
  return out;
}

/// The hint for one lift, from its last sets and today's notes. A long break, a very hard last session or pain
/// replace the usual "add weight" step with a hold or a lighter start, and so does a [lighter] day (3 or more reps left).
/// [r]: the reps the move aims for in this plan (planReps); [harder] as in [nextStep].
/// [away]: days since this lift was last done. A lift that waited longer than [longBreakDays] starts lighter too, also when
/// another session came first after the break.
/// [left]: how many more reps they said the last set still had in it (0, 2 for one to three, 4 for four or more).
String liftHint(List<SetLog> last, List<Advice> advice, {bool lighter = false, Reps r = usualReps, String? harder, int? away, int? left}) {
  last = settled(last, r);
  final step = nextStep(last, r: r, harder: harder);
  if (last.isEmpty) return lighter ? 'First time: do ${r.lo} to ${r.hi} and stop with 3 or more reps left. If you use a weight, pick one that allows that.' : step;
  final kinds = {for (final a in advice) a.kind};
  final kg = last.first.kg;
  final at = kg == null || kg == 0 ? 'bodyweight' : '${kg % 1 == 0 ? kg.toInt() : kg} kg';
  if (_back(kinds, away)) kinds.add(AdviceKind.returning);
  if (kinds.contains(AdviceKind.pain)) return 'Last time: $at. Pain stopped you last session, so do not add weight; skip this move if it hurts.';
  if (kinds.contains(AdviceKind.returning)) return 'Last time: $at, before your break. Start lighter${(kg ?? 0) > 1 ? ', at ${kgLabel(comeback(kg!, away))},' : ''} and build back up.';
  if (lighter) return 'Last time: $at. Lighter day: no more than that, and stop with 3 or more reps left.';
  // A step up, loaded (add the smallest weight step) or bodyweight (the next harder version), waits after a very hard session.
  if (kinds.contains(AdviceKind.hardLast) && (step.contains('add the smallest weight step') || step.contains('go heavier') || step.contains('harder version'))) {
    return 'Last time: $at, and the session felt very hard. Keep $at today.';
  }
  final reps = last.map((s) => s.reps).join(', ');
  if (tooEasy(last, left, r) && !kinds.contains(AdviceKind.hardLast)) {
    return (kg ?? 0) > 0 ? 'Last time $reps at $at, with 4 or more left. That is too light to build much: take ${kgLabel(stepUp(kg!))} today, and aim for ${r.lo} or more.' : 'Last time $reps at bodyweight, with 4 or more left. Do 2 or 3 more in each set today.';
  }
  if (left == 0 && last.any((s) => s.reps < r.hi) && !tooHeavy(last, r)) return 'Last time $reps at $at, and the last set took everything. Keep $at, and stop each set 1 to 3 reps before that point.';
  return step;
}

/// Their own word that the weight was too light, before every set reached the top of its reps. People guess about one rep too few on
/// average (Halperin 2022), so "4 or more" is safely more than the 1 to 3 aimed for. The step itself is our own careful rule.
bool tooEasy(List<SetLog> last, int? left, Reps r) => (left ?? 0) >= 4 && last.isNotEmpty && last.every((s) => s.reps >= r.lo) && last.any((s) => s.reps < r.hi);

bool _back(Set<AdviceKind> kinds, int? away) => kinds.contains(AdviceKind.returning) || (away ?? 0) > longBreakDays;

/// The weight a lift restarts from after [days] away: about 10% less up to 4 weeks, 30% less up to 6 months, half after that
/// (Handbook, "Breaks, illness and coming back"). That a break of two weeks asks for a lighter start is expert advice (CSCCa and
/// NSCA 2019), strength mostly holds for 4 weeks (Mujika 2001) and losses come back fast (Halonen 2024); the shares are our own.
double comeback(double kg, int? days) {
  if (kg <= 1 || (days ?? 0) <= 28) return stepDown(kg);
  final to = kg * (days! <= 182 ? 0.7 : 0.5);
  return to < 10 ? (to < 1 ? 1 : to.floorToDouble()) : (to / 2.5).floor() * 2.5;
}

/// The numbers set [set] (0 for the first) of a lift starts from, so the screen shows what [liftHint] says: a step up when every
/// set reached 12, a step down after a long break or when the weight was too heavy, else the same as last time. Null for a first
/// time. [push]: false for a doctor's hold, a pregnancy or recent pain, where nothing may go up.
SetLog? startSet(List<SetLog> last, int set, List<Advice> advice, {bool lighter = false, bool push = true, Reps r = usualReps, int? away, int? left}) {
  last = settled(last, r);
  if (last.isEmpty) return null;
  final base = set < last.length ? last[set] : last.last, kg = base.kg ?? 0;
  if (kg <= 0) return base;
  final kinds = {for (final a in advice) a.kind};
  if (_back(kinds, away)) return (reps: r.lo, kg: comeback(kg, away));
  if (tooHeavy(last, r)) return (reps: r.lo, kg: stepDown(kg));
  if (push && !lighter && kinds.isEmpty && tooEasy(last, left, r)) return (reps: r.lo, kg: stepUp(kg));
  if (push && !lighter && kinds.isEmpty && last.every((s) => s.reps >= r.hi)) return (reps: r.lo, kg: heavier(kg, last.map((s) => s.reps).reduce((a, b) => a < b ? a : b), r));
  return base;
}

/// What the coach says right after a set that was far off the 8 to 12 aimed for, with the numbers the next set starts from;
/// null for a set in range. [more]: a set of this move is still to come. [push] as in [startSet].
({String text, SetLog? next})? setReply(SetLog s, {required bool more, bool push = true, Reps r = usualReps}) {
  if (!more) return null;
  final kg = s.kg ?? 0;
  if (s.reps <= heavyAt(r)) {
    if (kg <= 1) return (text: '${s.reps} is a start. Use an easier version for the next set, so you get to ${r.lo}.', next: null);
    final to = stepDown(kg);
    return (text: 'That was too heavy for today. Your next set starts at ${kgLabel(to)}: aim for ${r.lo} clean reps.', next: (reps: r.lo, kg: to));
  }
  if (!push) return null;
  if (kg > 0 && s.reps >= lightAt(r)) {
    final to = heavier(kg, s.reps, r);
    return (text: 'That was light for you. Your next set starts at ${kgLabel(to)}.', next: (reps: r.lo + 2, kg: to));
  }
  if (kg <= 0 && s.reps >= r.hi + 8) return (text: 'That was easy for you. Take 3 seconds on the way down in the next set.', next: null);
  return null;
}

/// The coach's words when a session is done: the one thing that matters most from what the person said and did, then what comes
/// next ([next], "That is 2 of 3 this week. Next: Strength on Friday."). [best]: today's new best, "Squat, 40 kg × 11"; [day] turns
/// the plain lines, so two sessions in a row never end the same way. By the rules of [sessionAdvice], so today and next time never disagree. [light]: a
/// doctor's hold, a pregnancy or recent pain; [lighter]: a lighter or short session by choice; [run]: a planned run, where easy is
/// the aim and there are no weights to keep; [fast]: one with fast parts, which may feel hard; [cut]: that run ended early.
String sessionWords({int? rpe, Pain? pain, String? best, bool light = false, bool lighter = false, bool run = false, bool fast = false, bool cut = false, String? next, int day = 0}) => [
      if (pain == Pain.stopped)
        'You stopped because of pain, and that was right. Rest that area, and leave out any move that hurts it.'
      else if (pain == Pain.mild)
        'Some soreness, noted. If it comes back in the same move, leave that move out and tell me.'
      else if (light)
        'Done, and light is right for now.'
      else if (fast && !cut)
        (rpe ?? 0) >= 10 ? 'That took everything. Start the fast parts a little slower next time, so the last one is as good as the first.' : 'The hard run of the week is done. Keep the others easy, so you are ready for the next one.'
      else if (run && (rpe ?? 0) >= veryHardRpe)
        'That was a very hard run. Go slower next time: when you cannot talk, it is too fast.'
      else if (cut)
        'You stopped early, and that is fine. It counts for your week.'
      else if ((rpe ?? 0) >= veryHardRpe)
        'That was a very hard one. Next time we keep the same weights, so your body can catch up.'
      else if (lighter)
        'A lighter session. It counts in full.'
      else if (best != null)
        'A new best today: $best.'
      else if (run)
        const [
          'Good run. Easy is right: easy runs are what builds a runner.',
          'Done. Drink some water, eat your next meal, and sleep on time tonight.',
          'That is the work that adds up, one easy run at a time.',
        ][day % 3]
      else if (rpe != null && rpe <= 4)
        'That felt easy. Next time, end each set with only 1 to 3 reps left.'
      else
        const [
          'Good work. Next time starts from what you did today.',
          'Done. Drink some water, eat your next meal, and sleep on time tonight.',
          'That is the work that adds up. Your numbers are saved for next time.',
        ][day % 3],
      if (pain != Pain.stopped) ?next,
    ].join(' ');

/// A lift's best set on its first and latest logged day (heaviest load, then most reps), for the Progress page.
typedef LiftProgress = ({String id, DateTime from, SetLog first, DateTime to, SetLog latest});

/// Lifts logged on at least two different days, from set_logs rows (exercise_id, performed_on, reps, kg), most
/// improved first. Compares best sets only, so one weak set on a tired day does not read as going backwards.
List<LiftProgress> liftProgress(List<Map<String, dynamic>> rows) {
  final byLift = <String, Map<DateTime, SetLog>>{};
  bool better(SetLog a, SetLog b) => (a.kg ?? 0) != (b.kg ?? 0) ? (a.kg ?? 0) > (b.kg ?? 0) : a.reps > b.reps;
  for (final r in rows) {
    final day = DateTime.parse(r['performed_on'] as String);
    final s = (reps: r['reps'] as int, kg: (r['kg'] as num?)?.toDouble());
    final days = byLift.putIfAbsent(r['exercise_id'] as String, () => {});
    final best = days[day];
    if (best == null || better(s, best)) days[day] = s;
  }
  final out = <LiftProgress>[
    for (final MapEntry(key: id, value: days) in byLift.entries)
      if (days.length >= 2)
        () {
          final sorted = days.keys.toList()..sort();
          return (id: id, from: sorted.first, first: days[sorted.first]!, to: sorted.last, latest: days[sorted.last]!);
        }(),
  ];
  double gain(LiftProgress p) => p.first.kg != null && p.first.kg! > 0 && p.latest.kg != null
      ? (p.latest.kg! - p.first.kg!) / p.first.kg!
      : (p.latest.reps - p.first.reps) / p.first.reps;
  return out..sort((a, b) => gain(b).compareTo(gain(a)));
}

/// "40 kg × 8" or "12 reps" for a set without load.
String setLabel(SetLog s) => s.kg == null || s.kg == 0 ? '${s.reps} reps' : '${s.kg!.toStringAsFixed(s.kg! % 1 == 0 ? 0 : 1)} kg × ${s.reps}';

// ---------------------------------------------------------------- welcome back

/// Days since the last logged session before [today], when that gap is at least [longBreakDays] (the same break that
/// makes the session notes say "start lighter"). Null when there is no long break. With nothing in [logged], also null when the plan
/// is younger than the break: a new person has nothing to come back to, but a plan rebuilt during a break changes nothing. `days: null` means no session at all in [logged], which only
/// covers the dashboard's read window, so the gap is unknown rather than guessed.
({int? days})? welcomeBack({required Set<DateTime> logged, required DateTime? planSince, required DateTime today}) {
  final day = _date(today);
  if (planSince == null) return null; // a read-only offline copy
  final past = [for (final d in logged) if (_date(d).isBefore(day)) _date(d)]..sort();
  if (logged.any((d) => _date(d) == day)) return null; // trained today: already back
  if (past.isEmpty) return day.difference(_date(planSince)).inDays < longBreakDays ? null : (days: null);
  final gap = day.difference(past.last).inDays;
  return gap >= longBreakDays ? (days: gap) : null;
}
