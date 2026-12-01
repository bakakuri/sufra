import '../profile/profile.dart';

int asInt(Object? v, [int d = 0]) => v is num ? v.toInt() : int.tryParse('${v ?? ''}') ?? d;
double? asNum(Object? v) => v is num ? v.toDouble() : double.tryParse('${v ?? ''}');
DateTime asTime(Object? v) => (DateTime.tryParse('${v ?? ''}') ?? DateTime.now()).toLocal();
String? _web(Object? u) => u is String && RegExp(r'^https?://').hasMatch(u) ? u : null;
Map<String, dynamic>? _map(Object? v) => v is Map ? Map<String, dynamic>.from(v) : null;

/// A photo or a video of a post or a message, as the site stores it: the full file, a ~1080 copy (md) and a ~480 one (sm).
class Media {
  const Media({required this.url, this.type = 'image', this.w = 0, this.h = 0, this.md, this.sm, this.poster, this.dur, this.pic});
  final String url, type;
  final int w, h;
  final String? md, sm, poster;

  /// a new profile picture ('avatar') or cover ('cover'), when the post tells of one
  final String? pic;

  Media withPic(String p) => Media(url: url, type: type, w: w, h: h, md: md, sm: sm, poster: poster, dur: dur, pic: p);

  /// a video's length in seconds, when known
  final double? dur;

  bool get isVideo => type == 'video';

  /// what a list shows
  String get mid => md ?? url;
  String get small => sm ?? md ?? url;

  /// the frame of a post follows the first photo, between 4:5 and 1.91:1; square when its size is unknown
  double get box => w > 0 && h > 0 ? (w / h).clamp(.8, 1.91).toDouble() : 1;

  static Media? fromJson(Object? v) {
    final j = _map(v);
    final u = _web(j?['url']);
    if (j == null || u == null) return null;
    return Media(
      url: u,
      type: j['type'] == 'video' ? 'video' : 'image',
      w: asInt(j['w']),
      h: asInt(j['h']),
      md: _web(j['md']),
      sm: _web(j['sm']),
      poster: _web(j['poster']),
      dur: asNum(j['dur']),
      pic: j['pic'] == 'avatar' || j['pic'] == 'cover' ? '${j['pic']}' : null,
    );
  }

  static List<Media> listOf(Object? v) => v is List ? v.map(Media.fromJson).whereType<Media>().toList() : const [];

  Map<String, dynamic> toJson() => {
        'url': url,
        'type': type,
        if (w > 0) 'w': w,
        if (h > 0) 'h': h,
        if (md != null) 'md': md,
        if (sm != null) 'sm': sm,
        if (poster != null) 'poster': poster,
        if (dur != null) 'dur': dur,
        if (pic != null) 'pic': pic,
      };
}

class Poll {
  const Poll(this.q, this.opts);
  final String q;
  final List<String> opts;
  static Poll? fromJson(Object? v) {
    final j = _map(v);
    final o = j?['opts'];
    if (j == null || o is! List || o.isEmpty) return null;
    return Poll('${j['q'] ?? ''}', o.map((x) => '$x').toList());
  }
}

/// One post of the feed (the site's POSTSEL), with the author or the page it was written as.
class Post {
  Post({
    required this.id,
    required this.author,
    required this.createdAt,
    required this.cursor,
    this.body = '',
    this.media = const [],
    this.poll,
    this.edited = false,
    this.repostOf,
    this.ap,
    this.pageName,
    this.groupName,
    this.placeName,
    this.placeId,
    this.groupId,
    this.pageId,
    this.hidden = false,
    this.pending = false,
    this.tags = const [],
    this.isClip = false,
    this.topic,
    this.gifts = const {},
  });

  /// the gifts on each photo ({"photo index": {gift: count}}); changed in place when one is given
  Map<String, Map<String, int>> gifts;

  /// posts.gifts as it comes: an older flat {gift: count} belongs to the first photo
  static Map<String, Map<String, int>> giftsOf(Object? g) {
    if (g is! Map) return {};
    if (g.values.any((v) => v is num)) return {'0': {for (final e in g.entries) '${e.key}': asInt(e.value)}};
    return {
      for (final e in g.entries)
        if (e.value is Map) '${e.key}': {for (final x in (e.value as Map).entries) '${x.key}': asInt(x.value)},
    };
  }

