// Films: a cinema inside Peera (the site's films.js). The admin adds each film by its link (YouTube, Vimeo or a video
// file of our own) with a poster, a wide picture, the year, genres and the people in it. Everyone gets a rotating hero
// of the featured films, "continue watching", their own list, the new, the most watched, the best rated, a row for each
// genre and search; a film's page with its stars (and their own), the trailer and similar films; a player that
// remembers the minute (a file plays here; YouTube and Vimeo open in their own app at that minute).
import 'dart:async';

import 'package:flutter/material.dart';
import 'package:url_launcher/url_launcher.dart';

import '../community/community_ui.dart' show pickCover;
import '../data/photos.dart';
import '../data/stores.dart';
import '../feed/compose_screen.dart' show photoSource;
import '../media/player.dart';
import '../people/profile_parts.dart' show shareText;
import '../settings/frame_photo.dart' show photoFrame;
import '../ui/format.dart';
import '../ui/icons.dart';
import '../ui/net_image.dart';
import '../ui/theme.dart';
import '../ui/widgets.dart';

const filmGenres = [
  'დრამა', 'კომედია', 'მძაფრსიუჟეტიანი', 'თავგადასავალი', 'ფანტასტიკა', 'ანიმაცია', 'საოჯახო', 'რომანტიკა', //
  'კრიმინალი', 'საშინელება', 'ისტორიული', 'ბიოგრაფიული', 'დოკუმენტური', 'მიუზიკლი', 'სპორტი', 'ქართული',
];
const filmAges = ['0+', '6+', '12+', '16+', '18+'];

typedef Film = Map<String, dynamic>;

/// a gold star inside a line of text
WidgetSpan _star(double size) => WidgetSpan(alignment: PlaceholderAlignment.middle, child: Icon(Icons.star_rounded, size: size, color: const Color(0xFFF59E0B)));

int _i(Object? v) => v is num ? v.toInt() : int.tryParse('${v ?? ''}') ?? 0;
double _d(Object? v) => v is num ? v.toDouble() : double.tryParse('${v ?? ''}') ?? 0;
List<String> genresOf(Film f) => [for (final g in (f['genres'] as List? ?? const [])) '$g'];
String fmin(int m) => m <= 0 ? '' : (m >= 60 ? '${m ~/ 60} სთ${m % 60 > 0 ? ' ${m % 60} წთ' : ''}' : '$m წთ');
String fclock(int s) {
  final h = s ~/ 3600, m = s % 3600 ~/ 60, x = s % 60;
  return h > 0 ? '$h:${'$m'.padLeft(2, '0')}:${'$x'.padLeft(2, '0')}' : '$m:${'$x'.padLeft(2, '0')}';
}

String filmMeta(Film f) => [if (_i(f['year']) > 0) '${f['year']}', fmin(_i(f['duration_min'])), '${f['age'] ?? ''}', '${f['country'] ?? ''}']
    .where((x) => x.isNotEmpty)
    .join(' · ');

/// where a link plays: YouTube, Vimeo, or a file the app plays itself
({String kind, String id}) filmSrc(String url) {
  final yt = RegExp(r'(?:youtube\.com/(?:watch\?v=|embed/|shorts/|live/)|youtu\.be/)([\w-]{11})').firstMatch(url);
  if (yt != null) return (kind: 'yt', id: yt.group(1)!);
  final vm = RegExp(r'vimeo\.com/(?:video/)?(\d+)').firstMatch(url);
  if (vm != null) return (kind: 'vm', id: vm.group(1)!);
  return (kind: 'file', id: url);
}

/// Everything the films need, read once and kept while the films are open.
class FilmStore extends ChangeNotifier {
  List<Film>? list;
  Map<int, Map<String, dynamic>> prog = {};
  Set<int> wl = {};
  Map<int, int> mine = {};

  Future<void> load(BuildContext context) async {
    final api = context.app.api;
    final r = await Future.wait([api.films(), api.filmProgress(), api.filmWatchlist(), api.filmMyRatings()]);
    list = r[0] as List<Film>;
    prog = {for (final p in r[1] as List<Map<String, dynamic>>) _i(p['film_id']): p};
    wl = {...(r[2] as List<int>)};
    mine = r[3] as Map<int, int>;
    notifyListeners();
  }

  Film? byId(int id) => list?.where((f) => _i(f['id']) == id).firstOrNull;
  void changed() => notifyListeners();

  double pct(int id) {
    final p = prog[id];
    if (p == null || _i(p['dur_sec']) <= 0) return 0;
    return (_i(p['pos_sec']) / _i(p['dur_sec'])).clamp(0, 1).toDouble();
  }

  /// stopped in the middle (not at the very start or the end)
  int resumeAt(int id) {
    final p = prog[id];
    if (p == null) return 0;
    final pos = _i(p['pos_sec']), dur = _i(p['dur_sec']);
    return pos > 30 && (dur == 0 || pos < dur * .95) ? pos : 0;
  }
}

final films = FilmStore();

bool _staff(BuildContext context) => context.me.role == 'admin' || context.me.role == 'moderator';
List<Film> _visible(BuildContext context) => [for (final f in films.list ?? const <Film>[]) if (f['hidden'] != true || _staff(context)) f];

Widget filmPoster(Film f, {double radius = 14}) {
  final url = '${f['poster_url'] ?? ''}';
  return ClipRRect(
    borderRadius: BorderRadius.circular(radius),
    child: url.isNotEmpty
        ? PImage(url)
        : DecoratedBox(
            decoration: BoxDecoration(
              gradient: LinearGradient(begin: Alignment.topLeft, end: Alignment.bottomRight, colors: [
                HSLColor.fromAHSL(1, (_i(f['id']) * 47 % 360).toDouble(), .7, .48).toColor(),
                HSLColor.fromAHSL(1, ((_i(f['id']) * 47 + 50) % 360).toDouble(), .65, .28).toColor(),
              ]),
            ),
            child: Center(
              child: Padding(
                padding: const EdgeInsets.all(8),
                child: Text('${f['title']}', textAlign: TextAlign.center, style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w900, fontSize: 15)),
              ),
            ),
          ),
  );
}

