import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:levlo/country.dart';

void main() {
  final messenger = TestWidgetsFlutterBinding.ensureInitialized().defaultBinaryMessenger;
  const channel = MethodChannel('levlofit/country');

  test('the network country is sent as two capital letters; anything else, or no phone, is null', () async {
    for (final (said, want) in [('in', 'IN'), ('us', 'US'), ('', null), (null, null), ('310', null)]) {
      messenger.setMockMethodCallHandler(channel, (_) async => said);
      expect(await phoneCountry(), want, reason: '$said');
    }
    messenger.setMockMethodCallHandler(channel, null);
    expect(await phoneCountry(), isNull);
  });
}
