import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:url_launcher/url_launcher.dart';

import '../clips/clip_feed.dart';
import '../community/groups.dart';
import '../community/pages.dart';
import '../data/models.dart';
import '../data/stores.dart';
import '../people/person_screen.dart';
import '../people/profile_parts.dart';
import '../profile/profile.dart';
import '../study/study.dart' show LibraryScreen;
import '../ui/format.dart';
import '../ui/icons.dart';
import '../ui/look.dart';
import '../ui/net_image.dart';
import '../ui/theme.dart';
import '../ui/translate.dart';
import '../ui/widgets.dart';
import 'comments_sheet.dart';
import 'photo_viewer.dart';
import 'post_actions.dart';

/// One post as the site draws it: who wrote it, the words, photos (swipe, double tap for ❤️), a poll,
/// a shared post, then reactions, comments, the link and saving.
class PostCard extends StatelessWidget {
  const PostCard({super.key, required this.post, this.onDeleted, this.inPostScreen = false, this.sponsored = false, this.menu = const []});
  final Post post;
  final VoidCallback? onDeleted;

  /// more choices in the post's menu, first (a group's or a page's admins pin it there)
  final List<SheetItem> menu;

  /// a paid post (ads): "რეკლამა" beside the name
  final bool sponsored;

  /// on the post's own screen: the words unfolded, the comment button goes to the field below
  final bool inPostScreen;

  @override
  Widget build(BuildContext context) => ListenableBuilder(
        listenable: postOverrides,
        builder: (context, _) {
          final o = postOverrides;
          // a post of a switched-off section (its group, its channel, a clip, a poll, a note) is not shown anywhere
          if (postHidden(context, post) || (post.original != null && postHidden(context, post.original!))) return const SizedBox.shrink();
          if (!inPostScreen && (o.hidden.contains(post.id) || (post.original != null && post.plainRepost && o.hidden.contains(post.original!.id)))) {
            return const SizedBox.shrink();
          }
          final p = o.edited[post.id] ?? post;
          if (p.original == null && post.original != null) p.original = post.original;
          if (p.original != null && o.edited[p.original!.id] != null) p.original = o.edited[p.original!.id];
          return _build(context, p);
        },
      );

  Widget _build(BuildContext context, Post post) {
    if (post.plainRepost && post.original != null) {
      final c = context.pc, who = post.ap, mine = post.author == context.me.id;
      return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(20, 2, 20, 6),
          child: Row(children: [
            PIcon('repost', size: 17, color: c.muted),
            const SizedBox(width: 6),
            Flexible(
              child: Text.rich(
                TextSpan(children: [
                  TextSpan(text: mine ? 'შენ' : (who?.name ?? ''), style: TextStyle(fontWeight: FontWeight.w700, color: c.ink)),
                  TextSpan(text: ' ${mine ? 'გააზიარე' : 'გააზიარა'} · ${ago(post.createdAt)}'),
                ]),
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: TextStyle(color: c.muted, fontSize: 13.5),
              ),
            ),
          ]),
        ),
        _PostView(post: post.original!, onDeleted: onDeleted, inPostScreen: inPostScreen),
      ]);
    }
    return _PostView(post: post, onDeleted: onDeleted, inPostScreen: inPostScreen, sponsored: sponsored, menu: menu);
  }
}

Future<void> openPerson(BuildContext context, Profile p) async {
  if (p.id.startsWith('page:')) {
    final id = int.tryParse(p.id.substring(5));
    if (id != null) await openPage(context, PageScreen(id: id), full: true);
    return;
  }
  await openPage(context, PersonScreen(uid: p.id, initial: p));
}

class _PostView extends StatefulWidget {
  const _PostView({required this.post, this.onDeleted, this.inPostScreen = false, this.sponsored = false, this.menu = const []});
  final Post post;
  final List<SheetItem> menu;
  final VoidCallback? onDeleted;
  final bool sponsored;
  final bool inPostScreen;
  @override
  State<_PostView> createState() => _PostViewState();
}

class _PostViewState extends State<_PostView> with SingleTickerProviderStateMixin {
  /// the posts whose comments are open, in the order they were opened: back closes the last one on its page
  static final _openOnes = <_PostViewState>[];

  late final _acc = AnimationController(vsync: this, duration: const Duration(milliseconds: 380), reverseDuration: const Duration(milliseconds: 260));
  late final _unfold = CurvedAnimation(parent: _acc, curve: Curves.easeOutCubic, reverseCurve: Curves.easeInCubic);
  bool open = false;
  final _accKey = GlobalKey();

  Post get post => widget.post;
  bool get inPostScreen => widget.inPostScreen;

  @override
  void dispose() {
    _openOnes.remove(this);
    _unfold.dispose();
    _acc.dispose();
    super.dispose();
  }

  /// a post's words: a tap shows them whole, right where they are (a post never opens as a page of its own)
  bool whole = false;

  /// the comments open under the post like an accordion, and close the same way
  void _toggle() {
    if (inPostScreen) return;
    setState(() => open = !open);
    if (open) {
      _openOnes
        ..remove(this)
        ..add(this);
      _acc.forward().then((_) {
        final ctx = _accKey.currentContext;
        if (open && mounted && ctx != null && ctx.mounted) {
          Scrollable.ensureVisible(ctx, alignmentPolicy: ScrollPositionAlignmentPolicy.keepVisibleAtEnd, duration: const Duration(milliseconds: 280), curve: Curves.easeOut);
        }
      });
    } else {
      _openOnes.remove(this);
      _acc.reverse().then((_) {
        if (mounted) setState(() {});
      });
    }
  }

  /// back: the last comments opened on this page close, one at a time
  void _back(bool didPop) {
    if (didPop || !open) return;
    final page = ModalRoute.of(context);
    final here = [for (final s in _openOnes) if (s.mounted && ModalRoute.of(s.context) == page) s];
    if (here.isNotEmpty && here.last == this) _toggle();
  }

