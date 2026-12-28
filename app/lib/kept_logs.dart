/// A finished workout, how it went, a check-in, a ticked habit, a planned meal eaten and water, as the phone has them. Like the sets (kept_sets.dart), each
/// is kept here first and then sent; without a signal it goes when the app next loads.
///
/// A log is a map with `id`, `kind` and `day`, and per kind:
/// - workout: goal, minutes, rpe, notes. One per day; what is said later is added to it.
/// - checkin: answers. One per day; the last one counts.
/// - food: meal, items ([code, grams]), and `before` once it was tried (see [foodArrived]).
/// - habit: habit, on. One per habit and day; the last tick counts.
/// - water: ml, at. The time to the microsecond tells whether it already arrived.
library;

import 'dart:async';

import 'package:supabase_flutter/supabase_flutter.dart' show PostgrestException;

import 'food_diary.dart' show isoDay;
import 'kept_sets.dart';
import 'main.dart';
import 'offline_cache.dart';
import 'reminders.dart' show utcNow;

typedef KeptLog = Map<String, dynamic>;

/// Shown once a log could only be kept on the phone.
const keptLine = 'Kept on this phone. It is saved as soon as the connection allows.';

/// [kept] with [log] added, last. Sent workouts of other days have done their work and go.
List<KeptLog> keepLog(List<KeptLog> kept, KeptLog log) {
  bool same(KeptLog r) => const {'workout', 'checkin', 'habit'}.contains(log['kind']) && r['kind'] == log['kind'] && r['day'] == log['day'] && r['habit'] == log['habit'];
  final earlier = log['kind'] == 'workout' ? kept.where(same).firstOrNull : null;
  return [
    for (final r in kept)
      if (!same(r) && (r['sent'] != true || r['day'] == log['day'])) r,
    {...?earlier, for (final e in log.entries) if (e.value != null) e.key: e.value, 'sent': false},
  ];
}

/// The account's workouts with the phone's own on top, so a finished day shows as done before it is sent.
List<Map<String, dynamic>> withKeptWorkouts(List<Map<String, dynamic>> logs, List<KeptLog> kept) {
  final mine = {for (final r in kept) if (r['kind'] == 'workout') r['day']: r};
  final there = {for (final r in logs) r['performed_on']};
  return [
    for (final r in logs) {...r, 'rpe': mine[r['performed_on']]?['rpe'] ?? r['rpe'], 'notes': mine[r['performed_on']]?['notes'] ?? r['notes']},
    for (final r in mine.values)
      if (r['goal'] != null && !there.contains(r['day'])) {'performed_on': r['day'], 'duration_min': r['minutes'], 'goal': r['goal'], 'rpe': r['rpe'], 'notes': r['notes']},
  ];
}

KeptLog waterLog(int ml, [DateTime? now]) {
  final at = now ?? DateTime.now();
  return {'kind': 'water', 'day': isoDay(at), 'ml': ml, 'at': utcNow(at)};
}

/// The account's drinks with the ones still on the phone on top; those have no `id` yet.
List<Map<String, dynamic>> withKeptWater(List<Map<String, dynamic>> drinks, List<KeptLog> kept) {
  final there = {for (final r in drinks) DateTime.parse(r['taken_at'] as String)};
  return [
    for (final r in kept.reversed)
      if (r['kind'] == 'water' && !there.contains(DateTime.parse(r['at'] as String))) {'id': null, 'taken_at': r['at'], 'ml': r['ml']},
    ...drinks,
  ];
}

/// The account's ticked habits, with the ticks still on the phone.
Set<(DateTime, String)> withKeptHabits(Set<(DateTime, String)> ticked, List<KeptLog> kept) => {
      ...ticked,
      for (final r in kept)
        if (r['kind'] == 'habit' && r['on'] == true) (DateTime.parse(r['day'] as String), r['habit'] as String),
    }..removeWhere((h) => kept.any((r) => r['kind'] == 'habit' && r['on'] != true && r['habit'] == h.$2 && DateTime.parse(r['day'] as String) == h.$1));

