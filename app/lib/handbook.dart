// The Handbook: chapter list with search, and a reader that draws each chapter from visual blocks.
// Content lives in handbook_chapters.blocks (built by data/handbook_book/build.py). Every number there is cited.
// Book chapters (data/handbook_book/build.py) are long reading: h2, h3, p, list, note and rows blocks.
import 'dart:convert';
import 'dart:math' as math;

import 'package:flutter/gestures.dart';
import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';

import 'game.dart' show markChapterRead;
import 'motion_widgets.dart' show EmptyArt, EmptyState, Skeleton;
import 'icons.dart';
import 'main.dart';
import 'supplement_guide.dart';
import 'tab_names.dart';
import 'theme.dart';

typedef _Json = Map<String, dynamic>;

// DESIGN.md success token; the theme has no slot for it.
Color _success(BuildContext context) => successColor(context);

/// Book volumes are numbered in Roman numerals (Volume I); the short chapters use Part A to E.
String partLabel(String part) => RegExp(r'^[IVX]+$').hasMatch(part) ? 'Volume $part' : 'Part $part';

class HandbookScreen extends StatefulWidget {
  const HandbookScreen({super.key, this.leading});
  final Widget? leading; // the app menu when shown as a tab

  @override
  State<HandbookScreen> createState() => _HandbookScreenState();
}

class _HandbookScreenState extends State<HandbookScreen> {
  final _search = TextEditingController();
  late Future<List<_Json>> _chapters = _load();
  String _query = '';

  Map<int, String>? _text; // chapter text, read once on the first search (about 300 KB, so not on every open)
  bool _textLoading = false;

  /// The chapter list (77 rows); searching filters it on the phone as they type.
  Future<List<_Json>> _load() async => List<_Json>.from(
      await supabase.from('handbook_chapters').select('id, part, part_title, title, summary, minutes').order('id', ascending: true)); // postgrest-dart defaults to descending

  void _run(String q) {
    if (q == _query) return;
    setState(() => _query = q);
    if (q.trim().isNotEmpty && _text == null && !_textLoading) _loadText();
  }

  /// The chapters' text for search. Until it arrives (or if it cannot load) titles and summaries are still searched.
  Future<void> _loadText() async {
    _textLoading = true;
    try {
      final rows = await supabase.from('handbook_chapters').select('id, body_md');
      if (mounted) setState(() => _text = {for (final r in rows) r['id'] as int: r['body_md'] as String? ?? ''});
    } catch (_) {
      // Offline: title and summary matches only; the next search tries again.
    } finally {
      _textLoading = false;
    }
  }

  @override
  void dispose() {
    _search.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final t = Theme.of(context).textTheme;
    final muted = Theme.of(context).colorScheme.onSurfaceVariant;
    return Scaffold(
      appBar: AppBar(leading: widget.leading, title: const Text('Handbook')),
      body: ListView(
        padding: const EdgeInsets.fromLTRB(24, 8, 24, 40),
        children: [
          Reveal(child: Text('Know why, not just what.', style: t.headlineMedium)),
          const SizedBox(height: 6),
          Reveal(index: 1, child: Text('Studies are named, and our own coaching practice is labelled. General information from published guidelines, not medical advice and not reviewed by a clinician.', style: t.bodyMedium?.copyWith(color: muted))),
          const SizedBox(height: 20),
          Reveal(
            index: 2,
            child: TextField(
              controller: _search,
              textInputAction: TextInputAction.search,
              onSubmitted: _run,
              onChanged: _run,
              decoration: InputDecoration(
                hintText: 'Search: protein, warm-up, creatine',
                prefixIcon: const Icon(LvIcons.magnifyingGlass, size: 20),
                suffixIcon: _query.isEmpty
                    ? null
                    : IconButton(
                        tooltip: 'Clear search',
                        icon: const Icon(LvIcons.x, size: 18),
                        onPressed: () {
                          _search.clear();
                          _run('');
                        },
                      ),
              ),
            ),
          ),
          const SizedBox(height: 14),
          // Quick reference beside the book: every common supplement, its timing, safe amounts and sources.
          ListTile(
            contentPadding: EdgeInsets.zero,
            title: const Text('Supplement guide'),
            subtitle: Text('${suppGuide.items.length} supplements: what they do, when to take them, how much is safe'),
            trailing: const Icon(LvIcons.caretRight, size: 16),
            onTap: () => Navigator.push(context, MaterialPageRoute<void>(builder: (_) => const SuppGuideScreen())),
          ),
          const Divider(height: 1),
          const SizedBox(height: 24),
          FutureBuilder(
            future: _chapters,
            builder: (context, snap) {
              if (snap.hasError) {
                return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                  const ErrorLine('Could not load the Handbook. Check your connection.'),
                  const SizedBox(height: 12),
                  OutlinedButton(onPressed: () => setState(() { _chapters = _load(); }), child: const Text('Try again')),
                ]);
              }
              if (!snap.hasData) return const Skeleton(cards: 5, lines: 0, cardHeight: 92);
              final rows = searchChapters([for (final r in snap.data!) {...r, 'body_md': _text?[r['id']]}], _query);
              if (rows.isEmpty) return EmptyState(art: EmptyArt.search, text: 'Nothing found for "${_query.trim()}". Try a simpler word.');
              final out = <Widget>[];
              String? part;
              for (final r in rows) {
                if (r['part'] != part) {
                  part = r['part'] as String;
                  out.addAll([
                    if (out.isNotEmpty) const SizedBox(height: 16),
                    Text('${partLabel(part)}, ${(r['part_title'] as String? ?? '')}', style: monoLabel(context)),
                    const SizedBox(height: 10),
                  ]);
                }
                out.addAll([_ChapterTile(r), const Divider(height: 1)]);
              }
              return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: staggered(out));
            },
          ),
        ],
      ),
    );
  }
}

/// The Handbook is written in UK English, so a search typed in US spelling is changed to the UK form first:
/// "periodization" finds "Periodisation", "fiber" finds "fibre", "program" finds "programme". Same rules as the coach's
/// search (supabase/functions/_shared/handbook.ts), minus practise/practice, which the Handbook uses both ways.
String ukSpelling(String text) {
  final rules = <(RegExp, String Function(Match))>[
    (RegExp(r'\b([a-z]{3,})(i|y)z(e|es|ed|ing|ation|ations|er|ers)\b'), (m) => '${m[1]}${m[2]}s${m[3]}'),
    (RegExp(r'\b(colo|flavo|behavio|favo|hono|labo|humo|odo|vigo|neighbo)r(s|ed|ing|ful|less|ite|ites)?\b'), (m) => '${m[1]}ur${m[2] ?? ''}'),
    (RegExp(r'\b([a-z]*)(fib|cent|met|lit)er(s)?\b'), (m) => '${m[1]}${m[2]}re${m[3] ?? ''}'),
    (RegExp(r'\bprogram(s)?\b'), (m) => 'programme${m[1] ?? ''}'),
    (RegExp(r'\ban(emi\w*)\b'), (m) => 'ana${m[1]}'),
    (RegExp(r'\bhem(oglobin)\b'), (m) => 'haem${m[1]}'),
    (RegExp(r'\bestrogen\b'), (m) => 'oestrogen'),
    (RegExp(r'\bpediatric(s)?\b'), (m) => 'paediatric${m[1] ?? ''}'),
    (RegExp(r'\bedema\b'), (m) => 'oedema'),
    (RegExp(r'\bdiarrhea\b'), (m) => 'diarrhoea'),
    (RegExp(r'\baging\b'), (m) => 'ageing'),
    (RegExp(r'\bgray\b'), (m) => 'grey'),
    (RegExp(r'\byogurt(s)?\b'), (m) => 'yoghurt${m[1] ?? ''}'),
    (RegExp(r'\btraveling\b'), (m) => 'travelling'),
  ];
  return rules.fold(text.toLowerCase(), (t, r) => t.replaceAllMapped(r.$1, r.$2));
}