/// The films: the hero, search and genres, then the rows.
class FilmsScreen extends StatefulWidget {
  const FilmsScreen({super.key, this.genre});
  final String? genre;
  @override
  State<FilmsScreen> createState() => _FilmsScreenState();
}

class _FilmsScreenState extends State<FilmsScreen> {
  Object? error;
  bool _started = false;
  String q = '';
  late String g = widget.genre ?? '';
  int hero = 0;
  final heroCtl = PageController();
  Timer? _t;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_started) return;
    _started = true;
    _load();
  }

  Future<void> _load() async {
    try {
      await films.load(context);
      if (mounted) setState(() => error = null);
    } catch (e) {
      if (mounted) setState(() => error = e);
    }
    _t?.cancel();
    if (backdropMoves) {
      _t = Timer.periodic(const Duration(seconds: 7), (_) {
        if (!mounted || !heroCtl.hasClients) return;
        final n = _heroes().length;
        if (n > 1) heroCtl.animateToPage((hero + 1) % n, duration: const Duration(milliseconds: 600), curve: Curves.easeOutCubic);
      });
    }
  }

  @override
  void dispose() {
    _t?.cancel();
    heroCtl.dispose();
    super.dispose();
  }

  List<Film> _heroes() {
    final all = _visible(context), feat = [for (final f in all) if (f['featured'] == true) f];
    return (feat.isNotEmpty ? feat : all).take(6).toList();
  }

  @override
  Widget build(BuildContext context) {
    final c = context.pc;
    return Scaffold(
      appBar: peeraBar(context, title: 'ფილმები', actions: [
        if (_staff(context))
          Padding(
            padding: const EdgeInsets.only(right: 4),
            child: FilledButton.icon(
              key: const ValueKey('film-new'),
              style: FilledButton.styleFrom(minimumSize: const Size(0, 38), padding: const EdgeInsets.symmetric(horizontal: 14)),
              onPressed: () async {
                await openPage(context, const FilmFormScreen(), full: true);
                if (mounted) setState(() {});
              },
              icon: PIcon('plus', size: 16, color: c.onAccent),
              label: const Text('ფილმი'),
            ),
          ),
      ]),
      body: ListenableBuilder(
        listenable: films,
        builder: (context, _) {
          if (films.list == null) {
            return error != null ? Empty(icon: 'play', title: 'ვერ ჩაიტვირთა', text: errText(error!), action: 'თავიდან', onAction: _load) : const Center(child: CircularProgressIndicator());
          }
          final all = _visible(context);
          if (all.isEmpty) return Empty(icon: 'play', title: 'ფილმები ჯერ არ არის', text: _staff(context) ? 'დაამატე პირველი ფილმი ზემოთ, „+ ფილმი“-ით.' : 'მალე დაემატება.');
          final heroes = _heroes();
          final used = {for (final f in all) ...genresOf(f)};
          return RefreshIndicator(
            onRefresh: _load,
            child: ListView(padding: const EdgeInsets.only(bottom: 28), children: [
              Padding(
                padding: const EdgeInsets.fromLTRB(12, 10, 12, 6),
                child: AspectRatio(
                  aspectRatio: 4 / 3.4,
                  child: ClipRRect(
                    borderRadius: BorderRadius.circular(24),
                    child: Stack(children: [
                      PageView(
                        key: const ValueKey('film-hero'),
                        controller: heroCtl,
                        onPageChanged: (i) => setState(() => hero = i),
                        children: [for (final f in heroes) _Hero(f: f)],
                      ),
                      if (heroes.length > 1)
                        Positioned(
                          right: 14,
                          bottom: 12,
                          child: Row(children: [
                            for (var i = 0; i < heroes.length; i++)
                              AnimatedContainer(
                                duration: const Duration(milliseconds: 250),
                                margin: const EdgeInsets.only(left: 6),
                                width: i == hero ? 22 : 8,
                                height: 8,
                                decoration: BoxDecoration(color: Colors.white.withValues(alpha: i == hero ? 1 : .45), borderRadius: BorderRadius.circular(4)),
                              ),
                          ]),
                        ),
                    ]),
                  ),
                ),
              ),
              Padding(
                padding: const EdgeInsets.fromLTRB(12, 6, 12, 4),
                child: TextField(
                  key: const ValueKey('film-q'),
                  onChanged: (v) => setState(() => q = v),
                  decoration: InputDecoration(
                    hintText: 'მოძებნე ფილმი, რეჟისორი, მსახიობი',
                    prefixIcon: Padding(padding: const EdgeInsets.all(13), child: PIcon('search', size: 18, color: c.muted)),
                    prefixIconConstraints: const BoxConstraints(minWidth: 44, minHeight: 44),
                  ),
                ),
              ),
              SizedBox(
                height: 46,
                child: ListView(scrollDirection: Axis.horizontal, padding: const EdgeInsets.fromLTRB(12, 4, 12, 4), children: [
                  for (final x in ['', ...filmGenres.where(used.contains)])
                    Padding(
                      padding: const EdgeInsets.only(right: 6),
                      child: ChoiceChip(key: ValueKey('fg-$x'), label: Text(x.isEmpty ? 'ყველა' : x), selected: g == x, onSelected: (_) => setState(() => g = x)),
                    ),
                ]),
              ),
              ..._rows(context, all),
            ]),
          );
        },
      ),
    );
  }

  List<Widget> _rows(BuildContext context, List<Film> all) {
    final qv = q.trim().toLowerCase();
    if (qv.isNotEmpty || g.isNotEmpty) {
      final r = [
        for (final f in all)
          if ((g.isEmpty || genresOf(f).contains(g)) &&
              (qv.isEmpty ||
                  [f['title'], f['original_title'], f['director'], f['cast_names'], f['country'], ...genresOf(f)].any((x) => '${x ?? ''}'.toLowerCase().contains(qv))))
            f,
      ];
      if (r.isEmpty) return [const Empty(icon: 'search', title: 'ვერაფერი მოიძებნა', text: 'სცადე სხვა სიტყვა ან ჟანრი.')];
      return [
        Padding(
          padding: const EdgeInsets.fromLTRB(16, 10, 16, 0),
          child: Wrap(spacing: 12, runSpacing: 12, children: [for (final f in r) SizedBox(width: 104, child: _Card(f: f))]),
        ),
      ];
    }
    final cont = [
      for (final e in films.prog.entries.toList()..sort((a, b) => '${b.value['updated_at']}'.compareTo('${a.value['updated_at']}')))
        if (films.resumeAt(e.key) > 0 && films.byId(e.key) != null) films.byId(e.key)!,
    ];
    final top = [...all]..sort((a, b) => _i(b['views']) - _i(a['views']));
    final best = [for (final f in all) if (_i(f['ratings']) > 0) f]..sort((a, b) => _d(b['rating']).compareTo(_d(a['rating'])));
    return [
      _Row('გააგრძელე ყურება', cont, wide: true),
      _Row('ჩემი სია', [for (final f in all) if (films.wl.contains(_i(f['id']))) f]),
      _Row('ახალი', all.take(20).toList()),
      _Row('ყველაზე ნანახი', [for (final f in top.take(20)) if (_i(f['views']) > 0) f]),
      _Row('საუკეთესო შეფასებით', best.take(20).toList()),
      for (final x in filmGenres) _Row(x, [for (final f in all) if (genresOf(f).contains(x)) f]),
    ];
  }
}

