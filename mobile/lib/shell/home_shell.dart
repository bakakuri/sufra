import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../calls/call.dart';
import '../chat/chat_screen.dart';
import '../clips/clips_tab.dart';
import '../chat/chats_tab.dart';
import '../data/api.dart';
import '../data/stores.dart';
import '../feed/feed_tab.dart';
import '../feed/comments_sheet.dart';
import '../dating/dating_tab.dart';
import '../games/games_tab.dart';
import '../home/services.dart';
import '../joker/online_screen.dart';
import '../map/live_map.dart';
import '../map/loc_device.dart';
import '../nardi/nardi_screen.dart';
import '../nardi/online.dart';
import '../nardi/table_model.dart';
import '../people/friends_tab.dart';
import '../profile/profile.dart';
import '../profile/profile_tab.dart';
import '../push/push.dart';
import '../system/errors.dart';
import '../system/incoming.dart';
import '../system/phone.dart';
import '../ui/theme.dart';
import '../ui/widgets.dart';
import 'soon_screen.dart';
import 'tab_bar.dart';
import 'top_bar.dart';

/// The app after sign-in: seven tabs, each keeping its own stack of screens (five on the bar; the feed comes by the logo
/// and my profile by my picture on the feed).
/// The back button undoes exactly one step and never drops out of the app by surprise (the site's rule):
/// first the open screen inside the tab, then back to the main tab, and on the main tab it asks for a second press.
/// Screens opened over the whole app (a conversation, a post) are closed first, by the app's own navigator.
class HomeShell extends StatefulWidget {
  const HomeShell({super.key, required this.me, required this.api, required this.onSignOut, this.onRefresh, this.exit, this.push});
  final Profile me;
  final PeeraApi api;

  /// notifications to the phone (none in the tests)
  final PushService? push;
  final Future<void> Function() onSignOut;
  final Future<void> Function()? onRefresh;

  /// how the app leaves on the second back press (the tests watch it)
  final VoidCallback? exit;

  @override
  State<HomeShell> createState() => HomeShellState();
}

class HomeShellState extends State<HomeShell> {
  int index = 0;
  final _navs = List.generate(tabs.length, (_) => GlobalKey<NavigatorState>());
  final _feed = GlobalKey<FeedTabState>();
  final _scaffold = GlobalKey<ScaffoldState>();
  DateTime? _armed;

  /// the tabs come to before, so back returns to them one at a time
  final _trail = <int>[];
  late final AppState app;

  /// the one made with this shell (the sign-in may rebuild the widget with a fresh one; that one is not used)
  late final PushService? _push = widget.push;
  OverlayEntry? _banner;
  Timer? _bannerTimer;

  static const exitHint = 'გასასვლელად კიდევ ერთხელ დააჭირე „უკან“';

  @override
  void initState() {
    super.initState();
    app = AppState(widget.api)
      ..push = _push
      ..refreshMe = widget.onRefresh
      ..signOut = _signOut
      ..goTab = (id) {
        final i = tabs.indexWhere((t) => t.id == id);
        if (i >= 0 && i != index && mounted) select(i);
      }
      ..goHome = _goHome
      // the top bar opens its pages inside the open tab, under itself
      ..tabContext = (() => _navs[index].currentState?.overlay?.context)
      ..start();
    // and stands over every page opened over the whole app
    topBarOver = (page) => WithTopBar(child: page);
    app.banner.addListener(_showBanner);
    // a tab the admin switches off leaves the bar (and the app goes home from it)
    loadAdminPreview();
    pageHit(app.api, 'home');
    app.home.addListener(_tabGuard);
    adminPreview.addListener(_tabGuard);
    app.calls.addListener(_callChanged);
    // the games' lobby: challenges come in anywhere in the app; a "yes" to mine opens the table
    app.nardi
      ..openTable = _openNardi
      ..addListener(_nardiChanged)
      ..start(widget.me, CharacterLook.of(widget.me));
    app.nardi.note.addListener(_nardiNote);
    _push?.start(app.api, onOpen: _openFromPush, onForeground: _pushWhileOpen);
    // what breaks here reaches the admin panel, with the phone it happened on
    ErrorReporter.send = app.api.reportError;
    ErrorReporter.page = () => 'tab ${index < tabs.length ? tabs[index].id : index}';
    phoneBridge.device().then((d) {
      if (d != null) ErrorReporter.ua = 'Peera app b${app.updates.build} · Android ${d.android} (${d.sdk}) · ${d.model}';
    });
    // a link to the site or a share from another app (that opened the app, or came while it runs)
    phoneBridge.onArrived = _takeIncoming;
    // the live location's notification opens the map (the app may have been started by it, or brought back)
    _life = AppLifecycleListener(onResume: () {
      _takeOpen();
      _takeIncoming();
      _offerUpdate();
    });
    WidgetsBinding.instance.addPostFrameCallback((_) {
      _takeOpen();
      _takeIncoming();
      // a new version, a moment after the start
      _updateT = Timer(const Duration(seconds: 3), _offerUpdate);
    });
  }

