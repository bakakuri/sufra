import 'dart:async';
import 'dart:math';
import 'dart:typed_data';

import 'package:peera/data/api.dart';
import 'package:peera/data/models.dart';
import 'package:peera/data/photos.dart';
import 'package:peera/joker/engine.dart';
import 'package:peera/joker/online.dart';
import 'package:peera/media/video_tools.dart';
import 'package:peera/profile/profile.dart';

import 'helpers.dart';

/// The server, answered from memory: a few friends, posts with photos, a poll, a shared post, conversations.
/// Every write is noted in [calls] so the tests can check what would have been sent.
class FakeApi implements PeeraApi {
  FakeApi() {
    final now = DateTime.now();
    DateTime ago(int minutes) => now.subtract(Duration(minutes: minutes));
    _posts.addAll([
      _p(101, giorgi, ago(12), 'მცხეთიდან დაბრუნებისას ასეთი მზის ჩასვლა დაგვხვდა 🌄 #საქართველო', [img('sunset', 640, 480), img('hills', 480, 600)], tags: const ['საქართველო']),
      _p(102, mariam, ago(130),
          'დღეს პირველად ვცადე ქართული ტრადიციული პურის გამოცხობა თონეში. ბებიამ მასწავლა ყველაფერი: როგორ მოვზილო ცომი, რამდენ ხანს დავტოვო ამოსასვლელად და როგორ მივაკრა თონის კედელზე ისე, რომ არ ჩამოვარდეს.\n\nპირველი ორი ჩამომივარდა 😅 მაგრამ მესამე უკვე იდეალური გამოვიდა.\n\nვინც გინდათ, რეცეპტს გამოგიგზავნით!', const []),
      _p(103, luka, ago(300), 'ამინდი კარგი იქნება, სადმე წავიდეთ ☀️', const [], poll: const Poll('შაბათს სად წავიდეთ?', ['ზღვაზე', 'მთაში', 'ქალაქში დავრჩეთ'])),
      _p(104, ana, ago(420), '', const [], repostOf: 105),
      _p(106, nino, ago(60 * 26), 'ახალი აპი ვცადე! 📱 სულ სხვა სისწრაფეა', [img('sea', 640, 480)]),
      _p(107, giorgi, ago(60 * 50), 'სვანეთი, უშგული 🏔️ #მთა', [img('hills', 480, 600)], tags: const ['მთა']),
      _p(108, giorgi, ago(60 * 80), 'ერთი დღე თბილისში: ძველი უბნები, აბანოები და ხინკალი.', const []),
      _p(109, giorgi, ago(60 * 120), 'ზღვა სექტემბერში', [img('sea', 640, 480), img('sunset', 640, 480), img('food', 520, 520)]),
    ]);
    _orig[105] = _p(105, dato, ago(60 * 30), 'დედაჩემის ხაჭაპური 😋', [img('food', 520, 520)]);
    for (final p in _posts) {
      if (p.repostOf != null) p.original = _orig[p.repostOf];
    }
    _stats.addAll({
      101: PostStats(reactions: {'❤️': 14, '👍': 6, '😮': 2}, mine: '❤️', comments: 5),
      102: PostStats(reactions: {'👍': 3, '🍷': 5}, comments: 2),
      103: PostStats(votes: {0: 7, 1: 11, 2: 3}),
      105: PostStats(reactions: {'😂': 2, '❤️': 9}, comments: 1),
      106: PostStats(reactions: {'❤️': 3}, gradeAvg: 5.4, gradeN: 7),
      107: PostStats(reactions: {'❤️': 22}, gradeAvg: 5.8, gradeN: 12, myGrade: '5+'),
      109: PostStats(reactions: {'❤️': 9}),
    });
    _comments[101] = [
      Comment(id: 1, postId: 101, author: mariam.id, ap: mariam, body: 'რა ლამაზია! სად არის ზუსტად?', createdAt: ago(10)),
      Comment(id: 2, postId: 101, author: giorgi.id, ap: giorgi, body: 'ჯვრის მონასტერთან ახლოს 🙂', createdAt: ago(8), parentId: 1, replyTo: 1),
      Comment(id: 5, postId: 101, author: luka.id, ap: luka, body: 'ზუსტად, მცხეთის თავზე', createdAt: ago(7), parentId: 2, replyTo: 2),
      Comment(id: 3, postId: 101, author: luka.id, ap: luka, body: 'შემდეგ ჯერზე მეც წამიყვანეთ!', createdAt: ago(5), likes: 2),
      Comment(id: 4, postId: 101, author: ana.id, ap: ana, body: '👏👏👏', createdAt: ago(2)),
    ];
    _comments[106] = [
      Comment(id: 20, postId: 106, author: tamar.id, ap: tamar, body: 'Looks amazing! Which app is this?', createdAt: ago(60 * 20), likes: 1),
      Comment(id: 21, postId: 106, author: luka.id, ap: luka, body: '🥟 ხინკალი', createdAt: ago(60 * 19), sticker: 'khinkali'),
      Comment(id: 22, postId: 106, author: mariam.id, ap: mariam, body: 'gamarjoba, rogor xar? dzalian lamazia', createdAt: ago(60 * 18)),
    ];
    _chats.addAll([
      Chat(convId: 1, members: [giorgi.id], lastBody: 'ხვალ 7-ზე შევხვდეთ?', lastKind: 'text', lastSender: giorgi.id, lastAt: ago(3), unread: 2),
      Chat(convId: 3, isGroup: true, title: 'კლასელები', members: [luka.id, ana.id, dato.id], lastKind: 'image', lastSender: ana.id, lastAt: ago(50), unread: 5),
      Chat(convId: 2, members: [mariam.id], lastBody: 'კარგი, მერე მომწერე', lastKind: 'text', lastSender: nino.id, lastAt: ago(90)),
      Chat(convId: 4, members: [luka.id], lastKind: 'voice', lastSender: luka.id, lastAt: ago(60 * 50)),
      Chat(convId: 5, members: [dato.id], lastBody: 'მადლობა!', lastKind: 'text', lastSender: dato.id, lastAt: ago(60 * 24 * 9), archived: true),
    ]);
    clipPosts.addAll([
      Post(id: 301, author: giorgi.id, ap: giorgi, createdAt: ago(40), cursor: '', body: 'გუდაურში პირველი თოვლი ❄️ #ზამთარი', media: const [Media(url: 'https://t/clip1.mp4', type: 'video', w: 720, h: 1280, poster: 'https://t/hills.jpg', dur: 14)]),
      Post(id: 302, author: mariam.id, ap: mariam, createdAt: ago(300), cursor: '', body: 'ბათუმის ბულვარი საღამოს', media: const [Media(url: 'https://t/clip2.mp4', type: 'video', w: 720, h: 1280, poster: 'https://t/sea.jpg', dur: 22)]),
    ]);
    _stats[301] = PostStats(reactions: {'❤️': 128, '😮': 4}, comments: 9);
    _stats[302] = PostStats(reactions: {'❤️': 41}, mine: '❤️', comments: 2);
    storyList.addAll([
      Story(id: 401, author: giorgi.id, url: 'https://t/sunset.jpg', createdAt: ago(90), seen: true),
      Story(id: 402, author: giorgi.id, url: 'https://t/hills.jpg', createdAt: ago(30)),
      Story(id: 403, author: mariam.id, url: 'https://t/sea.jpg', createdAt: ago(200)),
      Story(
        id: 405,
        author: mariam.id,
        url: 'https://t/sunset.jpg',
        createdAt: ago(100),
        poll: const {'q': 'ზღვა თუ მთა?', 'opts': ['ზღვა', 'მთა']},
        stickers: [
          {'t': 'place', 'name': 'ბათუმი', 'x': .5, 'y': .2},
          {'t': 'ask', 'q': 'სად წავიდეთ?', 'x': .5, 'y': .35},
        ],
      ),
      Story(id: 404, author: luka.id, url: 'https://t/food.jpg', createdAt: ago(500), seen: true),
    ]);
    final y = DateTime(now.year, now.month, now.day).subtract(const Duration(hours: 4));
    var id = 500;
    Message m(String who, String body, DateTime at, {String kind = 'text', Map<String, dynamic>? media}) =>
        Message(id: id++, convId: 1, sender: who, body: body, kind: kind, media: media, createdAt: at);
    _msgs[1] = [
      m(giorgi.id, 'გამარჯობა! როგორ ხარ?', y),
      m(nino.id, 'კარგად, შენ? 😊', y.add(const Duration(minutes: 2))),
      m(giorgi.id, 'მეც კარგად. ნახე სად ვიყავით დღეს', y.add(const Duration(minutes: 3))),
      m(giorgi.id, '', y.add(const Duration(minutes: 3)), kind: 'image', media: {'url': 'https://t/sea.jpg', 'w': 640, 'h': 480}),
      m(nino.id, 'ვაუ, რა ლამაზია! სად არის?', y.add(const Duration(minutes: 6))),
      m(giorgi.id, 'ურეკში. ზაფხულში აუცილებლად უნდა წავიდეთ ყველა ერთად', y.add(const Duration(minutes: 7))),
      m(giorgi.id, '', y.add(const Duration(minutes: 8)), kind: 'voice', media: {'url': 'https://t/voice.m4a', 'dur': 14}),
      m(nino.id, 'აუცილებლად!', now.subtract(const Duration(minutes: 20))),
      m(giorgi.id, 'ხვალ თავისუფალი ხარ?', now.subtract(const Duration(minutes: 4))),
      m(giorgi.id, 'ხვალ 7-ზე შევხვდეთ?', now.subtract(const Duration(minutes: 3))),
    ].reversed.toList();
  }

  static Media img(String name, int w, int h) => Media(url: 'https://t/$name.jpg', w: w, h: h);

  Post _p(int id, Profile who, DateTime at, String body, List<Media> media, {Poll? poll, int? repostOf, List<String> tags = const []}) =>
      Post(id: id, author: who.id, ap: who, createdAt: at, cursor: at.toIso8601String(), body: body, media: media, poll: poll, repostOf: repostOf, tags: tags);

  final calls = <String>[];
  final _posts = <Post>[];
  final _orig = <int, Post>{};
  final _stats = <int, PostStats>{};
  final _comments = <int, List<Comment>>{};

  /// the last comment written
  Comment? lastComment;
  final _chats = <Chat>[];
  final _msgs = <int, List<Message>>{};
  final live = <int, StreamController<Message>>{};
  final liveNote = StreamController<Map<String, dynamic>>.broadcast();
  var _rels = <Rel>[Rel(nino.id, giorgi.id, true), Rel(mariam.id, nino.id, true), Rel(nino.id, luka.id, true), Rel(ana.id, nino.id, false), Rel(nino.id, dato.id, false)];
  int _id = 900;

  /// a message from someone else, as if it arrived live
  void push(int conv, String from, String body) {
    final m = Message(id: _id++, convId: conv, sender: from, body: body, createdAt: DateTime.now());
    _msgs[conv] = [m, ...?_msgs[conv]];
    live[conv]?.add(m);
  }

  @override
  String get myId => nino.id;

  @override
  Future<List<Post>> feed({List<String>? authors, String? before, int limit = 15}) async =>
      _posts.where((p) => authors == null || authors.contains(p.author)).toList();

  @override
  Future<List<Post>> postsBy(String uid, {String? before, int limit = 30}) async => _posts.where((p) => p.author == uid && p.repostOf == null).toList();

  @override
  Future<Post?> post(int id) async => _posts.where((p) => p.id == id).firstOrNull ?? _orig[id];

  @override
  Future<Map<int, PostStats>> stats(List<int> ids) async => {
        for (final i in ids)
          if (_stats[i] != null) i: _stats[i]!,
      };

  @override
  Future<void> react(int postId, String? emoji) async => calls.add('react $postId $emoji');
  @override
  Future<void> vote(int postId, int opt) async => calls.add('vote $postId $opt');
  @override
  Future<void> save(int postId, bool on) async => calls.add('save $postId $on');
  @override
  Future<void> deletePost(int postId) async {
    calls.add('delete $postId');
    _posts.removeWhere((p) => p.id == postId);
  }

  @override
  Future<List<Comment>> comments(int postId) async => [...?_comments[postId]];

  // ---- my own photos ----
  /// what a visitor is told about someone's photos (uid → 'ok' / 'friends' / 'none'); everyone's 'ok' unless set
  final photoAccessOf = <String, String>{};
  final photoAlbumList = <PhotoAlbum>[];
  final photoList = <Photo>[];
  int _photoId = 900;

  @override
  Future<String> photoAccess(String uid) async {
    calls.add('phaccess $uid');
    return photoAccessOf[uid] ?? 'ok';
  }

  @override
  Future<List<PhotoAlbum>> photoAlbums(String uid) async => [
        for (final a in photoAlbumList)
          PhotoAlbum(
            id: a.id,
            title: a.title,
            n: photoList.where((p) => p.albumId == a.id).length,
            cover: photoList.where((p) => p.albumId == a.id).firstOrNull?.url,
            createdAt: a.createdAt,
          ),
      ];

  @override
  Future<List<Photo>> photos(String uid, {int? album, int from = 0, int count = 60}) async {
    calls.add('photos $uid${album == null ? '' : ' $album'}');
    return [for (final p in photoList) if (album == null || p.albumId == album) p].skip(from).take(count).toList();
  }

  @override
  Future<Photo> addPhoto(Media m, {int? album, String caption = ''}) async {
    calls.add('addphoto${album == null ? '' : ' $album'}');
    final p = Photo(id: _photoId++, owner: nino.id, albumId: album, url: m.url, sm: m.sm, w: m.w, h: m.h, caption: caption, createdAt: DateTime.now());
    photoList.insert(0, p);
    return p;
  }

  @override
  Future<void> deletePhoto(int id) async {
    calls.add('delphoto $id');
    photoList.removeWhere((p) => p.id == id);
  }

  @override
  Future<void> movePhoto(int id, int? album) async {
    calls.add('movephoto $id $album');
    final i = photoList.indexWhere((p) => p.id == id);
    if (i < 0) return;
    final p = photoList[i];
    photoList[i] = Photo(id: p.id, owner: p.owner, albumId: album, url: p.url, sm: p.sm, w: p.w, h: p.h, caption: p.caption, createdAt: p.createdAt);
  }

  @override
  Future<PhotoAlbum> makePhotoAlbum(String title) async {
    calls.add('newphalbum $title');
    final a = PhotoAlbum(id: _photoId++, title: title, createdAt: DateTime.now());
    photoAlbumList.insert(0, a);
    return a;
  }

  @override
  Future<void> renamePhotoAlbum(int id, String title) async {
    calls.add('renphalbum $id $title');
    final i = photoAlbumList.indexWhere((a) => a.id == id);
    if (i >= 0) photoAlbumList[i] = PhotoAlbum(id: id, title: title, createdAt: photoAlbumList[i].createdAt);
  }

  @override
  Future<void> deletePhotoAlbum(int id) async {
    calls.add('delphalbum $id');
    photoAlbumList.removeWhere((a) => a.id == id);
    for (var i = 0; i < photoList.length; i++) {
      final p = photoList[i];
      if (p.albumId == id) photoList[i] = Photo(id: p.id, owner: p.owner, url: p.url, sm: p.sm, w: p.w, h: p.h, caption: p.caption, createdAt: p.createdAt);
    }
  }

  @override
  Future<List<Comment>> commentsPage(int postId, {int from = 0, int count = 15}) async {
    calls.add('cpage $postId $from $count');
    final all = [for (final c in [...?_comments[postId]]) if (c.parentId == null) c]
      ..sort((a, b) => b.createdAt != a.createdAt ? b.createdAt.compareTo(a.createdAt) : b.id.compareTo(a.id));
    return all.skip(from).take(count).toList();
  }

  @override
  Future<List<Comment>> commentReplies(int postId, List<int> parents) async {
    calls.add('creplies $postId ${parents.join(',')}');
    final all = [...?_comments[postId]];
    final one = [for (final c in all) if (c.parentId != null && parents.contains(c.parentId)) c];
    final ids = {for (final c in one) c.id};
    return [...one, for (final c in all) if (c.parentId != null && ids.contains(c.parentId)) c]
      ..sort((a, b) => a.createdAt != b.createdAt ? a.createdAt.compareTo(b.createdAt) : a.id.compareTo(b.id));
  }

  @override
  Future<Comment> addComment(int postId, String body, {int? parentId, Map<String, dynamic>? media}) async {
    calls.add('comment $postId $body${parentId == null ? '' : ' ↩$parentId'}${media == null ? '' : ' ${media['sticker'] ?? 'photo'}'}');
    // as the server does: an answer hangs under what it answers, two steps in at most, and names it
    final list = _comments[postId] ?? const <Comment>[];
    Comment? by(int? id) => id == null ? null : list.where((x) => x.id == id).firstOrNull;
    final par = by(parentId);
    final hang = par == null ? null : (par.parentId == null || by(par.parentId)?.parentId == null ? par.id : par.parentId);
    final c = Comment(
        id: _id++,
        postId: postId,
        author: nino.id,
        ap: nino,
        body: body,
        createdAt: DateTime.now(),
        parentId: hang,
        replyTo: par?.id,
        media: media == null ? null : Media.fromJson(media),
        sticker: media?['sticker'] as String?);
    (_comments[postId] ??= []).add(c);
    lastComment = c;
    return c;
  }

  @override
  Future<Media> uploadPhoto(PreparedPhoto p) async {
    calls.add('upload ${p.w}x${p.h}');
    return img('hills', p.w, p.h);
  }

  /// the photos and videos of the last post written
  List<Media> lastPostMedia = const [];