class _Hero extends StatelessWidget {
  const _Hero({required this.f});
  final Film f;
  @override
  Widget build(BuildContext context) {
    final id = _i(f['id']), back = '${f['backdrop_url'] ?? f['poster_url'] ?? ''}', inl = films.wl.contains(id);
    return Stack(fit: StackFit.expand, children: [
      if (back.isNotEmpty) PImage(back) else filmPoster(f, radius: 0),
      const DecoratedBox(
        decoration: BoxDecoration(
          gradient: LinearGradient(begin: Alignment.topCenter, end: Alignment.bottomCenter, colors: [Color(0x1A080612), Color(0x59080612), Color(0xEB080612)], stops: [0, .4, 1]),
        ),
      ),
      Padding(
        padding: const EdgeInsets.fromLTRB(18, 18, 18, 30),
        child: Column(mainAxisAlignment: MainAxisAlignment.end, crossAxisAlignment: CrossAxisAlignment.start, children: [
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
            decoration: BoxDecoration(gradient: const LinearGradient(colors: [Color(0xFFF59E0B), Color(0xFFEF4444)]), borderRadius: BorderRadius.circular(999)),
            child: Text(f['featured'] == true ? 'რჩეული' : 'ახალი', style: const TextStyle(color: Colors.white, fontSize: 11.5, fontWeight: FontWeight.w800)),
          ),
          const SizedBox(height: 6),
          Text('${f['title']}', maxLines: 2, overflow: TextOverflow.ellipsis, style: const TextStyle(color: Colors.white, fontSize: 26, fontWeight: FontWeight.w900, height: 1.12)),
          const SizedBox(height: 4),
          Text.rich(TextSpan(style: const TextStyle(color: Color(0xD9FFFFFF), fontSize: 13), children: [
            TextSpan(text: filmMeta(f)),
            if (_i(f['ratings']) > 0) ...[const TextSpan(text: ' · '), _star(14), TextSpan(text: ' ${_d(f['rating']).toStringAsFixed(1)}')],
          ])),
          if ('${f['description'] ?? ''}'.isNotEmpty)
            Padding(
              padding: const EdgeInsets.only(top: 4),
              child: Text('${f['description']}', maxLines: 2, overflow: TextOverflow.ellipsis, style: const TextStyle(color: Color(0xE6FFFFFF), fontSize: 13.5, height: 1.4)),
            ),
          const SizedBox(height: 10),
          Wrap(spacing: 8, runSpacing: 8, children: [
            FilledButton.icon(
              key: ValueKey('fh-play-$id'),
              style: FilledButton.styleFrom(backgroundColor: Colors.white, foregroundColor: const Color(0xFF111111), minimumSize: const Size(0, 42)),
              onPressed: () => playFilm(context, f),
              icon: const PIcon('play', size: 17, color: Color(0xFF111111)),
              label: Text(films.resumeAt(id) > 0 ? 'გაგრძელება' : 'ყურება', style: const TextStyle(fontWeight: FontWeight.w800)),
            ),
            OutlinedButton.icon(
              style: OutlinedButton.styleFrom(foregroundColor: Colors.white, backgroundColor: Colors.white.withValues(alpha: .16), side: BorderSide(color: Colors.white.withValues(alpha: .3)), minimumSize: const Size(0, 42)),
              onPressed: () => toggleWatch(context, id),
              icon: PIcon(inl ? 'check' : 'plus', size: 16, color: Colors.white),
              label: Text(inl ? 'სიაშია' : 'ჩემი სია'),
            ),
            OutlinedButton.icon(
              style: OutlinedButton.styleFrom(foregroundColor: Colors.white, backgroundColor: Colors.white.withValues(alpha: .16), side: BorderSide(color: Colors.white.withValues(alpha: .3)), minimumSize: const Size(0, 42)),
              onPressed: () => openPage(context, FilmScreen(id: id)),
              icon: const PIcon('help', size: 16, color: Colors.white),
              label: const Text('დეტალები'),
            ),
          ]),
        ]),
      ),
    ]);
  }
}

