// Owner request 2026-12-22: day one offers an optional build question in the person's own words, "skinny fat" included,
// with the same values the database and the plan engine accept (profiles.body_type).
import 'package:flutter_test/flutter_test.dart';
import 'package:levlo/onboarding.dart';

void main() {
  test('build options match profiles.body_type and name skinny fat plainly', () {
    expect(buildOptions.keys.toSet(), {'lean', 'average', 'extra_fat', 'muscular', 'slim_soft'});
    expect(buildOptions['slim_soft']!.$1, contains('skinny fat'));
    for (final (title, _) in buildOptions.values) {
      expect(title.toLowerCase(), isNot(matches(RegExp('ecto|meso|endo'))));
    }
  });
}
