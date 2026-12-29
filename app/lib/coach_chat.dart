// Levlofit AI: a full-screen chat in the shape people know from ChatGPT. Chats in a side list, one memory
// across them, replies that write themselves in, and any sent message can be edited or a reply regenerated.
import 'dart:async';
import 'dart:math' as math;

import 'package:flutter/foundation.dart' show defaultTargetPlatform;
import 'package:flutter/material.dart';
import 'package:flutter/rendering.dart' show RenderAbstractViewport;
import 'package:flutter/services.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

import 'coach_memory.dart';
import 'country.dart';
import 'icons.dart';
import 'main.dart';
import 'steps.dart' show coachStepsPayload, latestSteps, stepsShareWithCoach;
import 'swaps.dart';
import 'tab_names.dart';
import 'theme.dart';

/// The week's sessions and the day's planned meals as the app shows them, for Levlofit AI (coach-chat parseSheet).
/// Set by the dashboard (week) and the Diet tab (meals); null until then.
String? coachWeekSheet, coachMealSheet;

/// What the planned week is short of, for the monthly food talk (meal_edit.dart weekShortNote). Set by the Diet tab; null in a
/// pregnancy, with kidney disease or on a doctor's hold, whose needs differ.
String? coachFoodNote;

/// A question for the coach's tab: the shell opens the tab, and the chat there takes the question, sends it in a new
/// chat and sets this back to null.
final coachAsk = ValueNotifier<String?>(null);

/// The tab's chat, so the system back gesture can close its list of chats first (dashboard.dart).
final coachTab = GlobalKey<ScaffoldState>();

/// Opens Levlofit AI as a panel over a screen that is not one of the tabs, such as a running session.
/// [prompt] starts a new chat with that message already sent.
Future<void> openCoach(BuildContext context, {String? prompt}) => showGeneralDialog<void>(
      context: context,
      barrierDismissible: true,
      barrierLabel: 'Close Levlofit AI',
      barrierColor: Colors.black.withValues(alpha: 0.28),
      transitionDuration: motion(context, Motion.long),
      pageBuilder: (context, _, _) {
        final size = MediaQuery.sizeOf(context);
        final insets = MediaQuery.viewInsetsOf(context);
        final pad = MediaQuery.paddingOf(context);
        final phone = size.width < 600;
        return SafeArea(
          child: AnimatedPadding(
            duration: motion(context, Motion.medium),
            padding: EdgeInsets.only(left: 12, right: phone ? 12 : 24, top: 12, bottom: (phone ? 12 : 24) + insets.bottom),
            child: Align(
              alignment: Alignment.bottomRight,
              child: ConstrainedBox(
                // Phones: a tall sheet (up to 90% of the screen), easier to read and type in than a corner card.
                constraints: BoxConstraints(
                  maxWidth: phone ? double.infinity : 420,
                  maxHeight: (size.height - insets.bottom - pad.vertical - 24).clamp(320.0, phone ? size.height * 0.9 : 680.0),
                ),
                child: Material(
                  elevation: 24,
                  shadowColor: Colors.black54,
                  borderRadius: BorderRadius.circular(28),
                  clipBehavior: Clip.antiAlias,
                  color: Theme.of(context).colorScheme.surface,
                  // The panel already moves above the keyboard, so the chat inside must not shrink for it again.
                  // Same for the notch and home bar: the panel sits inside the safe area already.
                  child: MediaQuery.removePadding(
                    context: context,
                    removeTop: true,
                    removeBottom: true,
                    child: MediaQuery.removeViewInsets(context: context, removeBottom: true, child: CoachScreen(prompt: prompt)),
                  ),
                ),
              ),
            ),
          ),
        );
      },
      transitionBuilder: (context, a, _, child) {
        final curve = CurvedAnimation(parent: a, curve: spring, reverseCurve: Curves.easeInCubic);
        // Phones: rises from the bottom like a sheet. Larger screens: grows out of the launcher corner.
        if (MediaQuery.sizeOf(context).width < 600) {
          return FadeTransition(
            opacity: curve,
            child: SlideTransition(position: Tween(begin: const Offset(0, 0.12), end: Offset.zero).animate(curve), child: child),
          );
        }
        return FadeTransition(
          opacity: curve,
          child: ScaleTransition(scale: Tween(begin: 0.86, end: 1.0).animate(curve), alignment: Alignment.bottomRight, child: child),
        );
      },
    );

/// What they typed themselves: a message in another language is saved with the English the coach read below it (language.ts).
String typedPart(String text) => text.split('\n\nIn English: ').first;

/// Levlofit AI's face: a robot head with a sweatband, a visor with two eyes and an antenna, on a round charcoal badge.
/// It blinks every few seconds and now and then looks to a side or nods, so it feels awake (owner 2026-12-27). Between two
/// moves nothing runs but one timer; with reduced motion, off screen or in the background it holds still.
class FitBot extends StatefulWidget {
  const FitBot({super.key, required this.size});
  final double size;

  @override
  State<FitBot> createState() => _FitBotState();
}

class _FitBotState extends State<FitBot> with SingleTickerProviderStateMixin, WidgetsBindingObserver {
  late final _move = AnimationController(vsync: this);
  Timer? _next;
  var _act = BotAct.blink;
  var _turn = 0;
  var _awake = false;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _wake();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) => _wake();

  void _wake() {
    final state = WidgetsBinding.instance.lifecycleState;
    final awake = !MediaQuery.disableAnimationsOf(context) && TickerMode.valuesOf(context).enabled && (state == null || state == AppLifecycleState.resumed);
    if (awake == _awake) return;
    _awake = awake;
    _next?.cancel();
    if (awake) {
      _wait();
    } else {
      _move.value = 0;
    }
  }

  void _wait() => _next = Timer(Duration(milliseconds: 2400 + (_turn * 1370) % 2300), () {
        if (!mounted || !_awake) return;
        _act = botActs[_turn++ % botActs.length];
        _move
          ..duration = Duration(milliseconds: _act == BotAct.blink ? 220 : _act == BotAct.doubleBlink ? 460 : 1500)
          ..forward(from: 0).whenComplete(() {
            if (mounted && _awake) _wait();
          });
      });

  @override
  void dispose() {
    _next?.cancel();
    WidgetsBinding.instance.removeObserver(this);
    _move.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => ExcludeSemantics(
        child: Container(
          width: widget.size,
          height: widget.size,
          // The thin light edge keeps the badge apart from a dark page.
          decoration: BoxDecoration(shape: BoxShape.circle, color: charcoal, border: Border.all(color: cloud.withValues(alpha: 0.35))),
          child: RepaintBoundary(child: AnimatedBuilder(animation: _move, builder: (_, _) => CustomPaint(painter: _FitBotPainter(botPose(_act, _move.value))))),
        ),
      );
}