class _Row extends StatelessWidget {
  const _Row(this.title, this.list, {this.wide = false});
  final String title;
  final List<Film> list;
  final bool wide;
  @override
  Widget build(BuildContext context) {
    if (list.isEmpty) return const SizedBox.shrink();
    return Padding(
      padding: const EdgeInsets.only(top: 14),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Padding(padding: const EdgeInsets.fromLTRB(16, 0, 16, 8), child: Text(title, style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w800))),
        SizedBox(
          height: wide ? 190 : 236,
          child: ListView.separated(
            scrollDirection: Axis.horizontal,
            padding: const EdgeInsets.symmetric(horizontal: 16),
            itemCount: list.length,
            separatorBuilder: (_, __) => const SizedBox(width: 10),
            itemBuilder: (_, i) => SizedBox(width: wide ? 232 : 128, child: _Card(f: list[i], wide: wide)),
          ),
        ),
      ]),
    );
  }
}

class _Card extends StatelessWidget {
  const _Card({required this.f, this.wide = false});
  final Film f;
  final bool wide;
  @override
  Widget build(BuildContext context) {
    final c = context.pc, id = _i(f['id']), back = '${f['backdrop_url'] ?? ''}', pct = films.pct(id);
    return GestureDetector(
      key: ValueKey('film-$id'),
      onTap: () => openPage(context, FilmScreen(id: id)),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        AspectRatio(
          aspectRatio: wide ? 16 / 9 : 2 / 3,
          child: Stack(fit: StackFit.expand, children: [
            wide && back.isNotEmpty ? ClipRRect(borderRadius: BorderRadius.circular(14), child: PImage(back)) : filmPoster(f),
            if (f['age'] == '18+')
              Positioned(
                top: 6,
                left: 6,
                child: Container(
                  padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                  decoration: BoxDecoration(color: const Color(0xFFE11D48), borderRadius: BorderRadius.circular(6)),
                  child: const Text('18+', style: TextStyle(color: Colors.white, fontSize: 10.5, fontWeight: FontWeight.w900)),
                ),
              ),
            if (f['hidden'] == true)
              Positioned(
                top: 6,
                right: 6,
                child: Container(
                  padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                  decoration: BoxDecoration(color: Colors.black54, borderRadius: BorderRadius.circular(6)),
                  child: const Text('დამალულია', style: TextStyle(color: Colors.white, fontSize: 10.5, fontWeight: FontWeight.w800)),
                ),
              ),
          ]),
        ),
        if (wide && pct > 0)
          Padding(
            padding: const EdgeInsets.only(top: 4),
            child: ClipRRect(borderRadius: BorderRadius.circular(2), child: LinearProgressIndicator(value: pct, minHeight: 4, color: const Color(0xFFE11D48), backgroundColor: c.line)),
          ),
        const SizedBox(height: 5),
        Text('${f['title']}', maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 13.5)),
        Text.rich(TextSpan(style: TextStyle(color: c.muted, fontSize: 12), children: [
          if (_i(f['year']) > 0) TextSpan(text: '${f['year']}'),
          if (_i(f['ratings']) > 0) ...[if (_i(f['year']) > 0) const TextSpan(text: ' · '), _star(12), TextSpan(text: ' ${_d(f['rating']).toStringAsFixed(1)}')],
        ])),
      ]),
    );
  }
}

Future<void> toggleWatch(BuildContext context, int id) async {
  final on = !films.wl.contains(id);
  if (await attempt(context, () => context.app.api.filmWatch(id, on)) && context.mounted) {
    on ? films.wl.add(id) : films.wl.remove(id);
    films.changed();
    toast(context, on ? 'დაემატა ჩემს სიაში' : 'ამოიშალა სიიდან');
  }
}

/// One film: its picture, stars, buttons, words, people, my stars, similar films.
class FilmScreen extends StatefulWidget {
  const FilmScreen({super.key, required this.id});
  final int id;
  @override
  State<FilmScreen> createState() => _FilmScreenState();
}