  /// a group's topic (rubric) it was posted under
  final String? topic;

  /// posted as a clip (a short video for the clips tab)
  final bool isClip;

  final int id;
  final String author, body, cursor;
  final DateTime createdAt;
  final List<Media> media;
  final Poll? poll;
  final bool edited, hidden, pending;
  final int? repostOf;
  final List<String> tags;

  /// who wrote it: the person, or the page drawn as one (id "page:…")
  final Profile? ap;
  final String? pageName, groupName, placeName;
  final int? placeId;

  /// the group it was posted in, the page it was posted as
  final int? groupId, pageId;

  /// the shared post, for reposts
  Post? original;

  bool get plainRepost => repostOf != null && body.trim().isEmpty;
  bool get byPage => pageName != null;

  factory Post.fromJson(Map<String, dynamic> j) {
    final page = _map(j['page']), ap = _map(j['ap']);
    Profile? who;
    if (page != null) {
      who = Profile(
        id: 'page:${page['id']}',
        name: '${page['name'] ?? ''}',
        avatarUrl: page['avatar_url'] as String?,
        hue: asInt(page['hue'], 200),
        verified: page['verified'] == true,
      );
    } else if (ap != null) {
      who = Profile.fromJson(ap);
    }
    return Post(
      id: asInt(j['id']),
      author: '${j['author'] ?? ''}',
      body: '${j['body'] ?? ''}',
      createdAt: asTime(j['created_at']),
      cursor: '${j['created_at'] ?? ''}',
      media: Media.listOf(j['media']),
      poll: Poll.fromJson(j['poll']),
      edited: j['edited_at'] != null,
      repostOf: j['repost_of'] == null ? null : asInt(j['repost_of']),
      ap: who,
      pageName: page == null ? null : '${page['name'] ?? ''}',
      groupName: _map(j['grp'])?['name'] as String?,
      placeName: _map(j['pl'])?['name'] as String?,
      placeId: _map(j['pl'])?['id'] == null ? null : asInt(_map(j['pl'])!['id']),
      groupId: j['group_id'] == null ? null : asInt(j['group_id']),
      pageId: j['page_id'] == null ? null : asInt(j['page_id']),
      hidden: j['hidden'] == true,
      pending: j['pending'] == true,
      tags: j['tags'] is List ? (j['tags'] as List).map((x) => '$x').toList() : const [],
      isClip: j['is_clip'] == true,
      gifts: giftsOf(j['gifts']),
      topic: '${j['topic'] ?? ''}'.isEmpty ? null : '${j['topic']}',
    );
  }
}

/// The 💡 reaction is stored as 🍷 (the site's old wine glass)
const reactions = ['👍', '❤️', '😂', '😮', '😢', '😡', '🍷'];
String reactionGlyph(String e) => e == '🍷' ? '💡' : e;

/// Reactions, comments, the poll and "saved" for one post (feed_stats); changed in place when you react.
class PostStats {
  PostStats({Map<String, int>? reactions, this.mine, this.comments = 0, Map<int, int>? votes, this.myVote, this.saved = false, this.gradeAvg, this.gradeN = 0, this.myGrade})
      : reactions = reactions ?? {},
        votes = votes ?? {};

  final Map<String, int> reactions;
  String? mine;
  int comments;
  final Map<int, int> votes;
  int? myVote;
  bool saved;

  /// photo grades ("5+" counts as 6): the average and how many, others' only; and mine
  double? gradeAvg;
  int gradeN;
  String? myGrade;

  static double _gv(String g) => g == '5+' ? 6 : (double.tryParse(g) ?? 0);

  /// my grade changed: the count and the average as the site recounts them
  void setGrade(String g) {
    final prev = myGrade, n = gradeN, avg = gradeAvg ?? 0;
    myGrade = g;
    gradeN = prev != null ? n : n + 1;
    gradeAvg = ((avg * n - (prev != null ? _gv(prev) : 0) + _gv(g)) / gradeN * 10).round() / 10;
  }

