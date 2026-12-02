// A run day's strength add-on goes before the run: lift first, then run (Eddens 2018, Murlasits 2018). It used to follow
// the run. Found in the audit of 2026-12-02 (finding 5), done 2026-12-03.
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:levlo/session.dart';

AddOnBlock _block(String kind, List<String> ids) => (name: kind == 'strength' ? 'Strength' : 'Running', goal: kind, kind: kind, level: 1, ids: ids, minutes: 12);

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  GoogleFonts.config.allowRuntimeFetching = false;

  test('only a strength add-on with moves, and only before a run session', () {
    final strength = _block('strength', ['yn8yg1r', 'SpYC0Kp']);
    final run = _block('endurance', ['ealLwvX', 'oLrKqDH']);
    expect(liftFirstBlocks('endurance', [run, strength]), [strength]);
    expect(liftFirstBlocks('endurance', [run]), isEmpty);
    expect(liftFirstBlocks('endurance', [_block('strength', const [])]), isEmpty, reason: 'nothing to lift');
    for (final kind in ['strength', 'skill', 'hybrid', 'mobility']) {
      expect(liftFirstBlocks(kind, [strength]), isEmpty, reason: '$kind main session: the order is as it was');
    }
  });

  group('the session screen', () {
    const runIds = ['ealLwvX', 'oLrKqDH', 'bJYHBIN', '0mB6wHO'];
    const liftIds = ['yn8yg1r', 'SpYC0Kp'];

    Future<void> open(WidgetTester tester, {required String kind, required List<String> main, required List<AddOnBlock> blocks}) async {
      tester.view.physicalSize = const Size(390, 2600) * 3;
      tester.view.devicePixelRatio = 3;
      addTearDown(tester.view.reset);
      final ids = [...main, for (final b in blocks) ...b.ids];
      final rows = {for (final id in ids) id: {'id': id, 'name': 'move $id', 'gif_url': 'https://media.invalid/$id.gif', 'target_muscles': <String>[]}};
      await tester.pumpWidget(MaterialApp(home: SessionScreen(title: 'Day', kind: kind, ids: main, level: 1, blocks: blocks, moves: (x) async => resolveMoves(x, rows))));
      await tester.pump(const Duration(seconds: 2));
    }

    // The name the screen shows for a move (the guide's, else the row's).
    double top(WidgetTester tester, String id) => tester.getTopLeft(find.text(moveName({'id': id, 'name': 'move $id'})).first).dy;

    testWidgets('a run with a strength add-on lists the lifts first, then the run, and says why', (tester) async {
      await open(tester, kind: 'endurance', main: runIds, blocks: [_block('strength', liftIds)]);
      expect(find.text(liftFirstNotice), findsOneWidget);
      expect(find.text('MAIN SESSION'), findsNothing);
      expect(find.text('THEN  ·  MAIN SESSION'), findsOneWidget);
      expect(top(tester, 'yn8yg1r'), lessThan(top(tester, 'SpYC0Kp')));
      expect(top(tester, 'SpYC0Kp'), lessThan(top(tester, 'oLrKqDH')), reason: 'both lifts come before the run');
      expect(top(tester, 'ealLwvX'), lessThan(top(tester, 'oLrKqDH')), reason: 'the run session keeps its own order');
      expect(tester.getTopLeft(find.text('THEN  ·  MAIN SESSION')).dy, greaterThan(top(tester, 'SpYC0Kp')));
      expect(find.textContaining('ADD-ON'), findsOneWidget, reason: 'the strength add-on keeps its header, above its moves');
      expect(tester.getTopLeft(find.textContaining('ADD-ON')).dy, lessThan(top(tester, 'yn8yg1r')));
    });

    testWidgets('control: a strength session with a run add-on is as before, the run last', (tester) async {
      await open(tester, kind: 'strength', main: liftIds, blocks: [_block('endurance', ['ealLwvX', 'oLrKqDH'])]);
      expect(find.text(liftFirstNotice), findsNothing);
      expect(find.text('MAIN SESSION'), findsOneWidget);
      expect(find.text('THEN  ·  MAIN SESSION'), findsNothing);
      expect(top(tester, 'yn8yg1r'), lessThan(top(tester, 'oLrKqDH')));
    });

    testWidgets('a run with only a run add-on, or none, is unchanged', (tester) async {
      await open(tester, kind: 'endurance', main: runIds, blocks: const []);
      expect(find.text(liftFirstNotice), findsNothing);
      expect(find.text('MAIN SESSION'), findsOneWidget);
    });
  });
}
