import 'package:flutter_test/flutter_test.dart';
import 'package:levlo/account.dart' show forgetPersonalChoices;
import 'package:levlo/level_up.dart' show challengeStartKey;
import 'package:levlo/main.dart' show prefs;
import 'package:shared_preferences/shared_preferences.dart';

void main() {
  test('the next person on this phone sees none of the last one\'s choices', () async {
    SharedPreferences.setMockInitialValues({'goal_weight_kg': 70.0, 'supp_not_for_me': ['creatine'], challengeStartKey: '2026-12-01', 'nudge_meals:someone': '{}', 'theme_mode': 'dark'});
    prefs = await SharedPreferences.getInstance();
    await forgetPersonalChoices();
    expect(prefs.getKeys(), {'theme_mode'}, reason: 'the phone\'s own settings stay');
  });
}
