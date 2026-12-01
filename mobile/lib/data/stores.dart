import 'dart:async';

import 'package:flutter/material.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../profile/profile.dart';
import '../push/push.dart';
import '../calls/call.dart';
import '../nardi/net.dart';
import '../system/updates.dart';
import 'api.dart';
import 'models.dart';

/// A store that may still be answering the server after sign-out; then it stays quiet.
class Store extends ChangeNotifier {
  bool _gone = false;

  @override
  void dispose() {
    _gone = true;
    super.dispose();
  }

  void changed() {
    if (!_gone) notifyListeners();
  }
}

/// People already loaded, so names and pictures show at once everywhere.
class People extends Store {
  People(this.api);
  final PeeraApi api;
  final _m = <String, Profile>{};

  Profile? operator [](String id) => _m[id];
  void put(Profile p) => _m[p.id] = p;

  /// loads the ones not here yet; with [fresh] all of them again (to see who is online now)
  Future<void> ensure(Iterable<String> ids, {bool fresh = false}) async {
    final miss = ids.where((i) => i.isNotEmpty && (fresh || !_m.containsKey(i))).toSet().toList();
    if (miss.isEmpty) return;
    try {
      for (final p in await api.people(miss)) {
        _m[p.id] = p;
      }
      changed();
    } catch (_) {}
  }
}

/// Reactions, votes, saves and comment counts of every post on screen; a change shows on every card of that post.
class PostStore extends Store {
  PostStore(this.api);
  final PeeraApi api;
  final _s = <int, PostStats>{};

  PostStats of(int id) => _s[id] ??= PostStats();

  Future<void> load(Iterable<Post> posts) async {
    final ids = <int>{};
    for (final p in posts) {
      ids.add(p.id);
      if (p.original != null) ids.add(p.original!.id);
    }
    if (ids.isEmpty) return;
    try {
      _s.addAll(await api.stats(ids.toList()));
      changed();
    } catch (_) {}
  }

  Future<void> react(int id, String? e) async {
    final s = of(id), old = s.mine;
    s.setReaction(e);
    changed();
    try {
      await api.react(id, e);
    } catch (_) {
      s.setReaction(old);
      changed();
      rethrow;
    }
  }

  /// a grade for a photo, shown at once and taken back if the server says no; the coins its author got
  Future<int> grade(int id, String g) async {
    final s = of(id), old = (s.myGrade, s.gradeN, s.gradeAvg);
    s.setGrade(g);
    changed();
    try {
      return await api.gradePhoto(id, g);
    } catch (_) {
      s
        ..myGrade = old.$1
        ..gradeN = old.$2
        ..gradeAvg = old.$3;
      changed();
      rethrow;
    }
  }

  Future<void> vote(int id, int opt) async {
    final s = of(id);
    s.setVote(opt);
    changed();
    await api.vote(id, opt);
  }

  Future<void> save(int id) async {
    final s = of(id);
    s.saved = !s.saved;
    changed();
    try {
      await api.save(id, s.saved);
    } catch (_) {
      s.saved = !s.saved;
      changed();
      rethrow;
    }
  }

  void commented(int id, [int n = 1]) {
    of(id).comments += n;
    changed();
  }
}

/// My friendships: friends, requests to me, requests from me.
class FriendStore extends Store {
  FriendStore(this.api, this.people);
  final PeeraApi api;
  final People people;
  List<Rel> rels = [];
  bool loaded = false;

  String get _me => api.myId;
  List<String> get friends => [for (final r in rels) if (r.accepted) r.otherThan(_me)];
  List<String> get incoming => [for (final r in rels) if (!r.accepted && r.addressee == _me) r.requester];
  List<String> get outgoing => [for (final r in rels) if (!r.accepted && r.requester == _me) r.addressee];

