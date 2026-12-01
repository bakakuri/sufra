// Daily challenges, as the site's daily.js: three small tasks a day picked for each person (write a post, like five
// posts, a language lesson…), XP and a 🔥 streak, no coins. The server counts a task as soon as it is done
// (daily_tasks); the third one adds a bonus. A card on the home page and a page of its own with the week and the
// streaks of friends; in the evening a reminder comes when the streak would break (daily_remind).
import 'dart:math' as math;
import 'dart:ui' show ImageFilter;

import 'package:flutter/material.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../data/stores.dart';
import '../stories/stories.dart';
import '../ui/format.dart';
import '../ui/icons.dart';
import '../ui/theme.dart';
import '../ui/widgets.dart';
import 'services.dart';

/// the card over the feed: shown unless the person closed it (kept on the phone; the page can bring it back)
final dailyShow = ValueNotifier<bool>(true);
bool dailyShowLoaded = false; // the tests start over
Future<void> loadDailyShow() async {
  if (dailyShowLoaded) return;
  dailyShowLoaded = true;
  try {
    final p = await SharedPreferences.getInstance();
    dailyShow.value = !(p.getBool('daily.off') ?? false);
  } catch (_) {}
}

Future<void> setDailyShow(bool on) async {
  dailyShowLoaded = true;
  dailyShow.value = on;
  try {
    final p = await SharedPreferences.getInstance();
    await p.setBool('daily.off', !on);
  } catch (_) {}
}

int _n(Object? v) => v is num ? v.toInt() : int.tryParse('$v') ?? 0;

/// today's challenges, kept a little while so the card and the page share them
class DailyStore extends ChangeNotifier {
  Map<String, dynamic>? data;
  DateTime? _at;
  Future<Map<String, dynamic>?>? _busy;

  Future<Map<String, dynamic>?> load(BuildContext context, {bool force = false}) {
    if (!force && data != null && _at != null && DateTime.now().difference(_at!) < const Duration(seconds: 20)) return Future.value(data);
    final api = context.app.api;
    return _busy ??= () async {
      try {
        final d = await api.dailyTasks();
        data = d;
        _at = DateTime.now();
        notifyListeners();
        return d;
      } catch (_) {
        return data;
      } finally {
        _busy = null;
      }
    }();
  }
}

final daily = DailyStore();

List<Map<String, dynamic>> _tasks(Map<String, dynamic> d) => [for (final x in (d['tasks'] as List? ?? const [])) Map<String, dynamic>.from(x as Map)];

/// a finished task: a word, once
void dailyCheer(BuildContext context, Map<String, dynamic> d) {
  final fresh = [for (final x in (d['fresh'] as List? ?? const [])) '$x'];
  if (fresh.isEmpty) return;
  final ts = _tasks(d), done = [for (final k in fresh) if (k != 'all') ts.firstWhere((x) => x['k'] == k, orElse: () => const {})];
  final xp = done.fold<int>(0, (s, x) => s + _n(x['xp'])) + (fresh.contains('all') ? _n(d['bonus']) : 0);
  toast(context, fresh.contains('all') ? '🎉 დღის სამივე გამოწვევა შესრულდა! +$xp XP' : '✅ ${done.map((x) => x['title']).join(', ')} · +$xp XP · 🔥 ${_n(d['streak'])}');
}

const _icon = {'post': 'edit', 'comment': 'msg', 'react': 'heart', 'lesson': 'globe', 'story': 'camera', 'friend': 'users', 'message': 'send', 'film': 'play'};
const _go = {'post': 'დაწერე', 'comment': 'ფიდში', 'react': 'ფიდში', 'lesson': 'გაკვეთილი', 'story': 'ისტორია', 'friend': 'მოძებნე', 'message': 'ჩატი', 'film': 'ფილმები'};

/// where a task is done
Future<void> dailyGo(BuildContext context, String k, {VoidCallback? onWrite, VoidCallback? onFeed}) async {
  final app = context.app;
  switch (k) {
    case 'post':
      if (onWrite != null) {
        onWrite();
      } else {
        app.goHome?.call();
      }
    case 'lesson':
      await openService(context, 'langs');
    case 'film':
      await openService(context, 'films');
    case 'story':
      await addStory(context);
    case 'friend':
      app.goTab?.call('friends');
    case 'message':
      app.goTab?.call('chats');
    default:
      if (onFeed != null) {
        onFeed();
      } else {
        app.goHome?.call();
      }
  }
}