enum BotAct { blink, doubleBlink, lookLeft, lookRight, nod }

/// The order of its moves: mostly blinks, with a look or a nod in between.
const botActs = [BotAct.blink, BotAct.lookLeft, BotAct.blink, BotAct.nod, BotAct.doubleBlink, BotAct.lookRight];

/// How it stands at [t] (0 to 1) of a move, on the 64-unit grid: [open] eyes from 0 to 1, [look] sideways, [dip] of the head and
/// [glow] of the antenna. At 0 and at 1 it always stands still, so one move never jumps into the next.
typedef BotPose = ({double open, double look, double dip, double glow});
BotPose botPose(BotAct act, double t) {
  if (t <= 0 || t >= 1) return (open: 1, look: 0, dip: 0, glow: 0);
  double hump(double x) => math.sin(math.pi * x.clamp(0, 1)); // 0, up to 1, back to 0
  double hold(double x) => Curves.easeInOutCubic.transform((x < 0.5 ? x * 4 : (1 - x) * 4).clamp(0, 1).toDouble()); // there, stay, back
  return switch (act) {
    BotAct.blink => (open: 1 - hump(t), look: 0, dip: 0, glow: 0),
    BotAct.doubleBlink => (open: 1 - hump(t < 0.5 ? t * 2 : t * 2 - 1), look: 0, dip: 0, glow: 0),
    BotAct.lookLeft => (open: 1, look: -2.6 * hold(t), dip: 0, glow: 0),
    BotAct.lookRight => (open: 1, look: 2.6 * hold(t), dip: 0, glow: 0),
    BotAct.nod => (open: 1 - 0.35 * hump(t), look: 0, dip: 2.2 * hump((t * 2) % 1), glow: hump(t)),
  };
}

class _FitBotPainter extends CustomPainter {
  const _FitBotPainter(this.pose);
  final BotPose pose;

  @override
  void paint(Canvas canvas, Size size) {
    canvas.scale(size.width / 64); // drawn on a 64-unit grid
    final fill = Paint()..isAntiAlias = true;
    void box(double x, double y, double w, double h, double r, Color color) => canvas.drawRRect(RRect.fromRectAndRadius(Rect.fromLTWH(x, y, w, h), Radius.circular(r)), fill..color = color);
    canvas.translate(0, pose.dip); // the head nods; the badge stays
    box(31, 12, 2, 7, 1, cloud); // antenna
    canvas.drawCircle(const Offset(32, 11), 2.6 + 0.9 * pose.glow, fill..color = accent);
    box(13, 21, 4, 12, 2, cloud); // ears
    box(47, 21, 4, 12, 2, cloud);
    box(16, 18, 32, 28, 10, cloud); // head
    box(16, 22.5, 32, 4.5, 0, accent); // sweatband
    box(20, 29, 24, 12, 6, charcoal); // visor
    final h = 0.8 + 4.2 * pose.open; // shut, an eye is a thin line
    box(25.5 + pose.look, 35 - h / 2, 4, h, math.min(2, h / 2), accent); // eyes
    box(34.5 + pose.look, 35 - h / 2, 4, h, math.min(2, h / 2), accent);
  }

  @override
  bool shouldRepaint(_FitBotPainter old) => old.pose != pose;
}

class _Msg {
  _Msg(this.role, this.text, {this.id, this.fresh = false, this.suggestions = const [], this.swap, this.change, this.meal, this.planChange});
  final String role;
  final String text;
  final List<Fact> suggestions; // facts the coach suggests remembering; the person decides on the card
  final SwapProposal? swap; // a checked swap of today's move; nothing changes until the person taps Swap
  final ChangeProposal? change; // a lighter day for today's session, also only after the person confirms
  final MealProposal? meal; // diary entries for a meal, logged only after the person taps Log it
  final PlanChangeProposal? planChange; // a body goal, pace or days change, applied only after the person confirms
  int? id; // set once the server has saved it; only saved messages can be edited
  final key = GlobalKey(); // finds the reply on screen (_toEnd)
  bool fresh; // a reply that has just arrived writes itself in once

  bool get mine => role == 'user';
}

typedef _Thread = ({String id, String title, DateTime updated});

/// Data access. The screen takes these as a parameter so tests can supply their own.
typedef CoachApi = ({
  Future<(String name, List<dynamic> threads)> Function() boot,
  Future<List<dynamic>> Function(String threadId) messages,
  Future<Map<dynamic, dynamic>> Function(Map<String, dynamic> body) send,
  Future<void> Function(String threadId) deleteThread,
});

final CoachApi supabaseCoach = (
  boot: () async {
    final [profile, threads] = await Future.wait<dynamic>([
      supabase.from('profiles').select('display_name').eq('id', supabase.auth.currentUser!.id).maybeSingle(),
      supabase.from('coach_threads').select('id, title, updated_at').order('updated_at', ascending: false).limit(50),
    ]);
    return ((profile?['display_name'] as String?) ?? '', threads as List);
  },
  messages: (id) => supabase.from('coach_messages').select('id, role, content').eq('thread_id', id).order('id', ascending: true).limit(200),
  send: (body) async => (await supabase.functions.invoke('coach-chat', body: {...body, 'country': ?await phoneCountry()})).data as Map,
  deleteThread: (id) => supabase.from('coach_threads').delete().eq('id', id),
);