  Friendship stateWith(String uid) {
    for (final r in rels) {
      if (r.requester == uid || r.addressee == uid) {
        if (r.accepted) return Friendship.friends;
        return r.requester == _me ? Friendship.sent : Friendship.received;
      }
    }
    return Friendship.none;
  }

  Future<void> load() async {
    rels = await api.rels();
    loaded = true;
    changed();
    await people.ensure(rels.map((r) => r.otherThan(_me)));
  }

  Future<void> add(String uid) async {
    if (stateWith(uid) == Friendship.received) return accept(uid);
    rels = [...rels, Rel(_me, uid, false)];
    changed();
    try {
      await api.addFriend(uid);
    } catch (_) {
      await load();
      rethrow;
    }
  }

  Future<void> accept(String uid) async {
    rels = [for (final r in rels) r.requester == uid && r.addressee == _me ? Rel(uid, _me, true) : r];
    changed();
    try {
      await api.acceptFriend(uid);
    } catch (_) {
      await load();
      rethrow;
    }
  }

  /// unfriend, take back a request, or turn one down
  Future<void> remove(String uid) async {
    rels = [for (final r in rels) if (r.otherThan(_me) != uid) r];
    changed();
    try {
      await api.removeFriend(uid);
    } catch (_) {
      await load();
      rethrow;
    }
  }
}

/// The conversations and the unread count for the tab's badge; kept fresh by my notifications.
class ChatStore extends Store {
  ChatStore(this.api, this.people);
  final PeeraApi api;
  final People people;
  List<Chat> chats = [];
  bool loaded = false;
  Object? error;

  /// days in a row of writing to each other, by conversation (🔥)
  Map<int, int> streaks = {};

  /// the conversation on screen: its messages are read as they come
  int? open;

  int get unread => chats.where((c) => !c.muted && c.convId != open).fold(0, (a, c) => a + c.unread);

  Future<void> load({bool fresh = false}) async {
    try {
      final list = await api.chats();
      chats = list;
      for (final c in chats) {
        if (c.convId == open) c.unread = 0;
      }
      loaded = true;
      error = null;
      changed();
      await people.ensure(list.expand((c) => c.members), fresh: fresh);
      try {
        streaks = await api.streaks();
        changed();
      } catch (_) {}
    } catch (e) {
      error = e;
      loaded = true;
      changed();
    }
  }

  void opened(int conv) {
    open = conv;
    for (final c in chats) {
      if (c.convId == conv) c.unread = 0;
    }
    changed();
    api.markRead(conv).catchError((_) {});
  }

  void closed(int conv) {
    if (open == conv) open = null;
    api.markRead(conv).catchError((_) {});
    load();
  }
}

/// The stories bar: everyone's stories of the last day, by person; mine first, then the ones not seen yet, friends before others.
class StoryStore extends Store {
  StoryStore(this.api, this.people, this.friends);
  final PeeraApi api;
  final People people;
  final FriendStore friends;
  List<StoryGroup> groups = [];
  bool loaded = false;

  StoryGroup? get mine => groups.where((g) => g.author == api.myId).firstOrNull;
  List<StoryGroup> get others => [for (final g in groups) if (g.author != api.myId) g];

  Future<void> load() async {
    try {
      final list = await api.stories();
      final by = <String, List<Story>>{};
      for (final s in list) {
        (by[s.author] ??= []).add(s);
      }
      final f = friends.friends.toSet(), me = api.myId;
      final g = [for (final e in by.entries) StoryGroup(e.key, e.value)];
      int rank(StoryGroup x) => x.author == me ? 0 : (x.seen ? 2 : 1);
      g.sort((a, b) {
        final r = rank(a).compareTo(rank(b));
        if (r != 0) return r;
        return (f.contains(b.author) ? 1 : 0).compareTo(f.contains(a.author) ? 1 : 0);
      });
      groups = g;
      loaded = true;
      changed();
      await people.ensure(by.keys);
    } catch (_) {
      loaded = true;
      changed();
    }
  }