/// Chapters matching every word of [query] in their title, summary or text, title matches first; all chapters, in
/// order, for an empty query. Case and punctuation are ignored, and a word matches its start ("warm" finds "warm-up").
List<Map<String, dynamic>> searchChapters(List<Map<String, dynamic>> rows, String query) {
  String norm(Object? v) => ' ${(v as String? ?? '').toLowerCase().replaceAll(RegExp(r'[^a-z0-9]+'), ' ')} ';
  final words = ukSpelling(norm(query)).split(' ').where((w) => w.isNotEmpty).toList();
  if (words.isEmpty) return rows;
  bool hasAll(String text) => words.every((w) => text.contains(' $w'));
  final head = <Map<String, dynamic>>[], rest = <Map<String, dynamic>>[];
  for (final r in rows) {
    final top = norm('${r['title']} ${r['summary']}');
    if (hasAll(top)) {
      head.add(r);
    } else if (hasAll('$top ${norm(r['body_md'])}')) {
      rest.add(r);
    }
  }
  return [...head, ...rest];
}

class _ChapterTile extends StatelessWidget {
  const _ChapterTile(this.row);
  final _Json row;

  @override
  Widget build(BuildContext context) {
    final t = Theme.of(context).textTheme;
    final c = Theme.of(context).colorScheme;
    return Pressable(
      child: InkWell(
          onTap: () => Navigator.push(context, MaterialPageRoute<void>(builder: (_) => ChapterScreen(id: row['id'] as int, preview: row))),
          child: Padding(
            padding: const EdgeInsets.symmetric(vertical: 16),
            child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
              SizedBox(width: 36, child: _ChapterNumber(id: row['id'] as int, size: 18, color: c.tertiary)),
              Expanded(
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Text(row['title'] as String, style: t.titleMedium),
                  const SizedBox(height: 4),
                  Text(row['summary'] as String? ?? '', style: t.bodySmall?.copyWith(color: c.onSurfaceVariant)),
                  const SizedBox(height: 8),
                  Text('${row['minutes'] ?? 3} min', style: monoLabel(context)),
                ]),
              ),
              Icon(LvIcons.caretRight, size: 18, color: c.onSurfaceVariant),
            ]),
          ),
        ),
    );
  }
}

class ChapterScreen extends StatelessWidget {
  // Opened by id from the chapter list, or by slug from an "Up next" link (slugs never change; ids follow book order).
  const ChapterScreen({super.key, this.id, this.slug, this.preview, @visibleForTesting this.load, @visibleForTesting this.neighbours}) : assert(id != null || slug != null);
  final int? id;
  final String? slug;
  final Map<String, dynamic>? preview; // the list row (title, part, minutes): the opener shows at once while the chapter loads
  final Future<Map<String, dynamic>> Function()? load; // tests only: replaces the database read
  final Future<List<Map<String, dynamic>>> Function(int chapter)? neighbours; // tests only: the chapters either side

  static String label(int? id) => id == null ? 'Chapter' : 'Chapter ${id.toString().padLeft(2, '0')}';

  @override
  Widget build(BuildContext context) {
    final t = Theme.of(context).textTheme;
    final muted = Theme.of(context).colorScheme.onSurfaceVariant;
    // One read serves the title bar and the body. Opened by slug, the chapter number comes from the row.
    final Future<Map<String, dynamic>> future = load?.call() ??
        (id != null
            ? supabase.from('handbook_chapters').select('id, part, part_title, title, summary, minutes, blocks').eq('id', id!).single()
            : supabase.from('handbook_chapters').select('id, part, part_title, title, summary, minutes, blocks').eq('slug', slug!).single());
    return Scaffold(
      appBar: AppBar(
        title: id != null
            ? Text(label(id), style: monoLabel(context))
            : FutureBuilder(future: future, builder: (context, snap) => Text(label(snap.data?['id'] as int?), style: monoLabel(context))),
      ),
      body: FutureBuilder(
        future: future,
        builder: (context, snap) {
          if (snap.hasError) return const Padding(padding: EdgeInsets.all(24), child: ErrorLine('Could not load this chapter. Check your connection.'));
          if (!snap.hasData) {
            final p = preview;
            if (p == null) return const Padding(padding: EdgeInsets.all(24), child: Skeleton(lines: 8));
            // The number flies in from the list (shared element) and the opener stands while the chapter loads.
            return ListView(padding: const EdgeInsets.fromLTRB(24, 11, 24, 48), children: [
              _ChapterOpener(part: p['part'] as String?, partTitle: p['part_title'] as String?, number: p['id'] as int, title: p['title'] as String, meta: '${p['minutes'] ?? 3} min'),
              const SizedBox(height: 22),
              const LinearProgressIndicator(minHeight: 2),
            ]);
          }
          final row = snap.data!;
          final data = jsonDecode(newTabNames(jsonEncode(row['blocks']))) as _Json; // three chapters name a tab
          final sources = (data['sources'] as Map).cast<String, String>();
          final blocks = (data['blocks'] as List).cast<_Json>();
          // jsonb does not keep key order, so number sources by first appearance in the chapter.
          final keys = <String>{
            for (final m in RegExp(r'\{([a-z0-9-]+)\}').allMatches(jsonEncode(blocks))) m[1]!, // book text cites inline
            for (final b in blocks) ...[
              if (b['source'] is String) b['source'] as String,
              for (final i in (b['items'] as List?) ?? const []) if (i is Map && i['source'] is String) i['source'] as String,
            ],
            ...sources.keys,
          }.where(sources.containsKey).toList();
          // Source keys become numbered markers that match the list at the end of the chapter.
          String? cite(Object? key) => key is String && keys.contains(key) ? '[${keys.indexOf(key) + 1}]' : null;
          // Textbook frame (owner request 2026-10-28): chapter opener, numbered figures, takeaways, references.
          final chapter = row['id'] as int? ?? 0;
          var n = 0;
          final figureNo = <_Json, String>{for (final b in blocks) if (figureBlocks.contains(b['t'])) b: '$chapter.${++n}'};
          final lead = blocks.where((b) => b['t'] == 'lead').firstOrNull;
          final takeaways = blocks.where((b) => b['t'] == 'keypoints').toList();
          final next = blocks.where((b) => b['t'] == 'next').toList();
          final body = blocks.where((b) => b != lead && b['t'] != 'keypoints' && b['t'] != 'next').toList();
          final figureCount = figureNo.length;
          final sections = [for (final b in blocks) if (b['t'] == 'h2') b['text'] as String];
          final isBook = sections.isNotEmpty;
          return _ReadingProgress(
            onEnd: load == null ? () => markChapterRead(chapter) : null,
            child: (controller) => ListView(
              controller: controller,
              padding: const EdgeInsets.fromLTRB(24, 8, 24, 48),
              // Long reading stays still: a lazy list would fade each paragraph in again on every scroll.
              children: (isBook ? (List<Widget> w) => w : staggered)([
                _ChapterOpener(
                  part: row['part'] as String?,
                  partTitle: row['part_title'] as String?,
                  number: chapter,
                  title: row['title'] as String,
                  meta: isBook
                      ? '${row['minutes'] ?? 3} min, ${keys.isEmpty ? 'practical guidance' : '${keys.length} ${keys.length == 1 ? 'source' : 'sources'}'}'
                      : '${row['minutes'] ?? 3} min, $figureCount ${figureCount == 1 ? 'figure' : 'figures'}, ${keys.isEmpty ? 'practical guidance' : '${keys.length} ${keys.length == 1 ? 'source' : 'sources'}'}',
                ),
                const SizedBox(height: 22),
                _InThisChapter(
                  lead: lead?['text'] as String? ?? (isBook ? row['summary'] as String? : null),
                  figures: [for (final e in figureNo.entries) (e.value, e.key['title'] as String? ?? '')],
                  sections: sections,
                ),
                const SizedBox(height: 26),
                for (final b in body) ...[
                  figureNo[b] != null ? _Figure(number: figureNo[b]!, child: handbookBlock(context, b, cite)) : handbookBlock(context, b, cite),
                  const SizedBox(height: 24),
                ],
                for (final b in takeaways) ...[handbookBlock(context, b, cite), const SizedBox(height: 24)],
                for (final b in next) ...[handbookBlock(context, b, cite), const SizedBox(height: 24)],
                const Divider(),
                const SizedBox(height: 16),
                Text('References', style: monoLabel(context)),
              const SizedBox(height: 10),
              if (keys.isEmpty && isBook) Text('This chapter is guidance on using the Handbook, so it cites no studies.', style: t.bodySmall?.copyWith(color: muted)),
              if (keys.isNotEmpty && isBook)
                Padding(
                  padding: const EdgeInsets.only(bottom: 12),
                  child: Text('Lines without a number sum up a numbered line of the book, or are coaching practice: sensible, but not proven by a study.', style: t.bodySmall?.copyWith(color: muted)),
                ),
              for (final (i, k) in keys.indexed)
                Padding(
                  padding: const EdgeInsets.only(bottom: 10),
                  child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    SizedBox(width: 32, child: Text('[${i + 1}]', style: monoLabel(context).copyWith(color: Theme.of(context).colorScheme.tertiary))),
                    Expanded(child: Text(sources[k]!, style: t.bodySmall?.copyWith(color: muted))),
                  ]),
                ),
              if (chapter > 0) ...[const SizedBox(height: 24), _ChapterNav(key: ValueKey(chapter), chapter: chapter, neighbours: neighbours)],
              ]),
            ),
          );
        },
      ),
    );
  }
}