class CoachScreen extends StatefulWidget {
  const CoachScreen({super.key, this.prompt, this.inTab = false, this.onBack, this.api, this.memory, this.swaps});
  final String? prompt;
  final bool inTab; // a page of the shell: a back arrow instead of a close button, and questions come from [coachAsk]
  final VoidCallback? onBack; // to the page the coach was opened from
  final CoachApi? api; // tests only; the app uses Supabase
  final MemoryApi? memory; // tests only
  final SwapApi? swaps; // tests only

  @override
  State<CoachScreen> createState() => _CoachScreenState();
}

class _CoachScreenState extends State<CoachScreen> {
  final _input = TextEditingController();
  final _focus = FocusNode();
  final _scroll = ScrollController();
  final _messages = <_Msg>[];
  List<_Thread> _threads = [];
  String? _threadId;
  String _first = '';
  bool _busy = false;
  bool _loadingThread = false;
  int? _editing; // index of the message being edited
  ({String text, int? editFrom, int cut, String clientMsgId})? _failed; // what to resend after an error, with the same id
  String? _error;
  String? _deleting; // the chat whose deletion is on its way
  bool _booted = false;

  late final CoachApi _api = widget.api ?? supabaseCoach;
  late final MemoryApi _memory = widget.memory ?? supabaseMemory;
  late final SwapApi _swaps = widget.swaps ?? supabaseSwaps;
  bool get _deletingCurrent => _deleting != null && _deleting == _threadId;

  static const _starters = [
    'Walk me through today\'s session',
    'What should I eat today?',
    'I missed a session. What now?',
    'I slept badly. Should I train?',
    'Why is my plan built this way?',
  ];

  @override
  void initState() {
    super.initState();
    _input.addListener(() => setState(() {}));
    if (widget.inTab) coachAsk.addListener(_onAsk);
    _boot();
  }

  @override
  void dispose() {
    coachAsk.removeListener(_onAsk);
    _input.dispose();
    _focus.dispose();
    _scroll.dispose();
    super.dispose();
  }

  Future<void> _boot() async {
    try {
      final (name, threads) = await _api.boot();
      _first = name.split(' ').first;
      _threads = [for (final t in threads) (id: t['id'] as String, title: t['title'] as String, updated: DateTime.parse(t['updated_at'] as String))];
    } catch (_) {
      // The chat works without the list; the next send retries the network.
    }
    if (!mounted) return;
    setState(() {});
    if (widget.prompt != null) _send(widget.prompt!);
    _booted = true;
    if (widget.inTab) _onAsk();
  }

  /// A question from another page: its own new chat. While a reply is on its way it waits in the message field.
  void _onAsk() {
    final ask = coachAsk.value;
    if (ask == null || !_booted) return;
    coachAsk.value = null;
    if (_busy) {
      _input.text = ask;
    } else {
      _openThread(null);
      _send(ask);
    }
  }

  /// Phone step totals for this message: only if the person switched on sharing on Today and they were read in
  /// the last day (steps.dart). The server checks them again and uses them only for activity questions.
  Map<String, dynamic>? _sharedSteps() {
    try {
      final s = latestSteps;
      return coachStepsPayload(s?.days, s?.readAt, DateTime.now(), consent: stepsShareWithCoach());
    } catch (_) {
      return null; // no device settings yet (tests, first frame): send nothing
    }
  }

  /// While a reply is on its way the chat cannot change: the reply belongs to the chat it was asked in.
  bool _waitForReply() {
    if (!_busy) return false;
    ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Wait for Levlofit AI to finish replying first.')));
    return true;
  }

  /// One deletion at a time, and a chat that is being deleted cannot be opened.
  bool _waitForDelete() {
    if (_deleting == null) return false;
    ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Wait until the chat is deleted.')));
    return true;
  }

  Future<void> _openThread(String? id) async {
    if (_waitForReply()) return;
    if (id != null && id == _deleting && _waitForDelete()) return;
    setState(() {
      _threadId = id;
      _messages.clear();
      _editing = null;
      _error = null;
      _failed = null;
      _input.clear();
      _loadingThread = id != null;
    });
    if (id == null) return _focus.requestFocus();
    try {
      final rows = await _api.messages(id);
      if (!mounted || _threadId != id) return;
      _messages.addAll([for (final r in rows) _Msg(r['role'] as String, r['content'] as String, id: r['id'] as int)]);
    } catch (_) {
      _error = 'Could not open this chat. Check your connection.';
    }
    if (!mounted) return;
    setState(() => _loadingThread = false);
    _toEnd(jump: true);
  }

