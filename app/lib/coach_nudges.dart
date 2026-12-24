// Coach messages: the next days' notifications, written on this phone from the person's own plan and logs, the way a
// coach texts one client (owner request 2026-12-23). No server, no key: nothing about them leaves the phone, and every log
// writes the coming days again, so a message about something already done never arrives.
//
// Rules (docs/product/COACH_MOMENTS.md):
// - Two a day unless they choose otherwise, the most useful first, never inside quiet hours.
// - One real fact of theirs in each message. Never weight, health, injury or pregnancy: a lock screen is public.
// - No guilt. One missed session changes nothing; after three in a row with nothing logged the coach goes quiet.
import 'dart:convert';

import 'package:flutter/material.dart' show TimeOfDay;

enum NudgeKind { morning, workout, missed, lunch, dinner, water, weekly, progress }

/// What the Reminders screen shows for each kind.
const nudgeLabels = {
  NudgeKind.morning: ('Morning plan', 'What today holds: your session, your meals or your rest'),
  NudgeKind.workout: ('Workout', 'On training days, with what you lifted last time'),
  NudgeKind.missed: ('After a missed session', 'The next morning, in place of the morning plan'),
  NudgeKind.lunch: ('Lunch', 'What your plan has for lunch'),
  NudgeKind.dinner: ('Dinner', 'What your plan has for dinner'),
  NudgeKind.water: ('Water', 'Once a day, while you are short of your target'),
  NudgeKind.weekly: ('Weekly check-in', 'On Sunday: your week and the next one'),
  NudgeKind.progress: ('Progress', 'A new best, or a finished training week'),
};

/// [off]: the kinds switched off. [times]: the times they changed; the rest keep [nudgeTimes]. Nothing comes before
/// [from] or from [to] on. The workout's time is the training time of the reminder settings, which also turns it off.
typedef NudgePrefs = ({Set<NudgeKind> off, Map<NudgeKind, TimeOfDay> times, int perDay, int from, int to});
const NudgePrefs defaultNudgePrefs = (off: {}, times: {}, perDay: 2, from: 7, to: 22);
const maxNudgesPerDay = 4;
const nudgeTimes = {
  NudgeKind.morning: TimeOfDay(hour: 7, minute: 30),
  NudgeKind.lunch: TimeOfDay(hour: 12, minute: 30),
  NudgeKind.water: TimeOfDay(hour: 15, minute: 30),
  NudgeKind.weekly: TimeOfDay(hour: 19, minute: 0),
  NudgeKind.progress: TimeOfDay(hour: 19, minute: 30),
  NudgeKind.dinner: TimeOfDay(hour: 19, minute: 45),
};

/// The time of [k]; a missed session's message comes in place of the morning plan.
TimeOfDay nudgeTime(NudgePrefs p, NudgeKind k) => k == NudgeKind.missed ? nudgeTime(p, NudgeKind.morning) : p.times[k] ?? nudgeTimes[k]!;
bool inQuietHours(NudgePrefs p, TimeOfDay t) => t.hour < p.from || t.hour >= p.to;

String encodeNudgePrefs(NudgePrefs p) => jsonEncode({
      'off': [for (final k in p.off) k.name],
      'times': {for (final e in p.times.entries) e.key.name: e.value.hour * 60 + e.value.minute},
      'perDay': p.perDay,
      'from': p.from,
      'to': p.to,
    });

/// The saved settings, or the defaults for nothing saved or anything unreadable.
NudgePrefs decodeNudgePrefs(String? saved) {
  if (saved == null) return defaultNudgePrefs;
  try {
    final j = jsonDecode(saved) as Map<String, dynamic>;
    final times = j['times'] as Map<String, dynamic>, off = j['off'] as List;
    return (
      off: {for (final k in NudgeKind.values) if (off.contains(k.name)) k},
      times: {for (final k in NudgeKind.values) if (times[k.name] case final int m) k: TimeOfDay(hour: m ~/ 60, minute: m % 60)},
      perDay: (j['perDay'] as int).clamp(1, maxNudgesPerDay),
      from: j['from'] as int,
      to: j['to'] as int,
    );
  } catch (_) {
    return defaultNudgePrefs;
  }
}