  @override
  Future<Post> createPost(String body, List<Media> media,
      {Poll? poll, int? placeId, bool draft = false, DateTime? publishAt, int? repostOf, int? groupId, int? pageId, String? topic}) async {
    calls.add('post $body ${media.length}${poll != null ? ' poll ${poll.q} ${poll.opts.join('/')}' : ''}'
        '${placeId != null ? ' place $placeId' : ''}${draft ? ' draft' : ''}${publishAt != null ? ' at' : ''}${repostOf != null ? ' quote $repostOf' : ''}'
        '${groupId != null ? ' group $groupId' : ''}${pageId != null ? ' page $pageId' : ''}${topic != null ? ' topic $topic' : ''}');
    lastPostMedia = media;
    final p = _p(_id++, nino, DateTime.now(), body, media, poll: poll, repostOf: repostOf);
    if (!draft && publishAt == null) _posts.insert(0, p);
    return p;
  }

  /// a profile read the server refuses (as when the app asked for a column it may not read)
  Object? personFail;

  @override
  Future<Profile?> person(String uid) async {
    if (personFail != null) throw personFail!;
    final p = everyone.where((p) => p.id == uid).firstOrNull;
    return p != null && uid == nino.id ? _withMyPics(p) : p;
  }

  /// my picture and cover as last set (once one was)
  Profile _withMyPics(Profile p) => !(me.containsKey('avatar_url') || me.containsKey('cover_url'))
      ? p
      : Profile(
          id: p.id,
          name: p.name,
          surname: p.surname,
          username: p.username,
          city: p.city,
          hue: p.hue,
          coins: p.coins,
          onboarded: p.onboarded,
          avatarUrl: me.containsKey('avatar_url') ? me['avatar_url'] as String? : p.avatarUrl,
          coverUrl: me.containsKey('cover_url') ? me['cover_url'] as String? : p.coverUrl,
        );
  @override
  Future<Counts> counts(String uid) async => Counts(uid == giorgi.id ? 248 : 87, _posts.where((p) => p.author == uid).length, likes: uid == giorgi.id ? 1240 : 312);
  @override
  Future<List<Profile>> people(List<String> ids) async => everyone.where((p) => ids.contains(p.id)).toList();
  @override
  Future<List<Profile>> search(String q) async => everyone.where((p) => p.id != nino.id && (p.name.contains(q) || (p.username ?? '').contains(q))).toList();
  @override
  Future<List<Rel>> rels() async => [..._rels];
  @override
  Future<List<Suggestion>> suggestions() async => [Suggestion(tamar, 4), Suggestion(nika, 2)];
  @override
  Future<void> addFriend(String uid) async => calls.add('add $uid');
  @override
  Future<void> acceptFriend(String uid) async {
    calls.add('accept $uid');
    _rels = [for (final r in _rels) r.requester == uid && r.addressee == nino.id ? Rel(uid, nino.id, true) : r];
  }

  @override
  Future<void> removeFriend(String uid) async => calls.add('remove $uid');

  @override
  Future<List<Chat>> chats() async => [
        for (final c in _chats)
          Chat(
            convId: c.convId,
            isGroup: c.isGroup,
            title: c.title,
            members: c.members,
            lastBody: c.lastBody,
            lastKind: c.lastKind,
            lastSender: c.lastSender,
            lastAt: c.lastAt,
            unread: c.unread,
            archived: c.archived,
          ),
      ];

  @override
  Future<List<Message>> messages(int convId, {DateTime? before, int limit = 50}) async =>
      before == null ? [...?_msgs[convId]] : const [];

  @override
  Future<Message> send(int convId, {String body = '', String kind = 'text', Map<String, dynamic>? media, int? replyTo}) async {
    calls.add('send $convId $kind $body${replyTo == null ? '' : ' ↩$replyTo'}${media?['fwd'] != null ? ' fwd ${media!['fwd']}' : ''}${media?['sticker'] != null ? ' sticker ${media!['sticker']}' : ''}${media?['loc'] != null ? ' loc' : ''}');
    final m = Message(id: _id++, convId: convId, sender: nino.id, body: body, kind: kind, media: media, replyTo: replyTo, createdAt: DateTime.now());
    _msgs[convId] = [m, ...?_msgs[convId]];
    return m;
  }

  @override
  Future<void> markRead(int convId) async {
    calls.add('read $convId');
    for (final c in _chats) {
      if (c.convId == convId) c.unread = 0;
    }
  }

  @override
  Future<int> startDm(String uid) async {
    calls.add('dm $uid');
    return _chats.where((c) => c.other == uid).firstOrNull?.convId ?? 1;
  }

  @override
  Stream<Message> liveMessages(int convId) => (live[convId] ??= StreamController<Message>.broadcast()).stream;
  @override
  Stream<Map<String, dynamic>> liveNotes() => liveNote.stream;
  @override
  Future<void> touchSeen() async {}
  @override
  Future<void> savePushToken(String token) async => calls.add('push+ $token');
  @override
  Future<void> removePushToken(String token) async => calls.add('push- $token');
  @override
  Future<void> logError(String msg, {String stack = ''}) async => calls.add('error $msg');
  // dating: on is false until the card is saved; ანა likes me back
  DatingMe dating = const DatingMe(adult: true);
  late final datingCards = <DatingCard>[
    const DatingCard(id: 'u5', name: 'ანა მელაძე', age: 24, city: 'რუსთავი', hue: 28, likedMe: true, bio: 'ვხატავ, დავდივარ კონცერტებზე და ყოველ შაბათს მთაში ვარ.', interests: ['ხელოვნება', 'მთა', 'მუსიკა']),
    const DatingCard(id: 'u6', name: 'დათო ხარაბაძე', age: 27, city: 'გორი', hue: 260, verified: true, bio: 'ნარდი და კარგი ყავა.', interests: ['ნარდი', 'ყავა']),
    const DatingCard(id: 'u7', name: 'თამარ ლომიძე', age: 22, city: 'ქუთაისი', hue: 190, avatarUrl: 'https://t/sea.jpg', likedMe: true, interests: ['ზღვა', 'წიგნები', 'კინო', 'ცეკვა']),
  ];
  final pairIds = <String>['u3', 'u4'];

  @override
  Future<DatingMe> datingMe() async => dating;
  @override
  Future<void> saveDating(DatingMe d) async {
    calls.add('dating on ${d.gender} ${d.seeking} ${d.interests.join(',')}');
    dating = d.copyWith(on: true);
  }

  @override
  Future<void> datingOff() async {
    calls.add('dating off');
    dating = dating.copyWith(on: false);
  }

  @override
  Future<List<DatingCard>> datingFeed({int limit = 25}) async => [...datingCards];
  @override
  Future<bool> swipe(String target, String kind) async {
    calls.add('swipe $target $kind');
    datingCards.removeWhere((c) => c.id == target);
    final pair = kind != 'nope' && target == 'u5';
    if (pair) pairIds.insert(0, target);
    return pair;
  }

  @override
  Future<int> likesMeCount() async => datingCards.where((c) => c.likedMe).length;
  @override
  Future<List<String>> matches() async => [...pairIds];

  // Joker tables "on the server": the engine plays it, bots (and the other people) move when the table is ticked
  final jk = <int, JkTable>{};
  final _jkLive = StreamController<JkTable>.broadcast();
  final _jkGame = <int, JokerGame>{};
  final _jkBots = <int, List<String?>>{};
  final _jkDeal = <int, int>{};
  int _jkSeq = 0;

  Map<String, dynamic> _jkState(int id) {
    final g = _jkGame[id]!;
    Map<String, dynamic> e(Play x) => {'p': x.p, 'card': cardJson(x.card), 'jm': x.jm, 'js': x.js};
    return {
      'srv': true,
      'len': g.len,
      'h': g.h,
      'n': g.n,
      'score': [...g.score],
      'hist': [for (final r in g.hist) r.toJson()],
      'bots': _jkBots[id],
      'away': [false, false, false, false],
      'dealer': g.dealer,
      'deal': _jkDeal[id],
      'seq': ++_jkSeq,
      'phase': g.phase,
      'cur': g.cur,
      'bids': [...g.bids],
      'taken': [...g.taken],
      'trick': [for (final x in g.trick) e(x)],
      'trump': g.trump,
      'trumpCard': g.trumpCard == null ? null : cardJson(g.trumpCard!),
      'counts': [for (final h in g.hands) h.length],
      'win': g.win,
      'last': g.lastT == null ? null : {'t': [for (final x in g.lastT!.t) e(x)], 'w': g.lastT!.w},
      // another person's turn is over at once (the server would play for them after the time limit)
      'dl': g.cur >= 0 && jk[id]!.seats[g.cur] != null && jk[id]!.seats[g.cur] != myId ? 1 : 0,
      'at': 0,
    };
  }

  void _jkPut(int id, {String? status}) {
    final t = jk[id]!, g = _jkGame[id];
    jk[id] = JkTable(id: id, host: t.host, len: t.len, seats: t.seats, status: status ?? (g?.phase == 'over' ? 'over' : t.status), pub: t.pub, state: g == null ? t.state : _jkState(id));
    _jkLive.add(jk[id]!);
  }

  void _jkSeats(int id, List<String?> seats, {String? len, bool? pub}) {
    final t = jk[id]!;
    jk[id] = JkTable(id: id, host: t.host, len: len ?? t.len, seats: seats, status: t.status, pub: pub ?? t.pub, state: t.state);
    _jkLive.add(jk[id]!);
  }

  @override
  Future<JkTable?> jkTable(int id) async => jk[id];
  @override
  Stream<JkTable> liveJkTable(int id) => _jkLive.stream.where((t) => t.id == id);

  @override
  Future<({int seat, int deal, List<Map<String, dynamic>> cards})?> jkHand(int id) async {
    final g = _jkGame[id], seat = jk[id]?.seats.indexOf(myId) ?? -1;
    if (g == null || seat < 0) return null;
    return (seat: seat, deal: _jkDeal[id]!, cards: [for (final c in g.phase == 'trump' ? g.first3[seat] : g.hands[seat]) cardJson(c)]);
  }

  @override
  Future<Map<String, dynamic>?> jkTick(int id) async {
    final g = _jkGame[id], t = jk[id];
    if (g == null || t == null) return null;
    final me = t.seats.indexOf(myId);
    if (g.phase == 'play' && g.win != null) {
      g.collect();
    } else if (g.phase == 'handover') {
      g.nextHand();
      _jkDeal[id] = _jkDeal[id]! + 1;
    } else if (g.cur >= 0 && g.cur != me) {
      final p = g.cur;
      switch (g.phase) {
        case 'trump':
          g.setTrump(g.botTrump(p));
        case 'bid':
          g.bid(p, g.botBid(p, 3));
        case 'play':
          final m = g.botPlay(p, 3);
          g.play(p, m.c, jm: m.jm, js: m.js);
      }
    } else {
      return jk[id]!.state;
    }
    _jkPut(id);
    return jk[id]!.state;
  }

  @override
  Future<({Map<String, dynamic> state, List<Map<String, dynamic>>? hand})> jkAct(int id, Map<String, dynamic> move) async {
    final g = _jkGame[id]!, seat = jk[id]!.seats.indexOf(myId);
    if (g.cur != seat) throw Exception('not_your_turn');
    calls.add('jk act ${move['k']}');
    switch (move['k']) {
      case 'trump':
        g.setTrump(move['s'] as String?);
      case 'bid':
        g.bid(seat, move['v'] as int);
      case 'card':
        final c = cardOf(move['c'] as Map);
        if (!g.legal(seat).contains(c)) throw Exception('bad_move');
        g.play(seat, c, jm: move['jm'] as String?, js: move['js'] as String?);
    }
    _jkPut(id);
    return (state: jk[id]!.state, hand: [for (final c in g.hands[seat]) cardJson(c)]);
  }

  @override
  Future<void> jkBack(int id) async {}

  @override
  Future<Map<String, dynamic>?> jkStart(int id) async {
    final t = jk[id]!;
    calls.add('jk start $id');
    const names = ['რეზო', 'სალომე', 'დათო', 'მარიამი'];
    _jkBots[id] = [for (var i = 0; i < 4; i++) t.seats[i] == null ? names[i] : null];
    _jkGame[id] = JokerGame.start(t.len, rng: Random(3));
    _jkDeal[id] = 1;
    _jkPut(id, status: 'play');
    return jk[id]!.state;
  }

  @override
  Future<int> jkQuick(String len) async {
    calls.add('jk quick $len');
    jk[70] = JkTable(id: 70, host: 'u2', len: len, seats: const ['u2', 'u1', null, null], pub: true, state: const {'srv': true});
    return 70;
  }

  @override
  Future<int> jkNew() async {
    final id = 50 + jk.length;
    calls.add('jk new $id');
    jk[id] = JkTable(id: id, host: myId, seats: [myId, null, null, null], state: const {'srv': true});
    return id;
  }

  @override
  Future<int> jkJoin(int id) async {
    final s = [...jk[id]!.seats];
    final i = s.indexOf(null);
    s[i] = myId;
    _jkSeats(id, s);
    return i;
  }

  @override
  Future<void> jkLeave(int id) async => _jkSeats(id, [for (final x in jk[id]!.seats) x == myId ? null : x]);

  @override
  Future<void> jkSet(int id, {String? len, bool? pub}) async {
    calls.add('jk set $id ${len ?? ''}${pub ?? ''}');
    _jkSeats(id, jk[id]!.seats, len: len, pub: pub);
  }

  @override
  Future<void> jkClose(int id) async {
    calls.add('jk close $id');
    jk.remove(id);
  }

  @override
  Future<int> jkInvite(int id, List<String> users) async {
    calls.add('jk invite $id ${users.join(',')}');
    return users.length;
  }

  @override
  Future<List<JkTable>> jkLobby() async => [for (final t in jk.values) if (t.pub && t.status == 'wait') t];
  @override
  Future<List<JkTable>> jkMine() async => [for (final t in jk.values) if (t.seats.contains(myId) && t.status != 'over') t];

  // the live map: გიორგი shares exactly and is live; მარიამ roughly, twenty minutes ago
  late final spots = <LiveSpot>[
    LiveSpot(userId: 'u2', lat: 41.7105, lng: 44.7932, acc: 8, speed: 4.2, audience: 'friends', updatedAt: DateTime.now().subtract(const Duration(seconds: 40)), friend: true),
    LiveSpot(
      userId: 'u3',
      lat: 41.64,
      lng: 41.63,
      acc: 1000,
      audience: 'public',
      approx: true,
      updatedAt: DateTime.now().subtract(const Duration(minutes: 20)),
      expiresAt: DateTime.now().add(const Duration(hours: 2)),
      friend: true,
    ),
  ];
  MyShare? share;
  int _tok = 0;

  @override
  Future<List<LiveSpot>> liveMap() async => [...spots];
  @override
  Future<MyShare?> myShare() async => share;
  @override
  Future<String> locToken() async {
    calls.add('loc token');
    return 'tok-${++_tok}';
  }

  @override
  Future<void> locStop() async {
    calls.add('loc stop');
    share = null;
  }

  @override
  Future<bool> amMinor() async => false;

  @override
  Future<({int coins, int reward})> gameResult(String game, bool win) async {
    calls.add('game $game ${win ? 'won' : 'lost'}');
    return (coins: 1210, reward: win ? 10 : 0);
  }

  final clipPosts = <Post>[];
  final storyList = <Story>[];

  @override
  Future<void> clipView(int postId) async => calls.add('clipview $postId');
  @override
  Future<Map<int, int>> clipCounts(List<int> ids) async => {for (final id in ids) if (id == 301) id: 1200 else if (id == 302) id: 15};
  @override
  Future<List<int>> trendingClips() async => [302, 301];
  int? pinned;
  @override
  Future<void> pinPost(int? postId) async {
    calls.add('pin ${postId ?? 'off'}');
    pinned = postId;
  }

  @override
  Future<List<Post>> clips({String? before, int limit = 12}) async => before == null ? [...clipPosts] : const [];
  @override
  Future<String> uploadVoice(String path) async {
    calls.add('voice $path');
    return 'https://t/voice-new.m4a';
  }

  @override
  Future<Media> uploadVideo(VideoReady v) async {
    calls.add('video ${v.w}x${v.h}');
    return Media(url: 'https://t/clip.mp4', type: 'video', w: v.w, h: v.h, poster: 'https://t/sunset.jpg', dur: v.dur);
  }

  @override
  Future<Post> createClip(String body, Media video) async {
    calls.add('clip $body');
    final p = Post(id: _id++, author: nino.id, ap: nino, createdAt: DateTime.now(), cursor: '', body: body, media: [video]);
    clipPosts.insert(0, p);
    return p;
  }

  @override
  Future<List<Story>> stories() async => [...storyList];
  @override
  Future<void> storySeen(int id) async => calls.add('seen $id');
  @override
  Future<String> uploadStoryPhoto(PreparedPhoto p) async {
    calls.add('story photo');
    return 'https://t/hills.jpg';
  }

  @override
  Future<void> addStory(String url, {bool video = false, int? postId, bool close = false, Map<String, dynamic>? poll, List<Map<String, dynamic>>? stickers}) async {
    calls.add('story $url${postId == null ? '' : ' post $postId'}${close ? ' close' : ''}${poll != null ? ' poll ${(poll['opts'] as List).join('/')}' : ''}'
        '${stickers != null && stickers.isNotEmpty ? ' stickers ${stickers.map((x) => x['t']).join(',')}' : ''}');
    storyList.add(Story(id: _id++, author: nino.id, url: url, createdAt: DateTime.now(), video: video));
  }

  @override
  Future<void> deleteStory(int id) async {
    calls.add('unstory $id');
    storyList.removeWhere((s) => s.id == id);
  }

  @override
  Future<void> reactStory(Story s, String emoji) async => calls.add('story react ${s.id} $emoji');
  @override
  Future<void> replyStory(Story s, String text) async => calls.add('story reply ${s.id} $text');
  @override
  Future<List<StoryWatcher>> storyViewers(int id) async => [StoryWatcher(giorgi.id, '❤️'), StoryWatcher(mariam.id, null)];

  // ---- the bell, the settings, the profile row ----

