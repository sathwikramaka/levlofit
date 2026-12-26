// Coach messages: the next days' notifications, written on this phone from the person's own plan and logs, the way a
// coach texts one client (owner request 2026-12-23). No server, no key: nothing about them leaves the phone, and every log
// writes the coming days again, so a message about something already done never arrives.
//
// Rules (docs/product/COACH_MOMENTS.md):
// - Two a day unless they choose otherwise, the most useful first, never inside quiet hours.
// - One real fact of theirs in each message. Never weight, health, injury or pregnancy: a lock screen is public.
// - They come at the time the person trains, and name the coach's question on the days one is waiting: something real to
//   open, never a teaser.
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

/// A planned session: its name, its first move, and what they last did on that move ("40 kg × 8").
typedef NudgeSession = ({String name, String? first, String? last});

typedef NudgeFacts = ({
  String? name,
  Map<DateTime, NudgeSession> sessions, // planned sessions by date: this week as moved, and the next
  Set<DateTime> logged, // days with a logged session
  Set<DateTime> questions, // days the coach has a question on Today (questionDays)
  DateTime? active, // the newest day with anything logged
  DateTime? since, // the day the plan was made: nothing up to it was missed
  String? best, // today's new best lift: "Squat, 42.5 kg"
  TimeOfDay? workoutAt, // null: no workout message
  int? weighIn, // weekday, 1 = Monday
  Map<int, Map<String, String>> meals, // weekday -> meal name -> foods, from their own meal plan
  Set<String> eaten, // meals in today's food diary: "lunch", "dinner"
  int waterMl,
  int waterTarget,
  bool short, // the session is longer than the 25-minute one, so that can be offered
  Set<DateTime> easy, // days with a lighter session: set by the coach, or after a bad check-in the evening before
  bool noTraining, // medical hold, pregnancy or recent pain: nothing about training
});

/// [buttons]: what the message can start straight away, "start" and "short".
typedef Nudge = ({DateTime at, NudgeKind kind, String title, String body, List<String> buttons});

/// The reasons that mark the first talk among the rows of kind 'about_you' (TALK_START and TALK_AGAIN in _shared/talk.ts).
const talkReasons = {'I know your goal. Now I want to know what is behind it.', 'You said my advice does not fit you yet. Let us start from you again.'};

/// What the coach wrote down in the first talk: "why_line" or "bad_day_line" of the newest answer that has one.
String? rememberedLine(List<Map<String, dynamic>> raised, String line) {
  for (final r in raised) {
    if (r['answered_at'] != null && (r['answers'] as Map?)?[line] is String) return (r['answers'] as Map)[line] as String;
  }
  return null;
}

/// The coming days on which the coach will have a question on Today, by the first-weeks rules of _shared/checkins.ts (change
/// them together). [raised]: this person's coach_checkins rows with their reason, newest first. Only days that are sure: a message never
/// promises a question that is not there.
Set<DateTime> questionDays(List<Map<String, dynamic>> raised, DateTime? since, DateTime now, {required bool aboutKnown, required bool noTraining}) {
  if (since == null || raised.length > 1 && raised.take(2).every((r) => r['dismissed_at'] != null)) return const {}; // two "Not now": space
  int days(DateTime a, DateTime b) => DateTime.utc(b.year, b.month, b.day).difference(DateTime.utc(a.year, a.month, a.day)).inDays;
  DateTime made(Map<String, dynamic> r) => DateTime.parse(r['created_at'] as String).toLocal();
  final kinds = {for (final r in raised) r['kind']}, food = [for (final r in raised) if (r['kind'] == 'food_setup') r];
  final talk = food.isEmpty ? now : made(food.first);
  var firstTalk = !raised.any((r) => talkReasons.contains(r['reason']));
  var about = !aboutKnown && !raised.any((r) => r['kind'] == 'about_you' && !talkReasons.contains(r['reason'])), start = !noTraining && !kinds.contains('extras_body'), kitchen = food.length < 2;
  // Today's card, left open, is still there in the morning; it is named once.
  final open = raised.any((r) => r['answered_at'] == null && r['dismissed_at'] == null && days(made(r), now) == 0);
  final out = <DateTime>{};
  for (var i = 1; i < 7; i++) {
    final day = _plus(_day(now), i), age = days(since, day);
    if (i == 1 && open) {
    } else if (firstTalk && age >= 1) {
      firstTalk = false;
    } else if (about && age >= 3) {
      about = false;
    } else if (kitchen && age >= 4 && days(talk, day) >= 3) {
      kitchen = false;
    } else if (start && age >= 2 && age <= 21) {
      start = false;
    } else {
      continue;
    }
    out.add(day);
  }
  return out;
}