/// Previous and Next chapter at the end of a chapter, by book order (ids follow reading order). Each button names its
/// chapter; the first chapter has no Previous and the last no Next. Nothing shows when the read fails.
class _ChapterNav extends StatefulWidget {
  const _ChapterNav({super.key, required this.chapter, this.neighbours});
  final int chapter;
  final Future<List<Map<String, dynamic>>> Function(int chapter)? neighbours;

  @override
  State<_ChapterNav> createState() => _ChapterNavState();
}

class _ChapterNavState extends State<_ChapterNav> {
  late final Future<List<Map<String, dynamic>>> _rows = Future(() => (widget.neighbours ??
      (c) => supabase.from('handbook_chapters').select('id, title').inFilter('id', [c - 1, c + 1]))(widget.chapter));

  @override
  Widget build(BuildContext context) => FutureBuilder(
        future: _rows,
        builder: (context, snap) {
          final rows = snap.data ?? const [];
          Map<String, dynamic>? at(int id) => rows.where((r) => r['id'] == id).firstOrNull;
          final prev = at(widget.chapter - 1), next = at(widget.chapter + 1);
          if (prev == null && next == null) return const SizedBox.shrink();
          final t = Theme.of(context).textTheme;
          Widget button(Map<String, dynamic> r, bool forward) => Expanded(
                child: Semantics(
                  button: true,
                  label: '${forward ? 'Next' : 'Previous'} chapter: ${r['title']}',
                  excludeSemantics: true,
                  child: OutlinedButton(
                    style: OutlinedButton.styleFrom(padding: const EdgeInsets.all(14), alignment: forward ? Alignment.centerRight : Alignment.centerLeft),
                    onPressed: () => Navigator.pushReplacement(context, MaterialPageRoute<void>(builder: (_) => ChapterScreen(id: r['id'] as int))),
                    child: Column(crossAxisAlignment: forward ? CrossAxisAlignment.end : CrossAxisAlignment.start, children: [
                      Row(mainAxisSize: MainAxisSize.min, children: [
                        if (!forward) const Icon(LvIcons.caretLeft, size: 14),
                        Text(forward ? 'Next chapter' : 'Previous chapter', style: monoLabel(context).copyWith(fontSize: 10)),
                        if (forward) const Icon(LvIcons.caretRight, size: 14),
                      ]),
                      const SizedBox(height: 4),
                      Text(r['title'] as String, maxLines: 2, overflow: TextOverflow.ellipsis, textAlign: forward ? TextAlign.right : TextAlign.left, style: t.titleSmall),
                    ]),
                  ),
                ),
              );
          return Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
            if (prev != null) button(prev, false) else const Spacer(),
            const SizedBox(width: 10),
            if (next != null) button(next, true) else const Spacer(),
          ]);
        },
      );
}

/// One chapter block. Public so widget tests can draw blocks without the database.
Widget handbookBlock(BuildContext context, Map<String, dynamic> b, String? Function(Object?) cite) => switch (b['t']) {
        'h2' => _BookHeading(b['text'] as String),
        'h3' => Text(b['text'] as String, style: Theme.of(context).textTheme.titleMedium),
        'p' => _BookText(b['text'] as String, cite),
        'list' => _BookList(b, cite),
        'note' => _BookNote(b, cite),
        'rows' => _BookRows(b, cite),
        'part' => _PartOpener(b),
        'keypoints' => _KeyPoints(b),
        'next' => _UpNext(b),
        'lead' => _Lead(b['text'] as String),
        'rule' => _Note(label: 'Rule', text: b['text'] as String, filled: false),
        'evidence' => _Note(label: 'Evidence', text: b['text'] as String, filled: true, cite: cite(b['source']), grade: b['grade'] as String?),
        'stats' => _Stats(b, cite),
        'steps' => _Steps(b, cite),
        'compare' => _Compare(b, cite),
        'bars' => _Bars(b, cite(b['source'])),
        'scale' => _Scale(b, cite(b['source'])),
        'week' => _Week(b),
        'plate' => _Plate(b, cite(b['source'])),
        'cycle' => _Cycle(b),
        'table' => _Table(b, cite(b['source'])),
        'flow' => _Flow(b, cite(b['source'])),
        'band' => _Band(b, cite(b['source'])),
        _ => Text(b['text'] as String? ?? '', style: Theme.of(context).textTheme.bodyLarge),
      };

// ---------------------------------------------------------------- textbook frame

/// Block types drawn as numbered figures.
const figureBlocks = {'stats', 'steps', 'compare', 'bars', 'scale', 'week', 'plate', 'cycle', 'table', 'flow', 'band'};

/// A thin reading-progress bar over the chapter, driven by its scroll position.
class _ReadingProgress extends StatefulWidget {
  const _ReadingProgress({required this.child, this.onEnd});
  final Widget Function(ScrollController controller) child;
  final VoidCallback? onEnd; // once, when the reader reaches the end (a finished chapter earns EXP)

  @override
  State<_ReadingProgress> createState() => _ReadingProgressState();
}

class _ReadingProgressState extends State<_ReadingProgress> {
  final _controller = ScrollController();
  final _progress = ValueNotifier(0.0);
  bool _ended = false;

  @override
  void initState() {
    super.initState();
    _controller.addListener(() {
      final p = _controller.position;
      _progress.value = p.maxScrollExtent <= 0 ? 1 : (p.pixels / p.maxScrollExtent).clamp(0.0, 1.0);
      // Scrolled through, not just opened: a chapter shorter than the screen never counts.
      if (!_ended && p.maxScrollExtent > 0 && _progress.value >= 0.95) {
        _ended = true;
        widget.onEnd?.call();
      }
    });
  }

  @override
  void dispose() {
    _controller.dispose();
    _progress.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => Column(children: [
        ValueListenableBuilder(
          valueListenable: _progress,
          builder: (_, v, _) => LinearProgressIndicator(value: v, minHeight: 3, backgroundColor: Colors.transparent),
        ),
        Expanded(child: widget.child(_controller)),
      ]);
}

/// The chapter's opening: part, a large chapter number, the title and what it holds.
class _ChapterOpener extends StatelessWidget {
  const _ChapterOpener({required this.part, required this.partTitle, required this.number, required this.title, required this.meta});
  final String? part, partTitle;
  final int number;
  final String title, meta;