  late final noteList = () {
    final now = DateTime.now();
    Notif n(int id, String? who, String kind, Map<String, dynamic> ref, int min, {bool read = true}) =>
        Notif(id: id, actor: who, kind: kind, ref: ref, read: read, createdAt: now.subtract(Duration(minutes: min)));
    return [
      n(71, giorgi.id, 'react', {'post': 106, 'emoji': '❤️'}, 4, read: false),
      n(70, mariam.id, 'comment', {'post': 106, 'text': 'რა მაგარია! სად გადაიღე?'}, 18, read: false),
      n(69, tamar.id, 'friend_req', {}, 60, read: false),
      n(68, luka.id, 'mention', {'post': 103, 'text': '@nino.beridze შენ რას იტყვი?'}, 60 * 3),
      n(67, null, 'verified', {}, 60 * 26),
      n(66, ana.id, 'birthday', {}, 60 * 30),
      n(65, dato.id, 'jk_invite', {'table': 7}, 60 * 50),
      n(64, null, 'weekly', {'likes': 48, 'comments': 5, 'friends': 3, 'visits': 12, 'views': 0, 'posts': 2}, 60 * 70),
    ];
  }();

  @override
  Future<List<Notif>> notes({DateTime? before}) async => before == null ? [...noteList] : const [];
  @override
  Future<void> notesRead(List<int> ids, {bool read = true}) async => calls.add('${read ? 'read' : 'unread'} ${ids.join(',')}');
  @override
  Future<void> deleteNotes(List<int> ids) async {
    calls.add('note del ${ids.join(',')}');
    noteList.removeWhere((n) => ids.contains(n.id));
  }
  @override
  Future<void> allNotesRead() async => calls.add('read all');
  @override
  Future<int> unreadNotes({DateTime? since}) async => noteList.where((n) => !n.read && (since == null || n.createdAt.isAfter(since))).length;

  /// my row as the server keeps it; the settings write into it
  final me = <String, dynamic>{
    'id': nino.id,
    'name': nino.name,
    'surname': nino.surname,
    'username': nino.username,
    'city': nino.city,
    'hue': nino.hue,
    'bio': 'ქუთაისელი, ვსწავლობ თბილისში 📚',
    'coins': nino.coins,
    'birthday': '1999-04-12',
    'home_region': 'იმერეთი',
    'home_place': 'წყალტუბო',
    'abroad': '',
    'is_business': false,
    'dating': false,
    'privacy': <String, dynamic>{'dm': 'all'},
    'notif': <String, dynamic>{
      'off': {'promo': true},
      'quiet': {'on': true, 'from': 23, 'to': 8, 'tz': 'Asia/Tbilisi'},
    },
  };

  /// a write that fails like a taken @name
  Object? updateFail;

  @override
  Future<Map<String, dynamic>> mySettings() async => {...me};
  @override
  Future<void> updateMe(Map<String, dynamic> fields) async {
    if (updateFail != null) throw updateFail!;
    calls.add('me ${fields.keys.join(',')}');
    me.addAll(fields);
  }

  final blockedIds = [nika.id];
  @override
  Future<List<String>> blocked() async => [...blockedIds];
  @override
  Future<void> unblock(String uid) async {
    calls.add('unblock $uid');
    blockedIds.remove(uid);
  }

  // ---- the profile ----

  @override
  Future<int> mutualFriends(String uid) async => uid == giorgi.id ? 12 : 3;
  @override
  Future<void> visit(String uid) async => calls.add('visit $uid');
  @override
  Future<JokerLine?> jokerLine(String uid) async => switch (uid) {
        'u2' => const JokerLine(rating: 1640, games: 38, wins: 17),
        'u1' => const JokerLine(games: 12, wins: 5),
        _ => null,
      };

  @override
  Future<List<(String, DateTime)>> badges(String uid) async {
    final d = DateTime.now().subtract(const Duration(days: 20));
    return switch (uid) {
      'u1' => [('post1', d), ('friends10', d.add(const Duration(days: 3))), ('star', d.add(const Duration(days: 9)))],
      'u2' => [('post1', d), ('verified', d), ('master', d.add(const Duration(days: 5)))],
      _ => const [],
    };
  }

  @override
  Future<List<String>> checkBadges() async {
    calls.add('check badges');
    return const [];
  }

  final hlList = <String, List<Highlight>>{
    'u2': const [Highlight(id: 1, title: 'მთები', cover: 'https://t/hills.jpg'), Highlight(id: 2, title: 'ზღვა', cover: 'https://t/sea.jpg')],
    'u1': const [Highlight(id: 3, title: 'ქუთაისი')],
  };
  @override
  Future<List<Highlight>> highlights(String uid) async => [...?hlList[uid]];
  @override
  Future<List<Story>> highlightItems(int id) async => [
        Story(id: 410 + id, itemId: 70 + id, author: '', url: 'https://t/hills.jpg', createdAt: DateTime.now().subtract(const Duration(days: 30)), seen: true),
        Story(id: 420 + id, itemId: 80 + id, author: '', url: 'https://t/sea.jpg', createdAt: DateTime.now().subtract(const Duration(days: 29)), seen: true),
      ];
  @override
  Future<int> newHighlight(String title, int pos) async {
    calls.add('new highlight $title');
    return 9;
  }

  @override
  Future<bool> addToHighlight(int highlight, int story) async {
    calls.add('keep $story in $highlight');
    return true;
  }

  @override
  Future<void> removeHighlightItem(int itemId) async => calls.add('unkeep $itemId');
  @override
  Future<void> renameHighlight(int id, String title) async => calls.add('rename highlight $id $title');
  @override
  Future<void> deleteHighlight(int id) async => calls.add('delete highlight $id');

  @override
  Future<List<Story>> myStories() async => [
        ...storyList.where((x) => x.author == nino.id),
        Story(id: 450, author: nino.id, url: 'https://t/food.jpg', createdAt: DateTime.now().subtract(const Duration(days: 12)), seen: true),
        Story(id: 451, author: nino.id, url: 'https://t/sea.jpg', createdAt: DateTime.now().subtract(const Duration(days: 40)), seen: true),
      ];

  @override
  Future<List<Album>> albums(String uid) async => [for (final r in albumRows.values) if (r['owner'] == uid) _album(r)];

  @override
  Future<Map<String, dynamic>?> cv(String uid) async => uid == giorgi.id
      ? {
          'headline': 'ფოტოგრაფი',
          'summary': 'ვიღებ ქორწილებს, ბუნებას და რეკლამას.',
          'experience': [
            {'a': 'ფოტოგრაფი', 'b': 'სტუდია „კადრი“', 'c': '2021–'},
          ],
          'education': [
            {'a': 'თსუ', 'b': 'ჟურნალისტიკა', 'c': '2016–2020'},
          ],
          'skills': ['Lightroom', 'სტუდიური შუქი'],
          'languages': ['ქართული', 'ინგლისური'],
          'phone': '+995 555 12 34 56',
          'visible': true,
        }
      : (uid == myId ? savedCv : null);

  @override
  Future<List<String>> friendsOf(String uid) async => uid == giorgi.id ? [nino.id, mariam.id, luka.id] : [for (final r in _rels) if (r.accepted) r.otherThan(uid)];

  @override
  Future<List<Post>> saved({int? folder}) async {
    calls.add('saved ${folder ?? 'all'}');
    return folder == null ? _posts.where((p) => p.id == 101 || p.id == 103).toList() : const [];
  }

  final folderList = <(int, String)>[(1, 'კონსპექტები')];
  @override
  Future<List<(int, int?)>> savedItems() async => [(101, null), (103, null)];
  @override
  Future<List<(int, String)>> saveFolders() async => [...folderList];

  @override
  Future<List<Visit>> guests() async => [
        Visit(giorgi.id, DateTime.now().subtract(const Duration(minutes: 10))),
        Visit(mariam.id, DateTime.now().subtract(const Duration(hours: 3))),
      ];
  @override
  Future<int> guestsSince(DateTime since) async => 2;

  @override
  Future<List<GiftGot>> giftsGot() async => [
        GiftGot('🌹', giorgi.id, DateTime.now().subtract(const Duration(days: 1))),
        GiftGot('☕', luka.id, DateTime.now().subtract(const Duration(days: 4))),
      ];

  @override
  Future<int> sendGift(String uid, String emoji) async {
    calls.add('gift $uid $emoji');
    return 12400;
  }

  @override
  Future<({int coins, Map<String, Map<String, int>> gifts})> postGift(int postId, String emoji, int idx) async {
    calls.add('pgift $postId $emoji $idx');
    final p = _posts.firstWhere((x) => x.id == postId);
    final g = {for (final e in p.gifts.entries) e.key: {...e.value}};
    (g['$idx'] ??= {})[emoji] = (g['$idx']![emoji] ?? 0) + 1;
    return (coins: 12000, gifts: g);
  }

  @override
  Future<List<Map<String, dynamic>>> postGifts(int postId) async => [
        {'u': mariam.id, 'e': '🌹', 'c': 100, 'i': 0, 'at': DateTime.now().subtract(const Duration(minutes: 5)).toIso8601String()},
      ];

  /// films for the films' pages
  final filmRows = <Map<String, dynamic>>[
    {'id': 1, 'title': 'ფიროსმანი', 'original_title': 'Pirosmani', 'year': 1969, 'genres': ['დრამა', 'ბიოგრაფიული', 'ქართული'], //
      'description': 'მხატვარ ნიკო ფიროსმანაშვილის ცხოვრება: თბილისის დუქნები, სიღარიბე და დიდი ხელოვნება.', 'video_url': 'https://t/film1.mp4',
      'duration_min': 85, 'age': '12+', 'country': 'საქართველო', 'director': 'გიორგი შენგელაია', 'cast_names': 'ავთანდილ ვარაზი', 'lang': 'ქართული',
      'featured': true, 'hidden': false, 'views': 120, 'rating': 4.6, 'ratings': 31, 'poster_url': 'https://t/hills.jpg', 'backdrop_url': 'https://t/sunset.jpg'},
    {'id': 2, 'title': 'მიმინო', 'year': 1977, 'genres': ['კომედია', 'ქართული'], 'description': 'ვალიკო მიზანდარი დიდ ავიაციაზე ოცნებობს.', //
      'video_url': 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', 'duration_min': 97, 'age': '6+', 'featured': true, 'hidden': false, 'views': 340,
      'rating': 4.9, 'ratings': 88, 'backdrop_url': 'https://t/sea.jpg'},
    {'id': 3, 'title': 'კოსმოსური თავგადასავალი', 'year': 2021, 'genres': ['ანიმაცია', 'საოჯახო'], 'video_url': 'https://t/film3.mp4', //
      'duration_min': 92, 'age': '0+', 'featured': false, 'hidden': false, 'views': 75, 'rating': 4.1, 'ratings': 12},
  ];
  final filmWl = <int>{1};
  final filmProg = <Map<String, dynamic>>[
    {'film_id': 2, 'pos_sec': 1800, 'dur_sec': 5820, 'updated_at': DateTime.now().toUtc().toIso8601String()},
  ];

  @override
  Future<List<Map<String, dynamic>>> films() async => [for (final f in filmRows) {...f}];

  @override
  Future<Map<String, dynamic>?> film(int id) async => filmRows.where((f) => f['id'] == id).firstOrNull;

  @override
  Future<List<Map<String, dynamic>>> filmProgress() async => filmProg;

  @override
  Future<void> saveFilmProgress(int id, int pos, int dur) async => calls.add('fprog $id $pos');

  @override
  Future<List<int>> filmWatchlist() async => [...filmWl];

  @override
  Future<Map<int, int>> filmMyRatings() async => {};

  @override
  Future<void> filmWatch(int id, bool on) async {
    calls.add('fwatch $id $on');
    on ? filmWl.add(id) : filmWl.remove(id);
  }

  @override
  Future<void> filmRate(int id, int stars) async => calls.add('frate $id $stars');

  @override
  Future<void> filmView(int id) async => calls.add('fview $id');

  @override
  Future<Map<String, dynamic>> saveFilm(int? id, Map<String, dynamic> row) async {
    calls.add('fsave ${id ?? 'new'} ${row['title']}');
    final r = {...row, 'id': id ?? 99, 'views': 0, 'ratings': 0};
    filmRows.insert(0, r);
    return r;
  }

  @override
  Future<void> deleteFilm(int id) async => calls.add('fdel $id');

  final langBest = <String, int>{'de-1': 80};

  @override
  Future<List<Map<String, dynamic>>> langLessons(String lang) async => [];

  @override
  Future<({Map<String, int> best, Map<String, dynamic>? stats})> langMine() async {
    final d = DateTime.now().toUtc().add(const Duration(hours: 4)), day = '${d.year}-${'${d.month}'.padLeft(2, '0')}-${'${d.day}'.padLeft(2, '0')}';
    return (best: {...langBest}, stats: <String, dynamic>{'xp': 140, 'week_xp': 0, 'week_start': null, 'streak': 3, 'best_streak': 5, 'last_day': day});
  }

  @override
  Future<Map<String, dynamic>> langDone(String lesson, String lang, int score) async {
    calls.add('langdone $lesson $lang $score');
    langBest[lesson] = score;
    return {'gain': 10 + score ~/ 10, 'xp': 160, 'week_xp': 20, 'streak': 4, 'best_streak': 5};
  }

  @override
  Future<List<Map<String, dynamic>>> langBoard() async => [
        {'user_id': mariam.id, 'week_xp': 120, 'streak': 6},
        {'user_id': 'u1', 'week_xp': 40, 'streak': 3},
      ];

  @override
  Future<void> saveLangLesson(int? id, Map<String, dynamic> row) async => calls.add('lsave ${id ?? 'new'} ${row['title']}');

  @override
  Future<void> deleteLangLesson(int id) async => calls.add('ldel $id');

  @override
  Future<int> adminCoins(String uid, int amount, String note) async {
    calls.add('coins $uid $amount $note');
    return 1000 + amount;
  }

  Map<String, dynamic> daily = {
    'day': '2026-12-01',
    'tasks': [
      {'k': 'post', 'title': 'დაწერე პოსტი', 'goal': 1, 'have': 1, 'xp': 30, 'done': true},
      {'k': 'react', 'title': 'მოიწონე 5 პოსტი', 'goal': 5, 'have': 2, 'xp': 10, 'done': false},
      {'k': 'lesson', 'title': 'გაიარე ენის ერთი გაკვეთილი', 'goal': 1, 'have': 0, 'xp': 30, 'done': false},
    ],
    'fresh': <String>[], 'bonus': 50, 'all': false, 'xp': 340, 'days': 12, 'best': 9, 'streak': 6, 'today': true,
    'week': [true, false, true, true, true, true, true],
  };

  @override
  Future<Map<String, dynamic>> dailyTasks() async => daily;

  @override
  Future<List<Map<String, dynamic>>> dailyBoard() async => [
        {'user_id': mariam.id, 'streak': 14, 'xp': 820},
        {'user_id': nino.id, 'streak': 6, 'xp': 340},
      ];

  final hits = <String>[];
  @override
  Future<void> hit(String page) async => hits.add(page);

  @override
  Future<int> adminWarn(String uid, String reason, {int? report}) async {
    calls.add('warn $uid $reason ${report ?? ''}');
    return 2;
  }

  @override
  Future<List<Map<String, dynamic>>> userWarnings(String uid) async => [
        {'reason': 'სპამი ან რეკლამა', 'created_at': DateTime.now().subtract(const Duration(days: 2)).toIso8601String()},
      ];

  @override
  Future<Map<String, int>> warningCounts(List<String> uids) async => {for (final u in uids) u: 1};

  @override
  Future<Map<String, dynamic>> adminTraffic({int days = 14}) async => {
        'days': [
          for (var i = 0; i < days; i++)
            {'d': DateTime(2026, 11, 18 + i).toIso8601String().substring(0, 10), 'active': 20 + i * 3, 'users': i % 4, 'views': 200 + i * 25, 'daily': 5 + i},
        ],
        'pages': [
          {'p': 'home', 'n': 900},
          {'p': 'chats', 'n': 410},
          {'p': 'langs', 'n': 220},
        ],
        'back': 7, 'joined': 11, 'streaks': 4, 'warnings': 1,
      };

  @override
  Future<List<Map<String, dynamic>>> searchFilms(String q) async => [
        for (final f in await films())
          if ('${f['title']}'.toLowerCase().contains(q.toLowerCase())) f,
      ];

  @override
  Future<int> createAd(int postId, int budget) async {
    calls.add('ad $postId $budget');
    return 12450 - budget;
  }

  @override
  Future<void> report(String type, String id, String reason) async => calls.add('report $type $id $reason');

  @override
  Future<void> block(String uid) async {
    calls.add('block $uid');
    blockedIds.add(uid);
    _rels = _rels.where((r) => r.requester != uid && r.addressee != uid).toList();
  }

  final closeIds = <String>{'u2'};
  @override
  Future<List<String>> closeFriends() async => [...closeIds];
  @override
  Future<void> setClose(String uid, bool on) async {
    calls.add('close $uid $on');
    on ? closeIds.add(uid) : closeIds.remove(uid);
  }

  @override
  Future<List<Post>> drafts() async => [
        _p(150, nino, DateTime.now().subtract(const Duration(hours: 5)), 'ხვალ ქუთაისში ვიქნები, ვინ ხართ? (დრაფტი)', const []),
      ];
  @override
  Future<void> publishNow(int postId) async => calls.add('publish $postId');

  @override
  Future<void> schedulePost(int postId, DateTime at) async => calls.add('plan $postId');

  @override
  Future<void> renameFolder(int id, String name) async {
    calls.add('rename folder $id $name');
    final i = folderList.indexWhere((f) => f.$1 == id);
    if (i >= 0) folderList[i] = (id, name);
  }

  @override
  Future<void> deleteFolder(int id) async {
    calls.add('delete folder $id');
    folderList.removeWhere((f) => f.$1 == id);
  }

  @override
  Future<int> gradePhoto(int postId, String grade) async {
    calls.add('grade $postId $grade');
    return grade == '5+' ? 50 : 0;
  }

