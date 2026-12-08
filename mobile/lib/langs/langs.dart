// Languages: seven courses inside Peera, as the site's langs.js. The built-in lessons come with the app
// (assets/langs/<code>.json, built from data/langs/*.txt), the admin adds more (lang_lessons). A lesson: its words and
// phrases with a Georgian reading and translation, read aloud, a note on grammar; then ten exercises (the meaning, the
// word, listen and choose, write it, match the pairs). Every lesson is open. A finished one gives XP and moves the day's
// streak (lang_done); the week's learners among friends (lang_board).
import 'dart:convert';
import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_tts/flutter_tts.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../data/stores.dart';
import '../ui/format.dart';
import '../ui/icons.dart';
import '../ui/theme.dart';
import '../ui/widgets.dart';

const langList = [
  ('en', 'ინგლისური', '🇬🇧', Color(0xFF2563EB)),
  ('de', 'გერმანული', '🇩🇪', Color(0xFFD97706)),
  ('ru', 'რუსული', '🇷🇺', Color(0xFFDC2626)),
  ('fr', 'ფრანგული', '🇫🇷', Color(0xFF4F46E5)),
  ('es', 'ესპანური', '🇪🇸', Color(0xFFE11D48)),
  ('it', 'იტალიური', '🇮🇹', Color(0xFF059669)),
  ('tr', 'თურქული', '🇹🇷', Color(0xFFB91C1C)),
];
(String, String, String, Color) langInfo(String code) => langList.firstWhere((l) => l.$1 == code, orElse: () => langList.first);

typedef LItem = Map<String, dynamic>;

class Lesson {
  Lesson({required this.key, required this.level, required this.title, required this.grammar, required this.items, this.id, this.hidden = false});
  final String key, level, title, grammar;
  final List<LItem> items;
  final int? id;
  final bool hidden;
}

class Course {
  Course(this.code, this.voice, this.lessons);
  final String code, voice;
  final List<Lesson> lessons;
}

int _i(Object? v) => v is num ? v.toInt() : int.tryParse('${v ?? ''}') ?? 0;

/// Reads a word aloud in its language (the tests put in their own).
Future<void> Function(String text, String voice) langSay = (t, v) async {
  try {
    final tts = _tts ??= FlutterTts();
    await tts.stop();
    await tts.setLanguage(v);
    await tts.setSpeechRate(.45);
    await tts.speak(t);
  } catch (_) {}
};
FlutterTts? _tts;

/// The courses, my progress and my numbers, kept while the app runs.
class LangStore extends ChangeNotifier {
  final Map<String, Course> courses = {};
  Map<String, int> best = {};
  Map<String, dynamic>? stats;
  String cur = '';

  /// the language chosen (here or in the first steps), kept for the next time
  Future<void> remember(String code) async {
    cur = code;
    try {
      await (await SharedPreferences.getInstance()).setString('lang.cur', code);
    } catch (_) {}
  }

  Future<String> saved() async {
    try {
      return (await SharedPreferences.getInstance()).getString('lang.cur') ?? '';
    } catch (_) {
      return '';
    }
  }

  Future<Course> course(BuildContext context, String code) async {
    if (courses[code] != null) return courses[code]!;
    final api = context.app.api, staff = context.me.role == 'admin' || context.me.role == 'moderator';
    final j = jsonDecode(await rootBundle.loadString('assets/langs/$code.json')) as Map<String, dynamic>;
    final ls = [
      for (final l in j['lessons'] as List)
        Lesson(key: '${l['key']}', level: '${l['level']}', title: '${l['title']}', grammar: '${l['grammar'] ?? ''}', items: [for (final x in l['items'] as List) Map<String, dynamic>.from(x as Map)]),
    ];
    try {
      for (final x in await api.langLessons(code)) {
        if (x['hidden'] == true && !staff) continue;
        ls.add(Lesson(
          key: 'db-${x['id']}',
          id: _i(x['id']),
          level: '${x['level'] ?? 'A1'}',
          title: '${x['title']}',
          grammar: '${x['grammar'] ?? ''}',
          hidden: x['hidden'] == true,
          items: [for (final y in (x['items'] as List? ?? const [])) Map<String, dynamic>.from(y as Map)],
        ));
      }
    } catch (_) {}
    return courses[code] = Course(code, '${j['voice'] ?? code}', ls);
  }

  Future<void> mine(BuildContext context) async {
    final r = await context.app.api.langMine();
    best = r.best;
    stats = r.stats;
    notifyListeners();
  }

  DateTime get _tb => DateTime.now().toUtc().add(const Duration(hours: 4));
  String _d(DateTime t) => '${t.year}-${'${t.month}'.padLeft(2, '0')}-${'${t.day}'.padLeft(2, '0')}';

  /// the streak counts while the last day was today or yesterday (Tbilisi)
  int get streak {
    final s = stats, last = '${s?['last_day'] ?? ''}';
    if (s == null || last.isEmpty) return 0;
    return last == _d(_tb) || last == _d(_tb.subtract(const Duration(days: 1))) ? _i(s['streak']) : 0;
  }

  bool get doneToday => '${stats?['last_day'] ?? ''}' == _d(_tb);

  int get weekXp {
    final s = stats;
    if (s == null) return 0;
    final t = _tb, monday = t.subtract(Duration(days: t.weekday - 1));
    return '${s['week_start'] ?? ''}' == _d(monday) ? _i(s['week_xp']) : 0;
  }

  void changed() => notifyListeners();
}

final langs = LangStore();

bool _staff(BuildContext context) => context.me.role == 'admin' || context.me.role == 'moderator';

/// The languages: my numbers, the language, its course as a path, the week's board.
class LangsScreen extends StatefulWidget {
  const LangsScreen({super.key, this.code});
  final String? code;
  @override
  State<LangsScreen> createState() => _LangsScreenState();
}