  @override
  Widget build(BuildContext context) {
    final t = Theme.of(context).textTheme;
    final c = Theme.of(context).colorScheme;
    final partLine = part == null ? null : (partTitle == null ? partLabel(part!) : '${partLabel(part!)}, $partTitle');
    return Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
      if (partLine != null) Text(partLine, style: monoLabel(context).copyWith(color: c.tertiary)),
      const SizedBox(height: 10),
      Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
        _ChapterNumber(id: number, size: 44, color: c.primary),
        const SizedBox(width: 14),
        Expanded(child: Text(title, style: t.headlineMedium)),
      ]),
      const SizedBox(height: 8),
      Text(meta, style: t.bodySmall?.copyWith(color: c.onSurfaceVariant)),
    ]);
  }
}

/// The chapter number, shared between the list row and the opener so it flies across when a chapter opens.
class _ChapterNumber extends StatelessWidget {
  const _ChapterNumber({required this.id, required this.size, required this.color});
  final int id;
  final double size;
  final Color color;

  @override
  Widget build(BuildContext context) => Hero(
        tag: 'chapter-$id',
        // Text inside a hero needs its own Material, or it flies without a text style.
        child: Material(
          type: MaterialType.transparency,
          child: Text(id.toString().padLeft(2, '0'), style: monoNumber(context, size: size).copyWith(color: color, height: 1)),
        ),
      );
}

/// "In this chapter": the opening idea and the list of figures, like a textbook's chapter preview.
class _InThisChapter extends StatelessWidget {
  const _InThisChapter({required this.lead, required this.figures, this.sections = const []});
  final String? lead;
  final List<(String, String)> figures;
  final List<String> sections;

  @override
  Widget build(BuildContext context) {
    final t = Theme.of(context).textTheme;
    final c = Theme.of(context).colorScheme;
    return Container(
      padding: const EdgeInsets.all(18),
      decoration: BoxDecoration(color: c.surfaceContainerHighest, borderRadius: BorderRadius.circular(20)),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Text('In this chapter', style: monoLabel(context)),
        if (lead != null) ...[const SizedBox(height: 8), Text(lead!, style: t.titleMedium?.copyWith(height: 1.45))],
        // Sections first (the chapter's outline), then the figures that have a title: an untitled "Figure 2.1" alone
        // tells the reader nothing.
        if (sections.isNotEmpty) ...[
          const SizedBox(height: 16),
          Text('Sections', style: monoLabel(context).copyWith(fontSize: 11)),
          const SizedBox(height: 8),
          for (final (i, s) in sections.indexed)
            Padding(
              padding: const EdgeInsets.only(bottom: 4),
              child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
                SizedBox(width: 28, child: Text('${i + 1}'.padLeft(2, '0'), style: monoLabel(context).copyWith(color: c.tertiary))),
                Expanded(child: Text(s, style: t.bodyMedium)),
              ]),
            ),
        ],
        if (figures.any((f) => f.$2.isNotEmpty)) ...[
          const SizedBox(height: 16),
          Text('Figures', style: monoLabel(context).copyWith(fontSize: 11)),
          const SizedBox(height: 8),
          for (final (no, title) in figures)
            if (title.isNotEmpty)
              Padding(
                padding: const EdgeInsets.only(bottom: 4),
                child: Text('$no: $title', style: t.bodySmall?.copyWith(color: c.onSurfaceVariant)),
              ),
        ],
      ]),
    );
  }
}

/// A numbered figure panel around a visual block.
class _Figure extends StatelessWidget {
  const _Figure({required this.number, required this.child});
  final String number;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    final c = Theme.of(context).colorScheme;
    return Container(
      padding: const EdgeInsets.fromLTRB(16, 12, 16, 16),
      decoration: BoxDecoration(borderRadius: BorderRadius.circular(20), border: Border.all(color: c.outline)),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Text('Figure $number', style: monoLabel(context).copyWith(color: c.tertiary)),
        const SizedBox(height: 10),
        child,
      ]),
    );
  }
}

// ---------------------------------------------------------------- book structure blocks (Handbook v4)

/// Opens a part of the book: "Part B. Getting better" and what the part covers.
class _PartOpener extends StatelessWidget {
  const _PartOpener(this.b);
  final _Json b;

  @override
  Widget build(BuildContext context) {
    final t = Theme.of(context).textTheme;
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(18),
      decoration: _box(context, filled: true),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Text((b['title'] as String), style: monoLabel(context)),
        const SizedBox(height: 8),
        Text(b['text'] as String, style: t.bodyLarge),
      ]),
    );
  }
}

/// The chapter's summary, a short list.
class _KeyPoints extends StatelessWidget {
  const _KeyPoints(this.b);
  final _Json b;

  @override
  Widget build(BuildContext context) {
    final t = Theme.of(context).textTheme;
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(18),
      decoration: _box(context),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Text('Key points', style: monoLabel(context)),
        const SizedBox(height: 10),
        for (final p in (b['items'] as List).cast<String>())
          Padding(
            padding: const EdgeInsets.only(bottom: 8),
            child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Padding(padding: const EdgeInsets.only(top: 9, right: 10), child: Container(width: 6, height: 6, color: Theme.of(context).colorScheme.primary)),
              Expanded(child: Text(p, style: t.bodyLarge)),
            ]),
          ),
      ]),
    );
  }
}

/// Links to the next chapter(s) of the book, opened by slug.
class _UpNext extends StatelessWidget {
  const _UpNext(this.b);
  final _Json b;

  @override
  Widget build(BuildContext context) {
    final t = Theme.of(context).textTheme;
    final muted = Theme.of(context).colorScheme.onSurfaceVariant;
    return Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
      Text('Up next', style: monoLabel(context)),
      const SizedBox(height: 10),
      for (final i in (b['items'] as List).cast<_Json>())
        Padding(
          padding: const EdgeInsets.only(bottom: 10),
          child: Material(
            color: Colors.transparent,
            child: InkWell(
              borderRadius: BorderRadius.circular(12),
              onTap: () => Navigator.push(context, MaterialPageRoute<void>(builder: (_) => ChapterScreen(slug: i['ref'] as String))),
              child: Container(
                width: double.infinity,
                padding: const EdgeInsets.all(16),
                decoration: _box(context),
                child: Row(children: [
                  Expanded(
                    child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                      Text(i['title'] as String, style: t.titleMedium),
                      const SizedBox(height: 4),
                      Text(i['why'] as String, style: t.bodyMedium?.copyWith(color: muted)),
                    ]),
                  ),
                  Icon(Icons.chevron_right, color: muted),
                ]),
              ),
            ),
          ),
        ),
    ]);
  }
}

// ---------------------------------------------------------------- book blocks: long reading

/// Book text: **bold**, {source} markers and [[slug|Title]] chapter links.
class _BookText extends StatefulWidget {
  const _BookText(this.text, this.cite, {this.style});
  final String text;
  final String? Function(Object?) cite;
  final TextStyle? style; // defaults to the serif reading text

  @override
  State<_BookText> createState() => _BookTextState();
}

class _BookTextState extends State<_BookText> {
  static final _parts = RegExp(r'\*\*(.+?)\*\*|\{([a-z0-9-]+)\}|\[\[([a-z0-9-]+)\|([^\]]+)\]\]');
  final _links = <TapGestureRecognizer>[];

  void _clearLinks() {
    for (final l in _links) {
      l.dispose();
    }
    _links.clear();
  }