  @override
  Future<void> banUser(String uid) async => calls.add('ban $uid');

  @override
  Future<List<(String, int, int, int)>> gameRatings(String uid) async => uid == giorgi.id ? const [('nardi', 1620, 40, 25), ('chess', 1480, 10, 4)] : const [];

  @override
  Future<int> sendCard(String uid, Map<String, dynamic> card) async {
    calls.add('card $uid ${card['d']} ${card['to']}');
    final conv = _chats.where((c) => c.other == uid).firstOrNull?.convId ?? 1;
    await send(conv, body: '🎉 მისალოცი ბარათი', media: {'card': card});
    return conv;
  }

  // ---- coins ----

  String? lastBonus;
  int bonusStreak = 2;

  @override
  Future<Map<String, dynamic>> myCoins() async {
    final now = DateTime.now().toUtc().add(const Duration(hours: 4));
    final today = now.toIso8601String().substring(0, 10), yest = now.subtract(const Duration(days: 1)).toIso8601String().substring(0, 10);
    return {
      'coins': me['coins'],
      'rate': 10000,
      'today': 35,
      'daily_max': 150,
      'by': {'post': 20, 'comment': 15},
      'done': ['avatar'],
      'promo': false,
      'day': today,
      'last_bonus': lastBonus ?? yest,
      'streak': bonusStreak,
      'plus_cost': 50,
    };
  }

  @override
  Future<List<Map<String, dynamic>>> coinRules() async => const [
        {'action': 'post', 'page': 'home', 'label': 'პოსტის დაწერა', 'amount': 10, 'day_cap': 30, 'active': true},
        {'action': 'comment', 'page': 'home', 'label': 'კომენტარი', 'amount': 5, 'day_cap': 25, 'active': true},
        {'action': 'avatar', 'page': 'me', 'label': 'პროფილის ფოტო', 'hint': 'ერთხელ', 'amount': 50, 'once': true, 'active': true},
        {'action': 'story', 'page': 'stories', 'label': 'ისტორიის დადება', 'amount': 5, 'day_cap': 15, 'active': true},
      ];

  @override
  Future<List<Map<String, dynamic>>> coinLog() async => [
        {'label': 'პოსტის დაწერა', 'amount': 10, 'n': 2, 'created_at': DateTime.now().subtract(const Duration(hours: 2)).toUtc().toIso8601String()},
        {'label': 'საჩუქარი', 'amount': -300, 'created_at': DateTime.now().subtract(const Duration(days: 1)).toUtc().toIso8601String()},
      ];

  @override
  Future<Map<String, dynamic>> dailyBonus() async {
    calls.add('bonus');
    lastBonus = DateTime.now().toUtc().add(const Duration(hours: 4)).toIso8601String().substring(0, 10);
    bonusStreak++;
    me['coins'] = (me['coins'] as int) + 5;
    return {'coins': me['coins'], 'got': 5, 'streak': bonusStreak};
  }

  // ---- albums ----

  final albumRows = <int, Map<String, dynamic>>{
    1: {'id': 1, 'owner': 'u2', 'title': 'სვანეთი 2026', 'about': 'ლაშქრობა უშგულამდე', 'audience': 'friends', 'photos': 2},
    2: {'id': 2, 'owner': 'u1', 'title': 'ნინოს დაბადების დღე', 'about': null, 'audience': 'members', 'photos': 1},
  };
  final albumPics = <int, List<Map<String, dynamic>>>{
    1: [
      {'id': 11, 'added_by': 'u2', 'url': 'https://t/hills.jpg', 'md': 'https://t/hills.jpg', 'sm': 'https://t/hills.jpg', 'created_at': DateTime.now().subtract(const Duration(days: 3)).toUtc().toIso8601String()},
      {'id': 12, 'added_by': 'u1', 'url': 'https://t/sea.jpg', 'md': 'https://t/sea.jpg', 'sm': 'https://t/sea.jpg', 'created_at': DateTime.now().subtract(const Duration(days: 2)).toUtc().toIso8601String()},
    ],
    2: [
      {'id': 21, 'added_by': 'u1', 'url': 'https://t/food.jpg', 'md': 'https://t/food.jpg', 'sm': 'https://t/food.jpg', 'created_at': DateTime.now().subtract(const Duration(days: 1)).toUtc().toIso8601String()},
    ],
  };
  final albumPeople = <int, List<String>>{
    1: ['u1', 'u3'],
    2: ['u4'],
  };
  var _albumId = 10, _albumPic = 100;

  Album _album(Map<String, dynamic> r) => Album(
        id: r['id'] as int,
        owner: '${r['owner']}',
        title: '${r['title']}',
        cover: albumPics[r['id']]?.firstOrNull?['sm'] as String?,
        photos: albumPics[r['id']]?.length ?? 0,
        updatedAt: DateTime.now().subtract(Duration(days: r['id'] as int)),
      );

  @override
  Future<(List<Album>, List<Album>, List<Album>)> albumsPage() async {
    final all = albumRows.values.map(_album).toList();
    return (
      all.where((a) => a.owner == myId).toList(),
      all.where((a) => a.owner != myId && (albumPeople[a.id] ?? const []).contains(myId)).toList(),
      all.where((a) => a.owner != myId && !(albumPeople[a.id] ?? const []).contains(myId)).toList(),
    );
  }

  @override
  Future<Map<String, dynamic>?> album(int id) async => albumRows[id] == null ? null : {...albumRows[id]!, 'photos': albumPics[id]?.length ?? 0};
  @override
  Future<List<Map<String, dynamic>>> albumPhotos(int id) async => [...?albumPics[id]];
  @override
  Future<List<String>> albumMembers(int id) async => [...?albumPeople[id]];
  @override
  Future<bool> albumCanAdd(int id) async => albumRows[id]?['owner'] == myId || (albumPeople[id] ?? const []).contains(myId);

  @override
  Future<int> createAlbum(String title, String? about, String audience) async {
    final id = ++_albumId;
    calls.add('album new $title $audience');
    albumRows[id] = {'id': id, 'owner': myId, 'title': title, 'about': about, 'audience': audience, 'photos': 0};
    return id;
  }

  @override
  Future<void> updateAlbum(int id, String title, String? about, String audience) async {
    calls.add('album edit $id $title');
    albumRows[id] = {...albumRows[id]!, 'title': title, 'about': about, 'audience': audience};
  }

  @override
  Future<void> deleteAlbum(int id) async {
    calls.add('album delete $id');
    albumRows.remove(id);
  }

  @override
  Future<Map<String, dynamic>> addAlbumPhoto(int id, Media m) async {
    calls.add('album photo $id');
    final row = {'id': ++_albumPic, 'added_by': myId, 'url': m.url, 'md': m.md ?? m.url, 'sm': m.sm ?? m.url, 'created_at': DateTime.now().toUtc().toIso8601String()};
    (albumPics[id] ??= []).insert(0, row);
    return row;
  }

  @override
  Future<void> deleteAlbumPhoto(int photoId) async {
    calls.add('album photo delete $photoId');
    for (final l in albumPics.values) {
      l.removeWhere((r) => r['id'] == photoId);
    }
  }

  @override
  Future<void> inviteToAlbum(int id, List<String> uids) async {
    calls.add('album invite $id ${uids.join(',')}');
    (albumPeople[id] ??= []).addAll(uids);
  }

  @override
  Future<void> removeFromAlbum(int id, String uid) async {
    calls.add('album remove $id $uid');
    albumPeople[id]?.remove(uid);
  }

  // ---- CV, education ----

  Map<String, dynamic>? savedCv;
  @override
  Future<void> saveCv(Map<String, dynamic> cv) async {
    calls.add('cv ${cv['headline']}');
    savedCv = cv;
  }

  @override
  Future<List<int>> joinEduGroups() async {
    calls.add('edu groups');
    return const [5, 6];
  }

  @override
  Future<List<Profile>> classmates(String k, String key) async {
    calls.add('mates $k $key');
    if (k != 'school') return const [];
    Profile with_(Profile p, int y1, String cls) => Profile(
          id: p.id,
          name: p.name,
          surname: p.surname,
          username: p.username,
          city: p.city,
          hue: p.hue,
          edu: [
            {'k': 'school', 'n': '41-ე საჯარო სკოლა', 'c': 'ქუთაისი', 'y1': y1, 'cls': cls, 'key': key},
          ],
        );
    return [with_(tamar, 2017, 'ა'), with_(luka, 2015, 'ბ')];
  }

  // ---- family tree, surnames ----

  final kinRows = <Map<String, dynamic>>[
    {'id': 1, 'owner': 'u1', 'anchor': null, 'relative': null, 'name': 'მანანა ბერიძე', 'relation': 'parent', 'sex': 'f', 'born': 1968, 'died': null, 'status': 'ok'},
    {'id': 2, 'owner': 'u1', 'anchor': 1, 'relative': null, 'name': 'ვახტანგ ბერიძე', 'relation': 'parent', 'sex': 'm', 'born': 1940, 'died': 2015, 'status': 'ok'},
    {'id': 3, 'owner': 'u1', 'anchor': null, 'relative': 'u4', 'name': null, 'relation': 'sibling', 'sex': 'm', 'born': null, 'died': null, 'status': 'pending'},
  ];
  final kinPend = <Map<String, dynamic>>[
    {'id': 50, 'owner': 'u3', 'relation': 'sibling'},
  ];
  var _kinId = 20;

  @override
  Future<List<Map<String, dynamic>>> kinOf(String uid) async => [for (final r in kinRows) if (r['owner'] == uid) {...r}];
  @override
  Future<List<Map<String, dynamic>>> kinRequests() async => [...kinPend];
  @override
  Future<void> addKin(Map<String, dynamic> row) async {
    calls.add('kin ${row['relation']} ${row['relative'] ?? row['name']}');
    kinRows.add({'id': ++_kinId, 'owner': myId, 'status': row['relative'] != null ? 'pending' : 'ok', 'name': null, 'relative': null, 'sex': null, 'born': null, 'died': null, ...row});
  }

  @override
  Future<void> updateKin(int id, Map<String, dynamic> fields) async {
    calls.add('kin edit $id ${fields['name']}');
    final r = kinRows.firstWhere((x) => x['id'] == id);
    r.addAll(fields);
  }

  @override
  Future<void> deleteKin(int id) async {
    calls.add('kin delete $id');
    final gone = {id};
    var grew = true;
    while (grew) {
      grew = false;
      for (final r in kinRows) {
        if (gone.contains(r['anchor']) && gone.add(r['id'] as int)) grew = true;
      }
    }
    kinRows.removeWhere((r) => gone.contains(r['id']));
  }

  @override
  Future<void> respondKin(int id, bool accept) async {
    calls.add('kin answer $id $accept');
    kinPend.removeWhere((r) => r['id'] == id);
  }

  @override
  Future<List<Profile>> surnamePeople(String s) async => everyone.where((p) => p.surname == s || (p.id == myId && me['surname'] == s)).toList();
  int? surnameGroupId;
  @override
  Future<int?> surnameGroup(String s) async => surnameGroupId;
  @override
  Future<int> joinSurnameGroup() async {
    calls.add('surname group');
    return surnameGroupId ??= 77;
  }

  // ---- verification ----

  String? verifyState;
  @override
  Future<String?> verification() async => verifyState;
  @override
  Future<void> requestVerification(Uint8List selfie) async {
    calls.add('verify ${selfie.length}');
    verifyState = 'pending';
  }

  // ---- the home page ----

  Map<String, dynamic> settings = {};
  @override
  Future<Map<String, dynamic>> appSettings() async => settings;

  Map<String, int> svcCounts = {'albums': 2, 'groups': 14, 'events': 3, 'rooms': 2, 'jobs': 9, 'places': 31};
  @override
  Future<Map<String, int>> serviceCounts() async => svcCounts;

  final tagF = <String>{};
  @override
  Future<Set<String>> tagFollows() async => {...tagF};
  @override
  Future<void> followTags(List<String> tags, bool on) async {
    calls.add('tags ${on ? '+' : '-'}${tags.join(',')}');
    if (on) {
      tagF.addAll(tags);
    } else {
      tagF.removeAll(tags);
    }
  }

  @override
  Future<List<Post>> feedTagged(List<String> tags, {int limit = 5}) async =>
      [..._posts, ..._orig.values].where((p) => p.tags.any(tags.contains)).take(limit).toList();

  /// posts not in the feed (memories from earlier years)
  final oldPosts = <int, Post>{};

  /// one of my posts from this day [years] ago, among today's memories
  void memory(int id, int years, String body) {
    final n = DateTime.now();
    oldPosts[id] = _p(id, nino, DateTime(n.year - years, n.month, n.day, 10), body, const []);
    memoryIds.add(id);
  }
  @override
  Future<List<Post>> postsByIds(List<int> ids) async => [
        for (final id in ids)
          if (_posts.where((p) => p.id == id).firstOrNull ?? clipPosts.where((p) => p.id == id).firstOrNull ?? oldPosts[id] ?? _orig[id] case final p?) p,
      ];

  final promoRows = <Map<String, dynamic>>[];
  @override
  Future<List<Map<String, dynamic>>> promos() async => [...promoRows];
  @override
  Future<void> promoHit(int id, {bool click = false}) async => calls.add('promo $id${click ? ' click' : ''}');

  /// paid posts: the ad's id and the post's
  final adRows = <(int, int)>[];
  @override
  Future<List<(int, Post)>> adPosts() async => [
        for (final (ad, pid) in adRows)
          if (_posts.where((p) => p.id == pid).firstOrNull ?? _orig[pid] case final p?) (ad, p),
      ];
  @override
  Future<void> adImpression(int adId) async => calls.add('ad $adId');

  final bdays = <Map<String, dynamic>>[];
  @override
  Future<List<Map<String, dynamic>>> friendBirthdays() async => [...bdays];

  final memoryIds = <int>[];
  @override
  Future<List<int>> myMemories() async => [...memoryIds];

  int fsPeople = 2;
  bool fsPosted = true;
  @override
  Future<(int, bool)> firstStepsCounts() async => (fsPeople, fsPosted);

  int? welcome;
  @override
  Future<int?> welcomeGift() async => welcome;

  @override
  Future<Map<String, int>> inviteRules() async => const {'welcome': 100, 'invite': 50};
  @override
  Future<(int, int)> referrals() async => (3, 2);

  // ---------- posts: sharing, editing, comments, tags, search ----------
  final liked = <int>{3};
  @override
  Future<Map<int, (int, int?)>> repostStats(List<int> ids) async => {for (final i in ids) i: i == 101 ? (3, null) : (0, null)};
  @override
  Future<int> repost(int postId) async {
    calls.add('repost $postId');
    return _id++;
  }

  @override
  Future<void> unrepost(int repostId) async => calls.add('unrepost $repostId');
  @override
  Future<Post> updatePost(int id, String body, {List<Media>? media, int? placeId, bool setPlace = false}) async {
    calls.add('edit $id $body ${media?.length}${setPlace ? ' place $placeId' : ''}');
    final old = _posts.firstWhere((p) => p.id == id);
    final n = Post(id: id, author: old.author, ap: old.ap, createdAt: old.createdAt, cursor: old.cursor, body: body, media: media ?? old.media, poll: old.poll, edited: true, repostOf: old.repostOf, tags: old.tags);
    n.original = old.original;
    _posts[_posts.indexOf(old)] = n;
    return n;
  }

  @override
  Future<void> modHide(String type, int id, bool hidden) async => calls.add('modhide $type $id $hidden');
  @override
  Future<void> saveToFolder(int postId, int? folder) async => calls.add('folder $postId $folder');
  @override
  Future<(int, String)> newFolder(String name) async {
    calls.add('newfolder $name');
    return (77, name);
  }

  @override
  Future<(String, String?)> translate(String text, String source, String target) async {
    calls.add('translate $source');
    return ('ნათარგმნი: $text', source);
  }

  @override
  Future<Set<int>> commentLikes(List<int> ids) async => {...liked.where(ids.contains)};
  @override
  Future<void> likeComment(int id, bool on) async {
    calls.add('clike $id $on');
    on ? liked.add(id) : liked.remove(id);
  }

  @override
  Future<void> deleteComment(int id) async {
    calls.add('cdel $id');
    for (final l in _comments.values) {
      final gone = {id};
      for (var k = 0; k < 3; k++) {
        gone.addAll([for (final c in l) if (c.parentId != null && gone.contains(c.parentId)) c.id]);
      }
      l.removeWhere((c) => gone.contains(c.id));
    }
  }

  @override
  Future<List<Profile>> mentionPeople(String prefix) async => everyone.where((p) => p.id != nino.id && (p.username ?? '').startsWith(prefix)).take(6).toList();
  @override
  Future<Profile?> personByUsername(String username) async => everyone.where((p) => p.username == username).firstOrNull;
  @override
  Future<List<Post>> postsTagged(String tag, {int limit = 40}) async => _posts.where((p) => p.tags.contains(tag)).toList();
  @override
  Future<List<(String, int)>> trendingTags() async => const [('საქართველო', 12), ('მთა', 7), ('ზამთარი', 4)];
  @override
  Future<List<Post>> searchPosts(String q) async => _posts.where((p) => p.body.contains(q)).toList();
  @override
  Future<List<Map<String, dynamic>>> searchPages(String q) async => [
        for (final g in const [
          {'id': 1, 'name': 'Peera სიახლეები', 'kind': 'channel', 'hue': 200, 'verified': true, 'category': 'სიახლეები'},
          {'id': 2, 'name': 'მთის ამბები', 'kind': 'business', 'hue': 120, 'category': 'ტურიზმი'},
        ])
          if ('${g['name']}'.contains(q)) g,
      ];
  @override
  Future<List<Map<String, dynamic>>> searchGroups(String q) async => [
        for (final g in const [
          {'id': 5, 'name': 'მთის მოყვარულები', 'hue': 150, 'is_private': false, 'description': 'ლაშქრობები ყოველ შაბათს'},
          {'id': 6, 'name': 'თსუ სტუდენტები', 'hue': 30, 'is_private': true},
        ])
          if ('${g['name']}'.contains(q)) g,
      ];
  @override
  Future<List<Map<String, dynamic>>> findPlaces(String q, {double? lat, double? lng}) async => [
        for (final p in const [
          {'id': 9, 'name': 'ჯვრის მონასტერი', 'kind': 'sight', 'city': 'მცხეთა', 'km': 12.4},
          {'id': 10, 'name': 'ფაბრიკა', 'kind': 'cafe', 'city': 'თბილისი', 'km': 0.8},
        ])
          if (q.isEmpty || '${p['name']}'.contains(q)) p,
      ];