/// How often the meal's first food is in [diary], the account's rows of that day. A meal can truly be eaten twice, so the
/// count from just before the first try tells whether that try arrived although its answer was lost.
int sameFood(KeptLog log, List<Map<String, dynamic>> diary) {
  final [code, grams as num] = (log['items'] as List).first as List;
  return diary.where((r) => r['meal'] == log['meal'] && r['food_code'] == code && ((r['grams'] as num) - grams).abs() < 0.06).length;
}

bool foodArrived(KeptLog log, int now) => log['before'] != null && now > (log['before'] as int);

final _store = KeptStore('offline_logs');
final _refused = <KeptLog>[]; // what the server turned down

Future<List<KeptLog>> loadKeptLogs(String uid) => _store.load(uid);

/// Something still waits on the phone.
bool get logsWaiting => _store.rows.any((r) => r['sent'] != true);

/// Today's check-in as the phone has it, while it waits.
Future<Map<String, dynamic>?> keptCheckIn(String uid, String day) async {
  final r = (await loadKeptLogs(uid)).where((r) => r['kind'] == 'checkin' && r['day'] == day).firstOrNull;
  return (r?['answers'] as Map?)?.cast<String, dynamic>();
}

/// Keeps [log] on the phone and sends it. False when the server turned it down; a missing connection is no failure.
/// Waits a moment for the answer, so what is read next has the log; not when an earlier one is still on its way.
Future<bool> saveLog(String uid, KeptLog log) async {
  final id = DateTime.now().microsecondsSinceEpoch, busy = _sending != null;
  await _store.save(uid, keepLog(await loadKeptLogs(uid), {...log, 'id': id}));
  final run = sendKeptLogs(uid);
  if (!busy) await run.timeout(const Duration(seconds: 2), onTimeout: () => false);
  final mine = _refused.where((r) => r['id'] == id).toList();
  _refused.removeWhere(mine.contains);
  return mine.isEmpty;
}

/// Names, once, what the account did not take after it had waited on the phone.
String? refusedLine() {
  if (_refused.isEmpty) return null;
  const names = {'workout': 'a workout', 'checkin': 'a check-in', 'food': 'a meal', 'habit': 'a tick', 'water': 'a drink'};
  final what = {for (final r in _refused) '${names[r['kind']]} of ${r['day']}'}.join(', ');
  _refused.clear();
  return 'Not saved: $what. Please add it again.';
}

/// Takes the workout of [day] off the phone, for when it is removed. True when the account may not have it.
Future<bool> dropKeptWorkout(String uid, String day) async {
  await _sending; // one on its way arrives first; then it can be removed
  final kept = await loadKeptLogs(uid);
  bool it(KeptLog r) => r['kind'] == 'workout' && r['day'] == day;
  await _store.save(uid, [for (final r in kept) if (!it(r)) r]);
  return kept.any((r) => it(r) && r['sent'] != true);
}

/// Takes a drink off the phone again. True when it was still waiting there.
Future<bool> dropKeptWater(String uid, String at) async {
  await _sending;
  final kept = await loadKeptLogs(uid);
  await _store.save(uid, [for (final r in kept) if (r['at'] != at) r]);
  return kept.any((r) => r['at'] == at);
}

/// With the account's other offline data: on sign-out, session loss and account deletion.
Future<void> clearKept() async {
  _refused.clear();
  await _store.clear();
  await clearKeptSets();
  await clearOpenSession();
}

/// An open workout belongs to who started it: the next person on this phone must not see "Continue", nor these ticks.
Future<void> clearOpenSession() async {
  const keys = {'session_started', 'session_ticks', 'session_run_cut', 'run_clock'};
  for (final k in prefs.getKeys().where((k) => keys.contains(k) || k.startsWith('short_session:') || k.startsWith('full_session:')).toList()) {
    await prefs.remove(k);
  }
}

