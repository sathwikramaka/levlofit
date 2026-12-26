// The last dashboard data the server sent, kept on the phone so the plan, today's session and the move guides still
// open without a connection. Read-only: a log needs the server (no stale or duplicate writes), except a workout and its
// sets, a check-in and a planned meal eaten, which wait on the phone (kept_sets.dart, kept_logs.dart).
//
// It holds health data (weight, measurements, plan, health flags), so it lives in the platform's secure store (Android
// Keystore-backed AES, iOS Keychain), the same one as the sign-in session (secure_session.dart), never in plain
// SharedPreferences. One copy per phone, tagged with the account it belongs to: a read for any other account, a copy
// older than [offlineMaxAge], a different format version or anything that fails to decrypt or parse is deleted and
// reads as none. Cleared on sign-out, account switch, session loss and account deletion (main.dart, account.dart).
import 'dart:convert';

import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:supabase_flutter/supabase_flutter.dart' show AuthException, AuthRetryableFetchException, PostgrestException;

import 'main.dart';

const _key = 'offline_dashboard';
const offlineDiet = 'offline_diet'; // the Diet tab's foods and choices, a copy of its own

/// How long the server may take before the saved copy opens: on a weak network the plan is there in seconds, and fresh
/// data takes its place when it comes.
const savedCopyAfter = Duration(seconds: 2);
const _version = 1;

/// How long a saved copy may still be shown offline. Older plans and logs are more misleading than helpful.
const offlineMaxAge = Duration(days: 14);

/// Whether [e] is the server's own answer rather than no connection. A session older than an hour is renewed before the
/// first request; without internet that renewal fails as an [AuthRetryableFetchException], which is no answer.
bool serverAnswered(Object e) => e is PostgrestException || (e is AuthException && e is! AuthRetryableFetchException);

FlutterSecureStorage offlineStore = const FlutterSecureStorage();

/// Saves [rows] (plain JSON from Supabase) for [uid], with the time they were read. Replaces any other account's copy.
Future<void> saveOfflineRows(String uid, Map<String, Object?> rows, {String key = _key}) async {
  try {
    await offlineStore.write(
      key: key,
      value: jsonEncode({'v': _version, 'uid': uid, 'at': DateTime.now().toUtc().toIso8601String(), 'rows': rows}),
    );
  } catch (_) {} // a full or broken store only loses the offline copy
}

/// The saved rows for [uid] and when they were read, or null when there is no usable copy for this account.
Future<({DateTime at, Map<String, dynamic> rows})?> readOfflineRows(String uid, {DateTime? now, String key = _key}) async {
  try {
    final raw = await offlineStore.read(key: key);
    if (raw == null) return null;
    final j = jsonDecode(raw) as Map<String, dynamic>;
    final at = DateTime.parse(j['at'] as String).toLocal();
    final age = (now ?? DateTime.now()).difference(at);
    if (j['v'] == _version && j['uid'] == uid && !age.isNegative && age <= offlineMaxAge) {
      return (at: at, rows: (j['rows'] as Map).cast<String, dynamic>());
    }
  } catch (_) {} // undecryptable (key lost), corrupt or wrong shape: fall through and drop it
  await clearOfflineRows();
  return null;
}

/// Rows that wait on this phone, for one account at a time: from the encrypted store the first time, then from memory.
class KeptStore {
  KeptStore(this._name);
  final String _name;
  String? uid; // whose [rows] these are
  List<Map<String, dynamic>> rows = const [];

  /// Not by [readOfflineRows]: what waits here never gets too old to send, and nothing here may cost the saved plan.
  Future<List<Map<String, dynamic>>> load(String of) async {
    if (uid != of) {
      final saved = await _read(of);
      if (uid != of) {
        rows = saved;
        uid = of;
      }
    }
    return rows;
  }

  Future<List<Map<String, dynamic>>> _read(String of) async {
    try {
      final j = jsonDecode(await offlineStore.read(key: _name) ?? '{}') as Map;
      if (j['v'] == _version && j['uid'] == of) return [for (final r in (j['rows'] as Map)['sets'] as List) Map<String, dynamic>.from(r as Map)];
    } catch (_) {} // undecryptable or corrupt: the next save replaces it
    return const [];
  }

  Future<void> save(String of, List<Map<String, dynamic>> now) {
    rows = now;
    return saveOfflineRows(of, {'sets': now}, key: _name);
  }

  Future<void> clear() async {
    uid = null;
    rows = const [];
    await offlineStore.delete(key: _name).catchError((_) {});
  }
}

Future<bool> hasOfflineRows(String uid) async => await readOfflineRows(uid) != null;

/// Removes the offline copy from this phone, plus any plain-text copy an older version left in SharedPreferences.
Future<void> clearOfflineRows() async {
  for (final key in const [_key, offlineDiet]) {
    try {
      await offlineStore.delete(key: key);
    } catch (_) {}
  }
  for (final k in prefs.getKeys().where((k) => k.startsWith('offline_dashboard_')).toList()) {
    await prefs.remove(k);
  }
}