  /// Sends [text]. [cut] drops local messages from that index first (edit and regenerate); [editFrom] tells the server.
  /// [clientMsgId] identifies this message to the server; a retry reuses it, so a request that was saved but whose
  /// answer never arrived returns the saved reply instead of a second one.
  Future<void> _send(String text, {int? editFrom, int? cut, String? clientMsgId}) async {
    text = text.trim();
    if (text.isEmpty || _busy) return;
    if (_deletingCurrent) {
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('This chat is being deleted. Start a new chat to send a message.')));
      return;
    }
    final id = clientMsgId ?? newClientMsgId();
    HapticFeedback.selectionClick();
    if (defaultTargetPlatform == TargetPlatform.android || defaultTargetPlatform == TargetPlatform.iOS) _focus.unfocus(); // room to read the answer
    final at = cut ?? _messages.length;
    setState(() {
      _messages.removeRange(at, _messages.length);
      _messages.add(_Msg('user', text));
      _input.clear();
      _editing = null;
      _busy = true;
      _error = null;
      _failed = null;
    });
    _toEnd();
    try {
      final today = todaySession;
      final data = await _api.send({
        'message': text, 'threadId': ?_threadId, 'editFrom': ?editFrom, 'clientMsgId': id, 'activity': ?_sharedSteps(),
        'localDay': localDayNow(), // this phone's calendar day, not the server's UTC date (audit F7)
        if (coachWeekSheet != null || coachMealSheet != null) 'sheet': {'week': ?coachWeekSheet, 'meals': ?coachMealSheet},
        if (today != null) 'today': {'day': today.day, 'ids': today.ids, 'restDays': today.restDays},
      });
      if (data['locked'] == true) swapsChanged.value++; // a warning sign told in chat locked the sessions: the tabs read again
      if (!mounted) return;
      final threadId = data['threadId'] as String;
      setState(() {
        _messages.last.id = data['userMessageId'] as int?;
        final suggested = [for (final s in (data['suggestions'] as List?) ?? const []) if (s is Map) factFromRow({...s, 'status': 'suggested'})];
        _messages.add(_Msg('assistant', data['reply'] as String, id: data['assistantMessageId'] as int?, fresh: true, suggestions: suggested, swap: swapFromJson(data['swap']), change: changeFromJson(data['change']), meal: mealFromJson(data['meal']), planChange: planChangeFromJson(data['planChange'])));
        final known = _threads.where((t) => t.id == threadId).map((t) => t.title).firstOrNull;
        _threadId = threadId;
        _threads = [(id: threadId, title: known ?? (data['title'] as String?) ?? 'Chat', updated: DateTime.now()), ..._threads.where((t) => t.id != threadId)];
      });
    } on FunctionException catch (e) {
      final d = e.details;
      // replyMissing: this id is saved without a reply (deleted since), so it can never be answered; retry under a new id.
      final retryId = d is Map && d['replyMissing'] == true ? newClientMsgId() : id;
      _fail(d is Map && d['error'] is String ? d['error'] as String : 'Levlofit AI is unavailable. Try again.', text, editFrom, at, retryId);
    } catch (_) {
      _fail('Could not reach Levlofit AI. Check your connection.', text, editFrom, at, id);
    } finally {
      if (mounted) setState(() => _busy = false);
      _toEnd();
    }
  }

  void _fail(String message, String text, int? editFrom, int cut, String clientMsgId) {
    if (!mounted) return;
    setState(() {
      _error = message;
      _failed = (text: text, editFrom: editFrom, cut: cut, clientMsgId: clientMsgId);
    });
  }

  void _regenerate() {
    final i = _messages.lastIndexWhere((m) => m.mine);
    if (i < 0 || _messages[i].id == null) return;
    _send(typedPart(_messages[i].text), editFrom: _messages[i].id, cut: i);
  }

  void _startEdit(int i) {
    setState(() {
      _editing = i;
      _input.text = typedPart(_messages[i].text);
    });
    _focus.requestFocus();
  }

  void _submit() {
    final i = _editing;
    if (i != null) {
      _send(_input.text, editFrom: _messages[i].id, cut: i);
    } else {
      _send(_input.text);
    }
  }

  Future<void> _deleteThread(_Thread t) async {
    if (_waitForDelete()) return;
    if (_threadId == t.id && _waitForReply()) return;
    setState(() => _deleting = t.id);
    try {
      await _api.deleteThread(t.id);
      if (!mounted) return;
      setState(() {
        _threads = _threads.where((x) => x.id != t.id).toList();
        _deleting = null;
      });
      if (_threadId == t.id) _openThread(null);
    } catch (_) {
      if (!mounted) return;
      setState(() => _deleting = null);
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Could not delete that chat.')));
    }
  }

  Future<void> _showMemory() => showModalBottomSheet<void>(
        context: context,
        isScrollControlled: true,
        builder: (_) => MemorySheet(api: _memory),
      );

  /// To the newest message. A reply longer than the screen stops at its first line, so it is read from the start.
  /// [grow]: the reply is being written; never pulls back someone who scrolled ahead.
  void _toEnd({bool jump = false, bool grow = false}) => WidgetsBinding.instance.addPostFrameCallback((_) {
        if (!_scroll.hasClients) return;
        final p = _scroll.position;
        final last = _messages.lastOrNull;
        final reply = last == null || last.mine ? null : last.key.currentContext?.findRenderObject();
        final top = reply == null ? double.infinity : RenderAbstractViewport.of(reply).getOffsetToReveal(reply, 0).offset;
        if (grow || jump) {
          final to = math.min(p.maxScrollExtent, top);
          if (jump || to > p.pixels) _scroll.jumpTo(to);
          return;
        }
        _scroll.animateTo(math.min(p.maxScrollExtent + 120, top), duration: motion(context, Motion.long), curve: spring);
      });

  @override
  Widget build(BuildContext context) {
    final t = Theme.of(context).textTheme;
    final title = _threadId == null ? 'New chat' : _threads.where((x) => x.id == _threadId).map((x) => x.title).firstOrNull ?? 'Chat';
    final lastAssistant = _messages.lastIndexWhere((m) => !m.mine);
    // One flat dark header, no fade: on a small phone the fade ended under the title, pale text on a pale page.
    final header = Theme.of(context).brightness == Brightness.dark ? const Color(0xFF2A2A2E) : charcoal;
    return Scaffold(
      key: widget.inTab ? coachTab : null,
      drawer: _ChatList(
        threads: _threads,
        current: _threadId,
        onOpen: (id) {
          Navigator.pop(context);
          _openThread(id);
        },
        onDelete: _deleteThread,
        onMemory: () {
          Navigator.pop(context);
          _showMemory();
        },
      ),
      appBar: AppBar(
        backgroundColor: header,
        foregroundColor: cloud,
        leading: widget.inTab ? BackButton(onPressed: widget.onBack) : const SizedBox.shrink(),
        leadingWidth: widget.inTab ? null : 16,
        titleSpacing: 0,
        title: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Row(mainAxisSize: MainAxisSize.min, children: [
            const FitBot(size: 32),
            const SizedBox(width: 8),
            Flexible(child: Text('Levlofit AI', maxLines: 1, overflow: TextOverflow.ellipsis, style: t.titleLarge?.copyWith(color: cloud))),
          ]),
          Text(_messages.isEmpty ? 'Your coach, not a doctor' : title, maxLines: 1, overflow: TextOverflow.ellipsis, style: t.bodySmall?.copyWith(color: cloud.withValues(alpha: 0.75))),
        ]),
        actions: [
          Builder(builder: (context) => IconButton(tooltip: 'Your chats', icon: const Icon(LvIcons.clockCounterClockwise, size: 22), onPressed: () => Scaffold.of(context).openDrawer())),
          IconButton(tooltip: 'New chat', icon: const Icon(LvIcons.notePencil, size: 22), onPressed: _busy ? null : () => _openThread(null)),
          if (!widget.inTab) IconButton(tooltip: 'Close', icon: const Icon(LvIcons.x, size: 20), onPressed: () => Navigator.pop(context)),
          const SizedBox(width: 4),
        ],
      ),
      body: Column(children: [
        Expanded(
          child: Center(
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 760),
              child: _loadingThread
                  ? const Center(child: _Typing())
                  : _messages.isEmpty && !_busy
                      ? _Empty(first: _first, starters: _starters, onPick: _send)
                      : ListView.builder(
                          controller: _scroll,
                          padding: const EdgeInsets.fromLTRB(20, 12, 20, 24),
                          itemCount: _messages.length + 1,
                          itemBuilder: (context, i) {
                            if (i == _messages.length) return _tail();
                            final m = _messages[i];
                            return m.mine
                                ? _UserBubble(msg: m, editing: _editing == i, onEdit: m.id == null || _busy ? null : () => _startEdit(i))
                                : _Reply(
                                    key: m.key,
                                    msg: m,
                                    onRegenerate: i == lastAssistant && !_busy ? _regenerate : null,
                                    onTyped: () => m.fresh = false,
                                    onGrow: () => _toEnd(grow: true),
                                    below: m.suggestions.isEmpty && m.swap == null && m.change == null && m.meal == null && m.planChange == null
                                        ? null
                                        : Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                                            if (m.swap case final s?) SwapCard(key: ValueKey('swap-card-${s.id}'), proposal: s, api: _swaps),
                                            if (m.change case final c?) LighterCard(key: ValueKey('change-card-${c.id}'), proposal: c, api: _swaps),
                                            if (m.planChange case final pc?) PlanChangeCard(key: ValueKey('plan-change-card-${pc.id}'), proposal: pc),
                                            if (m.meal case final meal?) MealCard(key: ValueKey('meal-card-${m.id ?? i}'), proposal: meal, api: _swaps),
                                            if (m.suggestions.isNotEmpty) FactSuggestions(key: ValueKey('suggest-${m.id ?? i}'), facts: m.suggestions, api: _memory),
                                          ]),
                                  );
                          },
                        ),
            ),
          ),
        ),
        _Composer(
          controller: _input,
          focus: _focus,
          busy: _busy || _deletingCurrent,
          editing: _editing != null,
          onCancelEdit: () => setState(() {
            _editing = null;
            _input.clear();
          }),
          onSend: _submit,
        ),
      ]),
    );
  }

  /// Under the last message: the thinking dots, or the error with a retry.
  Widget _tail() {
    if (_busy) return const Padding(padding: EdgeInsets.only(top: 4), child: _Typing());
    if (_error == null) return const SizedBox.shrink();
    final f = _failed;
    return Padding(
      padding: const EdgeInsets.only(top: 8),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        ErrorLine(_error!),
        if (f != null)
          TextButton.icon(
            onPressed: () => _send(f.text, editFrom: f.editFrom, cut: f.cut, clientMsgId: f.clientMsgId),
            icon: const Icon(LvIcons.arrowsClockwise, size: 16),
            label: const Text('Try again'),
          ),
      ]),
    );
  }
}