/// Sends everything that waits: sets first, then the logs. True when nothing is left.
Future<bool> sendKept(String uid) async {
  final sets = await sendKeptSets(uid);
  return await sendKeptLogs(uid) && sets;
}

Future<bool>? _sending;

/// Sends the waiting logs. True when nothing is left to send. Never throws; one run at a time.
Future<bool> sendKeptLogs(String uid) => _sending ??= _send(uid).whenComplete(() => _sending = null);

Future<bool> _send(String uid) async {
  try {
    while (true) {
      final log = (await loadKeptLogs(uid)).where((r) => r['sent'] != true).firstOrNull;
      if (log == null) return true;
      try {
        if (!await _sendOne(uid, log)) continue; // it was changed first: take it from the list again
      } on PostgrestException catch (e) {
        // A log the database can never take must not hold back the others.
        if (!RegExp('^(2[23]|P0)').hasMatch(e.code ?? '')) rethrow;
        _refused.add(log);
        await _replace(uid, log, null);
        continue;
      }
      await _replace(uid, log, log['kind'] == 'workout' ? {...log, 'sent': true} : null);
    }
  } catch (_) {
    return false;
  }
}

/// [log] replaced in the list as it is now; one that was changed or removed meanwhile is another map, and stays.
Future<void> _replace(String uid, KeptLog log, KeptLog? by) async {
  if (_store.uid != uid) throw StateError('signed out meanwhile');
  await _store.save(uid, [for (final r in _store.rows) if (!identical(r, log)) r else ?by]);
}

Future<bool> _sendOne(String uid, KeptLog log) async {
  const wait = Duration(seconds: 8);
  final day = log['day'] as String;
  switch (log['kind']) {
    case 'workout':
      final said = {for (final k in const ['rpe', 'notes']) k: ?log[k]};
      final table = supabase.from('workout_logs');
      final there = await table.select('id').eq('user_id', uid).eq('performed_on', day).limit(1).timeout(wait);
      if (there.isEmpty && log['goal'] != null) {
        await table.insert({'user_id': uid, 'performed_on': day, 'goal': log['goal'], 'duration_min': ?log['minutes'], ...said}).timeout(wait);
      } else if (said.isNotEmpty) {
        await table.update(said).eq('user_id', uid).eq('performed_on', day).timeout(wait);
      }
    case 'checkin':
      // Unanswered questions are sent as null, so clearing an answer clears it.
      await supabase.from('daily_checkins').upsert({'day': day, ...log['answers'] as Map, 'updated_at': utcNow()}, onConflict: 'user_id,day').timeout(wait);
    case 'habit':
      final table = supabase.from('habit_logs');
      log['on'] == true
          ? await table.upsert({'day': day, 'habit': log['habit']}, onConflict: 'user_id,day,habit', ignoreDuplicates: true).timeout(wait)
          : await table.delete().eq('user_id', uid).eq('day', day).eq('habit', log['habit'] as String).timeout(wait);
    case 'water':
      final table = supabase.from('water_intake');
      if ((await table.select('id').eq('user_id', uid).eq('taken_at', log['at'] as String).limit(1).timeout(wait)).isEmpty) {
        await table.insert({'ml': log['ml'], 'taken_at': log['at']}).timeout(wait);
      }
    case 'food':
      final diary = await supabase.from('food_log').select('meal, food_code, grams').eq('user_id', uid).eq('day', day).timeout(wait);
      final now = sameFood(log, diary);
      if (foodArrived(log, now)) return true;
      if (log['before'] == null) {
        await _replace(uid, log, {...log, 'before': now}); // on the phone before the first try
        return false;
      }
      await supabase.from('food_log').insert([for (final [code, grams] in log['items'] as List) {'day': day, 'meal': log['meal'], 'food_code': code, 'grams': grams}]).timeout(wait);
  }
  return true;
}
