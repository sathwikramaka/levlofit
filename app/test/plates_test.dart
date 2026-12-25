import 'package:flutter_test/flutter_test.dart';
import 'package:levlo/plates.dart';

void main() {
  test('plates per side, heaviest first; what cannot be made is reported', () {
    expect(platesPerSide(60).plates, [20.0]);
    expect(platesPerSide(102.5).plates, [25.0, 15.0, 1.25]);
    expect(platesPerSide(20).plates, isEmpty);
    expect(platesPerSide(15).plates, isEmpty, reason: 'lighter than the bar');
    expect(platesPerSide(61).left, 1.0);
    expect(platesPerSide(50, bar: 15).plates, [15.0, 2.5]);
  });
}