class _LangsScreenState extends State<LangsScreen> {
  bool _started = false;
  Object? error;
  Course? course;
  List<Map<String, dynamic>>? board;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_started) return;
    _started = true;
    if (widget.code != null) langs.remember(widget.code!);
    _load();
  }

  Future<void> _load() async {
    try {
      await langs.mine(context);
      if (!mounted) return;
      if (langs.cur.isEmpty) langs.cur = await langs.saved();
      if (!mounted) return;
      if (langs.cur.isNotEmpty) course = await langs.course(context, langs.cur);
      if (mounted) setState(() => error = null);
      if (!mounted) return;
      final b = await context.app.api.langBoard();
      if (!mounted) return;
      await context.app.people.ensure([for (final x in b) '${x['user_id']}']);
      if (mounted) setState(() => board = [for (final x in b) if (_i(x['week_xp']) > 0 || x['user_id'] == context.me.id) x]);
    } catch (e) {
      if (mounted) setState(() => error = e);
    }
  }

  Future<void> _pick(String code) async {
    langs.remember(code);
    setState(() => course = null);
    try {
      final c = await langs.course(context, code);
      if (mounted) setState(() => course = c);
    } catch (e) {
      if (mounted) setState(() => error = e);
    }
  }

  @override
  Widget build(BuildContext context) {
    final c = context.pc;
    return Scaffold(
      appBar: peeraBar(context, title: 'ენები', actions: [
        if (_staff(context))
          Padding(
            padding: const EdgeInsets.only(right: 4),
            child: FilledButton.icon(
              key: const ValueKey('lg-new'),
              style: FilledButton.styleFrom(minimumSize: const Size(0, 38), padding: const EdgeInsets.symmetric(horizontal: 14)),
              onPressed: () async {
                await openPage(context, LangLessonForm(lang: langs.cur.isEmpty ? 'en' : langs.cur), full: true);
                langs.courses.clear();
                if (mounted && langs.cur.isNotEmpty) _pick(langs.cur);
              },
              icon: PIcon('plus', size: 16, color: c.onAccent),
              label: const Text('გაკვეთილი'),
            ),
          ),
      ]),
      body: ListenableBuilder(
        listenable: langs,
        builder: (context, _) => RefreshIndicator(
          onRefresh: _load,
          child: ListView(padding: const EdgeInsets.only(bottom: 28), children: [
            if (error != null) Empty(icon: 'globe', title: 'ვერ ჩაიტვირთა', text: errText(error!), action: 'თავიდან', onAction: _load),
            if (langs.cur.isEmpty)
              Container(
                margin: const EdgeInsets.fromLTRB(12, 10, 12, 0),
                padding: const EdgeInsets.all(18),
                decoration: BoxDecoration(borderRadius: BorderRadius.circular(22), gradient: const LinearGradient(colors: [Color(0xFF6366F1), Color(0xFFEC4899)])),
                child: const Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Text('რომელი ენა ვისწავლოთ?', style: TextStyle(color: Colors.white, fontSize: 21, fontWeight: FontWeight.w900)),
                  SizedBox(height: 6),
                  Text('აირჩიე ენა. ყოველ სიტყვას ქართული წარმოთქმა და თარგმანი აქვს, ხმამაღლაც წაგიკითხავს. დღეში 5 წუთიც კი საკმარისია.',
                      style: TextStyle(color: Color(0xEBFFFFFF), height: 1.45)),
                ]),
              ),
            _Stats(),
            if (langs.cur.isEmpty)
              Padding(
                padding: const EdgeInsets.symmetric(horizontal: 12),
                child: GridView.count(
                  crossAxisCount: 2,
                  shrinkWrap: true,
                  physics: const NeverScrollableScrollPhysics(),
                  mainAxisSpacing: 10,
                  crossAxisSpacing: 10,
                  childAspectRatio: 1.25,
                  children: [
                    for (final l in langList)
                      GestureDetector(
                        key: ValueKey('lgc-${l.$1}'),
                        onTap: () => _pick(l.$1),
                        child: Container(
                          padding: const EdgeInsets.all(16),
                          decoration: BoxDecoration(
                            borderRadius: BorderRadius.circular(20),
                            gradient: LinearGradient(begin: Alignment.topLeft, end: Alignment.bottomRight, colors: [l.$4, Color.lerp(l.$4, Colors.black, .45)!]),
                          ),
                          child: Column(crossAxisAlignment: CrossAxisAlignment.start, mainAxisAlignment: MainAxisAlignment.spaceBetween, children: [
                            Text(l.$3, style: const TextStyle(fontSize: 32)),
                            Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                              Text(l.$2, style: const TextStyle(color: Colors.white, fontSize: 16, fontWeight: FontWeight.w800)),
                              const Text('A1-დან', style: TextStyle(color: Color(0xD9FFFFFF), fontSize: 12)),
                            ]),
                          ]),
                        ),
                      ),
                  ],
                ),
              )
            else ...[
              SizedBox(
                height: 70,
                child: ListView(scrollDirection: Axis.horizontal, padding: const EdgeInsets.fromLTRB(12, 4, 12, 4), children: [
                  for (final l in langList)
                    Padding(
                      padding: const EdgeInsets.only(right: 8),
                      child: GestureDetector(
                        key: ValueKey('lgp-${l.$1}'),
                        onTap: () => _pick(l.$1),
                        child: Container(
                          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                          decoration: BoxDecoration(
                            color: langs.cur == l.$1 ? Color.alphaBlend(c.accent.withValues(alpha: .1), c.surface) : c.surface,
                            borderRadius: BorderRadius.circular(14),
                            border: Border.all(color: langs.cur == l.$1 ? c.accent : Colors.transparent, width: 2),
                          ),
                          child: Column(mainAxisAlignment: MainAxisAlignment.center, children: [
                            Text(l.$3, style: const TextStyle(fontSize: 22)),
                            Text(l.$2, style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w700)),
                          ]),
                        ),
                      ),
                    ),
                ]),
              ),
              if (course == null) const Padding(padding: EdgeInsets.all(30), child: Center(child: CircularProgressIndicator())) else ..._course(context, course!),
            ],
            if (board != null && board!.isNotEmpty) ...[
              const Padding(padding: EdgeInsets.fromLTRB(16, 18, 16, 6), child: Text('ამ კვირის ლიდერები მეგობრებში', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w800))),
              for (final (i, x) in board!.indexed)
                ListTile(
                  leading: SizedBox(
                    width: 30,
                    child: Center(child: Text(i < 3 ? ['🥇', '🥈', '🥉'][i] : '${i + 1}', style: const TextStyle(fontWeight: FontWeight.w900, fontSize: 16))),
                  ),
                  title: Text(context.app.people['${x['user_id']}']?.name ?? '…', style: const TextStyle(fontWeight: FontWeight.w700)),
                  subtitle: Text('🔥 ${x['streak'] ?? 0}'),
                  trailing: Text('${grouped(_i(x['week_xp']))} XP', style: TextStyle(color: c.gold, fontWeight: FontWeight.w900)),
                  tileColor: x['user_id'] == context.me.id ? c.accent.withValues(alpha: .08) : null,
                ),
            ],
          ]),
        ),
      ),
    );
  }

  List<Widget> _course(BuildContext context, Course co) {
    final c = context.pc, info = langInfo(co.code), done = co.lessons.where((l) => langs.best.containsKey(l.key)).length;
    final words = co.lessons.fold<int>(0, (a, l) => a + l.items.length);
    final next = co.lessons.firstWhere((l) => !langs.best.containsKey(l.key), orElse: () => co.lessons.first);
    final levels = [for (final l in co.lessons) l.level].toSet().toList();
    return [
      Container(
        margin: const EdgeInsets.fromLTRB(12, 8, 12, 0),
        padding: const EdgeInsets.all(14),
        decoration: BoxDecoration(color: c.surface, borderRadius: BorderRadius.circular(20), border: Border.all(color: c.line)),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Row(children: [
            Text(info.$3, style: const TextStyle(fontSize: 30)),
            const SizedBox(width: 10),
            Expanded(
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text(info.$2, style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w900)),
                Text('$done/${co.lessons.length} გაკვეთილი · $words სიტყვა და ფრაზა', style: TextStyle(color: c.muted, fontSize: 12.5)),
              ]),
            ),
          ]),
          const SizedBox(height: 10),
          ClipRRect(
            borderRadius: BorderRadius.circular(5),
            child: LinearProgressIndicator(value: co.lessons.isEmpty ? 0 : done / co.lessons.length, minHeight: 10, color: info.$4, backgroundColor: c.sunk),
          ),
          const SizedBox(height: 10),
          Wrap(spacing: 8, runSpacing: 8, children: [
            FilledButton.icon(
              key: const ValueKey('lg-go'),
              style: FilledButton.styleFrom(backgroundColor: info.$4, foregroundColor: Colors.white, minimumSize: const Size(0, 42)),
              onPressed: () => _open(context, co, next),
              icon: const PIcon('play', size: 16, color: Colors.white),
              label: Text('${done > 0 ? 'გაგრძელება' : 'დაწყება'}: ${next.title}', overflow: TextOverflow.ellipsis),
            ),
            if (done > 0)
              OutlinedButton.icon(
                key: const ValueKey('lg-review'),
                style: OutlinedButton.styleFrom(minimumSize: const Size(0, 42)),
                onPressed: () {
                  final pool = [for (final l in co.lessons) if (langs.best.containsKey(l.key)) ...l.items]..shuffle();
                  _open(context, co, Lesson(key: 'review-${co.code}', level: 'A1', title: 'გამეორება', grammar: '', items: pool.take(12).toList()));
                },
                icon: PIcon('rotate', size: 16, color: c.ink),
                label: const Text('გამეორება'),
              ),
            OutlinedButton.icon(
              key: const ValueKey('lg-dict'),
              style: OutlinedButton.styleFrom(minimumSize: const Size(0, 42)),
              onPressed: () => _dict(context, co),
              icon: PIcon('book', size: 16, color: c.ink),
              label: const Text('ლექსიკონი'),
            ),
          ]),
        ]),
      ),
      for (final lv in levels) ...[
        Padding(padding: const EdgeInsets.fromLTRB(16, 16, 16, 4), child: Text(lv, style: TextStyle(color: c.muted, fontWeight: FontWeight.w900, fontSize: 15))),
        for (final (i, l) in co.lessons.where((x) => x.level == lv).indexed)
          LayoutBuilder(
            builder: (context, box) {
              final best = langs.best[l.key], isNext = l.key == next.key && best == null, x = const [0, 1, 2, 1][i % 4];
              return Padding(
                padding: EdgeInsets.only(left: 12 + box.maxWidth * .13 * x, right: 12, top: 4, bottom: 4),
                child: Align(
                  alignment: Alignment.centerLeft,
                  child: GestureDetector(
                    key: ValueKey('lgn-${l.key}'),
                    onTap: () => _open(context, co, l),
                    onLongPress: l.id != null && _staff(context)
                        ? () async {
                            await openPage(context, LangLessonForm(lang: co.code, lesson: l), full: true);
                            langs.courses.remove(co.code);
                            if (mounted) _pick(co.code);
                          }
                        : null,
                    child: Container(
                      width: math.min(box.maxWidth * .66, 330),
                      padding: const EdgeInsets.fromLTRB(8, 8, 12, 8),
                      decoration: BoxDecoration(color: c.surface, borderRadius: BorderRadius.circular(18), border: Border.all(color: c.line)),
                      child: Row(children: [
                        Container(
                          width: 50,
                          height: 50,
                          decoration: BoxDecoration(
                            shape: BoxShape.circle,
                            color: best != null || isNext ? info.$4 : Color.lerp(info.$4, const Color(0xFF9CA3AF), .65),
                            boxShadow: [
                              BoxShadow(color: Color.lerp(info.$4, Colors.black, .35)!, offset: const Offset(0, 4)),
                              if (isNext) BoxShadow(color: info.$4.withValues(alpha: .25), spreadRadius: 6),
                            ],
                          ),
                          alignment: Alignment.center,
                          child: Text(best != null ? (best >= 90 ? '👑' : '✓') : '${i + 1}', style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w900, fontSize: 18)),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                            Text(l.title, maxLines: 2, overflow: TextOverflow.ellipsis, style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 14.5)),
                            Text('${best != null ? 'საუკეთესო $best%' : '${l.items.length} სიტყვა და ფრაზა'}${l.hidden ? ' · დამალულია' : ''}',
                                style: TextStyle(color: c.muted, fontSize: 12)),
                          ]),
                        ),
                      ]),
                    ),
                  ),
                ),
              );
            },
          ),
      ],
    ];
  }

  Future<void> _open(BuildContext context, Course co, Lesson l) async {
    await openPage(context, LessonScreen(course: co, lesson: l));
    if (mounted) setState(() {});
  }

  void _dict(BuildContext context, Course co) {
    final all = [for (final l in co.lessons) for (final x in l.items) (x, l.title)];
    var q = '';
    showModalBottomSheet<void>(
      context: context,
      useRootNavigator: true,
      isScrollControlled: true,
      showDragHandle: true,
      backgroundColor: context.pc.surface,
      builder: (s) => StatefulBuilder(
        builder: (s, set) {
          final r = [for (final e in all) if (q.isEmpty || ['${e.$1['t']}', '${e.$1['ph']}', '${e.$1['tr']}'].any((v) => v.toLowerCase().contains(q))) e];
          return SizedBox(
            height: MediaQuery.sizeOf(s).height * .8,
            child: Column(children: [
              Padding(
                padding: const EdgeInsets.fromLTRB(16, 0, 16, 8),
                child: TextField(key: const ValueKey('lgd-q'), onChanged: (v) => set(() => q = v.trim().toLowerCase()), decoration: const InputDecoration(hintText: 'მოძებნე სიტყვა ან თარგმანი')),
              ),
              Expanded(
                child: ListView(children: [
                  for (final e in r)
                    ListTile(
                      title: Text('${e.$1['t']}', style: const TextStyle(fontWeight: FontWeight.w800)),
                      subtitle: Text('[${e.$1['ph']}] · ${e.$2}'),
                      trailing: Text('${e.$1['tr']}', style: TextStyle(color: s.pc.muted, fontWeight: FontWeight.w700)),
                      onTap: () => langSay('${e.$1['t']}', co.voice),
                    ),
                ]),
              ),
            ]),
          );
        },
      ),
    );
  }
}