  void seen(Story s) {
    if (s.seen || s.author == api.myId) return;
    for (final g in groups) {
      final i = g.list.indexWhere((x) => x.id == s.id);
      if (i >= 0) g.list[i] = s.seenNow();
    }
    // the viewer marks a story as it builds; the bar under it redraws right after
    Future.microtask(changed);
    api.storySeen(s.id).catchError((_) {});
  }

  void removed(int id) {
    for (final g in groups) {
      g.list.removeWhere((x) => x.id == id);
    }
    groups = [for (final g in groups) if (g.list.isNotEmpty) g];
    changed();
  }
}

/// Everything the signed-in screens share. Made once per sign-in, by the shell.
class AppState {
  AppState(this.api)
      : people = People(api),
        posts = PostStore(api) {
    friends = FriendStore(api, people);
    chats = ChatStore(api, people);
    stories = StoryStore(api, people, friends);
  }

  final PeeraApi api;
  final People people;
  final PostStore posts;
  late final FriendStore friends;
  late final ChatStore chats;
  late final StoryStore stories;

  /// what the home page needs from everyone's settings: the banner, sections off, the services' numbers
  late final home = HomeState(api);

  /// the call on now, if any (one at a time), and the calls coming in
  late final calls = CallCenter(api);

  /// the games' lobby (who is online to play, challenges) and the backgammon game with another person
  late final nardi = NardiNet(api)..friends = (() => friends.friends);

  /// a newer version of the app, when there is one
  late final updates = Updates();

  /// the tab on screen (a playing clip stops when another tab opens)
  final tab = ValueNotifier<int>(0);

  /// notifications to the phone, when the app has them (not in the tests)
  PushService? push;
  /// notifications not yet seen (the bell's number)
  final unreadNotes = ValueNotifier<int>(0);

  /// people who looked at my profile since I last looked (the eye's number in the top bar)
  final newGuests = ValueNotifier<int>(0);

  /// the friends tab's part to show when it opens next (0 friends, 1 requests, 2 people you may know)
  final friendsSeg = ValueNotifier<int?>(null);

  /// set by the shell: my profile read again (after changing it), a tab opened, signing out; where the open tab
  /// pushes its screens (the top bar opens search there, under itself)
  Future<void> Function()? refreshMe;
  void Function(String tab)? goTab;

  /// back to the feed from anywhere (the logo in the bar): pages over the app close, the main tab opens
  void Function()? goHome;
  Future<void> Function()? signOut;
  BuildContext? Function()? tabContext;

  /// set by the feed: writing a post that lands at the top of the feed (the top bar's +)
  Future<void> Function({bool photos, bool poll})? write;

  /// the notifications' page is open: what comes now is seen there, the bell stays empty
  bool notesOpen = false;

  Future<void> countNotes() async {
    try {
      final n = notesOpen ? 0 : await api.unreadNotes(since: await NotesSeen.get(api.myId));
      if (!_closed) unreadNotes.value = n;
    } catch (_) {}
  }

  /// a message that just came for a conversation that is not on screen (shown as a banner at the top)
  final banner = ValueNotifier<({int conv, String actor, String text})?>(null);
  StreamSubscription<Map<String, dynamic>>? _notes;
  Timer? _seen;
  AppLifecycleListener? _life;
  bool _closed = false;

