/// The coach server still says the tab names of app 1.2.2 and older (Workout, Diet, More), because phones with the old
/// app read the same answers, and so do chats saved before the update. This app shows its own names instead.
/// ponytail: words are matched, not links; delete it when the server only answers this app or newer.
String newTabNames(String text) {
  var s = text;
  for (final (from, to) in _names) {
    s = s.replaceAllMapped(from, (m) => to.replaceAllMapped(RegExp(r'\$(\d)'), (g) => m[int.parse(g[1]!)] ?? ''));
  }
  return s;
}

const _b = r'(?:\*\*)?'; // bold or not
final _names = [
  // Whole directions first, where the way to it changed too.
  (RegExp('([Oo])pen the ${_b}More$_b tab and tap ${_b}Delete account$_b at the bottom'),
      r'$1pen **Today**, tap your picture, then **Your profile**, and tap **Delete account** at the bottom'),
  (RegExp('open the ${_b}Today$_b tab and tap ${_b}Log as done$_b'), 'open the **Today** tab and tick **Move**'),
  (RegExp('([Oo])pen ${_b}Workout$_b,? (?:and )?tap ${_b}Edit goals$_b'), r'$1pen **Train**, tap **Edit goals**'),
  (RegExp('open the ${_b}Progress$_b tab, go to Body weight', caseSensitive: false), 'Open the **Progress** tab, go to **Weight and measurements**'),
  (RegExp('([Oo])pen (?:the )?${_b}More$_b(?: tab)?'), r'$1pen **Today**, tap your picture'),
  (RegExp('\\b(?:in|on|under) the ${_b}More$_b tab'), 'behind your picture on **Today**'),
  (RegExp('\\b(?:in|on|under) ${_b}More$_b(?=[,.;:)]|\$| tab)'), 'behind your picture on **Today**'),
  // The plan's settings were a page called Protocol until 1.2.3.
  (RegExp('\\b([Oo]pen|[Ii]n|[Uu]nder|[Tt]o|[Ff]rom|[Vv]ia) (?:the )?(\\*\\*)?Protocol\\b(\\*\\*)?(?: (?:tab|page|screen)\\b)?'), r'$1 $2Your plan$3'),
  // Then the plain names, only where a tab is meant ("a diet", "workout" and "Workout 1" stay).
  (RegExp('(\\*\\*|\\b)Workout(\\*\\*)?(?= tab)'), r'$1Train$2'),
  (RegExp('(\\*\\*|\\b)Diet(\\*\\*)?(?= tab)'), r'$1Food$2'),
  (RegExp('\\b([Oo]pen(?:ed)?|[Ii]n) (\\*\\*)?Workout(\\*\\*)?(?=[,.;:)]|\$| (?:once|and|to|on)\\b)'), r'$1 $2Train$3'),
  (RegExp('\\b([Oo]pen(?:ed)?|[Ii]n) (\\*\\*)?Diet(\\*\\*)?(?=[,.;:)]|\$| (?:once|and|to|on)\\b)'), r'$1 $2Food$3'),
];