class _Stats extends StatelessWidget {
  @override
  Widget build(BuildContext context) {
    final c = context.pc;
    Widget box(String v, String l, bool on) => Expanded(
          child: Container(
            padding: const EdgeInsets.symmetric(vertical: 10),
            decoration: BoxDecoration(
              color: on ? Color.alphaBlend(const Color(0x1AF59E0B), c.surface) : c.surface,
              borderRadius: BorderRadius.circular(16),
              border: Border.all(color: on ? const Color(0xFFF59E0B) : c.line),
            ),
            child: Column(children: [
              Text(v, style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w900)),
              Text(l, style: TextStyle(color: c.muted, fontSize: 11.5)),
            ]),
          ),
        );
    return Padding(
      padding: const EdgeInsets.fromLTRB(12, 10, 12, 6),
      child: Row(children: [
        box('🔥 ${langs.streak}', 'დღის სერია', langs.doneToday),
        const SizedBox(width: 8),
        box('⭐ ${grouped(_i(langs.stats?['xp']))}', 'XP სულ', false),
        const SizedBox(width: 8),
        box('📅 ${grouped(langs.weekXp)}', 'ამ კვირაში', false),
      ]),
    );
  }
}

String _norm(String s) => s
    .toLowerCase()
    .replaceAll(RegExp(r'[.,!?¿¡\x27’"«»]'), '')
    .replaceAll(RegExp(r'\s+'), ' ')
    .trim()
    .replaceFirst(RegExp(r'^(the|der|die|das|le|la|les|l|el|los|las|il|lo|gli|i) '), '')
    .replaceAllMapped(RegExp('[àáâäãåèéêëìíîïòóôöõùúûüñçßşğıİ]'), (m) {
  const from = 'àáâäãåèéêëìíîïòóôöõùúûüñçßşğıİ', to = 'aaaaaaeeeeiiiiooooouuuuncssgii';
  return to[from.indexOf(m[0]!)];
});

