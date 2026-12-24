import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:levlo/exercises.dart';

// Found on 2026-12-24: the workout screen kept showing the squat on every later move, because the picture was
// reused while the next one loaded.
void main() {
  testWidgets('a new move never shows the last move\'s picture', (tester) async {
    Widget show(String id) => MaterialApp(home: ExerciseGif(null, id: id));
    await tester.pumpWidget(show('qXTaZnJ'));
    final first = tester.state(find.byType(Image));
    await tester.pumpWidget(show('EIeI8Vf'));
    expect(tester.state(find.byType(Image)), isNot(same(first)));
  });
}
