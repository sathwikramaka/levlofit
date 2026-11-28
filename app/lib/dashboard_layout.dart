// Which dashboard cards show, and in what order. Saved per user on this device (shared_preferences); the merge
// is pure so new cards appear for everyone and unknown ids from an older or newer app are dropped.
import 'dart:convert';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

typedef CardPref = ({String id, bool visible});

/// Every card the dashboard can show, in the default order, with its label in the customise sheet.
/// Order (redesign 2026-11-29): the session and the game strip first, then the day's small jobs in one row.
const dashboardCards = <String, String>{
  'today': "Today's session",
  'game': 'Level, rank and streak',
  'day': 'Your day: water, food, steps, check-in',
  'rings': 'Weekly rings',
  'week': 'This week',
  'read': "Today's read",
  'fuel': 'Food targets',
  'steps': 'Steps',
  'checkin': 'Daily check-in',
  'hydration': 'Water',
  'rewards': 'Daily goal and streak',
  'levelup': 'Level, rating and 66-day challenge',
  'habits': 'Habits',
  'body': 'Body',
};

/// Cards that cannot be hidden: today's session is the dashboard's main job.
const requiredCards = {'today'};

/// Half-width cards; two in a row share a line, a lone one takes the full width.
const halfCards = {'hydration', 'habits', 'fuel', 'body'};

/// Off by default, on from Customise: Today answers "what do I do now"; rank and rating live in Progress. Steps,
/// check-in and water have their own cards for anyone who wants them, but "Your day" covers them.
const quietCards = {'rewards', 'levelup', 'habits', 'body', 'steps', 'checkin', 'hydration'};

List<CardPref> get defaultLayout => [for (final id in dashboardCards.keys) (id: id, visible: !quietCards.contains(id))];

/// Saved order (known ids, once each). A card the saved layout does not know yet is shown, placed right after the
/// card it follows in the default order (or first, if it leads), so a new card lands where it belongs instead of at
/// the bottom. Required cards are always visible.
List<CardPref> mergeLayout(List<CardPref>? saved) {
  if (saved == null) return defaultLayout;
  final seen = <String>{};
  final out = <CardPref>[
    for (final c in saved)
      if (dashboardCards.containsKey(c.id) && seen.add(c.id)) (id: c.id, visible: c.visible || requiredCards.contains(c.id)),
  ];
  final order = dashboardCards.keys.toList();
  for (final (i, id) in order.indexed) {
    if (seen.contains(id)) continue;
    final after = i == 0 ? -1 : out.indexWhere((c) => c.id == order[i - 1]);
    out.insert(after + 1, (id: id, visible: true));
    seen.add(id);
  }
  return out;
}

String encodeLayout(List<CardPref> l) => jsonEncode([for (final c in l) {'id': c.id, 'visible': c.visible}]);

/// Null for anything unreadable, which falls back to the default layout.
List<CardPref>? decodeLayout(String? s) {
  if (s == null) return null;
  try {
    return [for (final m in (jsonDecode(s) as List).cast<Map<String, dynamic>>()) (id: m['id'] as String, visible: m['visible'] as bool)];
  } catch (_) {
    return null;
  }
}

/// Visible cards grouped into lines: consecutive half cards pair up.
List<List<String>> layoutRows(List<CardPref> l) {
  final rows = <List<String>>[];
  for (final c in l.where((c) => c.visible)) {
    final last = rows.isEmpty ? null : rows.last;
    if (halfCards.contains(c.id) && last != null && last.length == 1 && halfCards.contains(last.single)) {
      last.add(c.id);
    } else {
      rows.add([c.id]);
    }
  }
  return rows;
}

/// Show, hide and reorder the cards. Calls [onChanged] on every change, so it is saved as it is made.
class DashboardCustomiser extends StatefulWidget {
  const DashboardCustomiser({super.key, required this.initial, required this.onChanged});
  final List<CardPref> initial;
  final ValueChanged<List<CardPref>> onChanged;

  @override
  State<DashboardCustomiser> createState() => _DashboardCustomiserState();
}

class _DashboardCustomiserState extends State<DashboardCustomiser> {
  late List<CardPref> _l = mergeLayout(widget.initial);

  void _set(List<CardPref> l) {
    setState(() => _l = l);
    widget.onChanged(l);
  }

  @override
  Widget build(BuildContext context) {
    final t = Theme.of(context).textTheme;
    return SafeArea(
      child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.start, children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(24, 0, 12, 4),
          child: Row(children: [
            Expanded(child: Text('Customise dashboard', style: t.titleLarge)),
            TextButton(onPressed: () => _set(defaultLayout), child: const Text('Reset')),
          ]),
        ),
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: 24),
          child: Text('Drag to reorder. Switch off what you do not need. Safety alerts always show.', style: t.bodySmall),
        ),
        Flexible(
          child: ReorderableListView(
            shrinkWrap: true,
            buildDefaultDragHandles: false,
            onReorderItem: (from, to) {
              HapticFeedback.selectionClick();
              final l = [..._l];
              l.insert(to, l.removeAt(from)); // [to] is already adjusted for the removed item
              _set(l);
            },
            children: [
              for (final (i, c) in _l.indexed)
                ListTile(
                  key: ValueKey(c.id),
                  leading: ReorderableDragStartListener(index: i, child: const Icon(Icons.drag_indicator)),
                  title: Text(dashboardCards[c.id]!),
                  trailing: Semantics(
                    label: 'Show ${dashboardCards[c.id]!}',
                    child: Switch(
                      value: c.visible,
                      onChanged: requiredCards.contains(c.id) ? null : (on) => _set([for (final x in _l) x.id == c.id ? (id: x.id, visible: on) : x]),
                    ),
                  ),
                ),
            ],
          ),
        ),
      ]),
    );
  }
}