/// A planned session: its name, its first move, and what they last did on that move ("40 kg x 8").
typedef NudgeSession = ({String name, String? first, String? last});

typedef NudgeFacts = ({
  String? name,
  Map<DateTime, NudgeSession> sessions, // planned sessions by date: this week as moved, and the next
  Set<DateTime> logged, // days with a logged session
  DateTime? active, // the newest day with anything logged
  DateTime? since, // the day the plan was made: nothing up to it was missed
  String? best, // today's new best lift: "Squat, 42.5 kg"
  TimeOfDay? workoutAt, // null: no workout message
  int? weighIn, // weekday, 1 = Monday
  Map<int, Map<String, String>> meals, // weekday -> meal name -> foods, from their own meal plan
  Set<String> eaten, // meals in today's food diary: "lunch", "dinner"
  int waterMl,
  int waterTarget,
  bool noTraining, // medical hold, pregnancy or recent pain: nothing about training
});

typedef Nudge = ({DateTime at, NudgeKind kind, String title, String body});

/// From set_logs rows (exercise_id, performed_on, reps, kg): each lift's heaviest set on its last day before [today], and
/// a lift of today heavier than any before it.
({Map<String, String> last, ({String id, String kg})? best}) liftFacts(Iterable<Map<String, dynamic>> rows, String today) {
  String text(double kg) => '${kg % 1 == 0 ? kg.toInt() : kg} kg';
  final last = <String, ({String day, double kg, int reps})>{}, max = <String, double>{}, now = <String, double>{};
  for (final r in rows) {
    final id = r['exercise_id'] as String, day = r['performed_on'] as String, kg = ((r['kg'] as num?) ?? 0).toDouble(), reps = r['reps'] as int;
    if (day == today) {
      if (kg > (now[id] ?? 0)) now[id] = kg;
      continue;
    }
    if (kg > (max[id] ?? -1)) max[id] = kg;
    final l = last[id];
    if (l == null || day.compareTo(l.day) > 0 || day == l.day && (kg > l.kg || kg == l.kg && reps > l.reps)) last[id] = (day: day, kg: kg, reps: reps);
  }
  final best = [for (final e in now.entries) if ((max[e.key] ?? 0) > 0 && e.value > max[e.key]!) e].firstOrNull;
  return (
    last: {for (final e in last.entries) e.key: e.value.kg > 0 ? '${text(e.value.kg)} x ${e.value.reps}' : '${e.value.reps} reps'},
    best: best == null ? null : (id: best.key, kg: text(best.value)),
  );
}

DateTime _day(DateTime d) => DateTime(d.year, d.month, d.day);
DateTime _at(DateTime d, TimeOfDay t) => DateTime(d.year, d.month, d.day, t.hour, t.minute);
DateTime _plus(DateTime d, int days) => DateTime(d.year, d.month, d.day + days);
const _weekdays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

/// Planned sessions in a row without a log before [day], back to the last logged session or the day after the plan was made.
int missedBefore(NudgeFacts f, DateTime day) {
  if (f.since == null) return 0;
  var n = 0;
  for (var d = _plus(day, -1); d.isAfter(_day(f.since!)); d = _plus(d, -1)) {
    if (f.logged.contains(d)) break;
    if (f.sessions.containsKey(d)) n++;
  }
  return n;
}

/// Today's messages as kept on the phone, "morning:450" after the day itself, so one that was sent still counts when
/// what it was about is done. [sentToday] are those whose time has passed.
List<String> todaysNudges(Set<NudgeKind> sent, List<Nudge> planned, List<String> saved, DateTime now) => [
      _day(now).toIso8601String(),
      for (final s in saved.skip(1)) if (sent.any((k) => s.startsWith('${k.name}:'))) s,
      for (final n in planned) if (_day(n.at) == _day(now)) '${n.kind.name}:${n.at.hour * 60 + n.at.minute}',
    ];