  int get total => reactions.values.fold(0, (a, b) => a + b);
  int get voteTotal => votes.values.fold(0, (a, b) => a + b);
  List<String> get top {
    final e = reactions.entries.where((x) => x.value > 0).toList()..sort((a, b) => b.value.compareTo(a.value));
    return e.take(3).map((x) => x.key).toList();
  }

  void setReaction(String? e) {
    final old = mine;
    if (old != null) {
      final n = (reactions[old] ?? 1) - 1;
      if (n > 0) {
        reactions[old] = n;
      } else {
        reactions.remove(old);
      }
    }
    if (e != null) reactions[e] = (reactions[e] ?? 0) + 1;
    mine = e;
  }

  void setVote(int i) {
    final old = myVote;
    if (old == i) return;
    if (old != null) votes[old] = (votes[old] ?? 1) > 1 ? votes[old]! - 1 : 0;
    votes[i] = (votes[i] ?? 0) + 1;
    myVote = i;
  }

  factory PostStats.fromJson(Map<String, dynamic> j) {
    final r = _map(j['reactions']) ?? const {}, v = _map(j['votes']) ?? const {};
    return PostStats(
      reactions: {for (final e in r.entries) e.key: asInt(e.value)},
      mine: j['my_reaction'] as String?,
      comments: asInt(j['comments']),
      votes: {for (final e in v.entries) asInt(e.key): asInt(e.value)},
      myVote: j['my_vote'] == null ? null : asInt(j['my_vote']),
      saved: j['saved'] == true,
      gradeAvg: j['grade_avg'] == null ? null : double.tryParse('${j['grade_avg']}'),
      gradeN: asInt(j['grade_n']),
      myGrade: j['my_grade'] as String?,
    );
  }
}

class Comment {
  Comment(
      {required this.id, required this.postId, required this.author, required this.body, required this.createdAt, this.parentId, this.replyTo, this.ap, this.likes = 0, this.media, this.sticker});
  final int id, postId;
  final String author, body;
  final DateTime createdAt;

  /// what it hangs under (two steps in at most), and the comment it answers (an answer beside one it answers names it)
  final int? parentId, replyTo;
  final Profile? ap;
  final int likes;
  final Media? media;

  /// a sticker comment's sticker (its words are only the server's placeholder)
  final String? sticker;

  factory Comment.fromJson(Map<String, dynamic> j) {
    final m = j['media'];
    return Comment(
      id: asInt(j['id']),
      postId: asInt(j['post_id']),
      author: '${j['author'] ?? ''}',
      body: '${j['body'] ?? ''}',
      createdAt: asTime(j['created_at']),
      parentId: j['parent_id'] == null ? null : asInt(j['parent_id']),
      replyTo: j['reply_to'] == null ? null : asInt(j['reply_to']),
      ap: _map(j['profiles']) == null ? null : Profile.fromJson(_map(j['profiles'])!),
      likes: asInt(j['likes']),
      media: m is List ? Media.listOf(m).firstOrNull : Media.fromJson(m),
      sticker: m is Map && m['sticker'] is String ? m['sticker'] as String : null,
    );
  }
}

/// One conversation of my_chats(): the others in it (members), the last message, unread count.
class Chat {
  Chat({
    required this.convId,
    this.isGroup = false,
    this.title,
    this.lastAt,
    this.lastBody,
    this.lastKind,
    this.lastSender,
    this.unread = 0,
    this.members = const [],
    this.mutedUntil,
    this.archived = false,
  });
  final int convId;
  final bool isGroup;
  final String? title, lastBody, lastKind, lastSender;
  final DateTime? lastAt, mutedUntil;
  int unread;
  final List<String> members;
  final bool archived;

  /// a group's own chat (groups.conv_id): the group and its picture, filled in after my_chats
  int? groupId;
  String? pic;

  bool get muted => mutedUntil != null && mutedUntil!.isAfter(DateTime.now());
  String? get other => !isGroup && members.isNotEmpty ? members.first : null;