  @override
  Widget build(BuildContext context) {
    final c = context.pc;
    final hasMedia = post.media.isNotEmpty;
    final quote = post.repostOf != null && !post.plainRepost;
    final shown = open || _acc.value > 0;
    return PopScope(
      canPop: !open,
      onPopInvokedWithResult: (didPop, _) => _back(didPop),
      child: Container(
        margin: EdgeInsets.fromLTRB(inPostScreen ? 0 : 12, 0, inPostScreen ? 0 : 12, inPostScreen ? 0 : 12),
        clipBehavior: Clip.antiAlias,
        decoration: inPostScreen
            ? BoxDecoration(color: c.surface)
            : BoxDecoration(color: c.surface, borderRadius: BorderRadius.circular(18), border: Border.all(color: c.line)),
        child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          _Head(post: post, onDeleted: widget.onDeleted, inPostScreen: inPostScreen, sponsored: widget.sponsored, menu: widget.menu),
          if (post.body.trim().isNotEmpty && post.body.trim() != post.poll?.q.trim())
            GestureDetector(
              key: ValueKey('pbody-${post.id}'),
              behavior: HitTestBehavior.opaque,
              onTap: inPostScreen || whole ? null : () => setState(() => whole = true),
              child: Padding(
                padding: const EdgeInsets.fromLTRB(14, 0, 14, 10),
                child: TranslatableBody(post.body.trim(), maxLines: inPostScreen || whole ? null : (hasMedia ? 3 : 6)),
              ),
            ),
          if (hasMedia && post.media.first.pic == 'avatar') _NewAvatar(post: post) else if (hasMedia) _Gallery(post: post),
          if (post.media.any((m) => !m.isVideo)) _Grades(post: post),
          if (post.poll != null) Padding(padding: const EdgeInsets.fromLTRB(14, 10, 14, 4), child: _PollView(post: post)),
          if (quote)
            Padding(
              padding: const EdgeInsets.fromLTRB(14, 2, 14, 6),
              child: _Quote(original: post.original),
            ),
          _Actions(post: post, onComments: _toggle, open: open, inPostScreen: inPostScreen),
          if (!inPostScreen && shown)
            SizeTransition(
              key: _accKey,
              sizeFactor: _unfold,
              axisAlignment: -1,
              child: FadeTransition(opacity: _unfold, child: InlineComments(post: post)),
            ),
        ]),
      ),
    );
  }
}

class _Head extends StatelessWidget {
  const _Head({required this.post, this.onDeleted, this.inPostScreen = false, this.sponsored = false, this.menu = const []});
  final Post post;
  final VoidCallback? onDeleted;
  final bool inPostScreen, sponsored;
  final List<SheetItem> menu;

  Future<void> _more(BuildContext context) async {
    final app = context.app, mine = post.author == context.me.id, staff = isStaff(context);
    final link = postLink(post.id), who = post.ap ?? Profile(id: post.author, name: '');
    final hiddenNow = postOverrides.modHidden[post.id] ?? post.hidden;
    await showChoices(context, [
      ...menu,
      SheetItem('copy', 'ბმულის კოპირება', () {
        Clipboard.setData(ClipboardData(text: link));
        toast(context, 'ბმული დაკოპირდა');
      }),
      if (mine && !(post.plainRepost))
        SheetItem('edit', 'რედაქტირება', () => openPage<Post>(context, EditPostScreen(post: post), full: true)),
      if (mine && !post.plainRepost && post.groupId == null && post.pageId == null)
        SheetItem('pin', myPin(context) == post.id ? 'მიმაგრების მოხსნა' : 'პროფილზე მიმაგრება', () => pinPost(context, post)),
      if (!mine) ...[
        SheetItem('eyeoff', 'დამალვა ჩემს ფიდში', () {
          postOverrides.hide(post.id);
          toast(context, 'პოსტი დაიმალა');
        }),
        SheetItem('flag', 'საჩივარი პოსტზე', () => reportSheet(context, 'post', '${post.id}')),
        if (!post.byPage) SheetItem('lock', 'ავტორის დაბლოკვა', () => blockPerson(context, who), danger: true),
      ],
      if (staff) ...[
        SheetItem('shield', hiddenNow ? 'მოდერაცია: გამოჩენა' : 'მოდერაცია: დამალვა ყველასთვის', () async {
          final ok = await attempt(context, () => app.api.modHide('post', post.id, !hiddenNow));
          if (!ok || !context.mounted) return;
          postOverrides.modHide(post.id, !hiddenNow);
          toast(context, hiddenNow ? 'ისევ ჩანს' : 'დაიმალა ყველასთვის');
        }),
        if (!mine && !post.byPage)
          SheetItem('shield', 'ავტორის შეზღუდვა', () async {
            final yes = await confirm(context, title: 'მომხმარებლის შეზღუდვა', text: 'შეზღუდული მომხმარებელი ვეღარ დაწერს პოსტებს, კომენტარებს და შეტყობინებებს.', yes: 'შეზღუდვა', danger: true);
            if (!yes || !context.mounted) return;
            if (await attempt(context, () => app.api.banUser(post.author)) && context.mounted) toast(context, 'შეიზღუდა');
          }, danger: true),
      ],
      SheetItem('globe', 'საიტზე გახსნა', () => launchUrl(Uri.parse(link), mode: LaunchMode.inAppBrowserView)),
      // my page's post shown to others as an ad, for coins (the admin approves it first; refused, the coins come back)
      if (mine && post.pageId != null) SheetItem('mega', 'რეკლამის გაშვება', () => adSheet(context, post)),
      if (mine)
        SheetItem('trash', 'პოსტის წაშლა', () async {
          final yes = await confirm(context, title: 'წაიშალოს პოსტი?', text: 'აღარ გამოჩნდება არც შენთან, არც სხვებთან.', yes: 'წაშლა', danger: true);
          if (!yes || !context.mounted) return;
          final ok = await attempt(context, () => app.api.deletePost(post.id));
          if (ok && context.mounted) {
            toast(context, 'პოსტი წაიშალა');
            onDeleted?.call();
          }
        }, danger: true),
    ]);
  }