/// The Sunday around which the coach next looks back at the week with them, by the rules of dueReview in _shared/reviews.ts
/// (change them together): the first one 5 days or more after they began that has not been looked at yet. The look back
/// also needs something logged that week, so every text that uses this says so. Null after three "Not now" in a row.
DateTime? nextLookBack(List<Map<String, dynamic>> raised, DateTime since, DateTime now) {
  DateTime made(Map<String, dynamic> r) => _day(DateTime.parse(r['created_at'] as String).toLocal());
  final reviews = [for (final r in raised) if (r['kind'] == 'weekly_review' || r['kind'] == 'monthly_review') r]..sort((a, b) => made(b).compareTo(made(a)));
  final weekly = reviews.where((r) => r['kind'] == 'weekly_review').take(3);
  if (weekly.length == 3 && weekly.every((r) => r['dismissed_at'] != null)) return null;
  final from = _plus(_day(since), 5), last = reviews.isEmpty ? null : made(reviews.first);
  var d = _day(now);
  while (d.weekday != DateTime.sunday || d.isBefore(from) || last != null && !last.isBefore(d)) {
    d = _plus(d, 1);
  }
  return d;
}

/// What the two of them agreed at the last look back (answers.focus, written by _shared/reviews.ts), for the week it is about.
String? agreedNow(List<Map<String, dynamic>> raised, DateTime now) {
  for (final r in raised) {
    if ((r['kind'] != 'weekly_review' && r['kind'] != 'monthly_review') || r['answered_at'] == null) continue;
    final made = _day(DateTime.parse(r['created_at'] as String).toLocal()), sunday = _plus(made, -(made.weekday % 7));
    return _day(now).isAfter(_plus(sunday, 7)) ? null : (r['answers'] as Map?)?['focus'] as String?;
  }
  return null;
}

const _monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/// "Sunday" within the week, "Sunday 3 January" further off.
String lookBackDay(DateTime d, DateTime now) => d.isBefore(_plus(_day(now), 7)) ? (d == _day(now) ? 'today' : 'Sunday') : 'Sunday ${d.day} ${_monthNames[d.month - 1]}';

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
    last: {for (final e in last.entries) e.key: e.value.kg > 0 ? '${text(e.value.kg)} × ${e.value.reps}' : '${e.value.reps} reps'},
    best: best == null ? null : (id: best.key, kg: text(best.value)),
  );
}

DateTime _day(DateTime d) => DateTime(d.year, d.month, d.day);
String _cap(String s) => s.isEmpty ? s : '${s[0].toUpperCase()}${s.substring(1)}';
int _min(TimeOfDay t) => t.hour * 60 + t.minute;
String _clock(TimeOfDay t) => '${t.hourOfPeriod == 0 ? 12 : t.hourOfPeriod}:${t.minute.toString().padLeft(2, '0')} ${t.hour < 12 ? 'am' : 'pm'}';
DateTime _at(DateTime d, TimeOfDay t) => DateTime(d.year, d.month, d.day, t.hour, t.minute);
DateTime _plus(DateTime d, int days) => DateTime(d.year, d.month, d.day + days);
const _weekdays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