  Timer? _updateT;

  void _takeIncoming() => takeIncoming(() => mounted ? _scaffold.currentContext : null);

  void _offerUpdate() {
    final ctx = _scaffold.currentContext;
    if (ctx != null && mounted) app.updates.offer(ctx);
  }

  AppLifecycleListener? _life;

  /// the backgammon table with another person, over everything; out of its channel once it is over and closed
  Future<void> _openNardi(OnlineNardi g) async {
    final ctx = _scaffold.currentContext;
    if (ctx == null || !mounted) return;
    await openNardi(ctx, g, title: 'ნარდი · ონლაინ');
    if (mounted) await app.nardi.closeGame();
  }

  bool _inviting = false;

  /// a challenge to me: yes or no (back says no)
  Future<void> _nardiChanged() async {
    final v = app.nardi.invite, ctx = _scaffold.currentContext;
    if (v == null || _inviting || ctx == null || !mounted) return;
    _inviting = true;
    final yes = await showDialog<bool>(
      context: ctx,
      builder: (d) => AlertDialog(
        key: const ValueKey('nd-invite'),
        title: const Text('ნარდი'),
        content: Text('${v.name} გიწვევს ნარდის თამაშში.'),
        actions: [
          TextButton(key: const ValueKey('nd-inv-no'), onPressed: () => Navigator.pop(d, false), child: const Text('უარი')),
          FilledButton(key: const ValueKey('nd-inv-yes'), onPressed: () => Navigator.pop(d, true), child: const Text('მიღება')),
        ],
      ),
    );
    _inviting = false;
    if (!mounted || app.nardi.invite?.gid != v.gid) return;
    if (yes == true) {
      final g = app.nardi.accept();
      if (g != null) await _openNardi(g);
    } else {
      app.nardi.decline();
    }
  }

  void _nardiNote() {
    final n = app.nardi.note.value;
    if (n == null || !mounted) return;
    ScaffoldMessenger.of(context)
      ..hideCurrentSnackBar()
      ..showSnackBar(SnackBar(content: Text(n), duration: const Duration(seconds: 3)));
  }

  /// a call coming in: its screen over everything
  void _callChanged() {
    if (app.calls.state != 'incoming') return;
    final ctx = _scaffold.currentContext;
    if (ctx != null && mounted) showCallScreen(ctx);
  }

  Future<void> _takeOpen() async {
    final o = await locDevice.takeOpen();
    final ctx = _scaffold.currentContext;
    if (o == 'map' && ctx != null && ctx.mounted) await openLiveMap(ctx);
  }

  /// a tapped notification: its conversation or post opens over the app, a friend request opens the friends tab
  void _openFromPush(PushTarget to) {
    WidgetsBinding.instance.addPostFrameCallback((_) async {
      final ctx = _scaffold.currentContext;
      if (ctx == null || !mounted) return;
      if (to.conv != null) {
        await openChat(ctx, to.conv!);
      } else if (to.post != null) {
        final p = await app.api.post(to.post!).catchError((_) => null);
        if (p == null || !ctx.mounted) return;
        await app.posts.load([p]);
        if (ctx.mounted) await openPost(ctx, p);
      } else if (to.jk != null) {
        final i = tabs.indexWhere((t) => t.id == 'joker');
        if (i >= 0 && i != index) select(i);
        await openJokerTable(ctx, to.jk!);
      } else if (to.tab != null) {
        final i = tabs.indexWhere((t) => t.id == to.tab);
        if (i >= 0 && i != index) select(i);
      } else if (to.service != null) {
        await openService(ctx, to.service!);
      }
    });
    WidgetsBinding.instance.scheduleFrame();
  }