  @override
  Widget build(BuildContext context) {
    final c = context.pc;
    final who = post.ap ?? Profile(id: post.author, name: '');
    final tags = <Widget>[
      if (sponsored) const _Tag('რეკლამა', warn: true),
      if (post.byPage) const _Tag('არხი'),
      if (post.placeName != null) _Tag('📍 ${post.placeName}'),
      if (postOverrides.modHidden[post.id] ?? post.hidden) const _Tag('დამალულია', warn: true),
      if (post.pending) _Tag('ელოდება დამტკიცებას', warn: true),
    ];
    return Padding(
      padding: const EdgeInsets.fromLTRB(12, 12, 4, 10),
      child: Row(children: [
        GestureDetector(onTap: () => openPerson(context, who), child: Avatar(p: who, size: 40)),
        const SizedBox(width: 10),
        Expanded(
          child: GestureDetector(
            behavior: HitTestBehavior.opaque,
            onTap: () => openPerson(context, who),
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              // where it is from: "name ▸ the group" (the group's name opens it)
              // when both do not fit, "▸ the group" goes onto a line of its own, whole
              Wrap(crossAxisAlignment: WrapCrossAlignment.center, spacing: 6, runSpacing: 2, children: [
                NameLine(who, size: 15),
                if (post.groupName != null)
                  Row(mainAxisSize: MainAxisSize.min, children: [
                    Padding(padding: const EdgeInsets.only(right: 3), child: PIcon('chev', size: 14, color: c.muted)),
                    Flexible(
                      child: GestureDetector(
                        key: ValueKey('gname-${post.id}'),
                        onTap: post.groupId == null ? null : () => openPage(context, GroupScreen(id: post.groupId!), full: true),
                        child: Text(post.groupName!, maxLines: 1, overflow: TextOverflow.ellipsis, style: TextStyle(color: c.ink, fontWeight: FontWeight.w800, fontSize: 15)),
                      ),
                    ),
                  ]),
                ...tags,
              ]),
              const SizedBox(height: 2),
              // what it is: a photo, a clip, a note (the word opens the notes), a poll…
              Builder(builder: (context) {
                final k = _kindOf(post), st = TextStyle(color: c.muted, fontSize: 12.5);
                return Row(children: [
                  Text(k.$1, style: st),
                  if (k.$2 != null)
                    GestureDetector(
                      key: ValueKey('pkind-${post.id}'),
                      onTap: () => openPage(context, LibraryScreen(kind: k.$3!), full: true),
                      child: Text(k.$2!, style: st.copyWith(color: c.accent, fontWeight: FontWeight.w700)),
                    ),
                  Flexible(
                    child: Text(' · ${ago(post.createdAt)}${post.edited ? ' · რედაქტირებული' : ''}${post.topic != null ? ' · # ${post.topic}' : ''}',
                        maxLines: 1, overflow: TextOverflow.ellipsis, style: st),
                  ),
                ]);
              }),
            ]),
          ),
        ),
        IconBtn('more', key: ValueKey('more-${post.id}'), label: 'მეტი მოქმედება', size: 22, color: c.muted, onTap: () => _more(context)),
      ]),
    );
  }
}

/// What a post is, said under the name as on Facebook (feed.js postKind): the words, a word that opens its library
/// (a note, a tip) and which library.
(String, String?, String?) _kindOf(Post p) {
  final pic = p.media.isEmpty ? null : p.media.first.pic;
  if (pic == 'avatar') return ('განაახლა პროფილის ფოტო', null, null);
  if (pic == 'cover') return ('განაახლა ფონის ფოტო', null, null);
  if (p.tags.contains('კონსპექტი')) return ('დაწერა ', 'კონსპექტი', 'notes');
  if (p.tags.contains('რჩევა')) return ('გააზიარა ', 'სასწავლო რჩევა', 'tips');
  if (p.isClip) return ('ატვირთა კლიპი', null, null);
  if (p.poll != null) return ('შექმნა გამოკითხვა', null, null);
  final vd = p.media.where((m) => m.isVideo).length, im = p.media.length - vd;
  if (vd > 0 && im > 0) return ('ატვირთა ${p.media.length} ფაილი', null, null);
  if (vd > 0) return (vd > 1 ? 'ატვირთა $vd ვიდეო' : 'ატვირთა ვიდეო', null, null);
  if (im > 0) return (im > 1 ? 'ატვირთა $im ფოტო' : 'ატვირთა ფოტო', null, null);
  if (p.repostOf != null) return ('გააზიარა პოსტი', null, null);
  return ('დაწერა პოსტი', null, null);
}

/// a new profile picture: big and round on the person's own colour, as Facebook shows it; a tap opens it
class _NewAvatar extends StatelessWidget {
  const _NewAvatar({required this.post});
  final Post post;
  @override
  Widget build(BuildContext context) {
    final m = post.media.first, hue = (post.ap?.hue ?? 200).toDouble();
    final a = HSLColor.fromAHSL(1, hue % 360, .55, .62).toColor(), b = HSLColor.fromAHSL(1, (hue + 40) % 360, .6, .45).toColor();
    return GestureDetector(
      key: ValueKey('newav-${post.id}'),
      onTap: () => openPhotos(context, [m]),
      child: Container(
        height: 280,
        decoration: BoxDecoration(gradient: LinearGradient(begin: Alignment.topLeft, end: Alignment.bottomRight, colors: [a, b])),
        alignment: Alignment.center,
        child: Container(
          width: 216,
          height: 216,
          padding: const EdgeInsets.all(5),
          decoration: const BoxDecoration(color: Colors.white, shape: BoxShape.circle, boxShadow: [BoxShadow(color: Color(0x40000000), blurRadius: 24, offset: Offset(0, 10))]),
          child: ClipOval(child: PImage(m.mid, fit: BoxFit.cover)),
        ),
      ),
    );
  }
}