  @override
  void dispose() {
    _clearLinks();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    _clearLinks();
    final c = Theme.of(context).colorScheme;
    final spans = <InlineSpan>[];
    var at = 0;
    for (final m in _parts.allMatches(widget.text)) {
      if (m.start > at) spans.add(TextSpan(text: widget.text.substring(at, m.start)));
      if (m[1] != null) {
        spans.add(TextSpan(text: m[1], style: const TextStyle(fontWeight: FontWeight.w700)));
      } else if (m[2] != null) {
        final mark = widget.cite(m[2]);
        if (mark != null) spans.add(TextSpan(text: mark, style: monoLabel(context).copyWith(color: c.tertiary)));
      } else {
        final slug = m[3]!;
        final link = TapGestureRecognizer()..onTap = () => Navigator.push(context, MaterialPageRoute<void>(builder: (_) => ChapterScreen(slug: slug)));
        _links.add(link);
        spans.add(TextSpan(text: m[4], recognizer: link, style: TextStyle(color: c.primary, decoration: TextDecoration.underline, decorationColor: c.primary)));
      }
      at = m.end;
    }
    if (at < widget.text.length) spans.add(TextSpan(text: widget.text.substring(at)));
    return Text.rich(TextSpan(children: spans), style: widget.style ?? _bookStyle(context));
  }
}

TextStyle _bookStyle(BuildContext context) => GoogleFonts.notoSerif(fontSize: 17, height: 1.7, color: Theme.of(context).colorScheme.onSurface);

class _BookHeading extends StatelessWidget {
  const _BookHeading(this.text);
  final String text;

  @override
  Widget build(BuildContext context) => Padding(
        padding: const EdgeInsets.only(top: 12),
        child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          const Divider(),
          const SizedBox(height: 18),
          Semantics(header: true, child: Text(text, style: Theme.of(context).textTheme.headlineSmall)),
        ]),
      );
}

class _BookList extends StatelessWidget {
  const _BookList(this.b, this.cite);
  final _Json b;
  final String? Function(Object?) cite;

  @override
  Widget build(BuildContext context) => Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        for (final i in (b['items'] as List).cast<String>())
          Padding(
            padding: const EdgeInsets.only(bottom: 10),
            child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Padding(padding: const EdgeInsets.only(top: 12, right: 12), child: Container(width: 6, height: 6, color: Theme.of(context).colorScheme.primary)),
              Expanded(child: _BookText(i, cite)),
            ]),
          ),
      ]);
}

class _BookNote extends StatelessWidget {
  const _BookNote(this.b, this.cite);
  final _Json b;
  final String? Function(Object?) cite;

  @override
  Widget build(BuildContext context) {
    final c = Theme.of(context).colorScheme;
    final warn = b['kind'] == 'warn';
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(18),
      decoration: BoxDecoration(color: c.surfaceContainerHighest, borderRadius: BorderRadius.circular(20), border: warn ? Border.all(color: c.primary) : null),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Text(b['title'] as String, style: Theme.of(context).textTheme.titleSmall?.copyWith(color: warn ? c.primary : null)),
        for (final p in (b['paras'] as List).cast<String>()) ...[
          const SizedBox(height: 10),
          _BookText(p, cite, style: _bookStyle(context).copyWith(fontSize: 16, height: 1.65)),
        ],
      ]),
    );
  }
}

/// Up to three columns fit a phone as a table. Wider tables stack: each row becomes a titled group of labelled lines.
class _BookRows extends StatelessWidget {
  const _BookRows(this.b, this.cite);
  final _Json b;
  final String? Function(Object?) cite;

  @override
  Widget build(BuildContext context) {
    final head = (b['head'] as List).cast<String>();
    final rows = (b['rows'] as List).map((r) => (r as List).cast<String>()).toList();
    final c = Theme.of(context).colorScheme;
    final t = Theme.of(context).textTheme;
    final body = t.bodyMedium?.copyWith(height: 1.45);
    final line = BorderSide(color: c.outline);
    if (head.length > 3) {
      return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        for (final r in rows)
          Container(
            padding: const EdgeInsets.symmetric(vertical: 12),
            decoration: BoxDecoration(border: Border(top: line)),
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              // A bare value such as week "1" needs its column name; a longer one is its own title.
              Text(r[0].length <= 4 ? '${head[0]} ${r[0]}' : r[0], style: t.titleSmall),
              for (var i = 1; i < r.length; i++)
                Padding(
                  padding: const EdgeInsets.only(top: 4),
                  child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    SizedBox(width: 104, child: Text(head[i], style: body?.copyWith(color: c.onSurfaceVariant))),
                    Expanded(child: _BookText(r[i], cite, style: body)),
                  ]),
                ),
            ]),
          ),
      ]);
    }
    // Wider columns for longer text, so a short first column does not squeeze a sentence.
    final flex = [
      for (var i = 0; i < head.length; i++) math.sqrt(rows.fold<int>(head[i].length, (n, r) => n + r[i].length) / (rows.length + 1)).clamp(3.0, 9.0)
    ];
    // Never narrower than its longest word: "Disciplines" broke before its last letter (new-user walk 2026-12-30).
    final scaler = MediaQuery.textScalerOf(context);
    double longest(int i) {
      final word = [head[i], for (final r in rows) r[i]].expand((x) => x.split(RegExp(r'\s+'))).fold('', (a, b) => b.length > a.length ? b : a);
      final painter = TextPainter(text: TextSpan(text: word, style: t.titleSmall?.merge(body)), textDirection: TextDirection.ltr, textScaler: scaler)..layout();
      final width = painter.width;
      painter.dispose();
      return width + 14;
    }

    return Table(
      columnWidths: {for (var i = 0; i < head.length; i++) i: MaxColumnWidth(FixedColumnWidth(longest(i)), FlexColumnWidth(flex[i]))},
      border: TableBorder(horizontalInside: line),
      children: [
        TableRow(children: [
          for (final h in head) Padding(padding: const EdgeInsets.only(right: 12, bottom: 8), child: Text(h, style: t.titleSmall)),
        ]),
        for (final r in rows)
          TableRow(children: [
            for (final (i, cell) in r.indexed)
              Padding(
                padding: const EdgeInsets.only(right: 12, top: 10, bottom: 10),
                child: _BookText(cell, cite, style: i == 0 ? body?.copyWith(color: c.onSurfaceVariant) : body),
              ),
          ]),
      ],
    );
  }
}

// ---------------------------------------------------------------- shared pieces

class _Title extends StatelessWidget {
  const _Title(this.text, {this.cite});
  final String text;
  final String? cite;

  @override
  Widget build(BuildContext context) => Padding(
        padding: const EdgeInsets.only(bottom: 12),
        child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Expanded(child: Text(text, style: monoLabel(context))),
          if (cite != null) Text(cite!, style: monoLabel(context).copyWith(color: Theme.of(context).colorScheme.tertiary)),
        ]),
      );
}

BoxDecoration _box(BuildContext context, {bool filled = false}) {
  final c = Theme.of(context).colorScheme;
  return BoxDecoration(color: filled ? c.surfaceContainerHighest : c.surface, borderRadius: BorderRadius.circular(16), border: Border.all(color: c.outline));
}

/// Plays once when the block first builds: 0 to 1 on the brand ease, optionally after a delay within the timeline.
class _Grow extends StatelessWidget {
  const _Grow({required this.builder, this.ms = 900, this.delay = 0});
  final Widget Function(double v) builder;
  final int ms;
  final double delay;

  @override
  Widget build(BuildContext context) {
    final d = motion(context, ms);
    if (d == Duration.zero) return builder(1);
    return TweenAnimationBuilder<double>(
      tween: Tween(begin: 0, end: 1),
      duration: d,
      curve: Interval(delay.clamp(0.0, 0.9), 1, curve: spring),
      builder: (_, v, _) => builder(v),
    );
  }
}

// ---------------------------------------------------------------- blocks

class _Lead extends StatelessWidget {
  const _Lead(this.text);
  final String text;

  @override
  // A short orange rule above the opening idea, editorial style (DESIGN.md: never a coloured stripe down the side).
  Widget build(BuildContext context) => Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Container(width: 32, height: 3, decoration: BoxDecoration(color: Theme.of(context).colorScheme.primary, borderRadius: BorderRadius.circular(2))),
        const SizedBox(height: 12),
        Text(text, style: Theme.of(context).textTheme.titleLarge?.copyWith(fontWeight: FontWeight.w600, height: 1.35)),
      ]);
}