class _FilmScreenState extends State<FilmScreen> {
  bool _started = false;
  Object? error;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_started) return;
    _started = true;
    if (films.list == null) {
      films.load(context).catchError((Object e) {
        if (mounted) setState(() => error = e);
      });
    }
  }

  Future<void> _rate(int v) async {
    final app = context.app;
    if (!await attempt(context, () => app.api.filmRate(widget.id, v)) || !mounted) return;
    v > 0 ? films.mine[widget.id] = v : films.mine.remove(widget.id);
    try {
      final f = await app.api.film(widget.id);
      final i = films.list?.indexWhere((x) => _i(x['id']) == widget.id) ?? -1;
      if (f != null && i >= 0) films.list![i] = f;
    } catch (_) {}
    films.changed();
    if (mounted) toast(context, v > 0 ? 'შეფასება შენახულია' : 'შეფასება მოიხსნა');
  }

  @override
  Widget build(BuildContext context) {
    final c = context.pc;
    return ListenableBuilder(
      listenable: films,
      builder: (context, _) {
        final f = films.byId(widget.id);
        if (f == null) {
          return Scaffold(
            appBar: peeraBar(context, title: 'ფილმი'),
            body: films.list == null && error == null ? const Center(child: CircularProgressIndicator()) : const Empty(icon: 'play', title: 'ფილმი ვერ მოიძებნა'),
          );
        }
        final id = widget.id, at = films.resumeAt(id), inl = films.wl.contains(id), mine = films.mine[id] ?? 0, back = '${f['backdrop_url'] ?? f['poster_url'] ?? ''}';
        final sim = [for (final x in _visible(context)) if (_i(x['id']) != id && genresOf(x).any(genresOf(f).contains)) x].take(16).toList();
        Widget btn(String key, String icon, String label, VoidCallback on) =>
            OutlinedButton.icon(key: ValueKey(key), style: OutlinedButton.styleFrom(minimumSize: const Size(0, 42)), onPressed: on, icon: PIcon(icon, size: 16, color: c.ink), label: Text(label));
        return Scaffold(
          appBar: peeraBar(context, title: '${f['title']}'),
          body: ListView(padding: const EdgeInsets.only(bottom: 28), children: [
            SizedBox(
              height: 250,
              child: Stack(fit: StackFit.expand, children: [
                if (back.isNotEmpty) PImage(back) else const ColoredBox(color: Color(0xFF0B0B14)),
                const DecoratedBox(
                  decoration: BoxDecoration(
                    gradient: LinearGradient(begin: Alignment.topCenter, end: Alignment.bottomCenter, colors: [Color(0x26080612), Color(0xF0080612)]),
                  ),
                ),
                Padding(
                  padding: const EdgeInsets.fromLTRB(16, 16, 16, 16),
                  child: Row(crossAxisAlignment: CrossAxisAlignment.end, children: [
                    SizedBox(width: 108, child: AspectRatio(aspectRatio: 2 / 3, child: filmPoster(f))),
                    const SizedBox(width: 14),
                    Expanded(
                      child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.start, children: [
                        Text('${f['title']}', style: const TextStyle(color: Colors.white, fontSize: 23, fontWeight: FontWeight.w900, height: 1.15)),
                        if ('${f['original_title'] ?? ''}'.isNotEmpty)
                          Text('${f['original_title']}', style: const TextStyle(color: Color(0xBFFFFFFF), fontSize: 13, fontStyle: FontStyle.italic)),
                        const SizedBox(height: 4),
                        Text(filmMeta(f), style: const TextStyle(color: Color(0xD9FFFFFF), fontSize: 13)),
                        if (_i(f['ratings']) > 0)
                          Padding(
                            padding: const EdgeInsets.only(top: 6),
                            child: Text.rich(TextSpan(style: const TextStyle(color: Color(0xFFF59E0B), fontWeight: FontWeight.w800), children: [
                              _star(16),
                              TextSpan(text: ' ${_d(f['rating']).toStringAsFixed(1)} · ${f['ratings']} შეფასება'),
                            ])),
                          ),
                      ]),
                    ),
                  ]),
                ),
              ]),
            ),
            Padding(
              padding: const EdgeInsets.fromLTRB(16, 14, 16, 4),
              child: Wrap(spacing: 8, runSpacing: 8, children: [
                FilledButton.icon(
                  key: const ValueKey('film-play'),
                  style: FilledButton.styleFrom(minimumSize: const Size(0, 44)),
                  onPressed: () => playFilm(context, f),
                  icon: PIcon('play', size: 17, color: c.onAccent),
                  label: Text(at > 0 ? 'გაგრძელება ${fclock(at)}-დან' : 'ყურება'),
                ),
                if ('${f['trailer_url'] ?? ''}'.isNotEmpty) btn('film-trailer', 'video', 'ტრეილერი', () => playFilm(context, f, trailer: true)),
                btn('film-wl', inl ? 'check' : 'plus', inl ? 'სიაშია' : 'ჩემი სია', () => toggleWatch(context, id)),
                btn('film-share', 'send', 'გაზიარება', () => shareText(context, 'https://www.peera.my/#film-$id')),
                if (_staff(context))
                  btn('film-edit', 'edit', 'რედაქტირება', () async {
                    final gone = await openPage<bool>(context, FilmFormScreen(film: f), full: true);
                    if (gone == true && context.mounted) Navigator.of(context).pop();
                  }),
              ]),
            ),
            if (films.pct(id) > 0)
              Padding(
                padding: const EdgeInsets.fromLTRB(16, 6, 16, 0),
                child: ClipRRect(borderRadius: BorderRadius.circular(2), child: LinearProgressIndicator(value: films.pct(id), minHeight: 4, color: const Color(0xFFE11D48), backgroundColor: c.line)),
              ),
            if (genresOf(f).isNotEmpty)
              Padding(
                padding: const EdgeInsets.fromLTRB(16, 10, 16, 0),
                child: Wrap(spacing: 6, runSpacing: 6, children: [
                  for (final x in genresOf(f)) ActionChip(label: Text(x), onPressed: () => openPage(context, FilmsScreen(genre: x))),
                ]),
              ),
            if ('${f['description'] ?? ''}'.isNotEmpty)
              Padding(padding: const EdgeInsets.fromLTRB(16, 12, 16, 0), child: Text('${f['description']}', style: const TextStyle(height: 1.55, fontSize: 15))),
            Padding(
              padding: const EdgeInsets.fromLTRB(16, 12, 16, 0),
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                for (final (k, l) in const [('director', 'რეჟისორი'), ('cast_names', 'როლებში'), ('lang', 'ენა')])
                  if ('${f[k] ?? ''}'.isNotEmpty)
                    Padding(
                      padding: const EdgeInsets.only(bottom: 6),
                      child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
                        SizedBox(width: 92, child: Text(l, style: TextStyle(color: c.muted))),
                        Expanded(child: Text('${f[k]}', style: const TextStyle(fontWeight: FontWeight.w700))),
                      ]),
                    ),
                Row(children: [SizedBox(width: 92, child: Text('ნანახია', style: TextStyle(color: c.muted))), Text('${grouped(_i(f['views']))}-ჯერ', style: const TextStyle(fontWeight: FontWeight.w700))]),
              ]),
            ),
            Container(
              key: const ValueKey('film-my'),
              margin: const EdgeInsets.fromLTRB(12, 14, 12, 0),
              padding: const EdgeInsets.fromLTRB(14, 8, 8, 8),
              decoration: BoxDecoration(color: c.surface, borderRadius: BorderRadius.circular(16), border: Border.all(color: c.line)),
              child: Row(children: [
                const Text('შენი შეფასება', style: TextStyle(fontWeight: FontWeight.w800)),
                const Spacer(),
                for (var i = 1; i <= 5; i++)
                  GestureDetector(
                    key: ValueKey('frate-$i'),
                    onTap: () => _rate(i == mine ? 0 : i),
                    child: Padding(
                      padding: const EdgeInsets.symmetric(horizontal: 2),
                      child: Icon(Icons.star_rounded, size: 32, color: i <= mine ? const Color(0xFFF59E0B) : c.muted.withValues(alpha: .45)),
                    ),
                  ),
              ]),
            ),
            _Row('მსგავსი ფილმები', sim),
          ]),
        );
      },
    );
  }
}