class _Tag extends StatelessWidget {
  const _Tag(this.text, {this.warn = false});
  final String text;
  final bool warn;
  @override
  Widget build(BuildContext context) {
    final c = context.pc, col = warn ? c.gold : c.muted;
    return Container(
      constraints: const BoxConstraints(maxWidth: 120),
      padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 2),
      decoration: BoxDecoration(color: col.withValues(alpha: .12), borderRadius: BorderRadius.circular(8)),
      child: Text(text, maxLines: 1, overflow: TextOverflow.ellipsis, style: TextStyle(color: col, fontSize: 11.5, fontWeight: FontWeight.w600)),
    );
  }
}

/// The photos and videos: one frame the shape of the first, swiped sideways; a double tap leaves a ❤️.
class _Gallery extends StatefulWidget {
  const _Gallery({required this.post});
  final Post post;
  @override
  State<_Gallery> createState() => _GalleryState();
}

class _GalleryState extends State<_Gallery> with SingleTickerProviderStateMixin {
  int at = 0;

  /// in the economy mode the photos load only when asked
  bool shown = false;
  late final burst = AnimationController(vsync: this, duration: const Duration(milliseconds: 700));

  void _eco() => setState(() {});

  @override
  void initState() {
    super.initState();
    ecoMode.addListener(_eco);
  }

  @override
  void dispose() {
    ecoMode.removeListener(_eco);
    burst.dispose();
    super.dispose();
  }

  void _like() {
    burst.forward(from: 0);
    final store = context.app.posts;
    if (store.of(widget.post.id).mine == null) {
      attempt(context, () => store.react(widget.post.id, '❤️'));
    }
  }

  void _tap(Media m, int i) {
    if (m.isVideo) {
      openPage(context, ClipViewer(posts: [widget.post]), full: true);
      return;
    }
    final photos = widget.post.media.where((x) => !x.isVideo).toList();
    final at = photos.indexOf(m);
    // the post's comments come up over its photo too
    openPhotos(context, photos,
        start: at > 0 ? at : 0, comments: context.app.posts.of(widget.post.id).comments, onComments: () => showCommentsSheet(context, widget.post));
  }

  static const _frame = {1: (Color(0xFFFFB04A), 2.0), 2: (Color(0xFFE0A100), 3.0), 3: (Color(0xFF6E7BFF), 4.0), 4: (Color(0xFFE08A00), 5.0)};

  Widget _gifts(BuildContext context) {
    final p = widget.post, m = p.media[at.clamp(0, p.media.length - 1)];
    if (m.isVideo || featHidden(context, 'gifts')) return const SizedBox.shrink();
    final g = p.gifts['$at'] ?? const <String, int>{};
    final ks = [for (final k in g.keys) if ((g[k] ?? 0) > 0) k]..sort((a, b) => giftCost(b) - giftCost(a));
    final tier = giftTier(giftTopOf(p, at)), f = _frame[tier], mine = p.author == context.me.id;
    return Stack(fit: StackFit.expand, children: [
      if (f != null) IgnorePointer(child: DecoratedBox(decoration: BoxDecoration(border: Border.all(color: f.$1, width: f.$2)))),
      if (tier == 4) const Positioned(top: 8, left: 10, child: IgnorePointer(child: Text('👑', style: TextStyle(fontSize: 26)))),
      if (ks.isNotEmpty)
        Positioned(
          left: 10,
          bottom: 10,
          child: GestureDetector(
            key: ValueKey('pgchip-${p.id}'),
            onTap: () => photoGiftsList(context, p, only: at),
            child: Container(
              padding: const EdgeInsets.fromLTRB(8, 4, 10, 4),
              decoration: BoxDecoration(color: const Color(0x8C0E0A12), borderRadius: BorderRadius.circular(999)),
              child: Row(mainAxisSize: MainAxisSize.min, children: [
                for (final k in ks.take(3))
                  Padding(
                    padding: const EdgeInsets.only(right: 6),
                    child: Text.rich(TextSpan(children: [
                      TextSpan(text: k, style: const TextStyle(fontSize: 15)),
                      if ((g[k] ?? 0) > 1) TextSpan(text: '${g[k]}', style: const TextStyle(color: Colors.white, fontSize: 11.5, fontWeight: FontWeight.w800)),
                    ])),
                  ),
                if (ks.length > 3)
                  Text('+${ks.skip(3).fold<int>(0, (a, k) => a + (g[k] ?? 0))}', style: const TextStyle(color: Colors.white, fontSize: 11.5, fontWeight: FontWeight.w800)),
              ]),
            ),
          ),
        ),
      if (!mine)
        Positioned(
          right: 10,
          bottom: 10,
          child: Semantics(
            label: 'საჩუქრის ჩუქება',
            button: true,
            child: GestureDetector(
              key: ValueKey('pgbox-${p.id}'),
              onTap: () => photoGiftSheet(context, p, at),
              child: Container(
                width: 38,
                height: 38,
                alignment: Alignment.center,
                decoration: BoxDecoration(
                  color: const Color(0x800E0A12),
                  shape: BoxShape.circle,
                  border: Border.all(color: const Color(0xB3FFD166), width: 1.5),
                  boxShadow: const [BoxShadow(color: Color(0x38000000), blurRadius: 10, offset: Offset(0, 2))],
                ),
                child: const Text('🎁', style: TextStyle(fontSize: 19)),
              ),
            ),
          ),
        ),
    ]);
  }

