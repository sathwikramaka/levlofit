// The Android home screen widget (android/.../TodayWidget.kt) shows two lines the app writes here: today's session
// and the week so far. It reads them from shared_preferences, so nothing leaves the phone.
import 'dart:io' show Platform;

import 'package:flutter/foundation.dart' show kIsWeb;
import 'package:flutter/services.dart';

import 'main.dart' show prefs;

const _channel = MethodChannel('levlofit/widget');

/// The widget's two lines for a day.
({String today, String week}) widgetLines({required String? session, required bool done, int? minutes, required int doneThisWeek, required int perWeek, required int weeksKept}) => (
      today: session == null ? (done ? 'Extra session, done' : 'Rest day') : done ? '$session, done' : [session, if (minutes != null) '$minutes min'].join('  ·  '),
      week: '$doneThisWeek of $perWeek sessions this week${weeksKept > 0 ? ', $weeksKept ${weeksKept == 1 ? 'week' : 'weeks'} kept' : ''}',
    );

/// Saves the lines and redraws the widget when they changed. Android only.
Future<void> updateHomeWidget(({String today, String week}) lines) async {
  if (kIsWeb || !Platform.isAndroid) return; // the real platform: widget tests run on the desktop host
  final day = DateTime.now().toIso8601String().substring(0, 10);
  if (prefs.getString('widget_today') == lines.today && prefs.getString('widget_week') == lines.week && prefs.getString('widget_day') == day) return;
  await prefs.setString('widget_today', lines.today);
  await prefs.setString('widget_week', lines.week);
  await prefs.setString('widget_day', day); // the widget shows its lines on this day only
  await _redraw();
}

const _gameKeys = ['widget_level', 'widget_rank', 'widget_into', 'widget_need', 'widget_streak', 'widget_lit', 'widget_game_day'];

/// The streak and level for both widgets (TodayWidget's bottom row and the small StreakWidget), redrawn only when they
/// change. [day] is the server's "today", so a flame lit yesterday shows unlit until the next sync. Android only.
Future<void> updateWidgetGame({required int level, required String rank, required int into, required int need, required int streak, required bool lit, required String day}) async {
  if (kIsWeb || !Platform.isAndroid) return;
  final values = <String, Object>{'widget_level': level, 'widget_rank': rank, 'widget_into': into, 'widget_need': need, 'widget_streak': streak, 'widget_lit': lit, 'widget_game_day': day};
  if (values.entries.every((e) => prefs.get(e.key) == e.value)) return;
  for (final e in values.entries) {
    final v = e.value;
    await (v is int ? prefs.setInt(e.key, v) : v is bool ? prefs.setBool(e.key, v) : prefs.setString(e.key, v as String));
  }
  await _redraw();
}

/// Empties the widget, on sign-out and account deletion.
Future<void> clearHomeWidget() async {
  if (kIsWeb || !Platform.isAndroid) return;
  for (final k in ['widget_today', 'widget_week', 'widget_day', ..._gameKeys]) {
    await prefs.remove(k);
  }
  await _redraw();
}

Future<void> _redraw() async {
  try {
    await _channel.invokeMethod<void>('refresh');
  } on PlatformException catch (_) {} on MissingPluginException catch (_) {} // no widget host: nothing to redraw
}