/// Plays a film (or its trailer): a file here, remembering the second; YouTube or Vimeo in their own app from that minute.
Future<void> playFilm(BuildContext context, Film f, {bool trailer = false}) async {
  final app = context.app, id = _i(f['id']), url = '${trailer ? f['trailer_url'] : f['video_url']}', src = filmSrc(url), from = trailer ? 0 : films.resumeAt(id);
  if (!trailer) {
    app.api.filmView(id).then((_) => f['views'] = _i(f['views']) + 1, onError: (_) {});
  }
  if (src.kind == 'file') {
    await openPage(context, FilmPlayerScreen(film: f, url: url, from: from, trailer: trailer), full: true, bare: true);
    films.changed();
    return;
  }
  final link = src.kind == 'yt' ? 'https://www.youtube.com/watch?v=${src.id}${from > 0 ? '&t=${from}s' : ''}' : 'https://vimeo.com/${src.id}${from > 0 ? '#t=${from}s' : ''}';
  if (!trailer && from == 0 && films.prog[id] == null) {
    // started: it stands in "continue watching" (the other app does not say where it stopped)
    final dur = _i(f['duration_min']) * 60;
    films.prog[id] = {'film_id': id, 'pos_sec': 31, 'dur_sec': dur, 'updated_at': DateTime.now().toUtc().toIso8601String()};
    app.api.saveFilmProgress(id, 31, dur).catchError((_) {});
    films.changed();
  }
  await launchUrl(Uri.parse(link), mode: LaunchMode.externalApplication);
}

/// The player for a film file: black, the picture in the middle, play and pause, the line to move along, the time;
/// the place is kept every ten seconds and on leaving.
class FilmPlayerScreen extends StatefulWidget {
  const FilmPlayerScreen({super.key, required this.film, required this.url, this.from = 0, this.trailer = false});
  final Film film;
  final String url;
  final int from;
  final bool trailer;
  @override
  State<FilmPlayerScreen> createState() => _FilmPlayerScreenState();
}

class _FilmPlayerScreenState extends State<FilmPlayerScreen> {
  late final Player p = makePlayer(widget.url, loop: false);
  Timer? _t;
  bool _chrome = true, _sought = false;
  late final api = context.app.api;

  @override
  void initState() {
    super.initState();
    p.addListener(_tick);
    p.mute(false);
    p.prepare().then((_) async {
      if (!mounted) return;
      if (widget.from > 0) await p.seek(Duration(seconds: widget.from));
      _sought = true;
      await p.play();
    });
    _t = Timer.periodic(const Duration(seconds: 10), (_) {
      if (p.playing) _save();
    });
  }

  void _tick() {
    if (mounted) setState(() {});
  }

  void _save() {
    if (widget.trailer || !_sought) return;
    final id = _i(widget.film['id']), pos = p.position.inSeconds, dur = p.duration.inSeconds > 0 ? p.duration.inSeconds : _i(widget.film['duration_min']) * 60;
    films.prog[id] = {'film_id': id, 'pos_sec': pos, 'dur_sec': dur, 'updated_at': DateTime.now().toUtc().toIso8601String()};
    api.saveFilmProgress(id, pos, dur).catchError((_) {});
  }

  @override
  void dispose() {
    _save();
    _t?.cancel();
    p.removeListener(_tick);
    p.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final pos = p.position, dur = p.duration, sz = p.size;
    return Scaffold(
      backgroundColor: Colors.black,
      body: GestureDetector(
        behavior: HitTestBehavior.opaque,
        onTap: () => setState(() => _chrome = !_chrome),
        child: Stack(fit: StackFit.expand, children: [
          Center(
            child: p.ready
                ? AspectRatio(aspectRatio: sz.width > 0 && sz.height > 0 ? sz.width / sz.height : 16 / 9, child: p.view())
                : (p.failed
                    ? const Text('ვიდეო ვერ ჩაიტვირთა', style: TextStyle(color: Colors.white))
                    : const CircularProgressIndicator(color: Colors.white)),
          ),
          if (p.buffering && p.ready) const Center(child: CircularProgressIndicator(color: Colors.white)),
          AnimatedOpacity(
            opacity: _chrome ? 1 : 0,
            duration: const Duration(milliseconds: 200),
            child: IgnorePointer(
              ignoring: !_chrome,
              child: SafeArea(
                child: Column(children: [
                  Row(children: [
                    IconBtn('back', key: const ValueKey('fp-back'), label: 'უკან', color: Colors.white, onTap: () => Navigator.of(context).maybePop()),
                    Expanded(
                      child: Text('${widget.film['title']}${widget.trailer ? ' · ტრეილერი' : ''}',
                          maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w800, fontSize: 16)),
                    ),
                  ]),
                  const Spacer(),
                  Row(mainAxisAlignment: MainAxisAlignment.center, children: [
                    IconButton(
                      key: const ValueKey('fp-back10'),
                      onPressed: () => p.seek(pos - const Duration(seconds: 10)),
                      icon: const Text('−10', style: TextStyle(color: Colors.white, fontWeight: FontWeight.w800)),
                    ),
                    const SizedBox(width: 18),
                    GestureDetector(
                      key: const ValueKey('fp-play'),
                      onTap: () => p.playing ? p.pause() : p.play(),
                      child: Container(
                        width: 64,
                        height: 64,
                        decoration: BoxDecoration(color: Colors.white.withValues(alpha: .18), shape: BoxShape.circle),
                        child: Center(child: PIcon(p.playing ? 'pause' : 'play', size: 30, color: Colors.white)),
                      ),
                    ),
                    const SizedBox(width: 18),
                    IconButton(
                      key: const ValueKey('fp-fwd10'),
                      onPressed: () => p.seek(pos + const Duration(seconds: 10)),
                      icon: const Text('+10', style: TextStyle(color: Colors.white, fontWeight: FontWeight.w800)),
                    ),
                  ]),
                  const Spacer(),
                  Padding(
                    padding: const EdgeInsets.fromLTRB(16, 0, 16, 12),
                    child: Row(children: [
                      Text(fclock(pos.inSeconds), style: const TextStyle(color: Colors.white, fontSize: 12.5)),
                      Expanded(
                        child: Slider(
                          value: dur.inMilliseconds > 0 ? (pos.inMilliseconds / dur.inMilliseconds).clamp(0, 1).toDouble() : 0,
                          onChanged: dur.inMilliseconds > 0 ? (v) => p.seek(Duration(milliseconds: (v * dur.inMilliseconds).round())) : null,
                          activeColor: const Color(0xFFE11D48),
                          inactiveColor: Colors.white24,
                        ),
                      ),
                      Text(fclock(dur.inSeconds), style: const TextStyle(color: Colors.white, fontSize: 12.5)),
                    ]),
                  ),
                ]),
              ),
            ),
          ),
        ]),
      ),
    );
  }
}