  void start() {
    calls.listen();
    chats.load();
    friends.load().catchError((_) {});
    _notes = api.liveNotes().listen((n) {
      final k = n['kind'];
      if (k == 'message') {
        chats.load();
        final ref = n['ref'] is Map ? n['ref'] as Map : const {}, actor = '${n['actor'] ?? ''}', conv = asInt(ref['conv']);
        if (conv != 0 && conv != chats.open && actor.isNotEmpty && actor != api.myId) {
          people.ensure([actor]).then((_) {
            if (_closed) return;
            banner.value = null;
            banner.value = (conv: conv, actor: actor, text: '${ref['text'] ?? ''}');
          });
        }
      }
      if (k == 'friend_req' || k == 'friend_ok') friends.load().catchError((_) {});
      if (k != 'message' && !_closed && !notesOpen) unreadNotes.value++;
    }, onError: (_) {});
    countNotes();
    api.touchSeen().catchError((_) {});
    // "online" only while the app is on screen
    _seen = Timer.periodic(const Duration(minutes: 2), (_) {
      if (WidgetsBinding.instance.lifecycleState == AppLifecycleState.resumed) api.touchSeen().catchError((_) {});
    });
    // back from the background: whatever came meanwhile
    _life = AppLifecycleListener(onResume: () {
      push?.refresh();
      api.touchSeen().catchError((_) {});
      chats.load();
      friends.load().catchError((_) {});
      countNotes();
    });
  }

  void dispose() {
    _closed = true;
    calls.close();
    nardi.stop();
    _notes?.cancel();
    _seen?.cancel();
    _life?.dispose();
    banner.dispose();
    unreadNotes.dispose();
    tab.dispose();
    stories.dispose();
    people.dispose();
    posts.dispose();
    friends.dispose();
    chats.dispose();
  }
}

/// Makes [AppState] and the signed-in person reachable from any screen below.
class AppScope extends InheritedWidget {
  const AppScope({super.key, required this.app, required this.me, required super.child});
  final AppState app;
  final Profile me;

  static AppScope of(BuildContext context) => context.dependOnInheritedWidgetOfExactType<AppScope>()!;

  @override
  bool updateShouldNotify(AppScope old) => app != old.app || me != old.me;
}

extension AppScopeX on BuildContext {
  AppState get app => AppScope.of(this).app;
  Profile get me => AppScope.of(this).me;
}

/// ---- what the admin switched off (app_settings.features.off, the same list as the site's promo.js) ----
/// A switched-off section or page is gone for everyone, the admin too: from the menus, the strip, the tabs, search, the
/// feed and every link, and it does not open. Only "show what is switched off" in the admin panel brings it back, for
/// the admin alone, to check it before switching it on. A page can be switched off on its own ('p:<page>'; the rooms by
/// kind, 'p:rooms:<kind>').
final adminPreview = ValueNotifier<bool>(false);

Future<void> loadAdminPreview() async {
  try {
    adminPreview.value = (await SharedPreferences.getInstance()).getBool('admin.preview') ?? false;
  } catch (_) {}
}

Future<void> setAdminPreview(bool on) async {
  adminPreview.value = on;
  try {
    await (await SharedPreferences.getInstance()).setBool('admin.preview', on);
  } catch (_) {}
}

/// the section each page belongs to (promo.js FEATS)
const featOfPage = {
  'rooms': 'rooms', 'room': 'rooms', 'places': 'places', 'place': 'places', 'placenew': 'places', 'sport': 'sport', 'fixture': 'sport', //
  'help': 'help', 'helpnew': 'help', 'helpreq': 'help', 'rides': 'rides', 'ride': 'rides', 'ridenew': 'rides', 'jobs': 'jobs', 'job': 'jobs',
  'jobnew': 'jobs', 'myjobs': 'jobs', 'cv': 'jobs', 'market': 'market', 'mknew': 'market', 'listing': 'market', 'events': 'events',
  'event': 'events', 'evnew': 'events', 'albums': 'albums', 'album': 'albums', 'groups': 'groups', 'group': 'groups', 'pages': 'pages',
  'pagev': 'pages', 'tree': 'tree', 'surname': 'tree', 'namedays': 'namedays', 'map': 'map', 'calendar': 'calendar', 'study': 'study',
  'schedule': 'study', 'exams': 'study', 'notes': 'study', 'classmates': 'study', 'tips': 'study', 'edu': 'study', 'storyarch': 'stories',
  'memories': 'memories', 'tour': 'games', 'jktable': 'games', 'films': 'films', 'film': 'films', 'langs': 'langs', 'lesson': 'langs', 'daily': 'challenge',
};