  // ---------- chat in full ----------
  final msgReacts = <int, Map<String, String>>{
    509: {'u2': '❤️'},
  };
  int? pinnedMsg = 507;
  int? chatTtl;
  final reactLive = StreamController<(int, String, String?)>.broadcast();
  final typingLive = StreamController<String>.broadcast();
  @override
  Future<Map<int, Map<String, String>>> messageReactions(List<int> ids) async => {for (final i in ids) if (msgReacts[i] != null) i: {...msgReacts[i]!}};
  @override
  Future<void> reactMessage(int id, String? emoji, {bool had = false}) async {
    calls.add('mreact $id $emoji');
    emoji == null ? msgReacts[id]?.remove(nino.id) : (msgReacts[id] ??= {})[nino.id] = emoji;
  }

  @override
  Stream<(int, String, String?)> liveReactions(int convId) => reactLive.stream;
  @override
  Stream<String> typing(int convId) => typingLive.stream;
  @override
  void sendTyping(int convId) => calls.add('typing $convId');
  @override
  Future<void> editMessage(int id, String body) async => calls.add('medit $id $body');
  @override
  Future<void> unsendMessage(int id) async => calls.add('unsend $id');
  @override
  Future<Message?> message(int id) async => _msgs.values.expand((l) => l).where((m) => m.id == id).firstOrNull;
  @override
  Future<(int?, int?)> chatMeta(int convId) async => convId == 1 ? (pinnedMsg, chatTtl) : (null, null);
  @override
  Future<void> pinMessage(int convId, int? id) async {
    calls.add('pin $convId $id');
    pinnedMsg = id;
  }

  @override
  Future<void> setChatTtl(int convId, int? seconds) async {
    calls.add('ttl $convId $seconds');
    chatTtl = seconds;
  }

  @override
  Future<Map<String, DateTime?>> chatSeen(int convId) async => {giorgi.id: DateTime.now()};
  @override
  Future<void> muteChat(int convId, DateTime? until) async => calls.add('mute $convId ${until == null ? 'off' : 'on'}');
  @override
  Future<void> archiveChat(int convId, bool on) async => calls.add('archive $convId $on');
  @override
  Future<List<Message>> searchMessages(int convId, String q) async => [for (final m in _msgs[convId] ?? const <Message>[]) if (m.body.contains(q)) m];
  @override
  Future<({List<Message> photos, List<Message> links, List<Message> places})> chatMedia(int convId) async =>
      (photos: [for (final m in _msgs[convId] ?? const <Message>[]) if (m.kind == 'image') m], links: <Message>[], places: <Message>[]);
  @override
  Future<int> createGroupChat(String title, List<String> members) async {
    calls.add('group $title ${members.join(',')}');
    _chats.insert(0, Chat(convId: 30, isGroup: true, title: title, members: members, lastAt: DateTime.now()));
    return 30;
  }

  @override
  Future<void> addToGroupChat(int convId, List<String> members) async => calls.add('gadd $convId ${members.join(',')}');
  @override
  Future<void> renameGroupChat(int convId, String title) async => calls.add('grename $convId $title');
  @override
  Future<void> leaveGroupChat(int convId) async => calls.add('gleave $convId');
  @override
  Future<Map<int, int>> streaks() async => {1: 12};

  // ---------- story polls ----------
  final storyVotes = <int, Map<String, int>>{};
  @override
  Future<({int? mine, int total, List<int> counts})?> storyPoll(int id) async {
    final v = storyVotes[id] ?? const <String, int>{};
    final opts = storyList.where((x) => x.id == id).firstOrNull?.pollOpts ?? const <String>[];
    return (mine: v[nino.id], total: v.length, counts: [for (var i = 0; i < opts.length; i++) v.values.where((x) => x == i).length]);
  }

  @override
  Future<void> voteStory(int id, int opt) async {
    calls.add('svote $id $opt');
    (storyVotes[id] ??= {giorgi.id: 0})[nino.id] = opt;
  }

  @override
  Future<Map<String, int>> storyVoters(int id) async => {...?storyVotes[id]};

  // ---------- my data, my account ----------
  @override
  Future<Map<String, dynamic>> exportMyData() async {
    calls.add('export');
    return {'profile': {'id': nino.id, 'name': nino.name}, 'posts': [for (final p in _posts) if (p.author == nino.id) {'id': p.id, 'body': p.body}]};
  }

  @override
  Future<void> deleteAccount() async => calls.add('delete account');

  // ---------- groups and pages ----------
  String _at(int minutes) => DateTime.now().subtract(Duration(minutes: minutes)).toIso8601String();
  final groupRows = <Map<String, dynamic>>[
    {
      'id': 5, 'name': 'მთის მოყვარულები', 'hue': 150, 'is_private': false, 'description': 'ლაშქრობები ყოველ შაბათს', 'owner': 'u2', //
      'rules': '1. პატივი ეცით ერთმანეთს.', 'join_mode': 'open', 'kind': null, 'topics': ['ლაშქრობა', 'ფოტოები'], 'questions': [], 'pinned_post': 107,
      'created_at': DateTime.now().subtract(const Duration(days: 400)).toUtc().toIso8601String(),
    },
    {
      'id': 6, 'name': 'თსუ სტუდენტები', 'hue': 30, 'is_private': true, 'description': 'თბილისის უნივერსიტეტი', 'owner': 'u3', 'join_mode': 'request', 'kind': 'uni', //
      'questions': ['რომელ ფაკულტეტზე სწავლობ?', 'რომელ კურსზე ხარ?'], 'topics': [],
    },
    {'id': 7, 'name': 'მე-11 ბ', 'hue': 260, 'is_private': true, 'description': 'ქუთაისის მე-2 სკოლა', 'owner': 'u1', 'join_mode': 'request', 'post_approval': true, 'kind': 'class', 'topics': [], 'questions': [], 'blocked_words': []},
  ];
  final groupIn = <int>{7};
  final groupAdmins = <int, Set<String>>{7: {}};
  final pageRows = <Map<String, dynamic>>[
    {'id': 1, 'name': 'Peera სიახლეები', 'kind': 'channel', 'hue': 200, 'verified': true, 'category': 'სიახლეები', 'owner': 'u2', 'description': 'რა არის ახალი Peera-ზე'},
    {
      'id': 2, 'name': 'მთის ამბები', 'kind': 'business', 'hue': 120, 'category': 'ტურიზმი', 'owner': 'u1', 'description': 'ტურები სვანეთში', //
      'address': 'მესტია, სეტის მოედანი 3', 'phone': '+995 555 12 34 56', 'website': 'https://mta.ge', 'action': 'call', 'rating': 4.5, 'reviews': 2,
      'hours': {for (var d = 1; d <= 7; d++) '$d': d == 7 ? null : ['09:00', '19:00']},
    },
    {
      'id': 3, 'name': 'ხინკლის სახლი', 'kind': 'business', 'hue': 20, 'category': 'რესტორანი', 'owner': 'u2', 'description': 'ხელით გაკეთებული ხინკალი', //
      'address': 'თბილისი, აღმაშენებლის 12', 'phone': '+995 32 2 00 00 00', 'action': 'msg', 'rating': 4.0, 'reviews': 1,
      'hours': {for (var d = 1; d <= 7; d++) '$d': ['11:00', '01:00']},
    },
  ];
  final pageFollows = <int>{1};
  final pageNotifyOf = <int, String>{1: 'all'};
  final pageAdminRows = <int, List<Map<String, dynamic>>>{
    2: [
      {'user_id': 'u3', 'role': 'editor', 'created_at': DateTime.now().subtract(const Duration(days: 20)).toUtc().toIso8601String()},
    ],
  };
  final pageReviewRows = <int, List<Map<String, dynamic>>>{
    2: [
      {'id': 1, 'author': 'u2', 'rating': 5, 'body': 'საუკეთესო ტური! გიდი ყველაფერს გვიყვებოდა.', 'created_at': DateTime.now().subtract(const Duration(days: 3)).toUtc().toIso8601String()},
      {'id': 2, 'author': 'u3', 'rating': 4, 'body': 'კარგი იყო, ოღონდ ცოტა დავაგვიანეთ.', 'created_at': DateTime.now().subtract(const Duration(days: 9)).toUtc().toIso8601String()},
    ],
    3: [
      {'id': 3, 'author': 'u4', 'rating': 4, 'body': 'გემრიელია, ოღონდ რიგი იყო.', 'created_at': DateTime.now().subtract(const Duration(days: 2)).toUtc().toIso8601String()},
    ],
  };
  final groupMuted = <int, Map<String, DateTime>>{};
  @override
  Future<(Set<int>, List<Map<String, dynamic>>)> groups() async => ({...groupIn}, [for (final g in groupRows) {...g}]);

  /// the groups page in one look: members, life, friends in it, mine, popular, fitting
  @override
  Future<List<Map<String, dynamic>>> groupCards() async {
    calls.add('group cards');
    return [
      for (final g in groupRows)
        {
          ...g,
          'category': g['category'] ?? (const ['school', 'class', 'uni', 'course'].contains(g['kind']) ? 'edu' : g['id'] == 5 ? 'travel' : 'other'),
          'members': 12 + (groupIn.contains(g['id']) ? 1 : 0),
          'posts14': g['id'] == 5 ? 8 : 0,
          'friends': g['id'] == 5 ? 2 : 0,
          'friend_ids': g['id'] == 5 ? ['u2', 'u3'] : <String>[],
          'mine': groupIn.contains(g['id']) || g['owner'] == nino.id,
          'pop': g['id'] == 5 ? 5.0 : 2.0,
          'fit': g['id'] == 5 ? 9.0 : 3.0,
        },
    ];
  }

  /// "for you": every post not yet seen, newest last (a fixed "random" order), one album and the live match once
  @override
  Future<({List<int> posts, List<int> albums, List<int> matches})> feedMix(List<String> seen, {int limit = 15}) async {
    calls.add('mix ${seen.length}');
    final left = [for (final p in _posts.reversed) if (p.repostOf == null && !seen.contains('p:${p.id}')) p.id];
    return (
      posts: left,
      albums: [for (final a in albumRows.values) if (!seen.contains('a:${a['id']}') && a['owner'] != nino.id) asInt(a['id'])].take(1).toList(),
      matches: [for (final f in fixtureRows) if (!seen.contains('m:${f['id']}') && f['live_state'] == 'live') asInt(f['id'])].take(1).toList(),
    );
  }
  @override
  Future<({Map<String, dynamic> g, int count, String? role, String? request})?> group(int id) async {
    final g = groupRows.where((x) => x['id'] == id).firstOrNull;
    if (g == null) return null;
    final role = g['owner'] == nino.id ? 'owner' : (groupAdmins[id]?.contains(nino.id) == true ? 'admin' : (groupIn.contains(id) ? 'member' : null));
    return (g: {...g}, count: 12 + (groupIn.contains(id) ? 1 : 0), role: role, request: calls.contains('greq $id') && !calls.contains('greqx $id') ? 'pending' : null);
  }

  @override
  Future<List<Post>> groupPosts(int id, {String? topic}) async {
    if (topic != null) calls.add('gposts $id $topic');
    return id == 5 && topic == null ? [_posts.firstWhere((p) => p.id == 107)] : [];
  }
  @override
  Future<int> createGroup({required String name, String description = '', bool private = false, String? avatarUrl, String category = 'other'}) async {
    calls.add('newgroup $name $private${category == 'other' ? '' : ' $category'}');
    groupRows.add({'id': 40, 'name': name, 'hue': 10, 'is_private': private, 'description': description, 'owner': nino.id, 'join_mode': 'open', 'category': category});
    groupIn.add(40);
    return 40;
  }

  @override
  Future<void> updateGroup(int id, Map<String, dynamic> changes) async {
    calls.add('gupdate $id ${changes.keys.join(',')}');
    groupRows.firstWhere((x) => x['id'] == id).addAll(changes);
  }

  @override
  Future<void> deleteGroup(int id) async {
    calls.add('gdelete $id');
    groupRows.removeWhere((x) => x['id'] == id);
  }

  @override
  Future<void> joinGroup(int id) async {
    calls.add('gjoin $id');
    groupIn.add(id);
  }

  @override
  Future<void> leaveGroup(int id) async {
    calls.add('gleave $id');
    groupIn.remove(id);
  }

  @override
  Future<void> requestGroup(int id, String? note, {List<String> answers = const []}) async {
    calls.add('greq $id');
    if (answers.isNotEmpty) calls.add('greq-answers $id ${answers.join('|')}');
  }

  @override
  Future<int> groupChat(int id) async {
    calls.add('gchat $id');
    final g = groupRows.firstWhere((x) => x['id'] == id);
    if (!_chats.any((c) => c.convId == 31)) _chats.insert(0, Chat(convId: 31, isGroup: true, title: '${g['name']}', members: [nino.id, giorgi.id], lastAt: DateTime.now()));
    return 31;
  }

  @override
  Future<void> muteInGroup(int id, String uid, int minutes) async {
    calls.add('gmute $id $uid $minutes');
    final m = groupMuted[id] ??= {};
    minutes > 0 ? m[uid] = DateTime.now().add(Duration(minutes: minutes)) : m.remove(uid);
  }

  @override
  Future<Map<String, DateTime>> groupMutes(int id) async => {...?groupMuted[id]};
  @override
  Future<List<Map<String, dynamic>>> groupLog(int id) async => [
        {'id': 3, 'actor': nino.id, 'action': 'mute', 'target': 'u3', 'note': '60', 'created_at': _at(30)},
        {'id': 2, 'actor': nino.id, 'action': 'approve', 'target': 'u2', 'post_id': 102, 'note': 'ხვალ შეკრება სკოლასთან', 'created_at': _at(300)},
        {'id': 1, 'actor': nino.id, 'action': 'accept', 'target': 'u4', 'created_at': _at(2000)},
      ];
  @override
  Future<Map<String, dynamic>> groupStats(int id) async => {
        'members': 13, 'new7': 2, 'new30': 5, 'posts30': 18, 'comments30': 64, 'active30': 9, //
        'daily': [for (var i = 0; i < 30; i++) {'d': DateTime.now().subtract(Duration(days: 29 - i)).toIso8601String().substring(0, 10), 'n': (i * 7) % 4 == 0 ? 1 : 0}],
      };
  @override
  Future<List<({String uid, int posts, int comments})>> groupStars(int id) async => id == 5 ? [(uid: giorgi.id, posts: 4, comments: 11), (uid: 'u3', posts: 1, comments: 6)] : [];
  @override
  Future<void> cancelGroupRequest(int id) async => calls.add('greqx $id');
  @override
  Future<List<Map<String, dynamic>>> groupRequests(int id) async => [
        {'user_id': luka.id, 'note': 'მე-11 ბ-ში ვსწავლობდი', 'answers': ['2014 წელს დავამთავრე'], 'created_at': _at(60)},
      ];
  @override
  Future<void> groupRespond(int id, String uid, bool accept) async => calls.add('grespond $id $uid $accept');
  @override
  Future<List<Post>> groupPending(int id) async => [_posts.firstWhere((p) => p.id == 102)];
  @override
  Future<void> reviewGroupPost(int postId, bool ok) async => calls.add('greview $postId $ok');
  @override
  Future<List<Map<String, dynamic>>> groupMembers(int id) async => [
        {'user_id': nino.id, 'role': 'admin', 'created_at': _at(9000)},
        {'user_id': giorgi.id, 'role': 'member', 'created_at': _at(8000)},
        {'user_id': mariam.id, 'role': 'member', 'created_at': _at(7000)},
      ];
  @override
  Future<void> setGroupRole(int id, String uid, String role) async => calls.add('grole $id $uid $role');
  @override
  Future<void> kickFromGroup(int id, String uid) async => calls.add('gkick $id $uid');
  @override
  Future<int> groupWaiting(int id) async => 2;
  @override
  Future<List<String>> groupStarostas(int id, String owner) async => [...?groupAdmins[id]];
  @override
  Future<void> claimStarosta(int id) async {
    calls.add('starosta $id');
    (groupAdmins[id] ??= {}).add(nino.id);
  }

  @override
  Future<void> leaveStarosta(int id) async {
    calls.add('starosta- $id');
    groupAdmins[id]?.remove(nino.id);
  }

  @override
  Future<(Set<int>, List<Map<String, dynamic>>)> pages() async => ({...pageFollows}, [for (final p in pageRows) {...p}]);
  @override
  Future<({Map<String, dynamic> p, int count, bool following, String notify, String? role})?> page(int id) async {
    final p = pageRows.where((x) => x['id'] == id).firstOrNull;
    if (p == null) return null;
    final adm = pageAdminRows[id]?.where((r) => r['user_id'] == nino.id).firstOrNull;
    return (
      p: {...p},
      count: 340 + (pageFollows.contains(id) ? 1 : 0),
      following: pageFollows.contains(id),
      notify: pageNotifyOf[id] ?? 'all',
      role: p['owner'] == nino.id ? 'owner' : adm?['role'] as String?,
    );
  }

  @override
  Future<void> pageNotify(int id, String level) async {
    calls.add('pnotify $id $level');
    pageNotifyOf[id] = level;
  }