class _ChatList extends StatelessWidget {
  const _ChatList({required this.threads, required this.current, required this.onOpen, required this.onDelete, required this.onMemory});
  final List<_Thread> threads;
  final String? current;
  final void Function(String? id) onOpen;
  final void Function(_Thread t) onDelete;
  final VoidCallback onMemory;

  static String _when(DateTime d) {
    final days = DateTime.now().difference(d).inDays;
    return days == 0 ? 'Today' : days == 1 ? 'Yesterday' : days < 7 ? '$days days ago' : '${d.day}/${d.month}/${d.year}';
  }

  @override
  Widget build(BuildContext context) {
    final c = Theme.of(context).colorScheme;
    final t = Theme.of(context).textTheme;
    return Drawer(
      backgroundColor: c.surface,
      shape: const RoundedRectangleBorder(borderRadius: BorderRadius.horizontal(right: Radius.circular(28))),
      child: SafeArea(
        child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 16, 16, 8),
            child: FilledButton.icon(onPressed: () => onOpen(null), icon: const Icon(LvIcons.notePencil, size: 18), label: const Text('New chat')),
          ),
          Padding(padding: const EdgeInsets.fromLTRB(24, 16, 24, 8), child: Text('Your chats', style: t.titleMedium)),
          Expanded(
            child: threads.isEmpty
                ? Padding(padding: const EdgeInsets.all(24), child: Text('Your chats will appear here.', style: t.bodyMedium?.copyWith(color: c.onSurfaceVariant)))
                : ListView(padding: const EdgeInsets.symmetric(horizontal: 8), children: [
                    for (final th in threads)
                      Material(
                        color: th.id == current ? c.surfaceContainerHighest : Colors.transparent,
                        borderRadius: BorderRadius.circular(14),
                        child: ListTile(
                          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                          title: Text(th.title, maxLines: 2, overflow: TextOverflow.ellipsis, style: t.bodyLarge?.copyWith(fontWeight: FontWeight.w600)),
                          subtitle: Text(_when(th.updated), style: t.bodySmall?.copyWith(color: c.onSurfaceVariant)),
                          onTap: () => onOpen(th.id),
                          trailing: IconButton(tooltip: 'Delete chat', icon: Icon(LvIcons.trash, size: 18, color: c.onSurfaceVariant), onPressed: () => onDelete(th)),
                        ),
                      ),
                  ]),
          ),
          Divider(height: 1, color: c.outline),
          ListTile(leading: const Icon(LvIcons.brain), title: const Text('Memory'), subtitle: const Text('What your coach remembers'), onTap: onMemory),
        ]),
      ),
    );
  }
}