/// One exercise of a lesson.
class _Q {
  _Q(this.t, {this.x, this.opts = const [], this.pairs = const []});
  final String t;
  final LItem? x;
  final List<String> opts;
  final List<LItem> pairs;
}

List<_Q> _quiz(List<LItem> items, Course co) {
  final rnd = math.Random(), all = [for (final l in co.lessons) ...l.items];
  List<String> wrong(LItem x, String k) => ([for (final y in all) if (y[k] != x[k] && y['k'] == x['k']) '${y[k]}']..shuffle(rnd)).toSet().take(3).toList();
  final pool = [...items]..shuffle(rnd), out = <_Q>[];
  for (final (i, x) in pool.indexed) {
    var t = const ['mean', 'word', 'listen', 'write'][i % 4];
    if (t == 'write' && '${x['t']}'.length > 22) t = 'mean';
    out.add(switch (t) {
      'word' => _Q(t, x: x, opts: ([x['t'] as String, ...wrong(x, 't')]..shuffle(rnd))),
      'write' => _Q(t, x: x),
      _ => _Q(t, x: x, opts: ([x['tr'] as String, ...wrong(x, 'tr')]..shuffle(rnd))),
    });
  }
  final res = out.take(9).toList();
  final pairs = ([for (final x in items) if (x['k'] == 'w') x]..shuffle(rnd)).take(4).toList();
  if (pairs.length >= 3) res.insert(math.min(4, res.length), _Q('pairs', pairs: pairs));
  return res.take(10).toList();
}

/// A lesson: the cards to learn (the grammar first), ten exercises, the result.
class LessonScreen extends StatefulWidget {
  const LessonScreen({super.key, required this.course, required this.lesson});
  final Course course;
  final Lesson lesson;
  @override
  State<LessonScreen> createState() => _LessonScreenState();
}

class _LessonScreenState extends State<LessonScreen> {
  late Lesson l = widget.lesson;
  late bool review = l.key.startsWith('review-');
  late String step = review ? 'quiz' : 'learn';
  int i = 0, qi = 0, right = 0;
  late List<_Q> qs = review ? _quiz(l.items, widget.course) : [];
  bool? answered;
  String? picked;
  Map<String, dynamic>? res;
  final write = TextEditingController();
  // pairs
  int? selL, selR;
  final ok = <int>{};
  bool miss = false;
  late final rightOrder = <int>[];