  /// the last line under the name (the site's lastTxt)
  String get lastText => switch (lastKind) {
        'voice' => '🎤 ხმოვანი',
        'image' => '📷 ფოტო',
        _ => (lastBody ?? '').isNotEmpty ? lastBody! : (lastKind == 'text' ? 'შეტყობინება წაიშალა' : ''),
      };

  factory Chat.fromJson(Map<String, dynamic> j) => Chat(
        convId: asInt(j['conv_id']),
        isGroup: j['is_group'] == true,
        title: j['title'] as String?,
        lastAt: j['last_message_at'] == null ? null : asTime(j['last_message_at']),
        lastBody: j['last_body'] as String?,
        lastKind: j['last_kind'] as String?,
        lastSender: j['last_sender'] as String?,
        unread: asInt(j['unread']),
        members: j['members'] is List ? (j['members'] as List).map((x) => '$x').toList() : const [],
        mutedUntil: j['muted_until'] == null ? null : asTime(j['muted_until']),
        archived: j['archived'] == true,
      );
}

class Message {
  Message({
    required this.id,
    required this.convId,
    required this.sender,
    required this.createdAt,
    this.body = '',
    this.kind = 'text',
    this.media,
    this.replyTo,
    this.edited = false,
    this.deleted = false,
    this.expiresAt,
    this.sending = false,
  });
  final int id, convId;
  final String sender, body, kind;
  final DateTime createdAt;
  final Map<String, dynamic>? media;
  final int? replyTo;
  final bool edited, deleted, sending;
  final DateTime? expiresAt;

  bool get gone => expiresAt != null && expiresAt!.isBefore(DateTime.now());
  Media? get photo => kind == 'image' ? Media.fromJson(media) : null;

  Message copyWith({String? body, bool? edited, bool? deleted, bool clearMedia = false}) => Message(
        id: id,
        convId: convId,
        sender: sender,
        createdAt: createdAt,
        body: body ?? this.body,
        kind: kind,
        media: clearMedia ? null : media,
        replyTo: replyTo,
        edited: edited ?? this.edited,
        deleted: deleted ?? this.deleted,
        expiresAt: expiresAt,
        sending: sending,
      );

  factory Message.fromJson(Map<String, dynamic> j) => Message(
        id: asInt(j['id']),
        convId: asInt(j['conv_id']),
        sender: '${j['sender'] ?? ''}',
        body: '${j['body'] ?? ''}',
        kind: '${j['kind'] ?? 'text'}',
        media: _map(j['media']),
        createdAt: asTime(j['created_at']),
        replyTo: j['reply_to'] == null ? null : asInt(j['reply_to']),
        edited: j['edited_at'] != null,
        deleted: j['deleted'] == true,
        expiresAt: j['expires_at'] == null ? null : asTime(j['expires_at']),
      );
}

/// A row of friendships: who asked whom, and whether it was accepted.
class Rel {
  const Rel(this.requester, this.addressee, this.accepted);
  final String requester, addressee;
  final bool accepted;
  String otherThan(String me) => requester == me ? addressee : requester;
  factory Rel.fromJson(Map<String, dynamic> j) => Rel('${j['requester']}', '${j['addressee']}', j['status'] == 'accepted');
}

enum Friendship { none, friends, sent, received }

/// Someone you may know (friend_suggestions): the person and the number of friends in common.
class Suggestion {
  const Suggestion(this.p, this.mutual);
  final Profile p;
  final int mutual;
}

class Counts {
  const Counts(this.friends, this.posts, {this.likes});
  final int friends, posts;

  /// the reactions on their posts, all together (null when they could not be counted)
  final int? likes;
}

/// One story: a photo or a video for a day.
class Story {
  const Story({
    required this.id,
    required this.author,
    required this.url,
    required this.createdAt,
    this.video = false,
    this.postId,
    this.close = false,
    this.seen = false,
    this.itemId,
    this.expiresAt,
    this.poll,
    this.stickers = const [],
  });
  final int id;

  /// a poll on it: its question and two to four answers ({q, opts})
  final Map<String, dynamic>? poll;

  /// things placed on it (people.js storyCompose): a person (mention), a place, a countdown (count), a question (ask);
  /// each with its place as parts of the picture (x, y)
  final List<Map<String, dynamic>> stickers;