/// a task's circle: how far it has come, a tick when done
class _Ring extends StatelessWidget {
  const _Ring({required this.k, required this.have, required this.goal, required this.done});
  final String k;
  final int have, goal;
  final bool done;
  @override
  Widget build(BuildContext context) {
    final c = context.pc, ok = const Color(0xFF16A34A);
    return SizedBox(
      width: 38,
      height: 38,
      child: Stack(alignment: Alignment.center, children: [
        TweenAnimationBuilder<double>(
          tween: Tween(end: goal <= 0 ? 0 : math.min(1, have / goal)),
          duration: const Duration(milliseconds: 600),
          curve: Curves.easeOutCubic,
          builder: (_, v, __) => CircularProgressIndicator(value: v, strokeWidth: 3.2, color: done ? ok : c.accent, backgroundColor: c.sunk),
        ),
        PIcon(done ? 'check' : (_icon[k] ?? 'star'), size: 17, color: done ? ok : c.accent),
      ]),
    );
  }
}

class _Task extends StatelessWidget {
  const _Task(this.x, {required this.onTap, this.big = false});
  final Map<String, dynamic> x;
  final VoidCallback onTap;
  final bool big;
  @override
  Widget build(BuildContext context) {
    final c = context.pc, done = x['done'] == true, k = '${x['k']}', goal = _n(x['goal']), have = _n(x['have']);
    return InkWell(
      key: ValueKey('daily-$k'),
      borderRadius: BorderRadius.circular(14),
      onTap: done ? null : onTap,
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
        child: Row(children: [
          _Ring(k: k, have: have, goal: goal, done: done),
          const SizedBox(width: 12),
          Expanded(
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text('${x['title']}',
                  style: TextStyle(fontWeight: FontWeight.w700, color: done ? c.muted : c.ink, decoration: done ? TextDecoration.lineThrough : null)),
              Text('${done ? 'შესრულებულია' : goal > 1 ? '$have / $goal' : 'ჯერ არა'} · +${_n(x['xp'])} XP', style: TextStyle(color: c.muted, fontSize: 12.5)),
            ]),
          ),
          if (!done)
            big
                ? FilledButton.tonal(
                    style: FilledButton.styleFrom(minimumSize: const Size(0, 34), padding: const EdgeInsets.symmetric(horizontal: 14)),
                    onPressed: onTap,
                    child: Text(_go[k] ?? 'გადასვლა'),
                  )
                : Transform.flip(flipX: true, child: PIcon('back', size: 16, color: c.muted)),
        ]),
      ),
    );
  }
}

/// whether the card may show at all (the tests keep it away unless one asks for it)
bool dailyCardOn = true;

/// The card on the home page: the streak, today's three tasks; a tap on the top opens the page.
class DailyCard extends StatefulWidget {
  const DailyCard({super.key, required this.onWrite, required this.onFeed});
  final VoidCallback onWrite, onFeed;
  @override
  State<DailyCard> createState() => DailyCardState();
}