  @override
  Widget build(BuildContext context) {
    final c = context.pc, media = widget.post.media, n = media.length;
    if (ecoMode.value && !shown) {
      final vids = media.where((m) => m.isVideo).length;
      return Padding(
        padding: const EdgeInsets.symmetric(horizontal: 14),
        child: Material(
          color: c.sunk,
          borderRadius: BorderRadius.circular(14),
          child: InkWell(
            key: ValueKey('eco-${widget.post.id}'),
            borderRadius: BorderRadius.circular(14),
            onTap: () => setState(() => shown = true),
            child: SizedBox(
              height: 64,
              child: Row(mainAxisAlignment: MainAxisAlignment.center, children: [
                PIcon(vids > 0 ? 'play' : 'image', size: 20, color: c.muted),
                const SizedBox(width: 8),
                Text(vids > 0 ? 'ვიდეოს ჩვენება' : (n > 1 ? '$n ფოტოს ჩვენება' : 'ფოტოს ჩვენება'), style: TextStyle(color: c.ink, fontWeight: FontWeight.w700)),
              ]),
            ),
          ),
        ),
      );
    }
    return Column(children: [
      AspectRatio(
        aspectRatio: media.first.box,
        child: Stack(fit: StackFit.expand, children: [
          PageView.builder(
            itemCount: n,
            onPageChanged: (i) => setState(() => at = i),
            itemBuilder: (_, i) {
              final m = media[i];
              return GestureDetector(
                onTap: () => _tap(m, i),
                onDoubleTap: _like,
                child: m.isVideo ? _VideoTile(m) : PImage(m.mid),
              );
            },
          ),
          // the gifts on the photo on screen: its frame, what it got (opens who gave it), and a gift for it
          ValueListenableBuilder<int>(valueListenable: giftsTick, builder: (context, _, __) => _gifts(context)),
          if (n > 1)
            Positioned(
              top: 10,
              right: 10,
              child: Container(
                padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 4),
                decoration: BoxDecoration(color: Colors.black.withValues(alpha: .55), borderRadius: BorderRadius.circular(20)),
                child: Text('${at + 1}/$n', style: const TextStyle(color: Colors.white, fontSize: 12.5, fontWeight: FontWeight.w700)),
              ),
            ),
          IgnorePointer(
            child: AnimatedBuilder(
              animation: burst,
              builder: (_, __) {
                final t = burst.value;
                if (t == 0 || t == 1) return const SizedBox.shrink();
                final s = t < .3 ? .4 + t / .3 * .8 : 1.2 - (t - .3) * .3;
                return Center(
                  child: Opacity(
                    opacity: t < .7 ? 1 : (1 - (t - .7) / .3),
                    child: Transform.scale(scale: s, child: const Text('❤️', style: TextStyle(fontSize: 88))),
                  ),
                );
              },
            ),
          ),
        ]),
      ),
      if (n > 1)
        Padding(
          padding: const EdgeInsets.only(top: 9),
          child: Row(mainAxisAlignment: MainAxisAlignment.center, children: [
            for (var i = 0; i < n; i++)
              AnimatedContainer(
                duration: const Duration(milliseconds: 200),
                margin: const EdgeInsets.symmetric(horizontal: 2.5),
                width: i == at ? 16 : 6,
                height: 6,
                decoration: BoxDecoration(color: i == at ? c.accent : c.line, borderRadius: BorderRadius.circular(3)),
              ),
          ]),
        ),
    ]);
  }
}

class _VideoTile extends StatelessWidget {
  const _VideoTile(this.m);
  final Media m;
  @override
  Widget build(BuildContext context) => Stack(fit: StackFit.expand, children: [
        if (m.poster != null)
          PImage(m.poster!)
        else
          const DecoratedBox(decoration: BoxDecoration(gradient: LinearGradient(colors: [Color(0xFF1E2230), Color(0xFF0C0E14)]))),
        Center(
          child: Container(
            width: 64,
            height: 64,
            alignment: Alignment.center,
            decoration: BoxDecoration(color: Colors.black.withValues(alpha: .45), shape: BoxShape.circle),
            child: const Padding(padding: EdgeInsets.only(left: 4), child: PIcon('play', size: 30, color: Colors.white)),
          ),
        ),
      ]);
}

class _PollView extends StatelessWidget {
  const _PollView({required this.post});
  final Post post;
  @override
  Widget build(BuildContext context) {
    final c = context.pc, store = context.app.posts, poll = post.poll!;
    return ListenableBuilder(
      listenable: store,
      builder: (context, _) {
        final s = store.of(post.id), tot = s.voteTotal, voted = s.myVote != null;
        return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          Text(poll.q, style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 15.5)),
          const SizedBox(height: 8),
          for (var i = 0; i < poll.opts.length; i++)
            Padding(
              padding: const EdgeInsets.only(bottom: 7),
              child: Semantics(
                button: true,
                selected: s.myVote == i,
                child: InkWell(
                  borderRadius: BorderRadius.circular(12),
                  onTap: () => attempt(context, () => store.vote(post.id, i)),
                  child: Container(
                    height: 44,
                    clipBehavior: Clip.antiAlias,
                    decoration: BoxDecoration(
                      borderRadius: BorderRadius.circular(12),
                      border: Border.all(color: s.myVote == i ? c.accent : c.line, width: s.myVote == i ? 1.6 : 1),
                    ),
                    child: Stack(children: [
                      if (voted)
                        Positioned.fill(
                          child: FractionallySizedBox(
                            alignment: Alignment.centerLeft,
                            widthFactor: tot == 0 ? 0 : (s.votes[i] ?? 0) / tot,
                            child: ColoredBox(color: s.myVote == i ? c.accentSoft : c.sunk),
                          ),
                        ),
                      Positioned.fill(
                        child: Padding(
                        padding: const EdgeInsets.symmetric(horizontal: 12),
                        child: Row(children: [
                          Expanded(child: Text(poll.opts[i], maxLines: 1, overflow: TextOverflow.ellipsis, style: TextStyle(fontWeight: s.myVote == i ? FontWeight.w700 : FontWeight.w500))),
                          if (voted) Text('${tot == 0 ? 0 : ((s.votes[i] ?? 0) * 100 / tot).round()}%', style: TextStyle(fontWeight: FontWeight.w700, color: c.muted)),
                        ]),
                      ),
                      ),
                    ]),
                  ),
                ),
              ),
            ),
          Text('$tot ხმა${voted ? '' : ' · აირჩიე პასუხი'}', style: TextStyle(color: c.muted, fontSize: 13)),
        ]);
      },
    );
  }
}