class _Empty extends StatelessWidget {
  const _Empty({required this.first, required this.starters, required this.onPick});
  final String first;
  final List<String> starters;
  final void Function(String) onPick;

  @override
  Widget build(BuildContext context) {
    final c = Theme.of(context).colorScheme;
    final t = Theme.of(context).textTheme;
    return ListView(
      padding: const EdgeInsets.fromLTRB(20, 28, 20, 24),
      children: [
        Text(first.isEmpty ? 'What do you need today?' : 'What do you need today, $first?', style: t.headlineMedium),
        const SizedBox(height: 8),
        Text('I know your plan and what you have logged, and I remember what you tell me.', style: t.bodyLarge?.copyWith(color: c.onSurfaceVariant)),
        const SizedBox(height: 20),
        for (final text in starters)
          InkWell(
            onTap: () => onPick(text),
            child: Container(
              constraints: const BoxConstraints(minHeight: 56),
              padding: const EdgeInsets.symmetric(vertical: 10),
              decoration: BoxDecoration(border: Border(bottom: BorderSide(color: c.outline))),
              child: Row(children: [
                Expanded(child: Text(text, style: t.bodyLarge?.copyWith(fontWeight: FontWeight.w600))),
                const SizedBox(width: 10),
                Icon(LvIcons.arrowUp, size: 18, color: c.onSurfaceVariant),
              ]),
            ),
          ),
      ],
    );
  }
}

class _UserBubble extends StatelessWidget {
  const _UserBubble({required this.msg, required this.editing, required this.onEdit});
  final _Msg msg;
  final bool editing;
  final VoidCallback? onEdit;

  @override
  Widget build(BuildContext context) {
    final c = Theme.of(context).colorScheme;
    return _Arrive(
      child: Padding(
        padding: const EdgeInsets.only(top: 12, bottom: 4),
        child: Column(crossAxisAlignment: CrossAxisAlignment.end, children: [
          GestureDetector(
            onLongPress: onEdit,
            child: AnimatedContainer(
              duration: motion(context, Motion.medium),
              constraints: BoxConstraints(maxWidth: MediaQuery.sizeOf(context).width * 0.8),
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
              decoration: BoxDecoration(
                color: c.secondary,
                borderRadius: const BorderRadius.only(topLeft: Radius.circular(20), topRight: Radius.circular(20), bottomLeft: Radius.circular(20), bottomRight: Radius.circular(6)),
                border: Border.all(color: editing ? c.primary : Colors.transparent, width: 1.5),
              ),
              child: SelectableText(msg.text, style: Theme.of(context).textTheme.bodyLarge?.copyWith(height: 1.45, color: c.onSecondary)),
            ),
          ),
          Row(mainAxisSize: MainAxisSize.min, children: [
            _Action(icon: LvIcons.copy, label: 'Copy', onTap: () => _copy(context, msg.text)),
            if (onEdit != null) _Action(icon: LvIcons.pencilSimple, label: 'Edit', onTap: onEdit!),
          ]),
        ]),
      ),
    );
  }
}

/// The assistant's turn: no bubble, full width, formatted, with actions underneath.
class _Reply extends StatelessWidget {
  const _Reply({super.key, required this.msg, required this.onRegenerate, required this.onTyped, required this.onGrow, this.below});
  final _Msg msg;
  final VoidCallback? onRegenerate;
  final VoidCallback onTyped, onGrow;
  final Widget? below; // memory suggestions for this reply

  @override
  Widget build(BuildContext context) {
    final text = newTabNames(msg.text);
    return _Arrive(
      child: Padding(
        padding: const EdgeInsets.only(top: 14, bottom: 4),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          msg.fresh ? _Typewriter(text: text, onDone: onTyped, onGrow: onGrow) : Markdown(text),
          // The icons line up with the text: the button's own padding hangs outside it.
          Transform.translate(
            offset: const Offset(-12, 0),
            child: Row(children: [
              _Action(icon: LvIcons.copy, label: 'Copy', onTap: () => _copy(context, text)),
              if (onRegenerate != null) _Action(icon: LvIcons.arrowsClockwise, label: 'Regenerate', onTap: onRegenerate!),
            ]),
          ),
          ?below,
        ]),
      ),
    );
  }
}

void _copy(BuildContext context, String text) {
  Clipboard.setData(ClipboardData(text: text));
  HapticFeedback.selectionClick();
  ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Copied'), duration: Duration(seconds: 1)));
}

class _Action extends StatelessWidget {
  const _Action({required this.icon, required this.label, required this.onTap});
  final IconData icon;
  final String label;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) => IconButton(
        tooltip: label,
        visualDensity: VisualDensity.compact,
        iconSize: 16,
        color: Theme.of(context).colorScheme.onSurfaceVariant,
        onPressed: onTap,
        icon: Icon(icon),
      );
}

/// Reveals a new reply word by word, so it arrives like a live answer instead of a block.
class _Typewriter extends StatefulWidget {
  const _Typewriter({required this.text, required this.onDone, required this.onGrow});
  final String text;
  final VoidCallback onDone, onGrow;

  @override
  State<_Typewriter> createState() => _TypewriterState();
}