class _Note extends StatelessWidget {
  const _Note({required this.label, required this.text, required this.filled, this.cite, this.grade});
  final String label, text;
  final bool filled;
  final String? cite, grade;

  // How sure the science is: filled bars, like a signal meter, plus the word so it never relies on shape alone.
  // 'unverified' (Handbook v4): the cited source has not been read yet, so no bar is filled.
  static const _grades = {
    'strong': (3, 'Strong evidence'),
    'moderate': (2, 'Moderate evidence'),
    'consensus': (1, 'Expert consensus'),
    'unverified': (0, 'Not yet verified'),
  };

  @override
  Widget build(BuildContext context) => Container(
        width: double.infinity,
        padding: const EdgeInsets.all(18),
        decoration: _box(context, filled: filled),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          _Title(label, cite: cite),
          Text(text, style: Theme.of(context).textTheme.bodyLarge),
          if (_grades[grade] case (final level, final word)) ...[
            const SizedBox(height: 12),
            Row(children: [
              for (var i = 0; i < 3; i++)
                Container(
                  width: 14,
                  height: 6,
                  margin: const EdgeInsets.only(right: 3),
                  decoration: BoxDecoration(
                    color: i < level ? Theme.of(context).colorScheme.primary : Theme.of(context).colorScheme.outline,
                    borderRadius: BorderRadius.circular(2),
                  ),
                ),
              const SizedBox(width: 8),
              Text(word, style: monoLabel(context)),
            ]),
          ],
        ]),
      );
}

class _Stats extends StatelessWidget {
  const _Stats(this.b, this.cite);
  final _Json b;
  final String? Function(Object?) cite;

  @override
  Widget build(BuildContext context) {
    final items = (b['items'] as List).cast<_Json>();
    final t = Theme.of(context).textTheme;
    final c = Theme.of(context).colorScheme;
    return LayoutBuilder(builder: (context, box) {
      final two = box.maxWidth > 420 && items.length > 1;
      final w = two ? (box.maxWidth - 12) / 2 : box.maxWidth;
      return Wrap(spacing: 12, runSpacing: 12, children: [
        for (final s in items)
          Container(
            width: w,
            padding: const EdgeInsets.all(18),
            decoration: _box(context),
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Wrap(crossAxisAlignment: WrapCrossAlignment.end, spacing: 8, children: [
                CountUp(s['value'] as String, style: monoNumber(context, size: 34)),
                if ((s['unit'] as String? ?? '').isNotEmpty)
                  Padding(padding: const EdgeInsets.only(bottom: 5), child: Text(s['unit'] as String, style: t.bodyMedium?.copyWith(color: c.onSurfaceVariant))),
              ]),
              const SizedBox(height: 8),
              Text(s['label'] as String, style: t.bodyMedium),
              if (cite(s['source']) != null) ...[const SizedBox(height: 8), Text(cite(s['source'])!, style: monoLabel(context).copyWith(color: c.tertiary))],
            ]),
          ),
      ]);
    });
  }
}

class _Steps extends StatelessWidget {
  const _Steps(this.b, this.cite);
  final _Json b;
  final String? Function(Object?) cite;

  @override
  Widget build(BuildContext context) {
    final items = (b['items'] as List).cast<_Json>();
    final t = Theme.of(context).textTheme;
    final c = Theme.of(context).colorScheme;
    return Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
      _Title(b['title'] as String),
      for (final (i, s) in items.indexed)
        IntrinsicHeight(
          child: Row(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
            SizedBox(
              width: 40,
              child: Column(children: [
                _Grow(
                  delay: i * 0.12,
                  ms: 800,
                  builder: (v) => Transform.scale(
                    scale: 0.6 + 0.4 * v,
                    child: Opacity(
                      opacity: v,
                      child: Container(
                        width: 32,
                        height: 32,
                        alignment: Alignment.center,
                        decoration: BoxDecoration(color: i == 0 ? c.primary : c.secondary, shape: BoxShape.circle),
                        child: Text('${i + 1}', style: monoNumber(context, size: 14).copyWith(color: i == 0 ? c.onPrimary : c.onSecondary)),
                      ),
                    ),
                  ),
                ),
                if (i < items.length - 1) Expanded(child: Container(width: 1.5, margin: const EdgeInsets.symmetric(vertical: 4), color: c.outline)),
              ]),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: Padding(
                padding: EdgeInsets.only(top: 4, bottom: i < items.length - 1 ? 18 : 0),
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Text(s['title'] as String, style: t.titleMedium),
                  const SizedBox(height: 2),
                  _BookText(s['text'] as String, cite, style: t.bodyMedium?.copyWith(color: c.onSurfaceVariant)),
                ]),
              ),
            ),
          ]),
        ),
    ]);
  }
}

class _Compare extends StatelessWidget {
  const _Compare(this.b, this.cite);
  final _Json b;
  final String? Function(Object?) cite;

  @override
  Widget build(BuildContext context) {
    // The left side is the better one, unless the book marks the panel neutral: then neither side gets a tick or a cross.
    Widget side(_Json s, bool? ok) {
      final c = Theme.of(context).colorScheme;
      final tone = switch (ok) { true => _success(context), false => c.error, null => c.onSurfaceVariant };
      return Container(
        padding: const EdgeInsets.all(16),
        decoration: BoxDecoration(color: c.surface, borderRadius: BorderRadius.circular(16), border: Border.all(color: tone.withValues(alpha: 0.5))),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Row(children: [
            if (ok != null) ...[
              Container(
                width: 22,
                height: 22,
                alignment: Alignment.center,
                decoration: BoxDecoration(color: tone, shape: BoxShape.circle),
                child: Icon(ok ? LvIcons.check : LvIcons.x, size: 14, color: c.surface),
              ),
              const SizedBox(width: 10),
            ],
            Expanded(child: Text(s['title'] as String, style: Theme.of(context).textTheme.titleMedium)),
          ]),
          const SizedBox(height: 12),
          for (final item in (s['items'] as List).cast<String>())
            Padding(
              padding: const EdgeInsets.only(bottom: 8),
              child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Padding(padding: const EdgeInsets.only(top: 8, right: 10), child: Container(width: 5, height: 5, decoration: BoxDecoration(color: tone, shape: BoxShape.circle))),
                Expanded(child: _BookText(item, cite, style: Theme.of(context).textTheme.bodyMedium)),
              ]),
            ),
        ]),
      );
    }

    final neutral = b['neutral'] == true;
    final good = side(b['do'] as _Json, neutral ? null : true);
    final bad = side(b['dont'] as _Json, neutral ? null : false);
    return LayoutBuilder(
      builder: (context, box) => box.maxWidth > 520
          ? IntrinsicHeight(child: Row(crossAxisAlignment: CrossAxisAlignment.stretch, children: [Expanded(child: good), const SizedBox(width: 12), Expanded(child: bad)]))
          : Column(children: [good, const SizedBox(height: 12), bad]),
    );
  }
}

class _Bars extends StatelessWidget {
  const _Bars(this.b, this.cite);
  final _Json b;
  final String? cite;

  @override
  Widget build(BuildContext context) {
    final items = (b['items'] as List).cast<_Json>();
    final max = items.map((i) => (i['value'] as num).toDouble()).reduce(math.max);
    final c = Theme.of(context).colorScheme;
    final t = Theme.of(context).textTheme;
    return Container(
      padding: const EdgeInsets.all(18),
      decoration: _box(context),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        _Title(b['title'] as String, cite: cite),
        for (final (i, item) in items.indexed) ...[
          // A short note is the shown value ("1.6 g/kg"); a long one is a sentence under the bar (book figures).
          Row(children: [
            Expanded(child: Text(item['label'] as String, style: t.bodyMedium)),
            Text(_short(item['note']) ?? '${item['value']}', style: monoNumber(context, size: 14)),
          ]),
          const SizedBox(height: 6),
          _Grow(
            delay: i * 0.1,
            builder: (v) => ClipRRect(
              borderRadius: BorderRadius.circular(4),
              child: Stack(children: [
                Container(height: 10, color: c.surfaceContainerHighest),
                FractionallySizedBox(
                  widthFactor: ((item['value'] as num) / max * v).clamp(0.0, 1.0),
                  child: Container(height: 10, color: i == items.length - 1 ? c.primary : c.secondary),
                ),
              ]),
            ),
          ),
          if (item['note'] is String && _short(item['note']) == null) ...[
            const SizedBox(height: 4),
            Text(item['note'] as String, style: t.bodySmall?.copyWith(color: c.onSurfaceVariant)),
          ],
          if (i < items.length - 1) const SizedBox(height: 14),
        ],
      ]),
    );
  }}