  Color get col => langInfo(widget.course.code).$4;
  String get voice => widget.course.voice;
  int get learnTotal => l.items.length + (l.grammar.isNotEmpty ? 1 : 0);

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) => _sayCard());
  }

  @override
  void dispose() {
    write.dispose();
    super.dispose();
  }

  void _sayCard() {
    if (step != 'learn') return;
    final k = i - (l.grammar.isNotEmpty ? 1 : 0);
    if (k >= 0 && k < l.items.length) langSay('${l.items[k]['t']}', voice);
  }

  void _next() {
    if (i < learnTotal - 1) {
      setState(() => i++);
      _sayCard();
      return;
    }
    setState(() {
      step = 'quiz';
      qs = _quiz(l.items, widget.course);
      qi = 0;
      right = 0;
    });
    _onQuestion();
  }

  void _onQuestion() {
    final q = qs[qi];
    answered = null;
    picked = null;
    write.clear();
    selL = selR = null;
    ok.clear();
    miss = false;
    rightOrder
      ..clear()
      ..addAll([for (var k = 0; k < q.pairs.length; k++) k]..shuffle());
    if (q.t == 'listen') langSay('${q.x!['t']}', voice);
  }

  void _answer(bool good, {String? pick}) {
    setState(() {
      answered = good;
      picked = pick;
      if (good) right++;
    });
  }

  Future<void> _nextQ() async {
    if (qi < qs.length - 1) {
      setState(() => qi++);
      _onQuestion();
      setState(() {});
      return;
    }
    final score = (right * 100 / math.max(1, qs.length)).round();
    if (!review) {
      try {
        res = await context.app.api.langDone(l.key, widget.course.code, score);
        langs.best[l.key] = math.max(score, langs.best[l.key] ?? 0);
        if (mounted) await langs.mine(context);
      } catch (e) {
        if (mounted) toast(context, errText(e));
      }
    }
    if (mounted) setState(() => step = 'done');
  }

  void _pair(String side, int k) {
    final q = qs[qi];
    if (ok.contains(k)) return;
    setState(() {
      if (side == 'l') {
        selL = k;
        langSay('${q.pairs[k]['t']}', voice);
      } else {
        selR = k;
      }
      if (selL != null && selR != null) {
        if (selL == selR) {
          ok.add(selL!);
        } else {
          miss = true;
        }
        selL = selR = null;
      }
    });
    if (ok.length == q.pairs.length) _answer(!miss);
  }

  @override
  Widget build(BuildContext context) {
    final c = context.pc;
    final pct = step == 'done' ? 1.0 : (step == 'learn' ? i / math.max(1, learnTotal) / 2 : (review ? 0 : .5) + qi / math.max(1, qs.length) / (review ? 1 : 2));
    return Scaffold(
      appBar: peeraBar(context, title: l.title),
      body: SafeArea(
        top: false,
        child: Padding(
          padding: const EdgeInsets.fromLTRB(14, 8, 14, 14),
          child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
            ClipRRect(
              borderRadius: BorderRadius.circular(5),
              child: TweenAnimationBuilder<double>(
                tween: Tween(end: pct.clamp(0, 1).toDouble()),
                duration: const Duration(milliseconds: 350),
                builder: (_, v, __) => LinearProgressIndicator(value: v, minHeight: 10, color: col, backgroundColor: c.sunk),
              ),
            ),
            const SizedBox(height: 14),
            Expanded(child: step == 'learn' ? _learn(context) : (step == 'quiz' ? _quizView(context) : _done(context))),
          ]),
        ),
      ),
    );
  }

  Widget _card(BuildContext context, List<Widget> kids) => Container(
        key: ValueKey('ls-card-$step-$i-$qi'),
        width: double.infinity,
        padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 24),
        decoration: BoxDecoration(color: context.pc.surface, borderRadius: BorderRadius.circular(24), border: Border.all(color: context.pc.line)),
        child: Column(mainAxisSize: MainAxisSize.min, children: kids),
      );

  Widget _word(BuildContext context, String t, {double size = 32}) => GestureDetector(
        key: const ValueKey('ls-say'),
        onTap: () => langSay(t, voice),
        child: Wrap(alignment: WrapAlignment.center, crossAxisAlignment: WrapCrossAlignment.center, spacing: 10, children: [
          Text(t, textAlign: TextAlign.center, style: TextStyle(fontSize: size, fontWeight: FontWeight.w900, height: 1.15)),
          PIcon('speaker', size: 24, color: col),
        ]),
      );

  Widget _learn(BuildContext context) {
    final c = context.pc, gram = l.grammar.isNotEmpty && i == 0, k = i - (l.grammar.isNotEmpty ? 1 : 0), x = gram ? null : l.items[k];
    return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
      AnimatedSwitcher(
        duration: const Duration(milliseconds: 250),
        child: gram
            ? _card(context, [
                Text('📘 გრამატიკა', style: TextStyle(color: c.muted, fontWeight: FontWeight.w800)),
                const SizedBox(height: 10),
                Text(l.grammar, style: const TextStyle(fontSize: 15.5, height: 1.6)),
              ])
            : _card(context, [
                Text('${x!['k'] == 'p' ? '💬 ფრაზა' : '🔤 სიტყვა'} · ${k + 1}/${l.items.length}', style: TextStyle(color: c.muted, fontWeight: FontWeight.w800, fontSize: 12.5)),
                const SizedBox(height: 10),
                _word(context, '${x['t']}'),
                const SizedBox(height: 6),
                Text('[${x['ph']}]', style: TextStyle(color: col, fontWeight: FontWeight.w700, fontSize: 16)),
                const SizedBox(height: 6),
                Text('${x['tr']}', textAlign: TextAlign.center, style: const TextStyle(fontSize: 19, fontWeight: FontWeight.w800)),
              ]),
      ),
      const Spacer(),
      Row(children: [
        if (i > 0)
          OutlinedButton(
            key: const ValueKey('ls-prev'),
            style: OutlinedButton.styleFrom(minimumSize: const Size(0, 48)),
            onPressed: () {
              setState(() => i--);
              _sayCard();
            },
            child: const Text('უკან'),
          ),
        const Spacer(),
        FilledButton(
          key: const ValueKey('ls-next'),
          style: FilledButton.styleFrom(backgroundColor: col, foregroundColor: Colors.white, minimumSize: const Size(140, 48)),
          onPressed: _next,
          child: Text(i >= learnTotal - 1 ? 'სავარჯიშოები' : 'შემდეგი'),
        ),
      ]),
    ]);
  }

  Widget _opt(BuildContext context, String v, String ans, int n) {
    final c = context.pc, done = answered != null, isAns = v == ans, isPick = v == picked;
    final good = done && isAns, bad = done && isPick && !isAns;
    return Padding(
      padding: const EdgeInsets.only(bottom: 8),
      child: GestureDetector(
        key: ValueKey('ls-opt-$n'),
        onTap: done ? null : () => _answer(isAns, pick: v),
        child: AnimatedContainer(
          duration: const Duration(milliseconds: 180),
          width: double.infinity,
          padding: const EdgeInsets.symmetric(vertical: 13, horizontal: 14),
          decoration: BoxDecoration(
            color: good ? const Color(0xFFDCFCE7) : (bad ? const Color(0xFFFFE4E6) : c.surface),
            borderRadius: BorderRadius.circular(16),
            border: Border(
              top: BorderSide(color: good ? const Color(0xFF16A34A) : (bad ? const Color(0xFFE11D48) : c.line), width: 2),
              left: BorderSide(color: good ? const Color(0xFF16A34A) : (bad ? const Color(0xFFE11D48) : c.line), width: 2),
              right: BorderSide(color: good ? const Color(0xFF16A34A) : (bad ? const Color(0xFFE11D48) : c.line), width: 2),
              bottom: BorderSide(color: good ? const Color(0xFF16A34A) : (bad ? const Color(0xFFE11D48) : c.line), width: 4),
            ),
          ),
          child: Text(v, textAlign: TextAlign.center, style: TextStyle(fontWeight: FontWeight.w700, fontSize: 15.5, color: good ? const Color(0xFF14532D) : (bad ? const Color(0xFF881337) : c.ink))),
        ),
      ),
    );
  }

  Widget _quizView(BuildContext context) {
    final c = context.pc, q = qs[qi], name = langInfo(widget.course.code).$2;
    Widget head(String t) => Padding(padding: const EdgeInsets.only(bottom: 10), child: Text(t, style: TextStyle(color: c.muted, fontWeight: FontWeight.w800)));
    final List<Widget> body = switch (q.t) {
      'mean' => [
          head('რას ნიშნავს?'),
          _word(context, '${q.x!['t']}', size: 26),
          Text('[${q.x!['ph']}]', style: TextStyle(color: col, fontWeight: FontWeight.w700)),
          const SizedBox(height: 12),
          for (final (n, o) in q.opts.indexed) _opt(context, o, '${q.x!['tr']}', n),
        ],
      'word' => [
          head('როგორ იქნება $nameად?'),
          Text('„${q.x!['tr']}“', textAlign: TextAlign.center, style: const TextStyle(fontSize: 22, fontWeight: FontWeight.w900)),
          const SizedBox(height: 12),
          for (final (n, o) in q.opts.indexed) _opt(context, o, '${q.x!['t']}', n),
        ],
      'listen' => [
          head('მოისმინე და აირჩიე'),
          GestureDetector(
            key: const ValueKey('ls-listen'),
            onTap: () => langSay('${q.x!['t']}', voice),
            child: Container(
              width: 84,
              height: 84,
              decoration: BoxDecoration(color: col, shape: BoxShape.circle, boxShadow: [BoxShadow(color: Color.lerp(col, Colors.black, .3)!, offset: const Offset(0, 6))]),
              child: const Center(child: PIcon('speaker', size: 36, color: Colors.white)),
            ),
          ),
          const SizedBox(height: 16),
          for (final (n, o) in q.opts.indexed) _opt(context, o, '${q.x!['tr']}', n),
        ],
      'write' => [
          head('დაწერე $nameად'),
          Text('„${q.x!['tr']}“', textAlign: TextAlign.center, style: const TextStyle(fontSize: 22, fontWeight: FontWeight.w900)),
          Text('მინიშნება: [${q.x!['ph']}]', style: TextStyle(color: col, fontWeight: FontWeight.w700)),
          const SizedBox(height: 12),
          TextField(
            key: const ValueKey('ls-write'),
            controller: write,
            enabled: answered == null,
            textAlign: TextAlign.center,
            autocorrect: false,
            style: const TextStyle(fontSize: 18),
            decoration: const InputDecoration(hintText: 'ჩაწერე აქ'),
            onSubmitted: (_) => _check(),
          ),
          const SizedBox(height: 8),
          if (answered == null)
            FilledButton(
              key: const ValueKey('ls-check'),
              style: FilledButton.styleFrom(backgroundColor: col, foregroundColor: Colors.white, minimumSize: const Size.fromHeight(46)),
              onPressed: _check,
              child: const Text('შემოწმება'),
            ),
        ],
      _ => [
          head('შეაერთე წყვილები'),
          Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Expanded(child: Column(children: [for (var k = 0; k < q.pairs.length; k++) _pairBtn(context, 'l', k, '${q.pairs[k]['t']}')])),
            const SizedBox(width: 10),
            Expanded(child: Column(children: [for (final k in rightOrder) _pairBtn(context, 'r', k, '${q.pairs[k]['tr']}')])),
          ]),
        ],
    };
    return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
      Expanded(child: SingleChildScrollView(child: _card(context, body))),
      if (answered != null)
        Container(
          key: const ValueKey('ls-fb'),
          margin: const EdgeInsets.only(top: 10),
          padding: const EdgeInsets.all(14),
          decoration: BoxDecoration(color: answered! ? const Color(0xFFDCFCE7) : const Color(0xFFFFE4E6), borderRadius: BorderRadius.circular(18)),
          child: Row(children: [
            Expanded(
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text(answered! ? const ['სწორია! 🎉', 'ყოჩაღ! ✨', 'ზუსტად! 👏'][qi % 3] : 'არასწორია',
                    style: TextStyle(fontWeight: FontWeight.w900, color: answered! ? const Color(0xFF14532D) : const Color(0xFF881337))),
                if (!answered! && q.x != null)
                  Text('სწორი: ${q.x!['t']} — ${q.x!['tr']}', style: const TextStyle(color: Color(0xFF881337))),
              ]),
            ),
            FilledButton(
              key: const ValueKey('ls-go'),
              style: FilledButton.styleFrom(backgroundColor: answered! ? const Color(0xFF16A34A) : const Color(0xFFE11D48), foregroundColor: Colors.white, minimumSize: const Size(0, 44)),
              onPressed: _nextQ,
              child: const Text('გაგრძელება'),
            ),
          ]),
        ),
    ]);
  }

  void _check() {
    final q = qs[qi];
    if (write.text.trim().isEmpty) return;
    _answer(_norm(write.text) == _norm('${q.x!['t']}'));
  }

  Widget _pairBtn(BuildContext context, String side, int k, String text) {
    final c = context.pc, done = ok.contains(k), sel = side == 'l' ? selL == k : selR == k;
    return Padding(
      padding: const EdgeInsets.only(bottom: 8),
      child: GestureDetector(
        key: ValueKey('ls-p$side-$k'),
        onTap: () => _pair(side, k),
        child: AnimatedOpacity(
          opacity: done ? .5 : 1,
          duration: const Duration(milliseconds: 200),
          child: Container(
            width: double.infinity,
            padding: const EdgeInsets.symmetric(vertical: 12, horizontal: 8),
            decoration: BoxDecoration(
              color: done ? const Color(0xFFDCFCE7) : (sel ? Color.alphaBlend(col.withValues(alpha: .12), c.surface) : c.surface),
              borderRadius: BorderRadius.circular(14),
              border: Border.all(color: done ? const Color(0xFF16A34A) : (sel ? col : c.line), width: 2),
            ),
            child: Text(text, textAlign: TextAlign.center, style: TextStyle(fontWeight: FontWeight.w700, color: done ? const Color(0xFF14532D) : c.ink)),
          ),
        ),
      ),
    );
  }

  Widget _done(BuildContext context) {
    final c = context.pc, score = (right * 100 / math.max(1, qs.length)).round(), co = widget.course;
    final idx = co.lessons.indexWhere((x) => x.key == l.key), next = !review && idx >= 0 && idx + 1 < co.lessons.length ? co.lessons[idx + 1] : null;
    Widget box(String v, String t, bool on) => Expanded(
          child: Container(
            padding: const EdgeInsets.symmetric(vertical: 10),
            decoration: BoxDecoration(color: c.surface, borderRadius: BorderRadius.circular(16), border: Border.all(color: on ? const Color(0xFFF59E0B) : c.line)),
            child: Column(children: [Text(v, style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w900)), Text(t, style: TextStyle(color: c.muted, fontSize: 11.5))]),
          ),
        );
    return SingleChildScrollView(
      child: Column(children: [
        const SizedBox(height: 10),
        TweenAnimationBuilder<double>(
          tween: Tween(begin: .3, end: 1),
          duration: const Duration(milliseconds: 600),
          curve: Curves.elasticOut,
          builder: (_, v, ch) => Transform.scale(scale: v, child: ch),
          child: Text(score >= 90 ? '🏆' : (score >= 60 ? '🎉' : '💪'), style: const TextStyle(fontSize: 72)),
        ),
        Text(score >= 90 ? 'შესანიშნავია!' : (score >= 60 ? 'კარგია!' : 'კიდევ ერთხელ სცადე!'), style: const TextStyle(fontSize: 26, fontWeight: FontWeight.w900)),
        Text('$right/${qs.length} სწორი · $score%', style: TextStyle(color: c.muted)),
        const SizedBox(height: 14),
        Row(children: [
          box('+${_i(res?['gain'])} XP', 'მიღებული', true),
          const SizedBox(width: 8),
          box('🔥 ${res?['streak'] ?? langs.streak}', 'დღის სერია', true),
          const SizedBox(width: 8),
          box('⭐ ${grouped(_i(res?['xp'] ?? langs.stats?['xp']))}', 'სულ', false),
        ]),
        const SizedBox(height: 18),
        if (next != null)
          FilledButton(
            key: const ValueKey('ls-nextlesson'),
            style: FilledButton.styleFrom(backgroundColor: col, foregroundColor: Colors.white, minimumSize: const Size.fromHeight(48)),
            onPressed: () => Navigator.of(context).pushReplacement(MaterialPageRoute<void>(builder: (_) => LessonScreen(course: co, lesson: next))),
            child: Text('შემდეგი: ${next.title}'),
          ),
        const SizedBox(height: 8),
        OutlinedButton(
          key: const ValueKey('ls-again'),
          style: OutlinedButton.styleFrom(minimumSize: const Size.fromHeight(46)),
          onPressed: () {
            setState(() {
              step = review ? 'quiz' : 'learn';
              i = qi = right = 0;
              res = null;
              qs = review ? _quiz(l.items, co) : [];
            });
            if (review) _onQuestion();
            _sayCard();
          },
          child: const Text('თავიდან'),
        ),
        const SizedBox(height: 8),
        TextButton(key: const ValueKey('ls-all'), onPressed: () => Navigator.of(context).maybePop(), child: const Text('ყველა გაკვეთილი')),
      ]),
    );
  }
}