class _TypewriterState extends State<_Typewriter> with SingleTickerProviderStateMixin {
  late final _c = AnimationController(vsync: this, duration: Duration(milliseconds: (widget.text.length * 9).clamp(300, 3200)));
  int _lines = 0;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_c.isAnimating || _c.isCompleted) return;
    if (MediaQuery.disableAnimationsOf(context)) {
      _c.value = 1;
      widget.onDone();
      return;
    }
    _c.addListener(() {
      // Keep the newest line in view while it writes.
      final lines = '\n'.allMatches(_visible).length;
      if (lines != _lines) {
        _lines = lines;
        widget.onGrow();
      }
    });
    _c.forward().whenComplete(widget.onDone);
  }

  String get _visible {
    final n = (widget.text.length * Curves.easeOut.transform(_c.value)).round();
    final cut = widget.text.indexOf(' ', n); // whole words only
    return cut < 0 ? widget.text : widget.text.substring(0, cut);
  }

  @override
  void dispose() {
    _c.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => AnimatedBuilder(animation: _c, builder: (_, _) => Markdown(_visible));
}

/// Just enough Markdown for chat replies: headings, bullet and numbered lists, tables, **bold**, `code`, *small print*, paragraphs.
class Markdown extends StatelessWidget {
  const Markdown(this.text, {super.key});
  final String text;

  static final _inline = RegExp(r'\*\*(.+?)\*\*|`([^`]+)`|(?<![\w*])\*([^\s*](?:[^*]*[^\s*])?)\*(?![\w*])');
  static final _heading = RegExp(r'^#{1,4}\s+(.*)');
  static final _bullet = RegExp(r'^(\s*)[-*•]\s+(.*)');
  static final _number = RegExp(r'^(\s*)(\d+)[.)]\s+(.*)');
  static final _rule = RegExp(r'^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$');

  /// The cells of a table line ("| a | b |"), or null for any other line.
  static List<String>? _row(String line) {
    final s = line.trim();
    if (!s.startsWith('|') || s.length < 3 || !s.substring(1).contains('|')) return null;
    final inner = s.endsWith('|') ? s.substring(1, s.length - 1) : s.substring(1);
    return [for (final c in inner.split('|')) c.trim()];
  }

  List<InlineSpan> _spans(BuildContext context, String s) {
    final c = Theme.of(context).colorScheme;
    final out = <InlineSpan>[];
    var at = 0;
    for (final m in _inline.allMatches(s)) {
      if (m.start > at) out.add(TextSpan(text: s.substring(at, m.start)));
      out.add(m[1] != null
          ? TextSpan(text: m[1], style: const TextStyle(fontWeight: FontWeight.w700))
          : m[2] != null
              ? TextSpan(text: m[2], style: monoNumber(context, size: 14).copyWith(backgroundColor: c.surfaceContainerHighest))
              : TextSpan(text: m[3], style: TextStyle(fontSize: 13, color: c.onSurfaceVariant))); // *small print*: food sources
      at = m.end;
    }
    if (at < s.length) out.add(TextSpan(text: s.substring(at)));
    return out;
  }

  @override
  Widget build(BuildContext context) {
    final t = Theme.of(context).textTheme;
    final c = Theme.of(context).colorScheme;
    final body = t.bodyLarge?.copyWith(height: 1.55);
    Widget item(String indent, Widget marker, String content) => Padding(
          padding: EdgeInsets.only(left: indent.length > 1 ? 18 : 0, bottom: 4),
          child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
            SizedBox(width: 22, child: marker),
            Expanded(child: Text.rich(TextSpan(children: _spans(context, content)), style: body)),
          ]),
        );
    final blocks = <Widget>[];
    final table = <List<String>>[]; // rows of a | table | being read
    void flushTable() {
      if (table.isEmpty) return;
      final cols = table.map((r) => r.length).reduce((a, b) => a > b ? a : b);
      final rows = [for (final r in table) [...r, for (var i = r.length; i < cols; i++) '']];
      table.clear();
      blocks.add(Padding(
        padding: const EdgeInsets.symmetric(vertical: 6),
        child: SingleChildScrollView(
          scrollDirection: Axis.horizontal,
          child: Table(
            defaultColumnWidth: const IntrinsicColumnWidth(),
            border: TableBorder(horizontalInside: BorderSide(color: c.outline)),
            children: [
              for (final (n, r) in rows.indexed)
                TableRow(
                  decoration: n == 0 ? BoxDecoration(color: c.surfaceContainerHighest) : null,
                  children: [
                    for (final cell in r)
                      ConstrainedBox(
                        constraints: const BoxConstraints(maxWidth: 220),
                        child: Padding(
                          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 6),
                          child: Text.rich(TextSpan(children: _spans(context, cell)), style: n == 0 ? t.labelLarge?.copyWith(fontWeight: FontWeight.w700) : t.bodyMedium),
                        ),
                      ),
                  ],
                ),
            ],
          ),
        ),
      ));
    }

    for (final raw in text.split('\n')) {
      final line = raw.trimRight();
      final cells = _row(line);
      if (cells != null) {
        if (!_rule.hasMatch(line)) table.add(cells); // the |---| line under the header is not a row
        continue;
      }
      flushTable();
      if (line.trim().isEmpty) {
        blocks.add(const SizedBox(height: 8));
      } else if (_heading.firstMatch(line) case final h?) {
        blocks.add(Padding(padding: const EdgeInsets.only(top: 8, bottom: 4), child: Text.rich(TextSpan(children: _spans(context, h[1]!)), style: t.titleMedium)));
      } else if (_bullet.firstMatch(line) case final b?) {
        blocks.add(item(b[1]!, Padding(padding: const EdgeInsets.only(top: 10), child: Container(width: 5, height: 5, decoration: BoxDecoration(color: c.primary, shape: BoxShape.circle))), b[2]!));
      } else if (_number.firstMatch(line) case final n?) {
        blocks.add(item(n[1]!, Text('${n[2]}.', style: body?.copyWith(color: c.tertiary, fontWeight: FontWeight.w600)), n[3]!));
      } else {
        blocks.add(Padding(padding: const EdgeInsets.only(bottom: 2), child: Text.rich(TextSpan(children: _spans(context, line)), style: body)));
      }
    }
    flushTable();
    return SelectionArea(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: blocks));
  }
}

class _Composer extends StatelessWidget {
  const _Composer({required this.controller, required this.focus, required this.busy, required this.editing, required this.onCancelEdit, required this.onSend});
  final TextEditingController controller;
  final FocusNode focus;
  final bool busy, editing;
  final VoidCallback onCancelEdit, onSend;