  @override
  Future<List<Map<String, dynamic>>> pageAdmins(int id) async => [for (final r in pageAdminRows[id] ?? const <Map<String, dynamic>>[]) {...r}];
  @override
  Future<void> addPageAdmin(int id, String uid, String role) async {
    calls.add('padmin+ $id $uid $role');
    (pageAdminRows[id] ??= []).add({'user_id': uid, 'role': role, 'created_at': DateTime.now().toUtc().toIso8601String()});
  }

  @override
  Future<void> setPageAdmin(int id, String uid, String role) async {
    calls.add('padmin $id $uid $role');
    for (final r in pageAdminRows[id] ?? const <Map<String, dynamic>>[]) {
      if (r['user_id'] == uid) r['role'] = role;
    }
  }

  @override
  Future<void> removePageAdmin(int id, String uid) async {
    calls.add('padmin- $id $uid');
    pageAdminRows[id]?.removeWhere((r) => r['user_id'] == uid);
  }

  @override
  Future<Map<String, dynamic>> pageStats(int id) async => {
        'followers': 341, 'new7': 12, 'new30': 40, 'posts30': 9, 'reactions30': 420, 'comments30': 57, //
        'daily': [for (var i = 0; i < 30; i++) {'d': DateTime.now().subtract(Duration(days: 29 - i)).toIso8601String().substring(0, 10), 'n': (i * 5) % 7}],
        'top': [
          {'id': 107, 'body': 'ყაზბეგი, დილის 6 საათი', 'reactions': 120, 'comments': 14},
        ],
      };
  @override
  Future<List<Map<String, dynamic>>> pageReviews(int id) async => [for (final r in pageReviewRows[id] ?? const <Map<String, dynamic>>[]) {...r}];
  @override
  Future<void> reviewPage(int id, int rating, String body) async {
    calls.add('preview $id $rating $body');
    final l = pageReviewRows[id] ??= [];
    l.removeWhere((r) => r['author'] == nino.id);
    l.insert(0, {'id': 9, 'author': nino.id, 'rating': rating, 'body': body, 'created_at': DateTime.now().toUtc().toIso8601String()});
  }

  @override
  Future<void> deletePageReview(int id) async {
    calls.add('preview- $id');
    pageReviewRows[id]?.removeWhere((r) => r['author'] == nino.id);
  }

  @override
  Future<List<Post>> pagePosts(int id) async => [];
  @override
  Future<int> createPage({required String kind, required String name, String category = '', String description = '', String? avatarUrl}) async {
    calls.add('newpage $kind $name');
    pageRows.add({'id': 50, 'name': name, 'kind': kind, 'hue': 40, 'category': category, 'owner': nino.id, 'description': description});
    return 50;
  }

  @override
  Future<void> updatePage(int id, Map<String, dynamic> changes) async {
    calls.add('pupdate $id ${changes['name']}');
    pageRows.firstWhere((x) => x['id'] == id).addAll(changes);
  }

  @override
  Future<void> deletePage(int id) async {
    calls.add('pdelete $id');
    pageRows.removeWhere((x) => x['id'] == id);
  }

  @override
  Future<void> followPage(int id, bool on) async {
    calls.add('pfollow $id $on');
    on ? pageFollows.add(id) : pageFollows.remove(id);
  }

  @override
  Future<void> verifyPage(int id, bool on) async => calls.add('pverify $id $on');
  @override
  Future<List<Map<String, dynamic>>> pageAds(int id) async => [];

  // ---------- events and the market ----------
  final eventRows = <Map<String, dynamic>>[
    {
      'id': 70,
      'title': 'შაბათის სასწავლო შეხვედრა',
      'starts_at': DateTime.now().add(const Duration(days: 3)).toUtc().toIso8601String(),
      'place': 'ქუთაისი, ბიბლიოთეკა',
      'host': 'u2',
      'hue': 30,
      'description': 'მოვემზადოთ გამოცდისთვის ერთად',
      'tamada': null,
    },
    {
      'id': 72,
      'title': 'ლაშქრობა ყაზბეგზე',
      'starts_at': DateTime.now().add(const Duration(days: 5)).toUtc().toIso8601String(),
      'place': 'სტეფანწმინდა',
      'host': 'u2',
      'hue': 150,
      'group_id': 5,
    },
  ];
  final rsvps = <Map<String, dynamic>>[
    {'event_id': 70, 'user_id': 'u2', 'status': 'yes'},
    {'event_id': 70, 'user_id': 'u3', 'status': 'yes'},
    {'event_id': 70, 'user_id': 'u4', 'status': 'maybe'},
  ];
  final items = <Map<String, dynamic>>[
    {'id': 1, 'event_id': 70, 'name': 'ყავა', 'added_by': 'u2', 'claimed_by': 'u2'},
    {'id': 2, 'event_id': 70, 'name': 'კონსპექტები', 'added_by': 'u2', 'claimed_by': null},
  ];
  final agenda = <Map<String, dynamic>>[];
  final costs = <Map<String, dynamic>>[
    {'id': 1, 'event_id': 70, 'paid_by': 'u2', 'amount': 30, 'what': 'ყავა', 'added_by': 'u2'},
  ];
  final pays = <Map<String, dynamic>>[];
  @override
  Future<(List<Map<String, dynamic>>, List<Map<String, dynamic>>)> events({int? groupId}) async =>
      ([for (final e in eventRows) if (e['group_id'] == groupId) {...e}], [for (final r in rsvps) {...r}]);
  @override
  Future<(Map<String, dynamic>, List<Map<String, dynamic>>, List<Map<String, dynamic>>)?> event(int id) async {
    final e = eventRows.where((x) => x['id'] == id).firstOrNull;
    if (e == null) return null;
    return ({...e}, [for (final r in rsvps) if (r['event_id'] == id) {...r}], [for (final i in items) if (i['event_id'] == id) {...i}]);
  }

  @override
  Future<void> rsvp(int id, String status) async {
    calls.add('rsvp $id $status');
    rsvps.removeWhere((r) => r['event_id'] == id && r['user_id'] == nino.id);
    rsvps.add({'event_id': id, 'user_id': nino.id, 'status': status});
  }

  @override
  Future<void> addEventItem(int id, String name) async {
    calls.add('item $id $name');
    items.add({'id': _id++, 'event_id': id, 'name': name, 'added_by': nino.id, 'claimed_by': nino.id});
  }

  @override
  Future<void> claimEventItem(int itemId, bool on) async {
    calls.add('claim $itemId $on');
    items.firstWhere((i) => i['id'] == itemId)['claimed_by'] = on ? nino.id : null;
  }

  @override
  Future<void> deleteEventItem(int itemId) async => items.removeWhere((i) => i['id'] == itemId);
  @override
  Future<void> deleteEvent(int id) async {
    calls.add('evdelete $id');
    eventRows.removeWhere((e) => e['id'] == id);
  }

  @override
  Future<int> createEvent({required String title, required DateTime startsAt, required String place, String description = '', String? tamada, int? groupId, List<String> items = const []}) async {
    calls.add('event $title $place ${items.join(',')}${groupId != null ? ' group $groupId' : ''}');
    eventRows.add({'id': 71, 'title': title, 'starts_at': startsAt.toUtc().toIso8601String(), 'place': place, 'host': nino.id, 'hue': 200, 'description': description, 'tamada': tamada});
    rsvps.add({'event_id': 71, 'user_id': nino.id, 'status': 'yes'});
    for (final n in items) {
      this.items.add({'id': _id++, 'event_id': 71, 'name': n, 'added_by': nino.id, 'claimed_by': null});
    }
    return 71;
  }

  @override
  Future<void> setTamada(int id, String? uid) async {
    calls.add('tamada $id $uid');
    eventRows.firstWhere((e) => e['id'] == id)['tamada'] = uid;
  }

  @override
  Future<List<Map<String, dynamic>>> eventAgenda(int id) async => [for (final a in agenda) if (a['event_id'] == id) {...a}];
  @override
  Future<void> addAgenda(int id, List<(String, int?)> rows, int afterPos) async {
    calls.add('agenda $id ${rows.length}');
    for (var i = 0; i < rows.length; i++) {
      agenda.add({'id': _id++, 'event_id': id, 'pos': afterPos + i + 1, 'title': rows[i].$1, 'done': false, 'toast_id': rows[i].$2});
    }
  }

  @override
  Future<void> agendaDone(int rowId, bool done) async {
    calls.add('agdone $rowId $done');
    agenda.firstWhere((a) => a['id'] == rowId)['done'] = done;
  }

  @override
  Future<void> agendaPos(int rowId, int pos) async => agenda.firstWhere((a) => a['id'] == rowId)['pos'] = pos;
  @override
  Future<void> agendaDelete(int rowId) async => agenda.removeWhere((a) => a['id'] == rowId);
  @override
  Future<(List<Map<String, dynamic>>, List<Map<String, dynamic>>)> eventCosts(int id) async =>
      ([for (final c in costs) if (c['event_id'] == id) {...c}], [for (final p in pays) if (p['event_id'] == id) {...p}]);
  @override
  Future<void> addEventCost(int id, String paidBy, double amount, String what) async {
    calls.add('cost $id $paidBy $amount $what');
    costs.add({'id': _id++, 'event_id': id, 'paid_by': paidBy, 'amount': amount, 'what': what, 'added_by': nino.id});
  }

  @override
  Future<void> deleteEventCost(int costId) async => costs.removeWhere((c) => c['id'] == costId);
  @override
  Future<void> addEventPayment(int id, String from, String to, double amount) async {
    calls.add('pay $id $from $to $amount');
    pays.add({'id': _id++, 'event_id': id, 'from_user': from, 'to_user': to, 'amount': amount, 'added_by': nino.id});
  }

  @override
  Future<void> deleteEventPayment(int payId) async => pays.removeWhere((p) => p['id'] == payId);
  @override
  Future<int> inviteToEvent(int id, List<String> users) async {
    calls.add('evinvite $id ${users.join(',')}');
    return users.length;
  }

  @override
  Future<int?> eventAlbum(int id) async => null;
  @override
  Future<int> makeEventAlbum(int id, String title) async {
    calls.add('evalbum $id');
    return 1;
  }

  final listingRows = <Map<String, dynamic>>[
    {'id': 90, 'title': 'ნარდის დაფა', 'price': 45, 'city': 'თბილისი', 'media': [], 'status': 'active', 'seller': 'u2', 'category': 'home', 'created_at': DateTime.now().toIso8601String(), 'description': 'ხის, ხელნაკეთი'},
    {'id': 91, 'title': 'ველოსიპედი', 'price': 300, 'city': 'ქუთაისი', 'media': [], 'status': 'active', 'seller': 'u1', 'category': 'sport', 'created_at': DateTime.now().toIso8601String()},
  ];
  final listingSaves = <int>{};
  @override
  Future<List<Map<String, dynamic>>> listings({String cat = 'all', String q = ''}) async => [
        for (final l in listingRows)
          if ((cat == 'all' || l['category'] == cat) && (q.isEmpty || '${l['title']}'.contains(q))) {...l},
      ];
  @override
  Future<(Map<String, dynamic>, bool)?> listing(int id) async {
    final l = listingRows.where((x) => x['id'] == id).firstOrNull;
    return l == null ? null : ({...l}, listingSaves.contains(id));
  }

  @override
  Future<void> saveListing(int id, bool on) async {
    calls.add('lsave $id $on');
    on ? listingSaves.add(id) : listingSaves.remove(id);
  }

  @override
  Future<void> setListingStatus(int id, String status) async {
    calls.add('lstatus $id $status');
    listingRows.firstWhere((l) => l['id'] == id)['status'] = status;
  }

  @override
  Future<void> deleteListing(int id) async {
    calls.add('ldelete $id');
    listingRows.removeWhere((l) => l['id'] == id);
  }

  @override
  Future<void> createListing({required String title, required double price, required String category, required String city, String description = '', List<Media> media = const []}) async {
    calls.add('listing $title $price $category $city ${media.length}');
    listingRows.insert(0, {'id': 92, 'title': title, 'price': price, 'city': city, 'media': [], 'status': 'active', 'seller': nino.id, 'category': category, 'created_at': DateTime.now().toIso8601String()});
  }

  // ---------- study ----------
  final lessonRows = <Map<String, dynamic>>[
    {'id': 1, 'owner': 'u1', 'title': 'მაკროეკონომიკა', 'kind': 'lecture', 'day': DateTime.now().weekday, 'starts': '00:00', 'ends': '23:59', 'place': 'II კორპუსი, 312', 'teacher': 'ნ. ბერიძე', 'weeks': 'all', 'hue': 250},
    {'id': 2, 'owner': 'u2', 'title': 'სტატისტიკა', 'kind': 'seminar', 'day': DateTime.now().weekday % 7 + 1, 'starts': '12:00', 'ends': '13:30', 'place': '105', 'weeks': 'all', 'hue': 160, 'group_id': 7},
  ];
  final deadlineRows = <Map<String, dynamic>>[
    {'id': 1, 'owner': 'u1', 'kind': 'exam', 'title': 'შუალედური: თავები 1–4', 'subject': 'მაკროეკონომიკა', 'due_at': DateTime.now().add(const Duration(days: 2)).toUtc().toIso8601String(), 'notes': 'გავიმეორო გრაფიკები'},
    {'id': 2, 'owner': 'u2', 'kind': 'task', 'title': 'რეფერატი', 'subject': 'ისტორია', 'due_at': DateTime.now().add(const Duration(days: 10)).toUtc().toIso8601String(), 'group_id': 7},
  ];
  final doneIds = <int>{};
  @override
  Future<List<Map<String, dynamic>>> lessons() async => [for (final l in lessonRows) {...l}];
  @override
  Future<Map<String, dynamic>> putLesson(Map<String, dynamic> row) async {
    calls.add('lesson ${row['id'] ?? 'new'} ${row['title']} ${row['day']}${row['group_id'] != null ? ' group ${row['group_id']}' : ''}');
    if (row['id'] != null) {
      final i = lessonRows.indexWhere((l) => l['id'] == row['id']);
      lessonRows[i] = {...lessonRows[i], ...row};
      return lessonRows[i];
    }
    final n = {...row, 'id': _id++, 'owner': nino.id};
    lessonRows.add(n);
    return n;
  }

  @override
  Future<void> deleteLesson(int id) async {
    calls.add('lessondel $id');
    lessonRows.removeWhere((l) => l['id'] == id);
  }

  @override
  Future<List<Map<String, dynamic>>> deadlines() async => [for (final d in deadlineRows) {...d}];
  @override
  Future<Map<String, dynamic>> putDeadline(Map<String, dynamic> row) async {
    calls.add('deadline ${row['id'] ?? 'new'} ${row['kind']} ${row['title']}');
    if (row['id'] != null) {
      final i = deadlineRows.indexWhere((l) => l['id'] == row['id']);
      deadlineRows[i] = {...deadlineRows[i], ...row};
      return deadlineRows[i];
    }
    final n = {...row, 'id': _id++, 'owner': nino.id};
    deadlineRows.add(n);
    return n;
  }

  @override
  Future<void> deleteDeadline(int id) async {
    calls.add('deadlinedel $id');
    deadlineRows.removeWhere((l) => l['id'] == id);
  }

  @override
  Future<Set<int>> deadlinesDone() async => {...doneIds};
  @override
  Future<void> markDeadline(int id, bool done) async {
    calls.add('done $id $done');
    done ? doneIds.add(id) : doneIds.remove(id);
  }

  @override
  Future<List<({int id, String name, String kind, bool admin, bool share})>> studyGroups() async => [
        (id: 7, name: 'მე-11 ბ', kind: 'class', admin: true, share: true),
      ];
  @override
  Future<List<Post>> postsWithTags(List<String> tags, {String q = ''}) async {
    calls.add('tagged ${tags.join('+')}');
    return tags.length == 1 && tags.first == 'კონსპექტი' ? [_posts.firstWhere((p) => p.id == 108)] : <Post>[];
  }

  // ---------- places ----------
  final placeRows = <Map<String, dynamic>>[
    {
      'id': 1, 'name': 'ეროვნული ბიბლიოთეკა', 'kind': 'winery', 'region': 'თბილისი', 'city': 'თბილისი', 'address': 'გუდიაშვილის 7', 'lat': 41.6995, 'lng': 44.7980, //
      'phone': '+995 32 200 00 00', 'website': 'https://nplg.gov.ge', 'about': 'მყუდრო სამკითხველო დარბაზები და სწრაფი ინტერნეტი.', 'photo': null,
      'tags': ['სწავლა', 'wifi'], 'created_by': 'u2', 'rating': 4.5, 'reviews': 2, 'km': 1.2, 'hidden': false,
      'created_at': DateTime.now().subtract(const Duration(days: 40)).toIso8601String(),
    },
    {
      'id': 2, 'name': 'კაფე კამპუსთან', 'kind': 'cafe', 'region': 'თბილისი', 'city': 'თბილისი', 'address': 'ჭავჭავაძის 1', 'lat': 41.7110, 'lng': 44.7780, //
      'phone': '', 'website': '', 'about': '', 'photo': null, 'tags': <String>[], 'created_by': 'u1', 'rating': 0, 'reviews': 0, 'km': 0.4, 'hidden': false,
      'created_at': DateTime.now().subtract(const Duration(days: 3)).toIso8601String(),
    },
  ];
  final reviewRows = <Map<String, dynamic>>[
    {'id': 1, 'place_id': 1, 'author': 'u2', 'rating': 5, 'body': 'საუკეთესო ადგილი სასწავლად', 'photos': [], 'hidden': false, 'updated_at': DateTime.now().subtract(const Duration(days: 5)).toIso8601String()},
    {'id': 2, 'place_id': 1, 'author': 'u3', 'rating': 4, 'body': 'შაბათობით ცოტა ხმაურიანია', 'photos': [], 'hidden': false, 'updated_at': DateTime.now().subtract(const Duration(days: 9)).toIso8601String()},
  ];