/// The admin's lesson: words and phrases as lines "word | reading | translation" (a phrase starts with "+").
class LangLessonForm extends StatefulWidget {
  const LangLessonForm({super.key, required this.lang, this.lesson});
  final String lang;
  final Lesson? lesson;
  @override
  State<LangLessonForm> createState() => _LangLessonFormState();
}

class _LangLessonFormState extends State<LangLessonForm> {
  late String lang = widget.lang, level = widget.lesson?.level ?? 'A1';
  late final t = TextEditingController(text: widget.lesson?.title ?? ''), g = TextEditingController(text: widget.lesson?.grammar ?? '');
  late final o = TextEditingController(text: '100');
  late final items = TextEditingController(text: [for (final x in widget.lesson?.items ?? const <LItem>[]) '${x['k'] == 'p' ? '+ ' : ''}${x['t']} | ${x['ph']} | ${x['tr']}'].join('\n'));
  late bool hidden = widget.lesson?.hidden ?? false;
  bool busy = false;

  @override
  void dispose() {
    for (final x in [t, g, o, items]) {
      x.dispose();
    }
    super.dispose();
  }

  Future<void> _save() async {
    final parsed = <LItem?>[
      for (final s in items.text.split('\n').map((s) => s.trim()).where((s) => s.isNotEmpty))
        (() {
          final p = s.startsWith('+'), a = s.replaceFirst(RegExp(r'^\+\s*'), '').split('|').map((x) => x.trim()).toList();
          return a.length == 3 && a.every((x) => x.isNotEmpty) ? <String, dynamic>{'k': p ? 'p' : 'w', 't': a[0], 'ph': a[1], 'tr': a[2]} : null;
        })(),
    ];
    final bad = t.text.trim().isEmpty
        ? 'ჩაწერე სათაური'
        : (parsed.contains(null) ? 'ყოველ ხაზზე სამი ნაწილი უნდა იყოს: სიტყვა | წარმოთქმა | თარგმანი' : (parsed.length < 3 ? 'მინიმუმ 3 სიტყვა' : null));
    if (bad != null) {
      toast(context, bad);
      return;
    }
    setState(() => busy = true);
    final row = <String, dynamic>{
      'lang': lang, 'level': level, 'title': t.text.trim(), 'ord': int.tryParse(o.text.trim()) ?? 100, //
      'grammar': g.text.trim().isEmpty ? null : g.text.trim(), 'items': parsed, 'hidden': hidden,
      'updated_at': DateTime.now().toUtc().toIso8601String(),
    };
    try {
      await context.app.api.saveLangLesson(widget.lesson?.id, row);
      if (!mounted) return;
      toast(context, widget.lesson == null ? 'გაკვეთილი დაემატა' : 'შენახულია');
      Navigator.of(context).pop();
    } catch (e) {
      if (!mounted) return;
      setState(() => busy = false);
      toast(context, errText(e));
    }
  }