/// The admin's form: a new film or its changes (pops true when it was deleted).
class FilmFormScreen extends StatefulWidget {
  const FilmFormScreen({super.key, this.film});
  final Film? film;
  @override
  State<FilmFormScreen> createState() => _FilmFormScreenState();
}

class _FilmFormScreenState extends State<FilmFormScreen> {
  late final Film e = widget.film ?? {};
  late final t = TextEditingController(text: '${e['title'] ?? ''}'), o = TextEditingController(text: '${e['original_title'] ?? ''}');
  late final v = TextEditingController(text: '${e['video_url'] ?? ''}'), tr = TextEditingController(text: '${e['trailer_url'] ?? ''}');
  late final y = TextEditingController(text: _i(e['year']) > 0 ? '${e['year']}' : ''), d = TextEditingController(text: _i(e['duration_min']) > 0 ? '${e['duration_min']}' : '');
  late final co = TextEditingController(text: '${e['country'] ?? ''}'), la = TextEditingController(text: '${e['lang'] ?? ''}');
  late final ds = TextEditingController(text: '${e['description'] ?? ''}'), dr = TextEditingController(text: '${e['director'] ?? ''}'), cs = TextEditingController(text: '${e['cast_names'] ?? ''}');
  late String? age = e['age'] as String?, poster = e['poster_url'] as String?, back = e['backdrop_url'] as String?;
  late final gs = {...genresOf(e)};
  late bool featured = e['featured'] == true, hidden = e['hidden'] == true;
  bool busy = false;

  @override
  void dispose() {
    for (final x in [t, o, v, tr, y, d, co, la, ds, dr, cs]) {
      x.dispose();
    }
    super.dispose();
  }

  Future<void> _poster() async {
    final app = context.app;
    final got = await photoSource(false);
    if (got.isEmpty || !mounted) return;
    final f = await photoFrame(context, got.first, aspect: 2 / 3, max: 900, title: 'პოსტერი');
    if (f == null || !mounted) return;
    toast(context, 'იტვირთება…');
    try {
      final m = await app.api.uploadPhoto(PreparedPhoto(f.bytes, f.w, f.h));
      if (mounted) setState(() => poster = m.url);
    } catch (err) {
      if (mounted) toast(context, errText(err));
    }
  }

  Future<void> _back() async {
    final u = await pickCover(context, 'ფართო სურათი');
    if (u != null && mounted) setState(() => back = u);
  }

  Future<void> _save() async {
    final title = t.text.trim(), video = v.text.trim(), trailer = tr.text.trim();
    final bad = title.isEmpty
        ? 'ჩაწერე ფილმის სახელი'
        : (!video.startsWith('https://') ? 'ფილმის ბმული https://-ით უნდა იწყებოდეს' : (trailer.isNotEmpty && !trailer.startsWith('https://') ? 'ტრეილერის ბმული https://-ით უნდა იწყებოდეს' : null));
    if (bad != null) {
      toast(context, bad);
      return;
    }
    String? s(TextEditingController c) => c.text.trim().isEmpty ? null : c.text.trim();
    final row = <String, dynamic>{
      'title': title, 'original_title': s(o), 'video_url': video, 'trailer_url': s(tr), 'year': int.tryParse(y.text.trim()), //
      'duration_min': int.tryParse(d.text.trim()), 'country': s(co), 'lang': s(la), 'age': age, 'genres': [...gs], 'description': s(ds),
      'director': s(dr), 'cast_names': s(cs), 'poster_url': poster, 'backdrop_url': back, 'featured': featured, 'hidden': hidden,
      'updated_at': DateTime.now().toUtc().toIso8601String(),
    };
    setState(() => busy = true);
    try {
      final r = await context.app.api.saveFilm(widget.film == null ? null : _i(widget.film!['id']), row);
      if (films.list != null) {
        final i = films.list!.indexWhere((x) => _i(x['id']) == _i(r['id']));
        i >= 0 ? films.list![i] = r : films.list!.insert(0, r);
        films.changed();
      }
      if (!mounted) return;
      toast(context, widget.film == null ? 'ფილმი დაემატა' : 'შენახულია');
      Navigator.of(context).pop(false);
    } catch (err) {
      if (!mounted) return;
      setState(() => busy = false);
      toast(context, errText(err));
    }
  }