  @override
  Widget build(BuildContext context) {
    final c = Theme.of(context).colorScheme;
    final t = Theme.of(context).textTheme;
    final ready = controller.text.trim().isNotEmpty && !busy;
    return SafeArea(
      top: false,
      child: Center(
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 760),
          child: Padding(
            padding: const EdgeInsets.fromLTRB(16, 4, 16, 10),
            child: Column(mainAxisSize: MainAxisSize.min, children: [
              AnimatedSize(
                duration: motion(context, Motion.medium),
                curve: spring,
                child: editing
                    ? Padding(
                        padding: const EdgeInsets.only(bottom: 6, left: 4),
                        child: Row(children: [
                          Icon(LvIcons.pencilSimple, size: 14, color: c.tertiary),
                          const SizedBox(width: 6),
                          Expanded(child: Text('Editing your message. The chat continues from here.', style: t.bodySmall?.copyWith(color: c.onSurfaceVariant))),
                          TextButton(onPressed: onCancelEdit, child: const Text('Cancel')),
                        ]),
                      )
                    : const SizedBox(width: double.infinity),
              ),
              Container(
                padding: const EdgeInsets.fromLTRB(18, 4, 6, 4),
                decoration: BoxDecoration(color: c.surface, borderRadius: BorderRadius.circular(28), border: Border.all(color: editing ? c.primary : c.outline)),
                child: Row(crossAxisAlignment: CrossAxisAlignment.end, children: [
                  Expanded(
                    child: CallbackShortcuts(
                      // Enter sends, Shift+Enter breaks the line (keyboards on phones keep their own newline key).
                      bindings: {const SingleActivator(LogicalKeyboardKey.enter): () => ready ? onSend() : null},
                      child: TextField(
                        controller: controller,
                        focusNode: focus,
                        maxLength: 2000,
                        minLines: 1,
                        maxLines: 6,
                        textCapitalization: TextCapitalization.sentences,
                        decoration: const InputDecoration(
                          hintText: 'Ask or tell the coach',
                          counterText: '',
                          filled: false,
                          border: InputBorder.none,
                          enabledBorder: InputBorder.none,
                          focusedBorder: InputBorder.none,
                          contentPadding: EdgeInsets.symmetric(vertical: 12),
                        ),
                      ),
                    ),
                  ),
                  Padding(
                    padding: const EdgeInsets.only(bottom: 4),
                    child: AnimatedContainer(
                      duration: motion(context, Motion.medium),
                      width: 40,
                      height: 40,
                      decoration: BoxDecoration(color: ready ? c.primary : c.surfaceContainerHighest, shape: BoxShape.circle),
                      child: IconButton(
                        tooltip: editing ? 'Save and resend' : 'Send',
                        padding: EdgeInsets.zero,
                        onPressed: ready ? onSend : null,
                        icon: Icon(LvIcons.arrowUp, size: 20, color: ready ? c.onPrimary : c.onSurfaceVariant),
                      ),
                    ),
                  ),
                ]),
              ),
              const SizedBox(height: 6),
              Text('Levlofit AI can make mistakes. Not a doctor. Plan numbers come from your plan.',
                  textAlign: TextAlign.center, style: t.bodySmall?.copyWith(color: c.onSurfaceVariant, fontSize: 11)),
            ]),
          ),
        ),
      ),
    );
  }
}

/// Eases a new message up into place.
class _Arrive extends StatelessWidget {
  const _Arrive({required this.child});
  final Widget child;

  @override
  Widget build(BuildContext context) => TweenAnimationBuilder<double>(
        tween: Tween(begin: 0, end: 1),
        duration: motion(context, Motion.long),
        curve: spring,
        builder: (_, v, child) => Opacity(opacity: v, child: Transform.translate(offset: Offset(0, 12 * (1 - v)), child: child)),
        child: child,
      );
}

/// Three dots that rise in turn while the model is answering.
class _Typing extends StatefulWidget {
  const _Typing();

  @override
  State<_Typing> createState() => _TypingState();
}

class _TypingState extends State<_Typing> with SingleTickerProviderStateMixin {
  late final _c = AnimationController(vsync: this, duration: const Duration(milliseconds: 1200))..repeat();

  @override
  void dispose() {
    _c.dispose();
    super.dispose();
  }

  // 1 while dot i is at its peak, easing back to 0 as the wave moves on.
  double _wave(int i) => (1 - ((_c.value * 3 - i) % 3)).clamp(0.0, 1.0);

  @override
  Widget build(BuildContext context) {
    final c = Theme.of(context).colorScheme;
    return Semantics(
      label: 'Levlofit AI is thinking',
      child: Padding(
        padding: const EdgeInsets.symmetric(vertical: 10),
        child: AnimatedBuilder(
          animation: _c,
          builder: (_, _) => Row(mainAxisSize: MainAxisSize.min, children: [
            for (var i = 0; i < 3; i++)
              Container(
                width: 8,
                height: 8,
                margin: EdgeInsets.only(right: 6, bottom: 5 * _wave(i)),
                decoration: BoxDecoration(color: c.primary.withValues(alpha: 0.35 + 0.65 * _wave(i)), shape: BoxShape.circle),
              ),
          ]),
        ),
      ),
    );
  }
}

/// A random version-4 UUID for one chat message (the server ignores anything that is not a UUID).
String newClientMsgId([math.Random? random]) {
  final r = random ?? math.Random.secure();
  final b = List<int>.generate(16, (_) => r.nextInt(256));
  b[6] = (b[6] & 0x0f) | 0x40; // version 4
  b[8] = (b[8] & 0x3f) | 0x80; // RFC 4122 variant
  final h = b.map((x) => x.toRadixString(16).padLeft(2, '0')).join();
  return '${h.substring(0, 8)}-${h.substring(8, 12)}-${h.substring(12, 16)}-${h.substring(16, 20)}-${h.substring(20)}';
}