  Future<void> _delete() async {
    final l = widget.lesson!;
    if (!await confirm(context, title: 'გაკვეთილის წაშლა', text: '„${l.title}“ წაიშლება.', yes: 'წაშლა', danger: true) || !mounted) return;
    if (await attempt(context, () => context.app.api.deleteLangLesson(l.id!)) && mounted) {
      toast(context, 'წაიშალა');
      Navigator.of(context).pop();
    }
  }

  @override
  Widget build(BuildContext context) {
    final c = context.pc;
    return Scaffold(
      appBar: peeraBar(context, title: widget.lesson == null ? 'ახალი გაკვეთილი' : 'გაკვეთილის რედაქტირება', actions: [
        Padding(
          padding: const EdgeInsets.only(right: 4),
          child: FilledButton(
            key: const ValueKey('lf-save'),
            style: FilledButton.styleFrom(minimumSize: const Size(0, 38)),
            onPressed: busy ? null : _save,
            child: Text(widget.lesson == null ? 'დამატება' : 'შენახვა'),
          ),
        ),
      ]),
      body: ListView(padding: const EdgeInsets.fromLTRB(16, 12, 16, 32), children: [
        const Text('ენა', style: TextStyle(fontWeight: FontWeight.w800)),
        const SizedBox(height: 6),
        Wrap(spacing: 6, runSpacing: 6, children: [
          for (final l in langList) ChoiceChip(label: Text('${l.$3} ${l.$2}'), selected: lang == l.$1, onSelected: (_) => setState(() => lang = l.$1)),
        ]),
        const SizedBox(height: 12),
        const Text('დონე', style: TextStyle(fontWeight: FontWeight.w800)),
        const SizedBox(height: 6),
        Wrap(spacing: 6, children: [for (final v in const ['A1', 'A2', 'B1', 'B2', 'C1', 'C2']) ChoiceChip(label: Text(v), selected: level == v, onSelected: (_) => setState(() => level = v))]),
        const SizedBox(height: 12),
        TextField(key: const ValueKey('lf-title'), controller: t, maxLength: 120, decoration: const InputDecoration(labelText: 'სათაური', hintText: 'მაგ. მოგზაურობა', counterText: '')),
        const SizedBox(height: 10),
        TextField(controller: o, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: 'რიგი (პატარა წინ)')),
        const SizedBox(height: 10),
        TextField(controller: g, maxLines: 3, maxLength: 4000, decoration: const InputDecoration(labelText: 'გრამატიკა', counterText: '')),
        const SizedBox(height: 10),
        TextField(
          key: const ValueKey('lf-items'),
          controller: items,
          maxLines: 10,
          decoration: const InputDecoration(labelText: 'სიტყვები და ფრაზები', hintText: 'Airport | ერპორტ | აეროპორტი\n+ Where is the airport? | უეარ იზ ზი ერპორტ? | სად არის აეროპორტი?'),
        ),
        Padding(
          padding: const EdgeInsets.only(top: 4),
          child: Text('თითო ხაზზე: სიტყვა | წარმოთქმა | თარგმანი. ფრაზა „+“-ით იწყება.', style: TextStyle(color: c.muted, fontSize: 12.5)),
        ),
        SwitchListTile(contentPadding: EdgeInsets.zero, value: hidden, onChanged: (x) => setState(() => hidden = x), title: const Text('დამალული (ჩანს მხოლოდ გუნდს)')),
        if (widget.lesson != null)
          OutlinedButton(
            key: const ValueKey('lf-delete'),
            style: OutlinedButton.styleFrom(foregroundColor: c.nope, minimumSize: const Size.fromHeight(46)),
            onPressed: _delete,
            child: const Text('გაკვეთილის წაშლა'),
          ),
      ]),
    );
  }
}