  /// in a highlight: its row there (to take it out)
  final int? itemId;

  /// while it is still up for everyone (the archive marks it)
  final DateTime? expiresAt;
  final String author, url;
  final DateTime createdAt;
  final bool video, close, seen;
  final int? postId;

  Story seenNow() => Story(
      id: id, author: author, url: url, createdAt: createdAt, video: video, postId: postId, close: close, seen: true, itemId: itemId, expiresAt: expiresAt, poll: poll, stickers: stickers);

  List<String> get pollOpts => poll != null && poll!['opts'] is List ? [for (final o in poll!['opts'] as List) '$o'] : const [];

  factory Story.fromJson(Map<String, dynamic> j, {bool seen = false}) => Story(
        id: asInt(j['id']),
        author: '${j['author'] ?? ''}',
        url: '${j['media_url'] ?? ''}',
        createdAt: asTime(j['created_at']),
        video: j['media_type'] == 'video',
        postId: j['post_id'] == null ? null : asInt(j['post_id']),
        close: j['audience'] == 'close',
        seen: seen,
        expiresAt: j['expires_at'] == null ? null : asTime(j['expires_at']),
        poll: _map(j['poll']),
        stickers: [for (final x in (j['stickers'] is List ? j['stickers'] as List : const [])) if (x is Map) Map<String, dynamic>.from(x)],
      );
}

/// Someone's stories, oldest first, and whether you have seen them all.
class StoryGroup {
  StoryGroup(this.author, this.list);
  final String author;
  final List<Story> list;
  bool get seen => list.every((s) => s.seen);

  /// where to start: the first one not seen yet
  int get firstUnseen {
    final i = list.indexWhere((s) => !s.seen);
    return i < 0 ? 0 : i;
  }
}

/// Who saw a story of mine, and the reaction they left.
class StoryWatcher {
  const StoryWatcher(this.user, this.reaction);
  final String user;
  final String? reaction;
}

/// The reactions under a story (the site's SV_RX)
const storyReactions = ['❤️', '😂', '😮', '😢', '🔥', '👏', '🍷'];

/// The interests a dating profile picks from (the site's INTERESTS), at most six.
const datingInterests = [
  'სწავლა', 'ლაშქრობა', 'მოგზაურობა', 'ნარდი', 'ჭადრაკი', 'კინო', 'მუსიკა', 'ცეკვა', 'სპორტი', //
  'წიგნები', 'ფოტოგრაფია', 'კულინარია', 'ყავა', 'ზღვა', 'მთა', 'თამაშები', 'ხელოვნება', 'პროგრამირება',
];

/// My side of dating: whether I may use it (18+), whether it is on, and what my card says.
class DatingMe {
  const DatingMe({
    this.adult = false,
    this.on = false,
    this.gender,
    this.seeking = 'all',
    this.bio = '',
    this.interests = const [],
    this.photo = false,
  });
  final bool adult, on, photo;

  /// 'f', 'm', 'x'
  final String? gender;

  /// 'f', 'm', 'all'
  final String seeking;
  final String bio;
  final List<String> interests;

  DatingMe copyWith({bool? on, String? gender, String? seeking, String? bio, List<String>? interests}) => DatingMe(
        adult: adult,
        on: on ?? this.on,
        gender: gender ?? this.gender,
        seeking: seeking ?? this.seeking,
        bio: bio ?? this.bio,
        interests: interests ?? this.interests,
        photo: photo,
      );
}

/// A person in the dating deck (dating_feed).
class DatingCard {
  const DatingCard({
    required this.id,
    required this.name,
    this.age = 0,
    this.city,
    this.hue = 200,
    this.avatarUrl,
    this.bio = '',
    this.interests = const [],
    this.verified = false,
    this.likedMe = false,
  });
  final String id, name, bio;
  final String? city, avatarUrl;
  final int age, hue;
  final List<String> interests;
  final bool verified, likedMe;

  String get first => name.trim().split(' ').first;

  Profile get profile => Profile(id: id, name: name, avatarUrl: avatarUrl, hue: hue, city: city, verified: verified, onboarded: true);