/// A figure note short enough to sit at the row's end ("1.6 g/kg"); longer notes are sentences shown under the row.
String? _short(Object? note) => note is String && note.isNotEmpty && note.length <= 18 ? note : null;

class _Scale extends StatelessWidget {
  const _Scale(this.b, this.cite);
  final _Json b;
  final String? cite;

  @override
  Widget build(BuildContext context) {
    final items = (b['items'] as List).cast<_Json>();
    final c = Theme.of(context).colorScheme;
    final t = Theme.of(context).textTheme;
    return Container(
      padding: const EdgeInsets.all(18),
      decoration: _box(context),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        _Title(b['title'] as String, cite: cite),
        for (final (i, s) in items.indexed)
          Padding(
            padding: const EdgeInsets.only(bottom: 8),
            child: Row(children: [
              // Harder means more orange; the words carry the meaning too, never colour alone.
              _Grow(
                delay: i * 0.08,
                ms: 700,
                builder: (v) {
                  final heat = (1 - i / (items.length - 1)) * v;
                  return Container(
                    width: 44,
                    height: 44,
                    alignment: Alignment.center,
                    decoration: BoxDecoration(color: Color.lerp(c.surfaceContainerHighest, c.primary, heat), borderRadius: BorderRadius.circular(10)),
                    child: Text(s['mark'] as String, style: monoNumber(context, size: 16).copyWith(color: heat > 0.5 ? c.onPrimary : c.onSurface)),
                  );
                },
              ),
              const SizedBox(width: 14),
              Expanded(
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Text(s['label'] as String, style: t.titleMedium),
                  Text(s['text'] as String, style: t.bodySmall?.copyWith(color: c.onSurfaceVariant)),
                ]),
              ),
            ]),
          ),
      ]),
    );
  }
}

class _Week extends StatelessWidget {
  const _Week(this.b);
  final _Json b;

  @override
  Widget build(BuildContext context) {
    final days = (b['days'] as List).cast<_Json>();
    final c = Theme.of(context).colorScheme;
    (Color, Color) tone(String kind) => switch (kind) {
          'strength' => (c.primary, c.onPrimary),
          'cardio' => (c.secondary, c.onSecondary),
          'mobility' => (c.surfaceContainerHighest, c.onSurface),
          _ => (c.surface, c.onSurfaceVariant),
        };
    return Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
      _Title(b['title'] as String),
      Row(children: [
        for (final (i, d) in days.indexed) ...[
          Expanded(
            child: _Grow(
              delay: i * 0.07,
              ms: 800,
              builder: (v) => Opacity(
                opacity: v,
                child: Transform.translate(
                  offset: Offset(0, 12 * (1 - v)),
                  child: Container(
                    height: 96,
                    padding: const EdgeInsets.symmetric(vertical: 10, horizontal: 2),
                    decoration: BoxDecoration(color: tone(d['kind'] as String).$1, borderRadius: BorderRadius.circular(12), border: Border.all(color: c.outline)),
                    child: Column(mainAxisAlignment: MainAxisAlignment.spaceBetween, children: [
                      Text((d['day'] as String), style: monoLabel(context).copyWith(color: tone(d['kind'] as String).$2, fontSize: 10)),
                      Text(
                        d['label'] as String,
                        textAlign: TextAlign.center,
                        maxLines: 3,
                        style: Theme.of(context).textTheme.bodySmall?.copyWith(color: tone(d['kind'] as String).$2, fontSize: 11, height: 1.2, fontWeight: FontWeight.w600),
                      ),
                    ]),
                  ),
                ),
              ),
            ),
          ),
          if (i < days.length - 1) const SizedBox(width: 4),
        ],
      ]),
    ]);
  }
}

class _Plate extends StatelessWidget {
  const _Plate(this.b, this.cite);
  final _Json b;
  final String? cite;

  @override
  Widget build(BuildContext context) {
    final items = (b['items'] as List).cast<_Json>();
    final c = Theme.of(context).colorScheme;
    // One accent plus graded ink: the largest share is orange, the rest step down.
    final colors = [c.primary, c.secondary, c.secondary.withValues(alpha: 0.7), c.secondary.withValues(alpha: 0.5), c.secondary.withValues(alpha: 0.32), c.secondary.withValues(alpha: 0.18)];
    final shares = items.map((i) => (i['share'] as num).toDouble()).toList();
    final t = Theme.of(context).textTheme;
    return Container(
      padding: const EdgeInsets.all(18),
      decoration: _box(context),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        _Title(b['title'] as String, cite: cite),
        Center(
          child: SizedBox(
            width: 200,
            height: 200,
            child: _Grow(ms: 1300, builder: (v) => CustomPaint(painter: _DonutPainter(shares, colors, v, c.surface))),
          ),
        ),
        const SizedBox(height: 16),
        for (final (i, item) in items.indexed)
          Padding(
            padding: const EdgeInsets.only(bottom: 8),
            child: Row(children: [
              Container(
                width: 14,
                height: 14,
                decoration: BoxDecoration(color: colors[i % colors.length], borderRadius: BorderRadius.circular(4), border: Border.all(color: c.outline)),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Text(item['label'] as String, style: t.bodyMedium),
                  if (item['note'] is String && _short(item['note']) == null) Text(item['note'] as String, style: t.bodySmall?.copyWith(color: c.onSurfaceVariant)),
                ]),
              ),
              Text(_short(item['note']) ?? '${((item['share'] as num) * 100).round()}%', style: monoNumber(context, size: 14)),
            ]),
          ),
      ]),
    );
  }
}

class _DonutPainter extends CustomPainter {
  _DonutPainter(this.shares, this.colors, this.progress, this.gap);
  final List<double> shares;
  final List<Color> colors;
  final double progress;
  final Color gap;

  @override
  void paint(Canvas canvas, Size size) {
    final total = shares.fold<double>(0, (a, b) => a + b);
    final stroke = size.width * 0.16;
    final rect = (Offset.zero & size).deflate(stroke / 2);
    Paint pen(Color color) => Paint()
      ..style = PaintingStyle.stroke
      ..strokeWidth = stroke
      ..color = color;
    var start = -math.pi / 2;
    for (final (i, s) in shares.indexed) {
      final sweep = (s / total) * 2 * math.pi * progress;
      canvas.drawArc(rect, start, sweep, false, pen(colors[i % colors.length]));
      canvas.drawArc(rect, start, 0.012, false, pen(gap)); // hairline gap keeps the shades readable
      start += sweep;
    }
  }

  @override
  bool shouldRepaint(_DonutPainter old) => old.progress != progress;
}

class _Cycle extends StatelessWidget {
  const _Cycle(this.b);
  final _Json b;