  /// with the app open the phone shows nothing itself: messages already have their card at the top,
  /// the rest comes as a line at the bottom that opens what it is about
  void _pushWhileOpen(String title, String body, PushTarget? to) {
    if (!mounted || to?.conv != null || body.isEmpty) return;
    ScaffoldMessenger.of(context)
      ..hideCurrentSnackBar()
      ..showSnackBar(SnackBar(
        content: Text(body, maxLines: 2, overflow: TextOverflow.ellipsis),
        duration: const Duration(seconds: 4),
        action: to == null ? null : SnackBarAction(label: 'ნახვა', onPressed: () => _openFromPush(to)),
      ));
  }

  Future<void> _signOut() async {
    await _push?.stop(app.api);
    await widget.onSignOut();
  }

  @override
  void dispose() {
    app.home.removeListener(_tabGuard);
    adminPreview.removeListener(_tabGuard);
    _updateT?.cancel();
    ErrorReporter.send = null;
    _life?.dispose();
    _hideBanner();
    _push?.dispose();
    app.banner.removeListener(_showBanner);
    app.calls.removeListener(_callChanged);
    app.nardi.removeListener(_nardiChanged);
    app.nardi.note.removeListener(_nardiNote);
    app.dispose();
    super.dispose();
  }

  /// a message from a conversation that is not open: a card slides in at the top for a few seconds;
  /// a tap opens the conversation. It is not a screen, so the back button never has to close it.
  void _showBanner() {
    final b = app.banner.value, ctx = _scaffold.currentContext;
    if (b == null || ctx == null || !mounted) return;
    _hideBanner();
    final who = app.people[b.actor];
    if (who == null) return;
    _banner = OverlayEntry(
      builder: (_) => MessageBanner(
        who: who,
        text: b.text,
        onTap: () {
          _hideBanner();
          if (ctx.mounted) openChat(ctx, b.conv);
        },
        onClose: _hideBanner,
      ),
    );
    Overlay.of(context, rootOverlay: true).insert(_banner!);
    _bannerTimer = Timer(const Duration(seconds: 4), _hideBanner);
  }

  void _hideBanner() {
    _bannerTimer?.cancel();
    _bannerTimer = null;
    _banner?.remove();
    _banner = null;
  }

  /// a tab switched off by the admin (the clips, dating, the games)
  bool _tabOff(String id) {
    final k = const {'clips': 'clips', 'date': 'date', 'joker': 'games'}[id];
    return k != null && app.home.off.contains(k) && !(widget.me.role == 'admin' && adminPreview.value);
  }

  void _tabGuard() {
    if (!mounted) return;
    if (_tabOff(tabs[index].id)) {
      setState(() => index = 0);
      app.tab.value = 0;
    } else {
      setState(() {});
    }
  }

  void select(int i) {
    if (_tabOff(tabs[i].id)) return;
    if (i == index) {
      // tapping the open tab again goes to its first screen, and the feed to its top
      final nav = _navs[i].currentState;
      if (nav != null && nav.canPop()) {
        nav.popUntil((r) => r.isFirst);
      } else if (tabs[i].id == 'home') {
        _feed.currentState?.top();
      }
      return;
    }
    // the tab left is remembered: back comes to it again
    _trail.add(index);
    if (_trail.length > 30) _trail.removeAt(0);
    setState(() => index = i);
    app.tab.value = i;
    pageHit(app.api, tabs[i].id);
  }

  /// the logo: pages over the app close, and the feed opens (at its top when it is already open)
  void _goHome() {
    if (!mounted) return;
    Navigator.of(context, rootNavigator: true).popUntil((r) => r.isFirst);
    final home = tabs.indexWhere((t) => t.id == 'home');
    if (home < 0) return;
    if (index != home) {
      select(home);
    } else {
      final nav = _navs[home].currentState;
      if (nav != null && nav.canPop()) {
        nav.popUntil((r) => r.isFirst);
      } else {
        _feed.currentState?.top();
      }
    }
  }

  /// one back step; true when the app should close
  Future<bool> back() async {
    final nav = _navs[index].currentState;
    // the open tab first: its screen closes, or something on it takes the step (comments open under a post, a form
    // with changes that asks first)
    if (nav != null && await nav.maybePop()) return false;
    if (!mounted) return false;
    // then the tab before it, as it was left
    if (_trail.isNotEmpty) {
      final prev = _trail.removeLast();
      setState(() => index = prev);
      app.tab.value = prev;
      return false;
    }
    if (index != 0) {
      setState(() => index = 0);
      app.tab.value = 0;
      return false;
    }
    final now = DateTime.now();
    if (_armed != null && now.difference(_armed!) < const Duration(seconds: 2)) return true;
    _armed = now;
    ScaffoldMessenger.of(context)
      ..hideCurrentSnackBar()
      ..showSnackBar(const SnackBar(content: Text(exitHint), duration: Duration(seconds: 2)));
    return false;
  }