  @override
  Future<List<Map<String, dynamic>>> placesNear({required double lat, required double lng, double km = 30, String? kind, String? q, int limit = 60}) async {
    calls.add('places ${kind ?? ''} ${q ?? ''}'.trim());
    return [
      for (final p in placeRows)
        if ((kind ?? '').isEmpty || p['kind'] == kind)
          if ((q ?? '').isEmpty || '${p['name']} ${p['city']}'.contains(q!)) {...p},
    ];
  }

  @override
  Future<Map<String, dynamic>?> place(int id) async {
    final p = placeRows.where((x) => x['id'] == id).firstOrNull;
    return p == null ? null : {...p};
  }

  @override
  Future<List<Map<String, dynamic>>> placeReviews(int id) async => [for (final r in reviewRows) if (r['place_id'] == id) {...r}];
  @override
  Future<List<Post>> placePosts(int id) async => id == 1 ? [_posts.firstWhere((p) => p.id == 108)] : <Post>[];
  @override
  Future<Map<String, dynamic>?> myPlaceReview(int id) async => reviewRows.where((r) => r['place_id'] == id && r['author'] == nino.id).firstOrNull;

  @override
  Future<void> reviewPlace(int id, int rating, String body, List<String> photos) async {
    calls.add('review $id $rating $body ${photos.length}');
    reviewRows.removeWhere((r) => r['place_id'] == id && r['author'] == nino.id);
    reviewRows.insert(0, {'id': _id++, 'place_id': id, 'author': nino.id, 'rating': rating, 'body': body, 'photos': photos, 'hidden': false, 'updated_at': DateTime.now().toIso8601String()});
    final p = placeRows.firstWhere((x) => x['id'] == id), all = reviewRows.where((r) => r['place_id'] == id);
    p['reviews'] = all.length;
    p['rating'] = all.fold<int>(0, (a, r) => a + (r['rating'] as int)) / all.length;
  }

  @override
  Future<int> savePlace(Map<String, dynamic> row, {int? id}) async {
    calls.add('place ${id ?? 'new'} ${row['name']} ${row['kind']}');
    if (id != null) {
      placeRows.firstWhere((x) => x['id'] == id).addAll(row);
      return id;
    }
    placeRows.add({...row, 'id': 3, 'created_by': nino.id, 'rating': 0, 'reviews': 0, 'hidden': false, 'created_at': DateTime.now().toIso8601String()});
    return 3;
  }

  @override
  Future<void> deletePlace(int id) async {
    calls.add('placedel $id');
    placeRows.removeWhere((x) => x['id'] == id);
  }

  // ---------- help ----------
  final helpRows = <Map<String, dynamic>>[
    {
      'id': 1, 'author': 'u3', 'kind': 'blood', 'title': 'საჭიროა A+ სისხლი რესპუბლიკურში', 'body': 'ოპერაცია ხვალ დილით არის, ნებისმიერი დახმარება გვჭირდება.', //
      'region': 'თბილისი', 'city': 'თბილისი', 'blood_type': 'A+', 'urgent': true, 'status': 'open', 'media': [], 'contact': '+995 555 12 34 56',
      'created_at': DateTime.now().subtract(const Duration(hours: 2)).toIso8601String(),
    },
    {
      'id': 2, 'author': 'u1', 'kind': 'lost_pet', 'title': 'დაიკარგა ძაღლი ვაკეში', 'body': 'ყავისფერი ლაბრადორი, სახელად ბობი.', 'region': 'თბილისი', 'city': 'თბილისი', //
      'blood_type': null, 'urgent': false, 'status': 'open', 'media': [], 'contact': '', 'created_at': DateTime.now().subtract(const Duration(days: 1)).toIso8601String(),
    },
    {
      'id': 3, 'author': 'u4', 'kind': 'found_item', 'title': 'ნაპოვნია გასაღებები', 'body': '', 'region': 'იმერეთი', 'city': 'ქუთაისი', 'blood_type': null, //
      'urgent': false, 'status': 'resolved', 'media': [], 'contact': '', 'created_at': DateTime.now().subtract(const Duration(days: 6)).toIso8601String(),
    },
  ];
  final helpOffers = <Map<String, dynamic>>[
    {'request_id': 2, 'user_id': 'u2', 'note': 'ვაკის პარკთან ვნახე დილით', 'created_at': DateTime.now().subtract(const Duration(hours: 5)).toIso8601String()},
  ];
  Map<String, dynamic>? helper;

  @override
  Future<List<Map<String, dynamic>>> helpRequests({String kind = '', String region = '', bool done = false}) async {
    calls.add('help $kind $region $done');
    bool fits(String k) => kind.isEmpty || (kind == 'pets' ? k.endsWith('_pet') : kind == 'items' ? k.endsWith('_item') : k == kind);
    return [
      for (final h in helpRows)
        if ((done || h['status'] == 'open') && (region.isEmpty || h['region'] == region) && fits('${h['kind']}')) {...h},
    ];
  }

  @override
  Future<(Map<String, dynamic>, List<Map<String, dynamic>>)?> helpRequest(int id) async {
    final h = helpRows.where((x) => x['id'] == id).firstOrNull;
    return h == null ? null : ({...h}, [for (final o in helpOffers) if (o['request_id'] == id) {...o}]);
  }

  @override
  Future<int> createHelp(Map<String, dynamic> row) async {
    calls.add('helpnew ${row['kind']} ${row['title']}${row['urgent'] == true ? ' urgent' : ''}');
    helpRows.insert(0, {...row, 'id': 4, 'author': nino.id, 'status': 'open', 'created_at': DateTime.now().toIso8601String()});
    return 4;
  }

  @override
  Future<void> offerHelp(int id, String note) async {
    calls.add('offer $id $note'.trim());
    helpOffers.add({'request_id': id, 'user_id': nino.id, 'note': note, 'created_at': DateTime.now().toIso8601String()});
  }

  @override
  Future<void> unofferHelp(int id) async {
    calls.add('unoffer $id');
    helpOffers.removeWhere((o) => o['request_id'] == id && o['user_id'] == nino.id);
  }

  @override
  Future<void> resolveHelp(int id) async {
    calls.add('resolve $id');
    helpRows.firstWhere((x) => x['id'] == id)['status'] = 'resolved';
  }

  @override
  Future<void> deleteHelp(int id) async {
    calls.add('helpdel $id');
    helpRows.removeWhere((x) => x['id'] == id);
  }

  @override
  Future<Map<String, dynamic>?> helperSettings() async => helper == null ? null : {...helper!};
  @override
  Future<void> saveHelper(Map<String, dynamic>? row) async {
    calls.add(row == null ? 'helper off' : 'helper ${row['region']} ${row['blood_type']} ${row['notify_blood']} ${row['notify_pets']} ${row['notify_volunteer']}');
    helper = row;
  }

  // ---------- rides ----------
  final rideRows = <Map<String, dynamic>>[
    {
      'id': 1, 'driver': 'u2', 'from_city': 'თბილისი', 'to_city': 'ბათუმი', 'seats': 3, 'price': 25, 'car': 'თეთრი Prius', 'note': 'ბარგი ცოტა მქონდეს', 'status': 'open', //
      'depart_at': DateTime.now().add(const Duration(days: 1)).toUtc().toIso8601String(),
    },
    {
      'id': 2, 'driver': 'u1', 'from_city': 'თბილისი', 'to_city': 'ქუთაისი', 'seats': 2, 'price': 0, 'car': '', 'note': '', 'status': 'open', //
      'depart_at': DateTime.now().add(const Duration(days: 2)).toUtc().toIso8601String(),
    },
  ];
  final bookings = <Map<String, dynamic>>[
    {'ride_id': 2, 'user_id': 'u4', 'seats': 1, 'status': 'pending', 'created_at': DateTime.now().subtract(const Duration(hours: 1)).toIso8601String()},
  ];
  int _left(Map<String, dynamic> r) => asInt(r['seats']) - bookings.where((b) => b['ride_id'] == r['id'] && b['status'] == 'accepted').fold<int>(0, (a, b) => a + asInt(b['seats']));

  @override
  Future<List<Map<String, dynamic>>> rides({String from = '', String to = '', DateTime? day, bool mine = false}) async {
    calls.add(mine ? 'rides mine' : 'rides $from $to'.trim());
    return [
      for (final r in rideRows)
        if (mine ? (r['driver'] == nino.id || bookings.any((b) => b['ride_id'] == r['id'] && b['user_id'] == nino.id)) : ('${r['from_city']}'.contains(from) && '${r['to_city']}'.contains(to)))
          {
            ...r,
            'seats_left': _left(r),
            'my_status': bookings.where((b) => b['ride_id'] == r['id'] && b['user_id'] == nino.id).firstOrNull?['status'],
            'pending': r['driver'] == nino.id ? bookings.where((b) => b['ride_id'] == r['id'] && b['status'] == 'pending').length : 0,
          },
    ];
  }

  @override
  Future<({Map<String, dynamic> r, int left, Map<String, dynamic>? mine, List<Map<String, dynamic>> books})?> ride(int id) async {
    final r = rideRows.where((x) => x['id'] == id).firstOrNull;
    if (r == null) return null;
    return (
      r: {...r},
      left: _left(r),
      mine: bookings.where((b) => b['ride_id'] == id && b['user_id'] == nino.id).firstOrNull,
      books: r['driver'] == nino.id ? [for (final b in bookings) if (b['ride_id'] == id) {...b}] : <Map<String, dynamic>>[],
    );
  }

  @override
  Future<int> createRide(Map<String, dynamic> row) async {
    calls.add('ride ${row['from_city']} ${row['to_city']} ${row['seats']} ${row['price']}');
    rideRows.add({...row, 'id': 3, 'driver': nino.id, 'status': 'open'});
    return 3;
  }

  @override
  Future<void> bookRide(int id, int seats) async {
    calls.add('book $id $seats');
    bookings.add({'ride_id': id, 'user_id': nino.id, 'seats': seats, 'status': 'pending', 'created_at': DateTime.now().toIso8601String()});
  }

  @override
  Future<void> cancelBooking(int id) async {
    calls.add('unbook $id');
    bookings.removeWhere((b) => b['ride_id'] == id && b['user_id'] == nino.id);
  }

  @override
  Future<void> respondBooking(int id, String uid, bool accept) async {
    calls.add('respond $id $uid $accept');
    bookings.firstWhere((b) => b['ride_id'] == id && b['user_id'] == uid)['status'] = accept ? 'accepted' : 'declined';
  }

  @override
  Future<void> cancelRide(int id) async {
    calls.add('ridecancel $id');
    rideRows.firstWhere((x) => x['id'] == id)['status'] = 'cancelled';
  }

  // ---------- the match room ----------
  final fixtureRows = <Map<String, dynamic>>[
    {'id': 1, 'league': 'ეროვნული ლიგა', 'home': 'დინამო თბილისი', 'away': 'ტორპედო', 'status': 'upcoming', 'starts_at': DateTime.now().add(const Duration(days: 1)).toUtc().toIso8601String()},
    {
      'id': 2, 'league': 'შესარჩევი', 'home': 'საქართველო', 'away': 'ესპანეთი', 'status': 'finished', 'home_score': 2, 'away_score': 1, //
      'starts_at': DateTime.now().subtract(const Duration(days: 3)).toUtc().toIso8601String(),
    },
    // two that came by themselves: one on now, one over and waiting for staff
    {
      'id': 4, 'league': 'პრემიერ ლიგა', 'home': 'არსენალი', 'away': 'ტოტენჰემი', 'status': 'upcoming', 'ext_id': 'fd:4', 'home_en': 'Arsenal FC', 'away_en': 'Tottenham Hotspur FC', //
      'live_state': 'live', 'live_home': 1, 'live_away': 0, 'starts_at': DateTime.now().subtract(const Duration(minutes: 40)).toUtc().toIso8601String(),
    },
    {
      'id': 5, 'league': 'ლა ლიგა', 'home': 'რეალ მადრიდი', 'away': 'Unknownia', 'status': 'upcoming', 'ext_id': 'fd:5', 'home_en': 'Real Madrid CF', 'away_en': 'CD Unknownia', //
      'live_state': 'finished', 'live_home': 3, 'live_away': 3, 'starts_at': DateTime.now().subtract(const Duration(hours: 4)).toUtc().toIso8601String(),
    },
  ];
  final predictionRows = <Map<String, dynamic>>[
    {'fixture_id': 2, 'user_id': 'u1', 'pick': '1', 'stake': 0, 'payout': 5},
  ];
  final fixtureMsgs = <Map<String, dynamic>>[
    {'id': 1, 'fixture_id': 1, 'user_id': 'u2', 'body': 'დღეს ვიგებთ!', 'created_at': DateTime.now().subtract(const Duration(minutes: 30)).toIso8601String()},
  ];
  final fxLive = StreamController<Map<String, dynamic>>.broadcast();

  @override
  Future<(List<Map<String, dynamic>>, Map<int, Map<String, dynamic>>)> fixtures(String tab) async {
    final mine = {for (final p in predictionRows) if (p['user_id'] == nino.id) asInt(p['fixture_id']): {...p}};
    final rows = [
      for (final f in fixtureRows)
        if (tab == 'mine' ? mine.containsKey(f['id']) : (tab == 'up') == (f['status'] == 'upcoming' && f['live_state'] != 'finished')) {...f},
    ];
    return (rows, tab == 'mine' ? mine : <int, Map<String, dynamic>>{});
  }

  @override
  Future<({Map<String, dynamic> f, Map<String, dynamic>? my, Map<String, dynamic> pool})?> fixture(int id) async {
    final f = fixtureRows.where((x) => x['id'] == id).firstOrNull;
    if (f == null) return null;
    final ps = predictionRows.where((p) => p['fixture_id'] == id);
    return (
      f: {...f},
      my: ps.where((p) => p['user_id'] == nino.id).firstOrNull,
      pool: <String, dynamic>{'n': 9 + ps.length, 'c1': 6 + ps.where((p) => p['pick'] == '1').length, 'cX': 1, 'c2': 2},
    );
  }

  @override
  Future<int> predict(int id, String pick) async {
    calls.add('predict $id $pick');
    predictionRows.add({'fixture_id': id, 'user_id': nino.id, 'pick': pick, 'stake': 0, 'payout': null});
    return 1211;
  }

  @override
  Future<int> createFixture({required String league, required String home, required String away, required DateTime startsAt}) async {
    calls.add('fixture $home $away');
    fixtureRows.add({'id': 3, 'league': league, 'home': home, 'away': away, 'status': 'upcoming', 'starts_at': startsAt.toUtc().toIso8601String()});
    return 3;
  }

  @override
  Future<void> settleFixture(int id, int home, int away) async {
    calls.add('settle $id $home $away');
    fixtureRows.firstWhere((x) => x['id'] == id).addAll({'status': 'finished', 'home_score': home, 'away_score': away});
  }

  @override
  Future<void> cancelFixture(int id) async {
    calls.add('fxcancel $id');
    fixtureRows.firstWhere((x) => x['id'] == id)['status'] = 'cancelled';
  }

  @override
  Future<Map<int, Map<String, dynamic>>> fixturePools(List<int> ids) async {
    calls.add('pools ${ids.length}');
    return {
      for (final id in ids)
        if (id == 1 || id == 4)
          id: {
            'n': 9 + predictionRows.where((p) => p['fixture_id'] == id).length,
            'c1': 6 + predictionRows.where((p) => p['fixture_id'] == id && p['pick'] == '1').length,
            'cX': 1,
            'c2': 2,
          },
    };
  }

  @override
  Future<List<Map<String, dynamic>>> pendingFixtures() async => [
        for (final f in fixtureRows)
          if (f['status'] == 'upcoming' && f['live_state'] == 'finished') {...f},
      ];

  Map<String, dynamic>? syncState = {'on': true, 'took_at': DateTime.now().subtract(const Duration(minutes: 3)).toUtc().toIso8601String(), 'error': null, 'added': 4};

  @override
  Future<Map<String, dynamic>?> fixtureSyncState() async => syncState;

  @override
  Future<void> renameFixtureTeams(int id, String home, String away) async {
    calls.add('fxnames $id $home $away');
    final f = fixtureRows.firstWhere((x) => x['id'] == id);
    final was = {'${f['home_en']}': home, '${f['away_en']}': away};
    f.addAll({'home': home, 'away': away});
    for (final g in fixtureRows) {
      if (g['status'] != 'upcoming') continue;
      if (was[g['home_en']] case final n?) g['home'] = n;
      if (was[g['away_en']] case final n?) g['away'] = n;
    }
  }

  @override
  Future<List<Map<String, dynamic>>> fixtureChat(int id) async => [for (final m in fixtureMsgs) if (m['fixture_id'] == id) {...m}];

  @override
  Future<Map<String, dynamic>> sayInFixture(int id, String body) async {
    calls.add('fxsay $id $body');
    final m = {'id': _id++, 'fixture_id': id, 'user_id': nino.id, 'body': body, 'created_at': DateTime.now().toIso8601String()};
    fixtureMsgs.add(m);
    return m;
  }

  @override
  Stream<Map<String, dynamic>> liveFixtureChat(int id) => fxLive.stream.where((m) => m['fixture_id'] == id);

  // ---------- jobs ----------
  final jobRows = <Map<String, dynamic>>[
    {
      'id': 1, 'poster': 'u2', 'title': 'ფრონტენდ დეველოპერი', 'company': 'ტექნოპარკი', 'city': 'თბილისი', 'job_type': 'full', 'category': 'it', //
      'salary_from': 2500, 'salary_to': 4000, 'status': 'open', 'description': 'React და TypeScript, ორი წლის გამოცდილება.',
      'created_at': DateTime.now().subtract(const Duration(days: 2)).toIso8601String(),
    },
    {
      'id': 2, 'poster': 'u1', 'title': 'ბარისტა', 'company': 'კაფე კამპუსთან', 'city': 'თბილისი', 'job_type': 'part', 'category': 'food', //
      'salary_from': 1200, 'salary_to': null, 'status': 'open', 'description': 'საღამოს ცვლა.', 'created_at': DateTime.now().subtract(const Duration(days: 1)).toIso8601String(),
    },
  ];
  final applications = <Map<String, dynamic>>[
    {'job_id': 2, 'user_id': 'u2', 'status': 'new', 'cover': 'ერთი წელი ვმუშაობდი ყავის სახლში.', 'created_at': DateTime.now().subtract(const Duration(hours: 3)).toIso8601String()},
  ];

