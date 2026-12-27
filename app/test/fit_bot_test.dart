// The coach's robot is awake: it blinks and looks around by itself, starts and ends every move standing still, and holds
// still with reduced motion or in the background.
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:levlo/coach_chat.dart';
import 'package:levlo/main.dart' show themeMode;

void main() {
  test('every move starts and ends standing still, and a blink shuts the eyes', () {
    for (final act in BotAct.values) {
      expect(botPose(act, 0), (open: 1, look: 0, dip: 0, glow: 0));
      expect(botPose(act, 1), (open: 1, look: 0, dip: 0, glow: 0));
      final near = botPose(act, 0.999);
      expect(near.look.abs() + near.dip.abs() + (1 - near.open), lessThan(0.05), reason: '$act must not jump at its end');
    }
    expect(botPose(BotAct.blink, 0.5).open, closeTo(0, 0.01));
    expect(botPose(BotAct.lookLeft, 0.5).look, lessThan(-2));
    expect(botPose(BotAct.lookRight, 0.5).look, greaterThan(2));
  });

  Widget app({bool still = false}) => MaterialApp(home: MediaQuery(data: MediaQueryData(disableAnimations: still), child: const Center(child: FitBot(size: 48))));

  testWidgets('it moves by itself, and rests in between', (tester) async {
    await tester.pumpWidget(app());
    expect(tester.hasRunningAnimations, isFalse);
    await tester.pump(const Duration(seconds: 5));
    expect(tester.hasRunningAnimations, isTrue);
    await tester.pump(const Duration(milliseconds: 100));
    await tester.pump(const Duration(milliseconds: 500));
    await tester.pump();
    expect(tester.hasRunningAnimations, isFalse, reason: 'between two moves no frame is drawn');
    await tester.pumpWidget(const SizedBox()); // leaves no timer behind
  });

  testWidgets('it holds still with reduced motion and in the background', (tester) async {
    await tester.pumpWidget(app(still: true));
    await tester.pump(const Duration(seconds: 10));
    expect(tester.hasRunningAnimations, isFalse);
    await tester.pumpWidget(app());
    tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.inactive);
    await tester.pump(const Duration(seconds: 10));
    expect(tester.hasRunningAnimations, isFalse);
    tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.resumed);
    await tester.pump(const Duration(seconds: 5));
    expect(tester.hasRunningAnimations, isTrue);
    await tester.pumpWidget(const SizedBox());
  });

  test('the app follows the phone until the person picks a theme', () => expect(themeMode.value, ThemeMode.system));
}
