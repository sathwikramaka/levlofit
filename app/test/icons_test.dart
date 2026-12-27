import 'package:flutter_test/flutter_test.dart';
import 'package:levlo/icons.dart';

// Every icon has a filled twin.
void main() {
  test('every Levlofit icon has a filled twin in the Fill font', () {
    for (final i in [LvIcons.drop, LvIcons.forkKnife, LvIcons.sneakerMove, LvIcons.medal, LvIcons.house, LvIcons.barbell]) {
      expect(LvIcons.filled(i).fontFamily, 'PhosphorFill');
      expect(LvIcons.filled(i).codePoint, i.codePoint);
    }
  });
}
