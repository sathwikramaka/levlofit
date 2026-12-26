/// Today's sets as the phone has them. Each set is kept here first, so it ticks at once, and then sent. Without a signal
/// (a basement gym) it goes at the next chance: with the next set, when a session opens or ends, and when the app loads.
/// Rows look like set_logs, plus `sent`.
library;

import 'package:supabase_flutter/supabase_flutter.dart' show PostgrestException;

import 'main.dart';
import 'offline_cache.dart';

typedef KeptSet = Map<String, dynamic>;

bool _same(KeptSet a, KeptSet b) => a['performed_on'] == b['performed_on'] && a['exercise_id'] == b['exercise_id'] && a['set_no'] == b['set_no'];

/// [kept] with [set] added. Sent sets of other days have done their work and go.
List<KeptSet> keepSet(List<KeptSet> kept, KeptSet set) => [
      for (final r in kept)
        if (!_same(r, set) && (r['sent'] != true || r['performed_on'] == set['performed_on'])) r,
      set,
    ];

/// [kept] without the sets of a move from [from] on, as an undo removes them.
List<KeptSet> dropSets(List<KeptSet> kept, String day, String id, int from) => [
      for (final r in kept)
        if (!(r['performed_on'] == day && r['exercise_id'] == id && (r['set_no'] as int) >= from)) r,
    ];

/// What the account needs for a kept set. One it already has is not added again (a slow answer can hide that it arrived);
/// one with other numbers is an earlier try at the same set, so the phone's set takes its place.
({bool add, List<Object?> remove}) sendPlan(KeptSet set, List<KeptSet> account) {
  final there = [for (final a in account) if (_same(a, set)) a];
  bool equal(KeptSet a) => a['reps'] == set['reps'] && a['kg'] == set['kg'];
  return (add: !there.any(equal), remove: [for (final a in there) if (!equal(a)) a['id']]);
}

const _key = 'offline_sets';
String? _uid; // whose sets [_kept] are
List<KeptSet> _kept = const [];

/// This account's kept sets, from the phone's encrypted store the first time and from memory after that.
Future<List<KeptSet>> loadKeptSets(String uid) async {
  if (_uid != uid) {
    final saved = await readOfflineRows(uid, key: _key);
    if (_uid != uid) {
      _kept = [for (final r in (saved?.rows['sets'] as List?) ?? const []) Map<String, dynamic>.from(r as Map)];
      _uid = uid;
    }
  }
  return _kept;
}

Future<void> _save(String uid, List<KeptSet> kept) {
  _kept = kept;
  return saveOfflineRows(uid, {'sets': kept}, key: _key);
}

Future<void> addKeptSet(String uid, KeptSet set) async => _save(uid, keepSet(await loadKeptSets(uid), set));
Future<void> dropKeptSets(String uid, String day, String id, int from) async => _save(uid, dropSets(await loadKeptSets(uid), day, id, from));

/// With the account's other offline data: on sign-out, session loss and account deletion.
Future<void> clearKeptSets() async {
  _uid = null;
  _kept = const [];
  await offlineStore.delete(key: _key).catchError((_) {});
}

Object? _refused;

/// Why the server turned a set down since the last call, so the workout can say so; null when it took them all.
Object? takeRefusedSet() {
  final e = _refused;
  _refused = null;
  return e;
}

Future<bool>? _sending;

/// Sends what is still on the phone. True when nothing is left to send. Never throws; one run at a time.
Future<bool> sendKeptSets(String uid) => _sending ??= _send(uid).whenComplete(() => _sending = null);

Future<bool> _send(String uid) async {
  const wait = Duration(seconds: 8);
  try {
    while (true) {
      final waiting = [for (final r in await loadKeptSets(uid)) if (r['sent'] != true) r];
      if (waiting.isEmpty) return true;
      final days = {for (final r in waiting) r['performed_on'] as String}.toList();
      final account = await supabase.from('set_logs').select('id, performed_on, exercise_id, set_no, reps, kg').eq('user_id', uid).inFilter('performed_on', days).timeout(wait);
      for (final r in waiting) {
        final plan = sendPlan(r, account);
        try {
          if (plan.add) await supabase.from('set_logs').insert({...r}..remove('sent')).timeout(wait);
        } on PostgrestException catch (e) {
          // A row the database can never take must not hold back the others.
          if (!RegExp('^2[23]').hasMatch(e.code ?? '')) rethrow;
          _refused = e;
          continue;
        }
        if (plan.remove.isNotEmpty) await supabase.from('set_logs').delete().inFilter('id', plan.remove).timeout(wait);
      }
      if (_uid != uid) return false; // signed out meanwhile
      // From the list as it is now: a set may have been added, undone or corrected meanwhile (maps compare by identity).
      await _save(uid, [for (final r in _kept) waiting.contains(r) ? {...r, 'sent': true} : r]);
    }
  } catch (_) {
    return false;
  }
}
