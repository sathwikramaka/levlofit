import 'package:flutter/services.dart';

const _channel = MethodChannel('levlofit/country');

/// The country the phone's mobile network reports ("IN"), so Levlofit AI's emergency reply names the right number. No
/// location permission. Not the language setting: many phones in India are set to English (United States). Null on the
/// web, on iOS and without a network or SIM; the server then gives India's numbers "or your local emergency number".
Future<String?> phoneCountry() async {
  try {
    final c = (await _channel.invokeMethod<String>('country'))?.toUpperCase();
    return c != null && RegExp(r'^[A-Z]{2}$').hasMatch(c) ? c : null;
  } catch (_) {
    return null;
  }
}