/// A shared post inside a post: a small card that opens the original.
class _Quote extends StatelessWidget {
  const _Quote({required this.original});
  final Post? original;
  @override
  Widget build(BuildContext context) {
    final c = context.pc, o = original;
    if (o == null) {
      return Container(
        padding: const EdgeInsets.all(12),
        decoration: BoxDecoration(borderRadius: BorderRadius.circular(14), border: Border.all(color: c.line)),
        child: Row(children: [
          PIcon('repost', size: 18, color: c.muted),
          const SizedBox(width: 8),
          Expanded(child: Text('ეს პოსტი აღარ არის ხელმისაწვდომი', style: TextStyle(color: c.muted))),
        ]),
      );
    }
    final who = o.ap ?? Profile(id: o.author, name: ''), m = o.media.firstOrNull;
    return InkWell(
      borderRadius: BorderRadius.circular(14),
      onTap: () => openPost(context, o),
      child: Container(
        padding: const EdgeInsets.all(10),
        decoration: BoxDecoration(borderRadius: BorderRadius.circular(14), border: Border.all(color: c.line)),
        child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
          if (m != null) ...[
            SizedBox.square(dimension: 64, child: m.isVideo && m.poster == null ? Container(color: c.sunk, child: Center(child: PIcon('play', color: c.muted))) : PImage(m.isVideo ? m.poster! : m.small, radius: 10)),
            const SizedBox(width: 10),
          ],
          Expanded(
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Row(children: [
                Avatar(p: who, size: 22),
                const SizedBox(width: 6),
                Flexible(child: NameLine(who, size: 13.5)),
                Text(' · ${ago(o.createdAt)}', style: TextStyle(color: c.muted, fontSize: 12.5)),
              ]),
              if (o.body.trim().isNotEmpty || o.poll != null) ...[
                const SizedBox(height: 5),
                Text(o.body.trim().isNotEmpty ? o.body.trim() : '📊 ${o.poll!.q}', maxLines: 3, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 14, height: 1.35)),
              ],
            ]),
          ),
        ]),
      ),
    );
  }
}

class _Actions extends StatelessWidget {
  const _Actions({required this.post, required this.onComments, this.open = false, this.inPostScreen = false});
  final Post post;
  final VoidCallback onComments;

  /// the comments are open under the post
  final bool open;
  final bool inPostScreen;

  Future<void> _pick(BuildContext context) async {
    final box = context.findRenderObject() as RenderBox?;
    final at = box == null ? null : box.localToGlobal(Offset.zero) & box.size;
    final e = await pickReaction(context, at);
    if (e != null && context.mounted) await attempt(context, () => context.app.posts.react(post.id, e));
  }

  @override
  Widget build(BuildContext context) {
    final c = context.pc, store = context.app.posts;
    return ListenableBuilder(
      listenable: store,
      builder: (context, _) {
        final s = store.of(post.id), top = s.top;
        return Padding(
          padding: const EdgeInsets.fromLTRB(6, 4, 8, 6),
          child: Row(children: [
            Builder(
              builder: (bctx) => _Act(
                key: ValueKey('react-${post.id}'),
                label: s.mine == null ? 'რეაქცია' : 'რეაქციის მოხსნა',
                on: s.mine != null,
                icon: s.mine == null ? PIcon('heart', size: 23, color: c.ink) : Text(reactionGlyph(s.mine!), style: const TextStyle(fontSize: 20, height: 1.1)),
                count: s.total,
                onTap: () => s.mine == null ? _pick(bctx) : attempt(context, () => store.react(post.id, null)),
                onLong: () => _pick(bctx),
              ),
            ),
            _Act(
              key: ValueKey('comments-${post.id}'),
              label: 'კომენტარები',
              on: open,
              icon: PIcon('comment', size: 23, color: open ? c.accent : c.ink),
              count: s.comments,
              onTap: onComments,
            ),
            _Act(
              key: ValueKey('share-${post.id}'),
              label: 'გაზიარება',
              icon: PIcon('send', size: 22, color: c.ink),
              onTap: () => shareSheet(context, post),
            ),
            _Act(
              key: ValueKey('save-${post.id}'),
              label: s.saved ? 'შენახულია' : 'შენახვა',
              on: s.saved,
              icon: PIcon(s.saved ? 'bookmarked' : 'bookmark', size: 22, color: s.saved ? c.accent : c.ink),
              onTap: () async {
                final ok = await attempt(context, () => store.save(post.id));
                if (!ok || !context.mounted) return;
                if (store.of(post.id).saved) {
                  savedNotice(context, post.id);
                } else {
                  toast(context, 'შენახულიდან ამოიშალა');
                }
              },
            ),
            const Spacer(),
            if (top.isNotEmpty)
              Padding(
                padding: const EdgeInsets.only(right: 6),
                child: Text(top.map(reactionGlyph).join(), style: const TextStyle(fontSize: 15, letterSpacing: -2)),
              ),
          ]),
        );
      },
    );
  }
}