  factory DatingCard.fromJson(Map<String, dynamic> j) => DatingCard(
        id: '${j['id']}',
        name: '${j['name'] ?? ''}',
        age: asInt(j['age']),
        city: j['city'] as String?,
        hue: j['hue'] == null ? 200 : asInt(j['hue']),
        avatarUrl: j['avatar_url'] as String?,
        bio: '${j['dating_bio'] ?? ''}',
        interests: [for (final x in (j['interests'] as List? ?? const [])) '$x'],
        verified: j['verified'] == true,
        likedMe: j['liked_me'] == true,
      );
}

/// A Joker table on the server (jk_tables): the seats (people; the empty ones get bots when it starts),
/// 'wait' → 'play' → 'over' (or 'closed'), and the game's public state the server keeps.
class JkTable {
  const JkTable({
    required this.id,
    required this.host,
    this.len = 'quick',
    this.seats = const [null, null, null, null],
    this.status = 'wait',
    this.pub = false,
    this.state = const {},
    this.updatedAt,
  });
  final int id;
  final String host, len, status;
  final List<String?> seats;
  final bool pub;
  final Map<String, dynamic> state;
  final DateTime? updatedAt;

  int get free => seats.where((s) => s == null).length;
  bool get srv => state['srv'] == true;

  factory JkTable.fromJson(Map<String, dynamic> j) => JkTable(
        id: asInt(j['id']),
        host: '${j['host'] ?? ''}',
        len: '${j['len'] ?? 'quick'}',
        seats: [for (final s in (j['seats'] as List? ?? const [null, null, null, null])) s == null ? null : '$s'],
        status: '${j['status'] ?? 'wait'}',
        pub: j['pub'] == true,
        state: j['state'] is Map ? Map<String, dynamic>.from(j['state'] as Map) : {if (j['srv'] == true) 'srv': true},
        updatedAt: DateTime.tryParse('${j['updated_at'] ?? ''}')?.toLocal(),
      );
}

/// A place on the live map (live_map): whose, where, how exactly, since and until when.
class LiveSpot {
  const LiveSpot({
    required this.userId,
    required this.lat,
    required this.lng,
    this.acc = 0,
    this.speed,
    this.audience = 'friends',
    this.approx = false,
    required this.updatedAt,
    this.expiresAt,
    this.friend = false,
  });
  final String userId, audience;
  final double lat, lng;
  final int acc;
  final double? speed;
  final bool approx, friend;
  final DateTime updatedAt;
  final DateTime? expiresAt;

  /// refreshed in the last three minutes (otherwise the last place, greyed)
  bool get live => DateTime.now().difference(updatedAt) < const Duration(minutes: 3);

  static double _d(Object? v) => v is num ? v.toDouble() : double.tryParse('${v ?? ''}') ?? 0;

  factory LiveSpot.fromJson(Map<String, dynamic> j) => LiveSpot(
        userId: '${j['user_id']}',
        lat: _d(j['lat']),
        lng: _d(j['lng']),
        acc: asInt(j['acc']),
        speed: j['speed'] == null ? null : _d(j['speed']),
        audience: '${j['audience'] ?? 'friends'}',
        approx: j['approx'] == true,
        updatedAt: DateTime.tryParse('${j['updated_at'] ?? ''}')?.toLocal() ?? DateTime.now(),
        expiresAt: DateTime.tryParse('${j['expires_at'] ?? ''}')?.toLocal(),
        friend: j['friend'] == true,
      );
}

/// My own share: who sees it, how exactly, until when, and whether a phone keeps it going with the app closed.
class MyShare {
  const MyShare({this.audience = 'friends', this.approx = false, this.expiresAt, this.device = false});
  final String audience;
  final bool approx, device;
  final DateTime? expiresAt;

  /// "45 წთ", "7 სთ 20 წთ"; null when it runs until stopped
  String? get left {
    final e = expiresAt;
    if (e == null) return null;
    final m = (e.difference(DateTime.now()).inSeconds / 60).ceil().clamp(1, 100000).toInt();
    return m >= 60 ? '${m ~/ 60} სთ${m % 60 > 0 ? ' ${m % 60} წთ' : ''}' : '$m წთ';
  }
}