/// Planned sessions in a row without a log before [day], back to the last logged session or the day after the plan was made.
int missedBefore(NudgeFacts f, DateTime day) {
  if (f.since == null) return 0;
  var n = 0;
  for (var d = _plus(day, -1); d.isAfter(_day(f.since!)); d = _plus(d, -1)) {
    if (f.logged.contains(d)) {
      // A session done on another day of that week counts: Tuesday instead of Wednesday is not a miss (as on Today).
      final monday = _plus(d, 1 - d.weekday);
      var owed = 0, open = 0;
      for (var x = monday; x.isBefore(_plus(monday, 7)) && x.isBefore(day); x = _plus(x, 1)) {
        if (x.isAfter(_day(f.since!)) && f.sessions.containsKey(x)) owed++;
        if (f.logged.contains(x)) owed--;
        if (x.isAfter(d) && f.sessions.containsKey(x)) open++;
      }
      return n - open + owed.clamp(0, open);
    }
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
    // A small phone cuts a title after about 25 letters and the text after about 35 (emulator, 2026-12-25), so what matters is said
    // first and a workout's name, which can be long, stays out of the title of its own message.
    // Variants change by date, so a week never reads the same line twice in a row.
    String pick(List<String> v) => v[(DateTime.utc(day.year, day.month, day.day).millisecondsSinceEpoch ~/ 864e5) % v.length];
    final meals = f.meals[wd] ?? const <String, String>{};
    final todo = <Nudge>[]; // most useful first
    void add(NudgeKind k, String title, String body, {TimeOfDay? time, List<String> buttons = const []}) {
      final t = time ?? nudgeTime(p, k);
      if (!p.off.contains(k) && !inQuietHours(p, t)) todo.add((at: _at(day, t), kind: k, title: title, body: body, buttons: buttons));
    }

    final yesterday = f.sessions[_plus(day, -1)];
    final slipped = missed > 0 && yesterday != null && !f.logged.contains(_plus(day, -1)) && _plus(day, -1).isAfter(_day(f.since!));
    final weigh = f.weighIn == wd ? ' Weigh in before breakfast and log it.' : '';
    final ask = f.questions.contains(day) ? 'Your coach has a short question for you. ' : ''; // first: the line that shows
    final w = f.workoutAt;
    // They train within an hour of the morning plan, or before it: one message says both.
    final both = session != null && w != null && !p.off.contains(NudgeKind.workout) && !inQuietHours(p, w) && _min(w) <= _min(nudgeTime(p, NudgeKind.morning)) + 60;
    final start = session == null
        ? null
        : session.first == null
            ? null
            : session.last == null
                ? '${session.first} first.'
                : '${session.first} first. Last time: ${session.last}.';

    if (session != null && w != null) {
      // Every set at 12 or more: the app has the next weight ready, so this names none.
      final ready = int.parse(RegExp(r'(\d+)(?: reps)?$').firstMatch(session.last ?? '0')?.group(1) ?? '0') >= 12;
      final how = missed >= 2 || f.easy.contains(day)
          ? ' One set fewer on each move is enough today.'
          : f.logged.isEmpty && session.last == null
              ? ' Easy on purpose: it shows your coach where you start.'
              : session.last == null
                  ? ''
                  : ready
                  ? ' Your numbers for today are ready.'
                  : pick([' Match it, then try one more rep.', ' Same weight, cleaner reps counts too.', ' Beat it only if the form holds.']);
      add(NudgeKind.workout, hi('ready to train?'), '${both ? ask : ''}${start ?? 'Your moves are ready.'}$how${both ? weigh : ''}',
          time: w, buttons: ['start', if (f.short) 'short']);
    }
    // They train before the messages of the day may come: the evening before, while there is time to get ready.
    if (f.sessions[_plus(day, 1)] case final next? when !f.noTraining && w != null && w.hour < p.from) {
      add(NudgeKind.workout, hi('tomorrow at ${_clock(w)}'), '${next.name}${next.first == null ? '' : ', ${next.first} first'}. Put your training clothes out tonight.',
          time: TimeOfDay(hour: p.to - 1, minute: 0));
    }
    if (slipped && !p.off.contains(NudgeKind.missed)) {
      final next = session != null ? 'today' : _nextSession(f, day);
      add(
          NudgeKind.missed,
          missed >= 2 ? hi('a small restart') : hi('your plan is still on'),
          '$ask${missed >= 2
              ? 'That happens. Start again small${next == null ? '' : ': $next'}, one set fewer on each move. If you trained, log it.$weigh'
              : 'One missed day changes nothing.${next == null ? '' : ' Do ${next == 'today' ? 'today\'s session' : '$next\'s session'} as planned, without adding extra.'} If you trained, log it.$weigh'}');
    } else if (!done && !both) {
      final breakfast = meals['Breakfast'];
      // The day ahead; what they lifted last time comes with the workout's own message, when there is one.
      final later = w != null && _min(w) > _min(nudgeTime(p, NudgeKind.morning));
      final plan = later ? '${session?.name}${session?.first == null ? '' : ', ${session!.first} first'}.' : '${session?.name}. ${start ?? 'Your moves are ready in Train.'}';
      final eat = breakfast == null ? null : 'Breakfast on your plan: $breakfast.';
      add(
          NudgeKind.morning,
          session != null ? hi(later ? 'training at ${_clock(w)}' : 'training day') : hi(f.noTraining || f.sessions.isEmpty ? 'your plan for today' : 'rest day today'),
          '$ask${session != null ? [plan, ?eat].join(' ') : eat ?? (f.noTraining || f.sessions.isEmpty ? 'Protein in every meal and your water. That is the whole job today.' : pick([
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
      final i = todo.indexWhere((n) => n.kind == NudgeKind.morning || n.kind == NudgeKind.missed || both && n.kind == NudgeKind.workout);
      if (i > 0) todo.insert(0, todo.removeAt(i));
    }
    if (today && done && !f.noTraining) {
      final monday = _plus(day, 1 - wd), n = f.logged.where((d) => !d.isBefore(monday)).length;
      final left = f.sessions.keys.where((d) => d.isAfter(day) && d.isBefore(_plus(monday, 7))).length;
      if (f.best case final best?) {
        add(NudgeKind.progress, hi('a new best today'), '$best. That is your heaviest so far. Rest well tonight.');
      } else if (left == 0 && n >= 2 && wd != DateTime.sunday) {
        add(NudgeKind.progress, hi('training week done'), '$n sessions done, none left. Rest well, your next one is ${_nextSession(f, day) ?? 'in the plan'}.');
      }
    }
    final log = pick(['One tap in Food logs it.', 'Eating something else? Swap it in Food.', 'Log it once you have eaten, and your day adds up.']);
    if (meals['Dinner'] case final dinner? when !(today && f.eaten.contains('dinner'))) {
      add(NudgeKind.dinner, hi('dinner is planned'), '${_cap(dinner)}. $log');
    }
    if (f.waterTarget > 0 && !(today && f.waterMl >= f.waterTarget)) {
      String litres(int ml) => (ml / 1000).toStringAsFixed(1);
      add(NudgeKind.water, hi('time for water'),
          today && f.waterMl > 0 ? '${litres(f.waterMl)} of ${litres(f.waterTarget)} L so far. A glass now and one with dinner.' : pick([
                  'A glass now, one with each meal, and ${litres(f.waterTarget)} L is easy.',
                  'Keep a bottle where you sit. ${litres(f.waterTarget)} L is the whole day.',
                  'Have a glass before you go on. ${litres(f.waterTarget)} L by tonight.',
                ]));
    }
    if (meals['Lunch'] case final lunch? when !(today && f.eaten.contains('lunch'))) {
      add(NudgeKind.lunch, hi('lunch on your plan'), '${_cap(lunch)}. $log');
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