/// whether a section or a single page's switch hides it from this person
bool featHidden(BuildContext context, String? key) {
  if (key == null || !context.app.home.off.contains(key)) return false;
  return !(context.me.role == 'admin' && adminPreview.value);
}

/// a game switched off by the admin (Joker, nardi), or all of them while the games are the admin's alone
bool gameHidden(BuildContext context, String game) {
  final h = context.app.home;
  if (context.me.role == 'admin' && adminPreview.value) return false;
  return h.gamesLocked && context.me.role != 'admin' || h.gamesOff.contains(game);
}

/// the study rooms, the discussions, the live (one switch each)
bool roomKindOk(BuildContext context, String? kind) => !featHidden(context, 'p:rooms:${kind ?? 'supra'}');

/// whether a page is there for this person (its section and its own switch)
bool pageOk(BuildContext context, String page, {String? kind}) {
  if (featHidden(context, featOfPage[page]) || featHidden(context, 'p:$page')) return false;
  if (page == 'rooms' || page == 'room') return kind != null ? roomKindOk(context, kind) : ['supra', 'birja', 'live'].any((k) => roomKindOk(context, k));
  return true;
}

/// a post of a switched-off section leaves every feed: its group's, its channel's, a clip, a poll, a note, a tip
bool postHidden(BuildContext context, Post p) =>
    (p.groupName != null && !pageOk(context, 'group')) ||
    (p.byPage && !pageOk(context, 'pagev')) ||
    (p.isClip && featHidden(context, 'clips')) ||
    (p.poll != null && featHidden(context, 'polls')) ||
    (p.tags.contains('კონსპექტი') && !pageOk(context, 'notes')) ||
    (p.tags.contains('რჩევა') && !pageOk(context, 'tips'));

/// the page each screen is (a switched-off one does not open, however it was reached)
const _screenPage = {
  'GroupScreen': 'group', 'GroupsScreen': 'groups', 'PageScreen': 'pagev', 'PagesScreen': 'pages', 'EventScreen': 'event', //
  'EventsScreen': 'events', 'EventFormScreen': 'evnew', 'ListingScreen': 'listing', 'MarketScreen': 'market', 'ListingFormScreen': 'mknew',
  'PlaceScreen': 'place', 'PlacesScreen': 'places', 'PlaceFormScreen': 'placenew', 'RideScreen': 'ride', 'RidesScreen': 'rides',
  'RideFormScreen': 'ridenew', 'JobScreen': 'job', 'JobsScreen': 'jobs', 'JobFormScreen': 'jobnew', 'MyJobsScreen': 'myjobs',
  'CvEditScreen': 'cv', 'HelpScreen': 'help', 'HelpNewScreen': 'helpnew', 'HelpRequestScreen': 'helpreq', 'SportScreen': 'sport',
  'FixtureScreen': 'fixture', 'RoomsScreen': 'rooms', 'RoomScreen': 'room', 'AlbumsScreen': 'albums', 'AlbumScreen': 'album',
  'TreeScreen': 'tree', 'SurnameScreen': 'surname', 'NamedaysScreen': 'namedays', 'LiveMapScreen': 'map', 'CalendarScreen': 'calendar',
  'StudyScreen': 'study', 'ScheduleScreen': 'schedule', 'ExamsScreen': 'exams', 'ClassmatesScreen': 'classmates', 'EduScreen': 'edu',
  'SavedScreen': 'saved', 'StoryArchiveScreen': 'storyarch', 'DraftsScreen': 'drafts', 'CoinsScreen': 'coins', 'VerifyScreen': 'verify',
  'MemoriesScreen': 'memories', 'FilmsScreen': 'films', 'FilmScreen': 'film', 'FilmPlayerScreen': 'film', 'LangsScreen': 'langs', 'LessonScreen': 'lesson', 'DailyScreen': 'daily',
};