  Future<void> _delete() async {
    final f = widget.film!;
    if (!await confirm(context, title: 'ფილმის წაშლა', text: '„${f['title']}“ წაიშლება ყველასთვის, ნანახით და შეფასებებით.', yes: 'წაშლა', danger: true) || !mounted) return;
    if (await attempt(context, () => context.app.api.deleteFilm(_i(f['id']))) && mounted) {
      films.list?.removeWhere((x) => _i(x['id']) == _i(f['id']));
      films.changed();
      toast(context, 'ფილმი წაიშალა');
      Navigator.of(context).pop(true);
    }
  }

  @override
  Widget build(BuildContext context) {
    final c = context.pc;
    Widget field(TextEditingController ctl, String label, {String? hint, int lines = 1, int max = 160, TextInputType? kb, String? key}) => Padding(
          padding: const EdgeInsets.only(bottom: 10),
          child: TextField(
            key: key == null ? null : ValueKey(key),
            controller: ctl,
            maxLines: lines,
            maxLength: max,
            keyboardType: kb,
            decoration: InputDecoration(labelText: label, hintText: hint, counterText: ''),
          ),
        );
    Widget pic(String? url, double aspect, String label, VoidCallback on, String key) => GestureDetector(
          key: ValueKey(key),
          onTap: on,
          child: AspectRatio(
            aspectRatio: aspect,
            child: Container(
              decoration: BoxDecoration(color: c.sunk, borderRadius: BorderRadius.circular(14), border: Border.all(color: c.line)),
              clipBehavior: Clip.antiAlias,
              child: url != null
                  ? PImage(url)
                  : Column(mainAxisAlignment: MainAxisAlignment.center, children: [
                      PIcon('image', size: 26, color: c.muted),
                      const SizedBox(height: 4),
                      Text(label, textAlign: TextAlign.center, style: TextStyle(color: c.muted, fontSize: 11.5)),
                    ]),
            ),
          ),
        );
    return Scaffold(
      appBar: peeraBar(context, title: widget.film == null ? 'ახალი ფილმი' : 'ფილმის რედაქტირება', actions: [
        Padding(
          padding: const EdgeInsets.only(right: 4),
          child: FilledButton(key: const ValueKey('ff-save'), style: FilledButton.styleFrom(minimumSize: const Size(0, 38)), onPressed: busy ? null : _save, child: Text(widget.film == null ? 'დამატება' : 'შენახვა')),
        ),
      ]),
      body: ListView(padding: const EdgeInsets.fromLTRB(16, 12, 16, 32), children: [
        Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
          SizedBox(width: 104, child: pic(poster, 2 / 3, 'პოსტერი', _poster, 'ff-poster')),
          const SizedBox(width: 10),
          Expanded(child: pic(back, 16 / 9, 'ფართო სურათი (16:9)', _back, 'ff-back')),
        ]),
        const SizedBox(height: 14),
        field(t, 'სახელი', hint: 'მაგ. ფიროსმანი', key: 'ff-title'),
        field(o, 'ორიგინალი სახელი'),
        field(v, 'ფილმის ბმული', hint: 'https://youtube.com/… ან https://vimeo.com/… ან ვიდეოფაილი', max: 500, key: 'ff-video'),
        field(tr, 'ტრეილერის ბმული (არასავალდებულო)', max: 500),
        Row(children: [
          Expanded(child: field(y, 'წელი', kb: TextInputType.number, max: 4)),
          const SizedBox(width: 10),
          Expanded(child: field(d, 'ხანგრძლივობა (წთ)', kb: TextInputType.number, max: 4)),
        ]),
        Row(children: [
          Expanded(child: field(co, 'ქვეყანა', max: 60)),
          const SizedBox(width: 10),
          Expanded(child: field(la, 'ენა', hint: 'მაგ. ქართული', max: 60)),
        ]),
        const Text('ასაკი', style: TextStyle(fontWeight: FontWeight.w800)),
        const SizedBox(height: 6),
        Wrap(spacing: 6, children: [for (final a in filmAges) ChoiceChip(label: Text(a), selected: age == a, onSelected: (on) => setState(() => age = on ? a : null))]),
        const SizedBox(height: 12),
        const Text('ჟანრები', style: TextStyle(fontWeight: FontWeight.w800)),
        const SizedBox(height: 6),
        Wrap(spacing: 6, runSpacing: 6, children: [
          for (final x in filmGenres) FilterChip(label: Text(x), selected: gs.contains(x), showCheckmark: false, onSelected: (on) => setState(() => on ? gs.add(x) : gs.remove(x))),
        ]),
        const SizedBox(height: 12),
        field(ds, 'აღწერა', lines: 4, max: 3000),
        field(dr, 'რეჟისორი'),
        field(cs, 'როლებში', hint: 'მძიმით გამოყოფილი', max: 500),
        SwitchListTile(contentPadding: EdgeInsets.zero, value: featured, onChanged: (x) => setState(() => featured = x), title: const Text('რჩეული (მთავარ ბანერზე)')),
        SwitchListTile(contentPadding: EdgeInsets.zero, value: hidden, onChanged: (x) => setState(() => hidden = x), title: const Text('დამალული (ჩანს მხოლოდ გუნდს)')),
        if (widget.film != null)
          Padding(
            padding: const EdgeInsets.only(top: 10),
            child: OutlinedButton.icon(
              key: const ValueKey('ff-delete'),
              style: OutlinedButton.styleFrom(foregroundColor: c.nope, side: BorderSide(color: c.nope.withValues(alpha: .5)), minimumSize: const Size.fromHeight(46)),
              onPressed: _delete,
              icon: PIcon('trash', size: 16, color: c.nope),
              label: const Text('ფილმის წაშლა'),
            ),
          ),
      ]),
    );
  }
}