/// A notification in the list (notifications): who did it, what kind, what about, whether I have seen it.
class Notif {
  const Notif({required this.id, this.actor, required this.kind, this.ref = const {}, this.read = false, required this.createdAt});
  final int id;
  final String? actor;
  final String kind;
  final Map<String, dynamic> ref;
  final bool read;
  final DateTime createdAt;

  factory Notif.fromJson(Map<String, dynamic> j) => Notif(
        id: asInt(j['id']),
        actor: j['actor'] == null ? null : '${j['actor']}',
        kind: '${j['kind'] ?? ''}',
        ref: j['ref'] is Map ? Map<String, dynamic>.from(j['ref'] as Map) : const {},
        read: j['read'] == true,
        createdAt: DateTime.tryParse('${j['created_at'] ?? ''}')?.toLocal() ?? DateTime.now(),
      );
}

/// A highlight on a profile: a few stories kept for good, under a name.
class Highlight {
  const Highlight({required this.id, required this.title, this.cover});
  final int id;
  final String title;
  final String? cover;
  factory Highlight.fromJson(Map<String, dynamic> j) => Highlight(id: asInt(j['id']), title: '${j['title'] ?? ''}', cover: j['cover_url'] as String?);
}

/// A photo album (the site's albums), as its card shows it.
class Album {
  const Album({required this.id, required this.owner, required this.title, this.cover, this.photos = 0, required this.updatedAt});
  final int id;
  final String owner, title;
  final String? cover;
  final int photos;
  final DateTime updatedAt;
  factory Album.fromJson(Map<String, dynamic> j) => Album(
        id: asInt(j['id']),
        owner: '${j['owner'] ?? ''}',
        title: '${j['title'] ?? ''}',
        cover: j['cover_url'] as String?,
        photos: asInt(j['photos']),
        updatedAt: asTime(j['updated_at'] ?? j['created_at']),
      );
}

/// Someone who came by my profile, and when.
class Visit {
  const Visit(this.user, this.at);
  final String user;
  final DateTime at;
}

/// A gift I got: what, from whom, when.
class GiftGot {
  const GiftGot(this.emoji, this.sender, this.at);
  final String emoji, sender;
  final DateTime at;
}

/// One of the Joker numbers on a profile.
class JokerLine {
  const JokerLine({this.rating, required this.games, required this.wins});
  final int? rating;
  final int games, wins;
}

/// One of a person's own photos (the profile's "ფოტოები"), loose or in one of their albums.
class Photo {
  const Photo({required this.id, required this.owner, this.albumId, required this.url, this.sm, this.w = 0, this.h = 0, this.caption = '', required this.createdAt});
  final int id;
  final String owner;
  final int? albumId;
  final String url;
  final String? sm;
  final int w, h;
  final String caption;
  final DateTime createdAt;
  Media get media => Media(url: url, sm: sm, w: w, h: h);
  factory Photo.fromJson(Map<String, dynamic> j) => Photo(
        id: asInt(j['id']),
        owner: '${j['owner']}',
        albumId: j['album_id'] == null ? null : asInt(j['album_id']),
        url: '${j['url']}',
        sm: j['sm'] as String?,
        w: asInt(j['w']),
        h: asInt(j['h']),
        caption: '${j['caption'] ?? ''}',
        createdAt: DateTime.tryParse('${j['created_at'] ?? ''}')?.toLocal() ?? DateTime.now(),
      );
}

/// A person's own album of photos: its name, how many, the newest as its cover.
class PhotoAlbum {
  const PhotoAlbum({required this.id, required this.title, this.n = 0, this.cover, required this.createdAt});
  final int id;
  final String title;
  final int n;
  final String? cover;
  final DateTime createdAt;
  factory PhotoAlbum.fromJson(Map<String, dynamic> j) => PhotoAlbum(
        id: asInt(j['id']),
        title: '${j['title'] ?? ''}',
        n: asInt(j['n']),
        cover: j['cover'] as String?,
        createdAt: DateTime.tryParse('${j['created_at'] ?? ''}')?.toLocal() ?? DateTime.now(),
      );
}