class _Act extends StatelessWidget {
  const _Act({super.key, required this.label, required this.icon, required this.onTap, this.count = 0, this.on = false, this.onLong});
  final String label;
  final Widget icon;
  final VoidCallback onTap;
  final VoidCallback? onLong;
  final int count;
  final bool on;
  @override
  Widget build(BuildContext context) {
    final c = context.pc;
    return Semantics(
      button: true,
      selected: on,
      label: label,
      excludeSemantics: true,
      child: InkWell(
        borderRadius: BorderRadius.circular(20),
        onTap: onTap,
        onLongPress: onLong,
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 8),
          child: Row(mainAxisSize: MainAxisSize.min, children: [
            SizedBox(height: 24, child: Center(child: icon)),
            if (count > 0) ...[
              const SizedBox(width: 5),
              Text(grouped(count), style: TextStyle(fontWeight: FontWeight.w700, fontSize: 14, color: on ? c.accent : c.ink)),
            ],
          ]),
        ),
      ),
    );
  }
}

/// The seven reactions in a pill above the button; null when closed without a choice (back closes it too).
Future<String?> pickReaction(BuildContext context, Rect? anchor) {
  final c = context.pc;
  return showGeneralDialog<String>(
    context: context,
    barrierDismissible: true,
    barrierLabel: 'დახურვა',
    barrierColor: Colors.black.withValues(alpha: .08),
    transitionDuration: const Duration(milliseconds: 170),
    pageBuilder: (ctx, _, __) {
      final size = MediaQuery.sizeOf(ctx);
      const w = 7 * 44.0 + 14;
      final a = anchor ?? Rect.fromLTWH(size.width / 2, size.height / 2, 0, 0);
      final left = (a.left - 4).clamp(8.0, size.width - w - 8).toDouble();
      final top = (a.top - 60).clamp(MediaQuery.paddingOf(ctx).top + 8, size.height - 70).toDouble();
      return Stack(children: [
        Positioned(
          left: left,
          top: top,
          child: Material(
            color: c.surface,
            elevation: 8,
            shadowColor: Colors.black38,
            shape: StadiumBorder(side: BorderSide(color: c.line)),
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 6),
              child: Row(mainAxisSize: MainAxisSize.min, children: [
                for (final e in reactions)
                  Semantics(
                    button: true,
                    label: e == '🍷' ? 'კარგი იდეა' : e,
                    excludeSemantics: true,
                    child: InkResponse(
                      key: ValueKey('react-$e'),
                      radius: 24,
                      onTap: () => Navigator.pop(ctx, e),
                      child: SizedBox(width: 44, height: 44, child: Center(child: Text(reactionGlyph(e), style: const TextStyle(fontSize: 27)))),
                    ),
                  ),
              ]),
            ),
          ),
        ),
      ]);
    },
    transitionBuilder: (_, a, __, child) => FadeTransition(
      opacity: a,
      child: ScaleTransition(scale: Tween(begin: .85, end: 1.0).animate(CurvedAnimation(parent: a, curve: Curves.easeOutBack)), child: child),
    ),
  );
}

/// The 5+ price (the admin sets it; half goes to the photo's author), asked once a session.
Future<int>? _plusCost;
Future<int> plusCost(AppState app) => _plusCost ??= app.api.myCoins().then((m) => m['plus_cost'] == null ? 50 : asInt(m['plus_cost'])).catchError((_) {
      _plusCost = null;
      return 50;
    });

/// A photo's grade, as on the site: 1 to 5 free, 5+ for coins (the first time it says so first); the average under it.
/// The author sees only the average.
class _Grades extends StatelessWidget {
  const _Grades({required this.post});
  final Post post;