/// Opens a screen one step deeper. Inside the tab (its bar stays) or, with [full], over the whole app — a
/// conversation, a post with its comments, writing a post. The back button closes exactly that one screen.
Future<T?> openPage<T>(BuildContext context, Widget page, {bool full = false, bool bare = false}) {
  final s = AppScope.of(context);
  final id = _screenPage[page.runtimeType.toString()];
  if (id != null && !pageOk(context, id)) return Future.value();
  if (id != null) pageHit(s.app.api, id);
  return Navigator.of(context, rootNavigator: full).push<T>(
    MaterialPageRoute(
      builder: (_) => AppScope(
        app: s.app,
        me: s.me,
        // a page over the whole app keeps the site's bar on top (a camera, a story being made, a card table do not)
        child: full && !bare && topBarOver != null ? topBarOver!(page) : page,
      ),
    ),
  );
}

final _hits = <String, DateTime>{};

/// a page or tab opened, for the admin's traffic numbers: each once a minute at most
void pageHit(PeeraApi api, String page) {
  final now = DateTime.now(), at = _hits[page];
  if (at != null && now.difference(at) < const Duration(minutes: 1)) return;
  _hits[page] = now;
  api.hit(page).catchError((_) {});
}

/// the site's bar put over a page opened over the whole app (set by the shell, so this file needs no screens)
Widget Function(Widget page)? topBarOver;

/// The admin's settings for everyone (app_settings: the banner, the sections switched off) and how much is going on
/// in each service (service_counts), read with the home page and kept a few minutes.
class HomeState extends ChangeNotifier {
  HomeState(this.api);
  final PeeraApi api;
  Map<String, dynamic>? banner;
  Set<String> off = {};

  /// the games the admin switched off (app_settings.games.off, the site's glock.js) and whether only the admin plays
  Set<String> gamesOff = {};
  bool gamesLocked = false;
  final counts = ValueNotifier<Map<String, int>>(const {});
  DateTime? _settingsAt, _countsAt;

  Future<void> load({bool force = false}) async {
    final now = DateTime.now();
    if (force || _settingsAt == null || now.difference(_settingsAt!) > const Duration(minutes: 2)) {
      try {
        final m = await api.appSettings();
        final b = m['banner'], f = m['features'];
        banner = b is Map ? Map<String, dynamic>.from(b) : null;
        off = {if (f is Map && f['off'] is List) for (final x in f['off'] as List) '$x'};
        final g = m['games'], gl = m['games_lock'];
        gamesOff = {if (g is Map && g['off'] is List) for (final x in g['off'] as List) '$x'};
        gamesLocked = gl is Map && gl['on'] != false && gl.isNotEmpty;
        _settingsAt = now;
        notifyListeners();
      } catch (_) {}
    }
    if (force || _countsAt == null || now.difference(_countsAt!) > const Duration(minutes: 3)) {
      try {
        counts.value = await api.serviceCounts();
        _countsAt = now;
      } catch (_) {}
    }
  }
}

/// When the notifications were last looked at (on this phone): the bell counts only what came after, and the list
/// shows what came after as new — as Facebook does; each one stays unread until it is opened.
class NotesSeen {
  static String _key(String uid) => 'notes_seen_$uid';
  static Future<DateTime?> get(String uid) async {
    try {
      final v = (await SharedPreferences.getInstance()).getString(_key(uid));
      return v == null ? null : DateTime.tryParse(v)?.toLocal();
    } catch (_) {
      return null;
    }
  }

  static Future<void> set(String uid, DateTime t) async {
    try {
      await (await SharedPreferences.getInstance()).setString(_key(uid), t.toUtc().toIso8601String());
    } catch (_) {}
  }
}