Set<NudgeKind> sentToday(List<String> saved, DateTime now) => saved.isEmpty || saved.first != _day(now).toIso8601String()
    ? {}
    : {for (final k in NudgeKind.values) for (final s in saved.skip(1)) if (s.split(':') case [final name, final m] when name == k.name && int.parse(m) <= now.hour * 60 + now.minute) k};

/// The messages of [days] days from [now], in order, given the kinds [sent] today. Pure, so it can be tested.
List<Nudge> planNudges(NudgeFacts f, NudgePrefs p, DateTime now, {int days = 7, Set<NudgeKind> sent = const {}}) {
  final out = <Nudge>[];
  final first = (f.name ?? '').trim().split(RegExp(r'\s+')).first;
  String hi(String text) => first.isEmpty ? '${text[0].toUpperCase()}${text.substring(1)}' : '$first, $text';
  for (var i = 0; i < days; i++) {
    final day = _plus(_day(now), i), today = i == 0, wd = day.weekday;
    final session = f.noTraining || f.logged.contains(day) ? null : f.sessions[day];
    final done = f.logged.contains(day);
    final missed = f.noTraining ? 0 : missedBefore(f, day);
    final quietFor = f.active == null ? null : day.difference(_day(f.active!)).inHours / 24;
    if (missed >= 3 && (quietFor == null || quietFor >= 5)) continue; // two messages were sent about it; now silence
    // Variants change by date, so a week never reads the same line twice in a row.
    String pick(List<String> v) => v[(DateTime.utc(day.year, day.month, day.day).millisecondsSinceEpoch ~/ 864e5) % v.length];
    final meals = f.meals[wd] ?? const <String, String>{};
    final todo = <Nudge>[]; // most useful first
    void add(NudgeKind k, String title, String body, {TimeOfDay? time}) {
      final t = time ?? nudgeTime(p, k);
      if (!p.off.contains(k) && !inQuietHours(p, t)) todo.add((at: _at(day, t), kind: k, title: title, body: body));
    }

    final yesterday = f.sessions[_plus(day, -1)];
    final slipped = missed > 0 && yesterday != null && !f.logged.contains(_plus(day, -1)) && _plus(day, -1).isAfter(_day(f.since!));
    final weigh = f.weighIn == wd ? ' Weigh in before breakfast and log it.' : '';
    final start = session == null
        ? null
        : session.first == null
            ? null
            : session.last == null
                ? 'It starts with ${session.first}.'
                : '${session.first} first. Last time: ${session.last}.';

    if (session != null && f.workoutAt != null) {
      add(NudgeKind.workout, hi('time to train'), time: f.workoutAt,
          '${session.name} today. ${start ?? 'Your moves are ready.'}${session.last == null ? '' : pick([' Match it, then try one more rep.', ' Same weight, cleaner reps counts too.', ' Beat it only if the form holds.'])}');
    }
    if (slipped && !p.off.contains(NudgeKind.missed)) {
      final next = session != null ? 'today' : _nextSession(f, day);
      add(
          NudgeKind.missed,
          missed >= 2 ? hi('two sessions slipped') : hi('yesterday\'s session is still open'),
          missed >= 2
              ? 'That happens. Start again small${next == null ? '' : ': $next'}, one set fewer on each move. If you trained, log it.$weigh'
              : 'One missed day changes nothing.${next == null ? '' : ' Do ${next == 'today' ? 'today\'s session' : '$next\'s session'} as planned, without adding extra.'} If you trained, log it.$weigh');
    } else if (!done) {
      final breakfast = meals['Breakfast'], w = f.workoutAt;
      // The day ahead; what they lifted last time comes with the workout's own message, when there is one.
      final plan = w == null
          ? start ?? 'Your moves are ready in Workout.'
          : '${session?.first == null ? 'Set for' : '${session!.first} first, at'} ${w.hourOfPeriod == 0 ? 12 : w.hourOfPeriod}:${w.minute.toString().padLeft(2, '0')} ${w.hour < 12 ? 'am' : 'pm'}.';
      final eat = breakfast == null ? null : 'Breakfast on your plan: $breakfast.';
      add(
          NudgeKind.morning,
          session != null ? hi('${session.name} today') : hi(f.noTraining || f.sessions.isEmpty ? 'your plan for today' : 'rest day today'),
          '${session != null ? [plan, ?eat].join(' ') : eat ?? (f.noTraining || f.sessions.isEmpty ? 'Protein in every meal and your water. That is the whole job today.' : pick([
                  'Muscle is built today. Eat your planned meals and sleep on time.',
                  'Nothing to lift. A walk, your planned meals, an early night.',
                  'Rest is part of the plan. Keep your protein up.',
                ]))}$weigh');
    }
    if (wd == DateTime.sunday) {
      final monday = _plus(day, -6);
      bool inWeek(DateTime d) => !d.isBefore(monday) && !d.isAfter(day);
      final n = f.logged.where(inWeek).length, planned = {...f.sessions.keys.where(inWeek), ...f.logged.where(inWeek)}.length;
      final next = f.noTraining ? null : _nextSession(f, day);
      final weekly = f.noTraining || planned == 0
          ? 'Your week is ready to look at. How did your meals go?'
          : '${n == 0 ? 'A quiet week.' : '$n of $planned sessions done.'}${next == null ? '' : ' Next up: $next.'} Two minutes to look back.';
      add(NudgeKind.weekly, hi('how was your week?'), weekly);
      if (todo.isNotEmpty && todo.last.kind == NudgeKind.weekly) todo.insert(0, todo.removeLast()); // first on a Sunday
    }
    // The weigh-in was asked for on this day, so the message that carries it is not the one the daily number drops.
    if (weigh.isNotEmpty) {
      final i = todo.indexWhere((n) => n.kind == NudgeKind.morning || n.kind == NudgeKind.missed);
      if (i > 0) todo.insert(0, todo.removeAt(i));
    }
    if (today && done && !f.noTraining) {
      final monday = _plus(day, 1 - wd), n = f.logged.where((d) => !d.isBefore(monday)).length;
      final left = f.sessions.keys.where((d) => d.isAfter(day) && d.isBefore(_plus(monday, 7))).length;
      if (f.best case final best?) {
        add(NudgeKind.progress, hi('a new best today'), '$best. That is your heaviest so far. Rest well tonight.');
      } else if (left == 0 && n >= 2 && wd != DateTime.sunday) {
        add(NudgeKind.progress, hi('that is your training week'), '$n sessions done, none left. Rest well, your next one is ${_nextSession(f, day) ?? 'in the plan'}.');
      }
    }
    if (meals['Dinner'] case final dinner? when !(today && f.eaten.contains('dinner'))) {
      add(NudgeKind.dinner, hi('dinner is planned'), '$dinner. One tap in Diet logs it.');
    }
    if (f.waterTarget > 0 && !(today && f.waterMl >= f.waterTarget)) {
      String litres(int ml) => (ml / 1000).toStringAsFixed(1);
      add(NudgeKind.water, hi('time for water'),
          today && f.waterMl > 0 ? '${litres(f.waterMl)} of ${litres(f.waterTarget)} L so far. A glass now and one with dinner.' : 'A glass now, one with each meal, and ${litres(f.waterTarget)} L is easy.');
    }
    if (meals['Lunch'] case final lunch? when !(today && f.eaten.contains('lunch'))) {
      add(NudgeKind.lunch, hi('lunch on your plan'), '$lunch. One tap in Diet logs it.');
    }
    final ahead = [for (final n in todo) if (n.at.isAfter(now) && !(today && sent.contains(n.kind))) n];
    final left = p.perDay.clamp(1, maxNudgesPerDay) - (today ? sent.length : 0);
    out.addAll(ahead.take(left < 0 ? 0 : left).toList()..sort((a, b) => a.at.compareTo(b.at)));
  }
  return out;
}

/// "Friday" for the next planned session after [day], within a week; null when there is none.
String? _nextSession(NudgeFacts f, DateTime day) {
  for (var i = 1; i <= 7; i++) {
    final d = _plus(day, i);
    if (f.sessions.containsKey(d) && !f.logged.contains(d)) return i == 1 ? 'tomorrow' : _weekdays[d.weekday - 1];
  }
  return null;
}