  Future<void> _grade(BuildContext context, String g) async {
    final app = context.app, s = app.posts.of(post.id);
    if (s.myGrade == g) return;
    if (g == '5+') {
      final cost = await plusCost(app);
      if (!context.mounted) return;
      var told = false;
      try {
        told = (await SharedPreferences.getInstance()).getBool('plus5') == true;
      } catch (_) {}
      if (cost > 0 && !told) {
        if (!context.mounted) return;
        final coins = context.me.coins;
        final ok = await showModalBottomSheet<bool>(
          context: context,
          useRootNavigator: true,
          showDragHandle: true,
          backgroundColor: context.pc.surface,
          builder: (sh) => SafeArea(
            child: Padding(
              padding: const EdgeInsets.fromLTRB(20, 0, 20, 16),
              child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                const Text('„5+“ მონეტებით', style: TextStyle(fontSize: 18, fontWeight: FontWeight.w800)),
                const SizedBox(height: 10),
                Text.rich(TextSpan(children: [
                  const TextSpan(text: '„5+“-ის დაწერა '),
                  TextSpan(text: '${grouped(cost)} მონეტა', style: const TextStyle(fontWeight: FontWeight.w800)),
                  const TextSpan(text: ' ღირს. ნახევარი ფოტოს ავტორს მიდის საჩუქრად.'),
                ])),
                const SizedBox(height: 8),
                Text('ერთ პოსტზე ერთხელ იხდი: შეფასებას თუ შეცვლი და ისევ „5+“-ს დაწერ, აღარ ჩამოგეჭრება. 1-დან 5-მდე შეფასება ისევ უფასოა.',
                    style: TextStyle(color: sh.pc.muted, fontSize: 13.5, height: 1.4)),
                const SizedBox(height: 8),
                Text('ბალანსი: ${grouped(coins)} მონეტა', style: TextStyle(color: sh.pc.muted, fontSize: 13.5)),
                const SizedBox(height: 14),
                Row(children: [
                  Expanded(child: OutlinedButton(onPressed: () => Navigator.of(sh).pop(false), child: const Text('გაუქმება'))),
                  const SizedBox(width: 8),
                  Expanded(
                    child: FilledButton(
                      key: const ValueKey('plus-go'),
                      onPressed: coins < cost ? null : () => Navigator.of(sh).pop(true),
                      child: FittedBox(child: Text(coins < cost ? 'მონეტები არ გყოფნის' : '„5+“ · ${grouped(cost)} მონეტა')),
                    ),
                  ),
                ]),
              ]),
            ),
          ),
        );
        if (ok != true) return;
        try {
          await (await SharedPreferences.getInstance()).setBool('plus5', true);
        } catch (_) {}
      }
    }
    if (!context.mounted) return;
    final prev = s.myGrade;
    try {
      final paid = await app.posts.grade(post.id, g);
      if (g == '5+') app.refreshMe?.call();
      if (context.mounted) {
        toast(context, (prev != null ? 'შეფასება შეიცვალა' : (g == '5+' ? '„5+“ გაიგზავნა' : 'შეფასება გაიგზავნა')) + (paid > 0 ? ' · ავტორს +$paid მონეტა' : ''));
      }
    } catch (e) {
      if (!context.mounted) return;
      final cost = await plusCost(app);
      if (context.mounted) toast(context, '$e'.contains('not_enough_coins') ? '„5+“ ${grouped(cost)} მონეტა ღირს: მონეტები არ გყოფნის' : errText(e));
    }
  }

  @override
  Widget build(BuildContext context) {
    final c = context.pc, store = context.app.posts, mine = post.author == context.me.id;
    return ListenableBuilder(
      listenable: store,
      builder: (context, _) {
        final s = store.of(post.id);
        final sum = s.gradeN > 0 && s.gradeAvg != null ? 'საშ. ${s.gradeAvg} · ${s.gradeN}' : null;
        if (mine && sum == null) return const SizedBox.shrink();
        return Padding(
          padding: const EdgeInsets.fromLTRB(14, 10, 14, 0),
          // as on the site, it wraps when the line is too narrow
          child: Wrap(crossAxisAlignment: WrapCrossAlignment.center, runSpacing: 4, children: [
            Padding(padding: const EdgeInsets.only(right: 6), child: Text('შეფასება', style: TextStyle(color: c.muted, fontSize: 12))),
            if (!mine)
              for (final g in const ['1', '2', '3', '4', '5', '5+'])
                Padding(
                  padding: const EdgeInsets.only(right: 4),
                  child: Material(
                    color: s.myGrade == g ? c.gold : Colors.transparent,
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(7), side: BorderSide(color: s.myGrade == g || g == '5+' ? c.gold : c.line)),
                    child: InkWell(
                      key: ValueKey('grade-${post.id}-$g'),
                      borderRadius: BorderRadius.circular(7),
                      onTap: () => _grade(context, g),
                      child: Container(
                        constraints: const BoxConstraints(minWidth: 30),
                        height: 26,
                        padding: const EdgeInsets.symmetric(horizontal: 6),
                        // sized by its number (an alignment would stretch it across the line)
                        child: Center(
                          widthFactor: 1,
                          child: Text(g,
                            style: TextStyle(
                              fontWeight: FontWeight.w700,
                              fontSize: 12,
                              color: s.myGrade == g ? const Color(0xFF1A1205) : (g == '5+' ? c.gold : c.ink),
                              fontFeatures: const [FontFeature.tabularFigures()],
                            )),
                        ),
                      ),
                    ),
                  ),
                ),
            if (sum != null) Padding(padding: const EdgeInsets.only(left: 4), child: Text(sum, style: TextStyle(color: c.muted, fontSize: 12))),
          ]),
        );
      },
    );
  }
}

/// My page's post shown to others as an ad, for coins (the admin approves it first; refused, the coins come back).
Future<void> adSheet(BuildContext context, Post post) async {
  final app = context.app, budget = TextEditingController(text: '100');
  final ok = await showModalBottomSheet<bool>(
    context: context,
    useRootNavigator: true,
    showDragHandle: true,
    isScrollControlled: true,
    backgroundColor: context.pc.surface,
    builder: (s) => Padding(
      padding: EdgeInsets.fromLTRB(20, 0, 20, 16 + MediaQuery.viewInsetsOf(s).bottom),
      child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        const Text('რეკლამის გაშვება', style: TextStyle(fontSize: 18, fontWeight: FontWeight.w800)),
        const SizedBox(height: 8),
        const Text('პოსტი გამოჩნდება სხვების ფიდში „რეკლამის“ ნიშნით. თითო ნახვა 1 მონეტა ღირს. მოდერატორი შეამოწმებს გაშვებამდე, უარყოფის შემთხვევაში მონეტები დაგიბრუნდება.'),
        const SizedBox(height: 12),
        TextField(key: const ValueKey('ad-budget'), controller: budget, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: 'ბიუჯეტი (მონეტა)')),
        const SizedBox(height: 6),
        Text('ბალანსი: ${grouped(context.me.coins)}', style: TextStyle(color: s.pc.muted)),
        const SizedBox(height: 14),
        FilledButton(key: const ValueKey('ad-go'), onPressed: () => Navigator.of(s).pop(true), style: FilledButton.styleFrom(minimumSize: const Size.fromHeight(48)), child: const Text('გაშვება')),
      ]),
    ),
  );
  final b = int.tryParse(budget.text.trim()) ?? 0;
  budget.dispose();
  if (ok != true || !context.mounted) return;
  if (b < 10) {
    toast(context, 'მინიმუმ 10 მონეტა');
    return;
  }
  if (await attempt(context, () => app.api.createAd(post.id, b)) && context.mounted) {
    app.refreshMe?.call();
    toast(context, 'რეკლამა გაიგზავნა განსახილველად');
  }
}
