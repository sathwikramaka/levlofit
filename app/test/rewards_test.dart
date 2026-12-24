import 'package:flutter_test/flutter_test.dart';
import 'package:levlo/rewards.dart';

void main() {
  final today = DateTime(2026, 10, 14);
  DateTime ago(int n) => DateTime(today.year, today.month, today.day - n);

  // train: done today and 4 days back; water: done 1 to 6 days back (not yet today).
  final tasks = <String, bool Function(DateTime)>{
    'train': (d) => !d.isBefore(ago(4)),
    'water': (d) => d.isBefore(today) && !d.isBefore(ago(6)),
    'sleep': (d) => true,
  };

  test('a day is complete only when every chosen task is done', () {
    expect(dayComplete(tasks, {'train', 'water'}, ago(1)), isTrue);
    expect(dayComplete(tasks, {'train', 'water'}, today), isFalse); // water not done yet
    expect(dayComplete(tasks, {'train'}, today), isTrue);
    expect(dayComplete(tasks, {}, today), isFalse); // nothing chosen never counts
    expect(dayComplete(tasks, {'gone'}, today), isFalse); // unknown task ids are ignored
    expect(dayComplete(tasks, {'train', 'gone'}, today), isTrue);
  });
}