  @override
  Widget build(BuildContext context) {
    final items = (b['items'] as List).cast<String>();
    final c = Theme.of(context).colorScheme;
    return Container(
      padding: const EdgeInsets.all(18),
      decoration: _box(context),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        _Title(b['title'] as String),
        LayoutBuilder(builder: (context, box) {
          final size = math.min(box.maxWidth, 320.0);
          final r = size / 2 - 42;
          return Center(
            child: SizedBox(
              width: size,
              height: size,
              child: _Grow(
                ms: 1600,
                builder: (v) => Stack(children: [
                  Positioned.fill(child: CustomPaint(painter: _RingPainter(v, c.outline, c.primary))),
                  for (final (i, label) in items.indexed)
                    Positioned(
                      left: size / 2 + r * math.cos(-math.pi / 2 + i * 2 * math.pi / items.length) - 42,
                      top: size / 2 + r * math.sin(-math.pi / 2 + i * 2 * math.pi / items.length) - 22,
                      width: 84,
                      height: 44,
                      child: Opacity(
                        opacity: ((v * items.length) - i).clamp(0.0, 1.0),
                        child: Container(
                          alignment: Alignment.center,
                          padding: const EdgeInsets.symmetric(horizontal: 6),
                          decoration: BoxDecoration(
                            color: i == 0 ? c.primary : c.surface,
                            borderRadius: BorderRadius.circular(10),
                            border: Border.all(color: i == 0 ? c.primary : c.outline),
                          ),
                          child: Text(
                            label,
                            textAlign: TextAlign.center,
                            maxLines: 2,
                            style: Theme.of(context).textTheme.bodySmall?.copyWith(fontWeight: FontWeight.w600, height: 1.15, color: i == 0 ? c.onPrimary : c.onSurface),
                          ),
                        ),
                      ),
                    ),
                ]),
              ),
            ),
          );
        }),
      ]),
    );
  }
}

class _RingPainter extends CustomPainter {
  _RingPainter(this.progress, this.track, this.accent);
  final double progress;
  final Color track, accent;

  @override
  void paint(Canvas canvas, Size size) {
    final rect = (Offset.zero & size).deflate(42);
    canvas.drawOval(rect, Paint()..style = PaintingStyle.stroke..strokeWidth = 1.5..color = track);
    canvas.drawArc(rect, -math.pi / 2, 2 * math.pi * progress, false, Paint()..style = PaintingStyle.stroke..strokeWidth = 2.5..strokeCap = StrokeCap.round..color = accent);
    // A dot at the leading edge shows which way the loop runs.
    final a = -math.pi / 2 + 2 * math.pi * progress;
    canvas.drawCircle(rect.center + Offset(math.cos(a) * rect.width / 2, math.sin(a) * rect.height / 2), 5, Paint()..color = accent);
  }

  @override
  bool shouldRepaint(_RingPainter old) => old.progress != progress;
}

class _Table extends StatelessWidget {
  const _Table(this.b, this.cite);
  final _Json b;
  final String? cite;

  @override
  Widget build(BuildContext context) {
    final head = (b['head'] as List).cast<String>();
    final rows = (b['rows'] as List).map((r) => (r as List).cast<String>()).toList();
    final c = Theme.of(context).colorScheme;
    final t = Theme.of(context).textTheme;
    return Container(
      decoration: _box(context),
      clipBehavior: Clip.antiAlias,
      child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        if (cite != null) Padding(padding: const EdgeInsets.fromLTRB(16, 14, 16, 0), child: _Title('Data', cite: cite)),
        SingleChildScrollView(
          scrollDirection: Axis.horizontal,
          child: DataTable(
            headingRowHeight: 44,
            dataRowMinHeight: 44,
            dataRowMaxHeight: 64,
            horizontalMargin: 16,
            columnSpacing: 20,
            headingTextStyle: monoLabel(context),
            columns: [for (final h in head) DataColumn(label: Text(h))],
            rows: [
              for (final (i, r) in rows.indexed)
                DataRow(
                  color: WidgetStatePropertyAll(i.isOdd ? c.surfaceContainerHighest.withValues(alpha: 0.4) : null),
                  cells: [
                    for (final (j, cell) in r.indexed) DataCell(Text(cell, style: j == 0 ? t.bodyMedium?.copyWith(fontWeight: FontWeight.w600) : monoNumber(context, size: 13))),
                  ],
                ),
            ],
          ),
        ),
      ]),
    );
  }
}

class _Flow extends StatelessWidget {
  const _Flow(this.b, this.cite);
  final _Json b;
  final String? cite;

  @override
  Widget build(BuildContext context) {
    final items = (b['items'] as List).cast<_Json>();
    final c = Theme.of(context).colorScheme;
    final t = Theme.of(context).textTheme;
    Widget answer(String label, String text, Color tone) => Expanded(
          child: Container(
            padding: const EdgeInsets.all(12),
            decoration: BoxDecoration(color: c.surface, borderRadius: BorderRadius.circular(12), border: Border.all(color: tone.withValues(alpha: 0.6))),
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text(label, style: monoLabel(context).copyWith(color: tone)),
              const SizedBox(height: 4),
              Text(text, style: t.bodySmall),
            ]),
          ),
        );
    return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
      _Title(b['title'] as String, cite: cite),
      for (final (i, s) in items.indexed) ...[
        Container(
          padding: const EdgeInsets.all(16),
          decoration: _box(context, filled: true),
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text('Q${i + 1}', style: monoLabel(context).copyWith(color: c.tertiary)),
            const SizedBox(height: 4),
            Text(s['q'] as String, style: t.titleMedium),
            const SizedBox(height: 12),
            IntrinsicHeight(
              child: Row(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                answer('Yes', s['yes'] as String, c.error),
                const SizedBox(width: 8),
                answer('NO', s['no'] as String, _success(context)),
              ]),
            ),
          ]),
        ),
        if (i < items.length - 1) Center(child: Container(width: 1.5, height: 16, color: c.outline)),
      ],
      if (b['note'] != null) ...[const SizedBox(height: 12), Text(b['note'] as String, style: t.bodySmall?.copyWith(color: c.onSurfaceVariant))],
    ]);
  }
}

class _Band extends StatelessWidget {
  const _Band(this.b, this.cite);
  final _Json b;
  final String? cite;

  @override
  Widget build(BuildContext context) {
    final ranges = (b['ranges'] as List).cast<_Json>();
    final c = Theme.of(context).colorScheme;
    final lo = (ranges.first['from'] as num).toDouble();
    final hi = (ranges.last['to'] as num).toDouble();
    Color tone(String t) => switch (t) { 'good' => _success(context), 'bad' => c.error, _ => c.primary };
    String fmt(num n) => n % 1 == 0 ? n.toInt().toString() : n.toString();
    int flex(_Json r) => (((r['to'] as num) - (r['from'] as num)) / (hi - lo) * 1000).round();
    // The outer edges only frame the chart, so the legend says "under" and "and over" instead.
    String span(int i) {
      final r = ranges[i];
      if (i == 0) return 'under ${fmt(r['to'] as num)}';
      if (i == ranges.length - 1) return '${fmt(r['from'] as num)} and over';
      return '${fmt(r['from'] as num)} to under ${fmt(r['to'] as num)}';
    }

    return Container(
      padding: const EdgeInsets.all(18),
      decoration: _box(context),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        _Title('${b['title']} (${b['unit']})', cite: cite),
        _Grow(
          ms: 1000,
          builder: (v) => ClipRRect(
            borderRadius: BorderRadius.circular(6),
            child: Row(children: [
              for (final r in ranges)
                Expanded(flex: flex(r), child: Container(height: 14, margin: const EdgeInsets.only(right: 2), color: Color.lerp(c.surfaceContainerHighest, tone(r['tone'] as String), v))),
            ]),
          ),
        ),
        const SizedBox(height: 6),
        Row(children: [
          for (final (i, r) in ranges.indexed)
            Expanded(flex: flex(r), child: Text(i == 0 ? '' : fmt(r['from'] as num), style: monoLabel(context))),
        ]),
        const SizedBox(height: 14),
        for (final (i, r) in ranges.indexed)
          Padding(
            padding: const EdgeInsets.only(bottom: 6),
            child: Row(children: [
              Container(width: 10, height: 10, decoration: BoxDecoration(color: tone(r['tone'] as String), shape: BoxShape.circle)),
              const SizedBox(width: 10),
              Expanded(child: Text(r['label'] as String, style: Theme.of(context).textTheme.bodyMedium)),
              Text(span(i), style: monoNumber(context, size: 13)),
            ]),
          ),
      ]),
    );
  }
}