class DailyCardState extends State<DailyCard> with WidgetsBindingObserver {
  bool _started = false;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    daily.addListener(_changed);
    dailyShow.addListener(_changed);
    if (dailyCardOn) loadDailyShow();
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    daily.removeListener(_changed);
    dailyShow.removeListener(_changed);
    super.dispose();
  }

  void _changed() {
    if (mounted) setState(() {});
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState s) {
    if (s == AppLifecycleState.resumed) reload();
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_started) return;
    _started = true;
    reload();
  }

  /// counted again (after a post, a lesson, coming back to the app)
  Future<void> reload() async {
    if (!dailyCardOn || !mounted || !pageOk(context, 'daily')) return;
    final d = await daily.load(context, force: true);
    if (d != null && mounted) dailyCheer(context, d);
  }

  @override
  Widget build(BuildContext context) {
    final d = daily.data;
    if (!dailyCardOn || d == null || !pageOk(context, 'daily') || !dailyShow.value) return const SizedBox.shrink();
    final c = context.pc, ts = _tasks(d), n = ts.where((x) => x['done'] == true).length, streak = _n(d['streak']), today = d['today'] == true, all = d['all'] == true;
    final next = ts.where((x) => x['done'] != true).firstOrNull;
    // a thin pane of glass over the bottom of the feed: the streak, the next task, a cross to close it
    return ClipRRect(
      borderRadius: BorderRadius.circular(18),
      child: BackdropFilter(
        filter: ImageFilter.blur(sigmaX: 14, sigmaY: 14),
        child: Container(
          key: const ValueKey('daily-card'),
          decoration: BoxDecoration(
            color: c.surface.withValues(alpha: .74),
            borderRadius: BorderRadius.circular(18),
            border: Border.all(color: c.line.withValues(alpha: .8)),
          ),
          child: Row(children: [
            Expanded(
              child: InkWell(
                key: const ValueKey('daily-open'),
                borderRadius: BorderRadius.circular(18),
                onTap: () => openService(context, 'daily'),
                child: Padding(
                  padding: const EdgeInsets.fromLTRB(8, 7, 4, 7),
                  child: Row(children: [
                    _Flame(streak: streak, lit: today),
                    const SizedBox(width: 10),
                    Expanded(
                      child: Column(crossAxisAlignment: CrossAxisAlignment.start, mainAxisSize: MainAxisSize.min, children: [
                        Text(
                          all ? 'დღეს ყველაფერი შესრულდა, ყოჩაღ!' : '${next?['title'] ?? 'დღის გამოწვევები'}',
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 14),
                        ),
                        Text('დღის გამოწვევები · $n/3', maxLines: 1, overflow: TextOverflow.ellipsis, style: TextStyle(color: c.muted, fontSize: 11.5)),
                      ]),
                    ),
                  ]),
                ),
              ),
            ),
            IconButton(
              key: const ValueKey('daily-x'),
              tooltip: 'დახურვა',
              visualDensity: VisualDensity.compact,
              icon: const PIcon('x', size: 18),
              onPressed: () => setDailyShow(false),
            ),
          ]),
        ),
      ),
    );
  }
}

/// 🔥 and the streak: grey until today's first task, then it glows and breathes
class _Flame extends StatefulWidget {
  const _Flame({required this.streak, required this.lit});
  final int streak;
  final bool lit;
  @override
  State<_Flame> createState() => _FlameState();
}

class _FlameState extends State<_Flame> with SingleTickerProviderStateMixin {
  late final _a = AnimationController(vsync: this, duration: const Duration(milliseconds: 1200));

  @override
  void initState() {
    super.initState();
    _sync();
  }

  @override
  void didUpdateWidget(_Flame old) {
    super.didUpdateWidget(old);
    _sync();
  }

  void _sync() {
    // a breath when it lights, not forever (the tests and the battery both like calm)
    if (widget.lit && !_a.isAnimating && _a.value == 0) _a.forward().then((_) => _a.reverse());
  }

  @override
  void dispose() {
    _a.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final c = context.pc;
    return ScaleTransition(
      scale: Tween(begin: 1.0, end: 1.12).animate(CurvedAnimation(parent: _a, curve: Curves.easeInOut)),
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
        decoration: BoxDecoration(color: widget.lit ? Color.alphaBlend(const Color(0x29F97316), c.surface) : c.sunk, borderRadius: BorderRadius.circular(20)),
        child: Opacity(
          opacity: widget.lit ? 1 : .55,
          child: Row(mainAxisSize: MainAxisSize.min, children: [
            const Text('🔥', style: TextStyle(fontSize: 17)),
            const SizedBox(width: 2),
            Text('${widget.streak}', style: const TextStyle(fontWeight: FontWeight.w900, fontSize: 15)),
          ]),
        ),
      ),
    );
  }
}

const _wd = ['ორ', 'სა', 'ოთ', 'ხუ', 'პა', 'შა', 'კვ'];

/// The page: the streak, the week, today's tasks, the friends' streaks.
class DailyScreen extends StatefulWidget {
  const DailyScreen({super.key});
  @override
  State<DailyScreen> createState() => _DailyScreenState();
}

class _DailyScreenState extends State<DailyScreen> {
  List<Map<String, dynamic>>? board;
  Object? error;
  bool _started = false;

  @override
  void initState() {
    super.initState();
    daily.addListener(_changed);
  }