  Widget _root(int i) {
    final t = tabs[i];
    switch (t.id) {
      case 'home':
        return FeedTab(key: _feed);
      case 'friends':
        return const FriendsTab();
      case 'chats':
        return const ChatsTab();
      case 'clips':
        return const ClipsTab();
      case 'joker':
        return const GamesTab();
      case 'date':
        return const DatingTab();
      case 'me':
        return ProfileTab(me: widget.me, onSignOut: _signOut, onRefresh: widget.onRefresh);
    }
    return SoonScreen(tab: t, me: widget.me);
  }

  @override
  Widget build(BuildContext context) {
    return AppScope(
      app: app,
      me: widget.me,
      child: PopScope(
        canPop: false,
        onPopInvokedWithResult: (didPop, _) async {
          if (didPop) return;
          if (await back()) (widget.exit ?? SystemNavigator.pop)();
        },
        child: Scaffold(
          key: _scaffold,
          // the picture runs behind the top bar and the tabs; each tab's screen lays its own veil
          backgroundColor: Colors.transparent,
          body: Column(children: [
            // the site's bar over every tab and every page in it
            const PeeraTopBar(inShell: true),
            Expanded(
              child: MediaQuery.removePadding(
                context: context,
                removeTop: true,
                // this Scaffold already makes room for the keyboard; the tabs' own pages must not make room again
                // (that left a tall empty band under a comment being written)
                child: Builder(
                  builder: (inner) => MediaQuery.removeViewInsets(
                    context: inner,
                    removeBottom: true,
                    child: IndexedStack(
                  index: index,
                  children: [
                    for (var i = 0; i < tabs.length; i++)
                      // the tabs not on screen keep their place but do not animate
                      TickerMode(
                        enabled: i == index,
                        child: Navigator(
                          key: _navs[i],
                          onGenerateRoute: (s) => MaterialPageRoute(settings: s, builder: (_) => _root(i)),
                        ),
                      ),
                  ],
                ),
                  ),
                ),
              ),
            ),
          ]),
          bottomNavigationBar: ListenableBuilder(
            listenable: Listenable.merge([app.chats, app.friends]),
            builder: (_, __) => PeeraTabBar(
              index: index,
              onTap: select,
              badges: {tabMid: app.chats.unread, 1: app.friends.incoming.length},
            ),
          ),
        ),
      ),
    );
  }
}

/// The card at the top for a new message: who, what, tap to open; swipe it up to put it away.
class MessageBanner extends StatelessWidget {
  const MessageBanner({super.key, required this.who, required this.text, required this.onTap, required this.onClose});
  final Profile who;
  final String text;
  final VoidCallback onTap, onClose;
  @override
  Widget build(BuildContext context) {
    final c = context.pc;
    return Positioned(
      left: 10,
      right: 10,
      top: 0,
      child: SafeArea(
        bottom: false,
        child: TweenAnimationBuilder<double>(
          tween: Tween(begin: -1, end: 0),
          duration: const Duration(milliseconds: 260),
          curve: Curves.easeOutCubic,
          builder: (_, v, child) => FractionalTranslation(translation: Offset(0, v), child: child),
          child: Dismissible(
            key: const ValueKey('message-banner'),
            direction: DismissDirection.up,
            onDismissed: (_) => onClose(),
            child: Material(
              color: c.surface,
              elevation: 10,
              shadowColor: Colors.black45,
              borderRadius: BorderRadius.circular(18),
              child: InkWell(
                borderRadius: BorderRadius.circular(18),
                onTap: onTap,
                child: Padding(
                  padding: const EdgeInsets.fromLTRB(12, 10, 14, 10),
                  child: Row(children: [
                    Avatar(p: who, size: 42),
                    const SizedBox(width: 10),
                    Expanded(
                      child: Column(crossAxisAlignment: CrossAxisAlignment.start, mainAxisSize: MainAxisSize.min, children: [
                        NameLine(who, size: 14.5),
                        Text(text.isEmpty ? 'ახალი შეტყობინება' : text,
                            maxLines: 2, overflow: TextOverflow.ellipsis, style: TextStyle(color: c.muted, fontSize: 14, height: 1.3)),
                      ]),
                    ),
                  ]),
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}