  @override
  Future<List<Map<String, dynamic>>> jobs({String cat = '', String type = '', String q = ''}) async {
    calls.add('jobs $cat $type $q'.trim());
    return [
      for (final j in jobRows)
        if (j['status'] == 'open' && (cat.isEmpty || j['category'] == cat) && (type.isEmpty || j['job_type'] == type) && (q.isEmpty || '${j['title']} ${j['company']} ${j['city']}'.contains(q))) {...j},
    ];
  }

  @override
  Future<({Map<String, dynamic> j, Map<String, dynamic>? mine, List<Map<String, dynamic>> apps})?> job(int id) async {
    final j = jobRows.where((x) => x['id'] == id).firstOrNull;
    if (j == null) return null;
    final mine = j['poster'] == nino.id;
    return (
      j: {...j},
      mine: mine ? null : applications.where((a) => a['job_id'] == id && a['user_id'] == nino.id).firstOrNull,
      apps: mine ? [for (final a in applications) if (a['job_id'] == id) {...a}] : <Map<String, dynamic>>[],
    );
  }

  @override
  Future<int> createJob(Map<String, dynamic> row) async {
    calls.add('job ${row['title']} ${row['category']} ${row['job_type']} ${row['salary_from']}');
    jobRows.add({...row, 'id': 3, 'poster': nino.id, 'status': 'open', 'created_at': DateTime.now().toIso8601String()});
    return 3;
  }

  @override
  Future<void> applyJob(int id, String cover) async {
    calls.add('apply $id $cover'.trim());
    applications.add({'job_id': id, 'user_id': nino.id, 'status': 'new', 'cover': cover, 'created_at': DateTime.now().toIso8601String()});
  }

  @override
  Future<void> setApplication(int job, String uid, String status) async {
    calls.add('appst $job $uid $status');
    final a = applications.firstWhere((a) => a['job_id'] == job && a['user_id'] == uid);
    if (status != 'seen' || a['status'] == 'new') a['status'] = status;
  }

  @override
  Future<void> setJobStatus(int id, String status) async {
    calls.add('jobst $id $status');
    jobRows.firstWhere((x) => x['id'] == id)['status'] = status;
  }

  @override
  Future<void> deleteJob(int id) async {
    calls.add('jobdel $id');
    jobRows.removeWhere((x) => x['id'] == id);
  }

  @override
  Future<({List<Map<String, dynamic>> posted, List<Map<String, dynamic>> applied, List<Map<String, dynamic>> jobs})> myJobs() async {
    final applied = [for (final a in applications) if (a['user_id'] == nino.id) {...a}];
    return (
      posted: [for (final j in jobRows) if (j['poster'] == nino.id) {...j}],
      applied: applied,
      jobs: [for (final j in jobRows) if (applied.any((a) => a['job_id'] == j['id'])) {...j}],
    );
  }

  @override
  Future<List<Map<String, dynamic>>> myPages() async => [for (final p in pageRows) if (p['owner'] == nino.id) {'id': p['id'], 'name': p['name']}];

  // ---------- calls and rooms ----------
  final callIn = StreamController<Map<String, dynamic>>.broadcast();
  final signals = <(String, Map<String, dynamic>)>[];
  final roomRows = <Map<String, dynamic>>[
    {'id': 30, 'host': 'u2', 'kind': 'supra', 'title': 'მათემატიკა: მზადება შუალედურისთვის', 'topic': 'other', 'is_private': false, 'live': true, 'created_at': DateTime.now().subtract(const Duration(minutes: 20)).toIso8601String()},
    {'id': 31, 'host': 'u3', 'kind': 'birja', 'title': 'რომელი ფაკულტეტი ავირჩიოთ?', 'topic': 'career', 'is_private': false, 'live': true, 'created_at': DateTime.now().subtract(const Duration(minutes: 5)).toIso8601String()},
    {'id': 32, 'host': 'u4', 'kind': 'live', 'title': 'ლექცია ხელოვნურ ინტელექტზე', 'topic': 'other', 'is_private': false, 'live': true, 'created_at': DateTime.now().subtract(const Duration(minutes: 2)).toIso8601String()},
  ];
  final links = <int, FakeRoomLink>{};

  @override
  Stream<Map<String, dynamic>> callSignals() => callIn.stream;
  @override
  Future<void> callSignal(String to, Map<String, dynamic> payload) async => signals.add((to, {...payload, 'from': nino.id}));

  @override
  Future<List<Map<String, dynamic>>> rooms(String kind) async {
    calls.add('rooms $kind');
    return [for (final r in roomRows) if (r['kind'] == kind && r['live'] == true) {...r}];
  }

  @override
  Future<Map<String, dynamic>?> room(int id) async {
    final r = roomRows.where((x) => x['id'] == id).firstOrNull;
    return r == null ? null : {...r};
  }

  @override
  Future<int> createRoom({required String kind, required String title, String topic = 'other', bool private = false}) async {
    calls.add('room $kind $title $topic $private');
    roomRows.add({'id': 33, 'host': nino.id, 'kind': kind, 'title': title, 'topic': topic, 'is_private': private, 'live': true, 'created_at': DateTime.now().toIso8601String()});
    return 33;
  }

  @override
  Future<void> endRoom(int id) async {
    calls.add('roomend $id');
    roomRows.firstWhere((x) => x['id'] == id)['live'] = false;
  }

  @override
  Future<int> inviteToRoom(int id, List<String> users) async {
    calls.add('roominvite $id ${users.join(',')}');
    return users.length;
  }

  @override
  Future<int> startGroupCall(int convId) async {
    calls.add('groupcall $convId');
    roomRows.add({'id': 34, 'host': nino.id, 'kind': 'supra', 'title': 'ზარი · კლასელები', 'topic': 'other', 'is_private': true, 'live': true, 'created_at': DateTime.now().toIso8601String()});
    return 34;
  }

  @override
  Future<int> liveGift(int room, String emoji) async {
    calls.add('livegift $room $emoji');
    return 12400;
  }

  @override
  RoomLink roomLink(int id) => links[id] = FakeRoomLink(id);

  /// the error reports sent
  final errors = <Map<String, dynamic>>[];
  @override
  Future<void> reportError(Map<String, dynamic> row) async => errors.add(row);

  /// the games' channels made, by name ('lobby', 'game-…')
  final gameLinks = <String, FakeRoomLink>{};
  @override
  RoomLink gameLink(String channel, List<String> events) => gameLinks[channel] = FakeRoomLink(0, channel);

  /// people an adult may not reach (a pupil they do not know)
  final unreachable = <String>{};
  @override
  Future<Set<String>> reachable(List<String> ids) async {
    calls.add('reachable ${ids.join(',')}');
    return {for (final i in ids) if (!unreachable.contains(i)) i};
  }

  @override
  Future<void> matchMeet(String gid, String game, String opp, int side) async => calls.add('meet $gid $game $opp $side');

  @override
  Future<int?> matchReport(String gid, int res) async {
    calls.add('report $gid $res');
    return 12;
  }

  // ---------- the team's panel ----------
  final reportRows = <Map<String, dynamic>>[
    {'id': 1, 'reporter': 'u3', 'target_type': 'post', 'target_id': '105', 'reason': 'სპამი', 'details': 'იგივე რეკლამა ყველგან', 'status': 'open', 'created_at': DateTime.now().subtract(const Duration(hours: 3)).toIso8601String()},
    {'id': 2, 'reporter': 'u4', 'target_type': 'post', 'target_id': '105', 'reason': 'შეურაცხყოფა', 'details': null, 'status': 'open', 'created_at': DateTime.now().subtract(const Duration(hours: 2)).toIso8601String()},
    {'id': 3, 'reporter': 'u2', 'target_type': 'user', 'target_id': 'u6', 'reason': 'ყალბი პროფილი', 'details': null, 'status': 'open', 'created_at': DateTime.now().subtract(const Duration(hours: 1)).toIso8601String()},
  ];
  final words = <String>['ცუდი'];
  final adminPromoRows = <Map<String, dynamic>>[
    {
      'id': 1, 'kind': 'post', 'brand': 'Peera', 'brand_url': null, 'title': 'ახალი სასწავლო ოთახები', 'body': 'ისწავლე კურსელებთან ერთად', 'media_url': null, 'media_type': 'image', //
      'w': null, 'h': null, 'link': '#rooms', 'cta': 'ნახვა', 'every': 8, 'starts_at': DateTime.now().subtract(const Duration(days: 2)).toIso8601String(), 'ends_at': null,
      'active': true, 'reach': 1200, 'clicks': 84, 'created_at': DateTime.now().subtract(const Duration(days: 2)).toIso8601String(),
    },
  ];
  final sentBroadcasts = <Map<String, dynamic>>[];

  @override
  Future<Map<String, dynamic>> adminStats() async => {
        'users': 1520, 'users_today': 12, 'active_today': 340, 'active_week': 910, 'posts_today': 88, 'comments_today': 240, 'messages_today': 1300, 'stories_live': 41, //
        'groups': 36, 'pages': 18, 'events_soon': 7, 'rooms_live': 3, 'listings': 64, 'recipes': 22, 'promos_live': 1, 'banned': 4, 'coins_total': 120400,
        'open_reports': reportRows.where((r) => r['status'] == 'open').length, 'pending_verifications': 1, 'pending_ads': 1,
        'days': [for (var i = 13; i >= 0; i--) {'d': DateTime.now().subtract(Duration(days: i)).toIso8601String().substring(0, 10), 'users': 5 + i % 4, 'posts': 40 + i * 3}],
      };

  @override
  Future<List<Map<String, dynamic>>> reports(String status) async => [for (final r in reportRows) if (r['status'] == status) {...r}];

  @override
  Future<Map<String, Map<String, dynamic>>> reportTargets(Map<String, List<String>> ids) async => {
        for (final id in ids['post'] ?? const <String>[])
          if ([..._posts, ..._orig.values].where((p) => '${p.id}' == id).firstOrNull case final p?) 'post:$id': {'id': p.id, 'author': p.author, 'body': p.body, 'media': [], 'hidden': false},
      };

  @override
  Future<void> resolveReport(int id, String status) async {
    calls.add('resolve report $id $status');
    reportRows.firstWhere((r) => r['id'] == id)['status'] = status;
  }

  @override
  Future<void> adminDelete(String table, int id) async => calls.add('delete $table $id');
  @override
  Future<void> adminBan(String uid, bool banned) async => calls.add('ban $uid $banned');

  @override
  Future<List<Map<String, dynamic>>> verifyRequests() async => [
        {'id': 5, 'user_id': 'u5', 'selfie_url': 'u5/selfie.jpg', 'signed': null, 'created_at': DateTime.now().subtract(const Duration(hours: 5)).toIso8601String()},
      ];
  @override
  Future<void> adminVerify(int request, bool approve) async => calls.add('verify $request $approve');

  @override
  Future<List<({Map<String, dynamic> ad, Post? post})>> adsToReview() async => [
        (
          ad: {'id': 9, 'page_id': 2, 'post_id': 101, 'budget': 500, 'spent': 0, 'status': 'pending', 'page': {'id': 2, 'name': 'მთის ტურები', 'hue': 140, 'verified': false}},
          post: _posts.firstWhere((p) => p.id == 101),
        ),
      ];
  @override
  Future<void> reviewAd(int id, bool approve) async => calls.add('ad $id $approve');

  @override
  Future<List<(Profile, DateTime)>> adminUsers({String q = '', String filter = 'new'}) async {
    calls.add('users $filter $q'.trim());
    final all = [nino, giorgi, mariam, luka, ana, dato];
    return [
      for (final p in all)
        if ((q.isEmpty || p.name.contains(q) || (p.username ?? '').contains(q)) && (filter != 'staff' || p.role != null)) (p, DateTime.now().subtract(Duration(days: all.indexOf(p) + 1))),
    ];
  }

  @override
  Future<Map<String, dynamic>> adminUserInfo(String uid) async => {'posts': 12, 'comments': 40, 'friends': 9, 'coins': 300, 'reports': 1, 'reported_content': 0, 'last_seen': DateTime.now().toIso8601String(), 'email': 'user@example.com'};
  @override
  Future<void> adminNotifyUser(String uid, String text) async => calls.add('notify $uid $text');
  @override
  Future<void> adminUnverify(String uid) async => calls.add('unverify $uid');
  @override
  Future<void> adminSetRole(String uid, String role) async => calls.add('role $uid $role');

  @override
  Future<List<Map<String, dynamic>>> adminPages(String q) async => [
        for (final p in pageRows)
          if (q.isEmpty || '${p['name']}'.contains(q)) {'id': p['id'], 'name': p['name'], 'kind': p['kind'], 'hue': p['hue'] ?? 200, 'verified': p['verified'] == true, 'owner': p['owner'], 'avatar_url': null},
      ];

  @override
  Future<List<String>> badWords() async => [...words];
  @override
  Future<void> addBadWord(String w) async {
    calls.add('word $w');
    words.add(w);
  }

  @override
  Future<void> deleteBadWord(String w) async {
    calls.add('unword $w');
    words.remove(w);
  }

  @override
  Future<List<Map<String, dynamic>>> adminContent(String table, String cols, {String? textCol, String q = '', bool hiddenOnly = false, int from = 0}) async {
    calls.add('content $table $q $hiddenOnly'.trim());
    if (table == 'posts') {
      return [
        for (final p in _posts)
          if (q.isEmpty || p.body.contains(q)) {'id': p.id, 'author': p.author, 'body': p.body, 'media': [], 'hidden': false, 'created_at': p.createdAt.toIso8601String()},
      ];
    }
    if (table == 'rooms') return [for (final r in roomRows) {...r}];
    return [];
  }

  @override
  Future<List<Map<String, dynamic>>> adminPromos() async => [for (final p in adminPromoRows) {...p}];
  @override
  Future<void> savePromo(Map<String, dynamic> row, {int? id}) async {
    calls.add('promo ${id ?? 'new'} ${row['kind']} ${row['title']}');
    if (id == null) adminPromoRows.insert(0, {...row, 'id': 2, 'active': true, 'reach': 0, 'clicks': 0, 'created_at': DateTime.now().toIso8601String()});
  }

  @override
  Future<void> setPromoActive(int id, bool on) async {
    calls.add('promo $id active $on');
    adminPromoRows.firstWhere((p) => p['id'] == id)['active'] = on;
  }

  @override
  Future<void> deletePromo(int id) async {
    calls.add('promodel $id');
    adminPromoRows.removeWhere((p) => p['id'] == id);
  }

  @override
  Future<int> broadcast({required String text, String? link, required String aud, String? region, bool dry = false}) async {
    if (dry) return aud == 'me' ? 1 : (aud == 'region' ? 120 : 1500);
    calls.add('broadcast $aud ${region ?? ''} $text'.replaceAll('  ', ' '));
    sentBroadcasts.insert(0, {'id': sentBroadcasts.length + 1, 'sent_by': nino.id, 'text': text, 'link': link, 'audience': {'aud': aud, 'region': region}, 'sent': 1500, 'created_at': DateTime.now().toIso8601String()});
    return aud == 'me' ? 1 : 1500;
  }

  @override
  Future<List<Map<String, dynamic>>> broadcasts() async => [...sentBroadcasts];
  @override
  Future<void> setAppSetting(String key, Map<String, dynamic> value) async {
    calls.add('setting $key ${value['on'] ?? value['off']}');
    settings[key] = value;
  }

  @override
  Future<List<Map<String, dynamic>>> clientErrors() async => [
        for (var i = 0; i < 3; i++)
          {'id': i, 'user_id': 'u${i + 2}', 'created_at': DateTime.now().subtract(Duration(minutes: i * 10)).toIso8601String(), 'msg': 'TypeError: x is null', 'src': 'app.js', 'line': 12, 'col': 4, 'stack': 'at f (app.js:12:4)', 'page': 'feed', 'ua': 'Android', 'ver': '45'},
      ];
  @override
  Future<void> deleteClientErrors(String msg, String? src) async => calls.add('errdel $msg');

  @override
  Future<List<Map<String, dynamic>>> adminLog() async => [
        {'id': 1, 'actor': 'u1', 'action': 'ban', 'target': 'u6', 'detail': {'name': 'დათო'}, 'created_at': DateTime.now().subtract(const Duration(hours: 1)).toIso8601String()},
        {'id': 2, 'actor': null, 'action': 'hide', 'target': 'post:105', 'detail': {}, 'created_at': DateTime.now().subtract(const Duration(hours: 2)).toIso8601String()},
      ];
}

/// A room's channel in memory: what this phone sent, and the test playing the others.
class FakeRoomLink implements RoomLink {
  FakeRoomLink(this.id, [this.name = '']);
  final int id;
  final String name;
  final sent = <(String, Map<String, dynamic>)>[];
  final tracked = <Map<String, dynamic>>[];
  final presenceIn = StreamController<Map<String, Map<String, dynamic>>>.broadcast();
  final eventsIn = StreamController<(String, Map<String, dynamic>)>.broadcast();
  bool left = false;

  @override
  Stream<Map<String, Map<String, dynamic>>> get presence => presenceIn.stream;
  @override
  Stream<(String, Map<String, dynamic>)> get events => eventsIn.stream;
  @override
  Future<void> join(Map<String, dynamic> me) async => tracked.add(me);
  @override
  Future<void> track(Map<String, dynamic> me) async => tracked.add(me);
  @override
  void send(String event, Map<String, dynamic> payload) => sent.add((event, {...payload, 'from': 'u1'}));
  @override
  Future<void> leave() async => left = true;
}
