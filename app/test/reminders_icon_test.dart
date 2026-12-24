import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:levlo/reminders.dart' show notificationIcon;

void main() {
  // Named only from Dart: a missing or shrunk file means no notification at all, or an empty square.
  test('the notification icon is a drawable of its own and is kept in release builds', () {
    const res = 'android/app/src/main/res';
    expect(File('$res/drawable/$notificationIcon.xml').readAsStringSync(), contains('<vector'));
    expect(File('$res/raw/keep.xml').readAsStringSync(), contains('@drawable/$notificationIcon'));
  });
}