  @override
  void dispose() {
    daily.removeListener(_changed);
    super.dispose();
  }

  void _changed() {
    if (mounted) setState(() {});
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_started) return;
    _started = true;
    _load();
  }

  Future<void> _load() async {
    final app = context.app;
    final d = await daily.load(context, force: true);
    if (!mounted) return;
    if (d == null) {
      setState(() => error = 'ვერ ჩაიტვირთა');
      return;
    }
    dailyCheer(context, d);
    try {
      final b = await app.api.dailyBoard();
      await app.people.ensure([for (final x in b) '${x['user_id']}']);
      if (mounted) setState(() => board = b);
    } catch (_) {
      if (mounted) setState(() => board = const []);
    }
  }

  Future<void> _go(String k) async {
    final nav = Navigator.of(context);
    if (k == 'post' || k == 'comment' || k == 'react' || k == 'friend' || k == 'message') {
      // these are done at home or on a tab: this page steps aside
      if (nav.canPop()) nav.pop();
      if (!mounted) return;
    }
    await dailyGo(context, k);
    if (mounted) _load();
  }

  @override
  Widget build(BuildContext context) {
    final c = context.pc, d = daily.data;
    if (d == null) {
      return Scaffold(
        appBar: peeraBar(context, title: 'დღის გამოწვევები'),
        body: error != null ? Empty(icon: 'star', title: 'ვერ ჩაიტვირთა', text: 'სცადე ცოტა ხანში.', action: 'თავიდან', onAction: _load) : const Center(child: CircularProgressIndicator()),
      );
    }
    final ts = _tasks(d), week = [for (final x in (d['week'] as List? ?? const [])) x == true], today = DateTime.tryParse('${d['day']}') ?? DateTime.now(), lit = d['today'] == true;
    Widget num(String v, String l) => Expanded(
          child: Container(
            margin: const EdgeInsets.symmetric(horizontal: 4),
            padding: const EdgeInsets.symmetric(vertical: 8),
            decoration: BoxDecoration(color: Colors.white.withValues(alpha: .16), borderRadius: BorderRadius.circular(14)),
            child: Column(children: [
              Text(v, style: const TextStyle(color: Colors.white, fontSize: 18, fontWeight: FontWeight.w900)),
              Text(l, textAlign: TextAlign.center, style: TextStyle(color: Colors.white.withValues(alpha: .9), fontSize: 11)),
            ]),
          ),
        );
    return Scaffold(
      appBar: peeraBar(context, title: 'დღის გამოწვევები'),
      body: RefreshIndicator(
        onRefresh: _load,
        child: ListView(padding: const EdgeInsets.only(bottom: 30), children: [
          Container(
            key: const ValueKey('daily-hero'),
            margin: const EdgeInsets.all(12),
            padding: const EdgeInsets.fromLTRB(12, 22, 12, 16),
            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(24),
              gradient: const LinearGradient(begin: Alignment.topLeft, end: Alignment.bottomRight, colors: [Color(0xFFF97316), Color(0xFFDB2777), Color(0xFF7C3AED)], stops: [0, .6, 1]),
              boxShadow: const [BoxShadow(color: Color(0x55DB2777), blurRadius: 30, offset: Offset(0, 14), spreadRadius: -16)],
            ),
            child: Column(children: [
              Opacity(opacity: lit ? 1 : .6, child: const Text('🔥', style: TextStyle(fontSize: 44))),
              Text('${_n(d['streak'])}', style: const TextStyle(color: Colors.white, fontSize: 44, height: 1.05, fontWeight: FontWeight.w900)),
              Text('დღიანი სერია', style: TextStyle(color: Colors.white.withValues(alpha: .9), fontWeight: FontWeight.w700)),
              const SizedBox(height: 14),
              Row(mainAxisAlignment: MainAxisAlignment.center, children: [
                for (final (i, ok) in week.indexed)
                  Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 4),
                    child: Column(children: [
                      Container(
                        width: 30,
                        height: 30,
                        alignment: Alignment.center,
                        decoration: BoxDecoration(
                          shape: BoxShape.circle,
                          color: ok ? Colors.white : Colors.white.withValues(alpha: .18),
                          border: Border.all(color: ok ? Colors.white : Colors.white.withValues(alpha: .3), width: 2),
                          boxShadow: i == week.length - 1 ? [BoxShadow(color: Colors.white.withValues(alpha: .35), spreadRadius: 3)] : null,
                        ),
                        child: ok ? const PIcon('check', size: 15, color: Color(0xFFDB2777)) : null,
                      ),
                      const SizedBox(height: 4),
                      Text(_wd[(today.subtract(Duration(days: week.length - 1 - i)).weekday - 1) % 7], style: TextStyle(color: Colors.white.withValues(alpha: .85), fontSize: 11)),
                    ]),
                  ),
              ]),
              const SizedBox(height: 14),
              Row(children: [num(grouped(_n(d['xp'])), 'XP სულ'), num('${_n(d['best'])}', 'საუკეთესო სერია'), num('${_n(d['days'])}', 'აქტიური დღე')]),
            ]),
          ),
          const Padding(padding: EdgeInsets.fromLTRB(16, 6, 16, 6), child: Text('დღევანდელი', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w800))),
          Container(
            margin: const EdgeInsets.symmetric(horizontal: 12),
            padding: const EdgeInsets.all(4),
            decoration: BoxDecoration(color: c.surface, borderRadius: BorderRadius.circular(20), border: Border.all(color: c.line)),
            child: Column(children: [for (final x in ts) _Task(x, big: true, onTap: () => _go('${x['k']}'))]),
          ),
          Padding(
            padding: const EdgeInsets.fromLTRB(18, 10, 18, 4),
            child: Text(
              d['all'] == true
                  ? '🎉 სამივე შესრულდა. ხვალ ახალი გამოწვევები გელოდება!'
                  : 'სამივეს შესრულებაზე ბონუსი: +${_n(d['bonus'])} XP. სერია რომ არ გაწყდეს, დღეში ერთი მაინც შეასრულე. საღამოს შეგახსენებთ.',
              style: TextStyle(color: c.muted, fontSize: 13, height: 1.5),
            ),
          ),
          ValueListenableBuilder<bool>(
            valueListenable: dailyShow,
            builder: (_, on, __) => SwitchListTile(
              key: const ValueKey('daily-card-switch'),
              value: on,
              onChanged: setDailyShow,
              contentPadding: const EdgeInsets.symmetric(horizontal: 18),
              title: const Text('ბარათი მთავარზე', style: TextStyle(fontWeight: FontWeight.w700, fontSize: 14)),
              subtitle: const Text('პატარა გამჭირვალე ბარათი ფიდის ქვემოთ, X-ით იხურება'),
            ),
          ),
          const Padding(padding: EdgeInsets.fromLTRB(16, 14, 16, 6), child: Text('მეგობრების სერიები', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w800))),
          if (board == null)
            const Padding(padding: EdgeInsets.all(20), child: Center(child: CircularProgressIndicator()))
          else if (board!.length < 2)
            Padding(padding: const EdgeInsets.symmetric(horizontal: 16), child: Text('მეგობრებს ჯერ სერია არ აქვთ. დაამატე მეგობრები და შეეჯიბრეთ!', style: TextStyle(color: c.muted)))
          else
            for (final (i, x) in board!.indexed)
              Builder(builder: (context) {
                final uid = '${x['user_id']}', p = context.app.people[uid], me = uid == context.me.id;
                return ListTile(
                  key: ValueKey('daily-board-$uid'),
                  tileColor: me ? c.accent.withValues(alpha: .08) : null,
                  leading: SizedBox(
                    width: 74,
                    child: Row(children: [
                      SizedBox(width: 24, child: Text('${i + 1}', textAlign: TextAlign.center, style: TextStyle(fontWeight: FontWeight.w800, color: c.muted))),
                      const SizedBox(width: 6),
                      if (p != null) Avatar(p: p, size: 40) else const SizedBox(width: 40),
                    ]),
                  ),
                  title: Text(me ? 'შენ' : (p?.name ?? '…'), style: const TextStyle(fontWeight: FontWeight.w700)),
                  subtitle: Text('${grouped(_n(x['xp']))} XP'),
                  trailing: Text('🔥 ${_n(x['streak'])}', style: const TextStyle(color: Color(0xFFEA580C), fontWeight: FontWeight.w900)),
                );
              }),
        ]),
      ),
    );
  }
}
