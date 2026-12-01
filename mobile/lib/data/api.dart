import 'dart:async';
import 'dart:convert';
import 'dart:math';
import 'dart:io';
import 'dart:typed_data';

import 'package:supabase_flutter/supabase_flutter.dart';

import '../profile/profile.dart';
import 'models.dart';
import 'photos.dart';
import '../media/video_tools.dart';

/// shown beside the app's errors in the admin panel
const appVersion = '0.5.0';

/// Everything the app reads and writes, from the same tables and functions the site uses.
/// The screens only see this; the tests answer it from memory.
abstract class PeeraApi {
  String get myId;

  Future<List<Post>> feed({List<String>? authors, String? before, int limit = 15});
  Future<List<Post>> postsBy(String uid, {String? before, int limit = 30});
  Future<Post?> post(int id);
  Future<Map<int, PostStats>> stats(List<int> ids);
  Future<void> react(int postId, String? emoji);
  Future<void> vote(int postId, int opt);
  Future<void> save(int postId, bool on);
  Future<void> deletePost(int postId);
  Future<List<Comment>> comments(int postId);

  /// a post's comments a page at a time, the newest first
  /// a post's comments (not the answers to them) a page at a time, the newest first
  Future<List<Comment>> commentsPage(int postId, {int from = 0, int count = 15});

  /// the answers to these comments and the answers to those (two steps), the oldest first
  Future<List<Comment>> commentReplies(int postId, List<int> parents);

  /// a person's own photos: whether I may see them ('ok', or 'friends' / 'none' when not), their albums, the photos
  /// (all, or one album's), newest first
  Future<String> photoAccess(String uid);
  Future<List<PhotoAlbum>> photoAlbums(String uid);
  Future<List<Photo>> photos(String uid, {int? album, int from = 0, int count = 60});
  Future<Photo> addPhoto(Media m, {int? album, String caption = ''});
  Future<void> deletePhoto(int id);
  Future<void> movePhoto(int id, int? album);
  Future<PhotoAlbum> makePhotoAlbum(String title);
  Future<void> renamePhotoAlbum(int id, String title);
  Future<void> deletePhotoAlbum(int id);
  Future<Comment> addComment(int postId, String body, {int? parentId, Map<String, dynamic>? media});
  Future<Media> uploadPhoto(PreparedPhoto p);
  /// a post: now, as a draft, or waiting for [publishAt]; with a place, or quoting another post ([repostOf])
  Future<Post> createPost(String body, List<Media> media,
      {Poll? poll, int? placeId, bool draft = false, DateTime? publishAt, int? repostOf, int? groupId, int? pageId, String? topic});

  Future<Profile?> person(String uid);
  Future<Counts> counts(String uid);
  Future<List<Profile>> people(List<String> ids);
  Future<List<Profile>> search(String q);
  Future<List<Rel>> rels();
  Future<List<Suggestion>> suggestions();
  Future<void> addFriend(String uid);
  Future<void> acceptFriend(String uid);
  Future<void> removeFriend(String uid);

  Future<List<Chat>> chats();
  Future<List<Message>> messages(int convId, {DateTime? before, int limit = 50});
  Future<Message> send(int convId, {String body = '', String kind = 'text', Map<String, dynamic>? media, int? replyTo});
  Future<void> markRead(int convId);
  Future<int> startDm(String uid);

  /// new and changed messages of one conversation, while listened to
  Stream<Message> liveMessages(int convId);

  /// my notifications as they arrive (kind: message, friend_req, friend_ok, …)
  Stream<Map<String, dynamic>> liveNotes();

  Future<void> touchSeen();

  /// this phone, for push notifications (a row of push_subs, beside the browsers the site registers)
  Future<void> savePushToken(String token);
  Future<void> removePushToken(String token);

  /// a problem on the phone, into the admin panel's error log (the site writes its own there too)
  Future<void> logError(String msg, {String stack = ''});

  /// short videos (posts marked as clips), newest first
  Future<List<Post>> clips({String? before, int limit = 12});

  /// a clip watched (one view a person); how many watched each; the most watched of the week, most first
  Future<void> clipView(int postId);
  Future<Map<int, int>> clipCounts(List<int> ids);
  Future<List<int>> trendingClips();

  /// one of my posts on top of my profile (null takes it down)
  Future<void> pinPost(int? postId);

  /// a video and its poster, uploaded
  Future<Media> uploadVideo(VideoReady v);

  /// a voice message recorded on the phone (m4a), its link
  Future<String> uploadVoice(String path);

  /// a clip: the video and a few words
  Future<Post> createClip(String body, Media video);

  /// the stories of the last day that I may see, each marked when I have seen it
  Future<List<Story>> stories();
  Future<void> storySeen(int id);
  Future<String> uploadStoryPhoto(PreparedPhoto p);
  /// a story: for everyone or my close friends only, with a poll and stickers
  Future<void> addStory(String url, {bool video = false, int? postId, bool close = false, Map<String, dynamic>? poll, List<Map<String, dynamic>>? stickers});

  /// a story's poll: my answer (null before voting), how many voted, and each answer's votes (story_poll); voting
  Future<({int? mine, int total, List<int> counts})?> storyPoll(int id);
  Future<void> voteStory(int id, int opt);

  /// who voted how on my story's poll
  Future<Map<String, int>> storyVoters(int id);
  Future<void> deleteStory(int id);

  /// a reaction or an answer goes to the author's chat too, as on the site
  Future<void> reactStory(Story s, String emoji);
  Future<void> replyStory(Story s, String text);
  Future<List<StoryWatcher>> storyViewers(int id);

  /// a game against the computer is over (as on the site): a win may bring the day's coins; the server decides how many
  Future<({int coins, int reward})> gameResult(String game, bool win);

  /// something that broke on this phone, for the admin panel (the site's client_errors)
  Future<void> reportError(Map<String, dynamic> row);

  // dating (js/dating.js): adults only, opt-in

  Future<DatingMe> datingMe();

  /// turns dating on with this card, or saves changes to it
  Future<void> saveDating(DatingMe d);
  Future<void> datingOff();
  Future<List<DatingCard>> datingFeed({int limit = 25});

  /// 'like', 'nope' or 'super' (5 coins); true when it made a pair
  Future<bool> swipe(String target, String kind);

  /// how many like me whom I have not answered yet (who they are shows once we are a pair)
  Future<int> likesMeCount();

  /// the people I am a pair with, the newest first
  Future<List<String>> matches();

  // Joker with people, at a table the server runs (public.jks_*, as on the site)

  Future<JkTable?> jkTable(int id);
  Stream<JkTable> liveJkTable(int id);

  /// my cards at the table (the first three while a nine-card hand's trump is chosen)
  Future<({int seat, int deal, List<Map<String, dynamic>> cards})?> jkHand(int id);

  /// moves the game on where it waits for a bot, someone away, a taken trick or the next hand
  Future<Map<String, dynamic>?> jkTick(int id);

  /// my move: {k: 'bid', v} · {k: 'trump', s} · {k: 'card', c, jm, js}
  Future<({Map<String, dynamic> state, List<Map<String, dynamic>>? hand})> jkAct(int id, Map<String, dynamic> move);
  Future<void> jkBack(int id);
  Future<Map<String, dynamic>?> jkStart(int id);

  /// a seat at an open table of this length that waits for people, or a new one
  Future<int> jkQuick(String len);

  /// a table of my own for friends
  Future<int> jkNew();
  Future<int> jkJoin(int id);
  Future<void> jkLeave(int id);
  Future<void> jkSet(int id, {String? len, bool? pub});
  Future<void> jkClose(int id);
  Future<int> jkInvite(int id, List<String> users);

  /// open tables that wait for people (or play now)
  Future<List<JkTable>> jkLobby();

  /// the tables I sit at that are not over
  Future<List<JkTable>> jkMine();

  // the live map (js/livemap.js): who shares their place with me now; who sees what is decided on the server

  Future<List<LiveSpot>> liveMap();

  /// my share as the server has it (null when there is none, or it ran out)
  Future<MyShare?> myShare();

  /// a secret for this phone only: its service can move or stop my place with it, nothing else
  Future<String> locToken();
  Future<void> locStop();

  /// under 18: the place is shared with friends only
  Future<bool> amMinor();

  // notifications, my profile and settings

  /// the latest notifications (not the messages: those are in the conversations)
  /// the newest forty, or the forty before [before]
  Future<List<Notif>> notes({DateTime? before});

  /// marks them read (or, with [read] false, unread again)
  Future<void> notesRead(List<int> ids, {bool read = true});
  Future<void> allNotesRead();
  Future<void> deleteNotes(List<int> ids);

  /// unread ones, only those that came after [since] (the last look at the list) when given
  Future<int> unreadNotes({DateTime? since});

  /// my whole profile row as the site has it (what the settings and the editor need)
  Future<Map<String, dynamic>> mySettings();

  /// changes to my profile row (name, picture, privacy, notifications…)
  Future<void> updateMe(Map<String, dynamic> fields);

  /// people I blocked
  Future<List<String>> blocked();
  Future<void> unblock(String uid);

  // ---- the profile, as on the site ----

  /// friends in common with someone
  Future<int> mutualFriends(String uid);

  /// I came by someone's profile (they see it among their guests, unless I visit invisibly)
  Future<void> visit(String uid);

  /// someone's Joker numbers (online rating, games, wins), null when they never played
  Future<JokerLine?> jokerLine(String uid);

  /// the badges someone earned: code and when; [check] first asks the server for new ones of mine (they bring coins)
  Future<List<(String, DateTime)>> badges(String uid);
  Future<List<String>> checkBadges();

  /// highlights: someone's, the stories in one, and mine to change
  Future<List<Highlight>> highlights(String uid);
  Future<List<Story>> highlightItems(int id);
  Future<int> newHighlight(String title, int pos);
  Future<bool> addToHighlight(int highlight, int story);
  Future<void> removeHighlightItem(int itemId);
  Future<void> renameHighlight(int id, String title);
  Future<void> deleteHighlight(int id);

  /// every story I ever posted, newest first (the archive only I see)
  Future<List<Story>> myStories();

  Future<List<Album>> albums(String uid);

  /// someone's CV row (null when there is none, or it is not shown)
  Future<Map<String, dynamic>?> cv(String uid);

  /// a person's friends (ids)
  Future<List<String>> friendsOf(String uid);

  /// what I saved, newest first, from one folder or all; and the folders
  Future<List<Post>> saved({int? folder});
  Future<List<(int, String)>> saveFolders();

  /// everything saved, newest first: the post and its collection (null: none)
  Future<List<(int, int?)>> savedItems();

  /// who came by my profile, newest first; how many since [since]
  Future<List<Visit>> guests();
  Future<int> guestsSince(DateTime since);

  /// the gifts I got; sending one (the server takes the coins and gives half to them), my balance after
  Future<List<GiftGot>> giftsGot();
  Future<int> sendGift(String uid, String emoji);

  /// a gift on someone's photo (its index in the post): my balance after, and the post's gifts now
  Future<({int coins, Map<String, Map<String, int>> gifts})> postGift(int postId, String emoji, int idx);

  /// who gave what on a post's photos: {u, e, c, i, at}
  Future<List<Map<String, dynamic>>> postGifts(int postId);

  /// a post shown to others as an ad for the coins given (the admin approves it first)
  Future<int> createAd(int postId, int budget);

  Future<void> report(String type, String id, String reason);

  /// blocking also ends a friendship
  Future<void> block(String uid);

  /// close friends: who sees my "close friends" stories
  Future<List<String>> closeFriends();
  Future<void> setClose(String uid, bool on);

  /// my drafts and the posts waiting for their time; publishing one now, or at a time
  Future<List<Post>> drafts();
  Future<void> publishNow(int postId);
  Future<void> schedulePost(int postId, DateTime at);

  /// a folder of saved posts: renamed, or deleted (the posts stay saved)
  Future<void> renameFolder(int id, String name);
  Future<void> deleteFolder(int id);

  /// a grade for someone's photo ('1'…'5', '5+'): the coins the author got (a 5+ costs coins)
  Future<int> gradePhoto(int postId, String grade);

  /// staff only: a person may no longer post, comment or write
  Future<void> banUser(String uid);

  /// someone's ratings in the site's games: game, rating, games, wins
  Future<List<(String, int, int, int)>> gameRatings(String uid);

  /// a greeting card into a conversation with them (made if needed); the conversation
  Future<int> sendCard(String uid, Map<String, dynamic> card);

  // ---- coins ----

  /// my_coins: balance, today's earnings, the bonus streak, the promotion, the 5+ price…
  Future<Map<String, dynamic>> myCoins();
  Future<List<Map<String, dynamic>>> coinRules();
  Future<List<Map<String, dynamic>>> coinLog();

  /// today's bonus: {coins, got, streak}
  Future<Map<String, dynamic>> dailyBonus();

  // ---- albums ----

  /// mine, the ones I was invited to, and friends'
  Future<(List<Album>, List<Album>, List<Album>)> albumsPage();
  Future<Map<String, dynamic>?> album(int id);
  Future<List<Map<String, dynamic>>> albumPhotos(int id);
  Future<List<String>> albumMembers(int id);
  Future<bool> albumCanAdd(int id);
  Future<int> createAlbum(String title, String? about, String audience);
  Future<void> updateAlbum(int id, String title, String? about, String audience);
  Future<void> deleteAlbum(int id);
  Future<Map<String, dynamic>> addAlbumPhoto(int id, Media m);
  Future<void> deleteAlbumPhoto(int photoId);
  Future<void> inviteToAlbum(int id, List<String> uids);
  Future<void> removeFromAlbum(int id, String uid);

  // ---- CV, education ----

  Future<void> saveCv(Map<String, dynamic> cv);

  /// joins the class and course groups of my schools (their ids)
  Future<List<int>> joinEduGroups();

  /// people who put the same school or university ({k, key}) on their profile, with their edu
  Future<List<Profile>> classmates(String k, String key);

  // ---- family tree, surnames ----

  /// the rows of someone's tree, and the requests to be in others' trees (mine)
  Future<List<Map<String, dynamic>>> kinOf(String uid);
  Future<List<Map<String, dynamic>>> kinRequests();
  Future<void> addKin(Map<String, dynamic> row);
  Future<void> updateKin(int id, Map<String, dynamic> fields);
  Future<void> deleteKin(int id);
  Future<void> respondKin(int id, bool accept);

  /// people with a surname, and its group (null when there is none)
  Future<List<Profile>> surnamePeople(String s);
  Future<int?> surnameGroup(String s);
  Future<int> joinSurnameGroup();

  // ---- verification ----

  /// my last request ('pending', 'rejected', …), null when there was none
  Future<String?> verification();

  /// the selfie (kept where only moderators see it) and the request
  Future<void> requestVerification(Uint8List selfie);

  // ---- the home page ----

  /// what the admin set for everyone (app_settings: banner, features…), by key
  Future<Map<String, dynamic>> appSettings();

  /// how much is going on in each service (service_counts), by page
  Future<Map<String, int>> serviceCounts();

  /// the hashtags I follow, and following or leaving some
  Future<Set<String>> tagFollows();
  Future<void> followTags(List<String> tags, bool on);

  /// the newest posts on any of these hashtags
  Future<List<Post>> feedTagged(List<String> tags, {int limit = 5});

  /// posts by their ids (memories, sponsored ones), newest first
  Future<List<Post>> postsByIds(List<int> ids);

  /// the admin's sponsored posts and stories (promos), the live ones; seen or opened
  Future<List<Map<String, dynamic>>> promos();
  Future<void> promoHit(int id, {bool click = false});

  /// paid posts (ads) running now: the ad's id and its post; one more shown
  Future<List<(int, Post)>> adPosts();
  Future<void> adImpression(int adId);

  /// friends' birthdays (friend_birthdays): id, name, hue, avatar_url, month, day
  Future<List<Map<String, dynamic>>> friendBirthdays();

  /// my posts from this day in earlier years (my_memories)
  Future<List<int>> myMemories();

  /// first steps: people I asked or who are my friends, and whether I have posted
  Future<(int, bool)> firstStepsCounts();

  /// the welcome gift's coins when it came (coin_log), null when there was none
  Future<int?> welcomeGift();

  /// the coins for inviting (coin_rules welcome and invite) and who came by my link (count, paid)
  Future<Map<String, int>> inviteRules();
  Future<(int, int)> referrals();

  // ---------- posts: sharing, editing, moderation, comments (feed.js), tags and search (home.js) ----------

  /// how many shared each post and my own repost's id (repost_stats)
  Future<Map<int, (int, int?)>> repostStats(List<int> ids);

  /// a plain repost (its id); taking it back
  Future<int> repost(int postId);
  Future<void> unrepost(int repostId);

  /// my post changed: the words, the photos left and the place ([setPlace] with a null [placeId] takes it away)
  Future<Post> updatePost(int id, String body, {List<Media>? media, int? placeId, bool setPlace = false});

  /// staff: hidden for everyone, or shown again (admin_hide)
  Future<void> modHide(String type, int id, bool hidden);

  /// a saved post put into a folder (null: none); a new folder
  Future<void> saveToFolder(int postId, int? folder);
  Future<(int, String)> newFolder(String name);

  /// the words in [target] (the translate function): the translation and the language it found
  Future<(String, String?)> translate(String text, String source, String target);

  /// which of these comments I like; liking one; deleting one (its replies go with it)
  Future<Set<int>> commentLikes(List<int> ids);
  Future<void> likeComment(int id, bool on);
  Future<void> deleteComment(int id);

  /// people whose @username starts so (for @mentions); one by @username
  Future<List<Profile>> mentionPeople(String prefix);
  Future<Profile?> personByUsername(String username);

  /// posts with a #tag, the newest first
  Future<List<Post>> postsTagged(String tag, {int limit = 40});

  /// the tags used most lately (trending_tags): the tag and its uses
  Future<List<(String, int)>> trendingTags();

  /// search: posts with the words, pages and channels, groups
  Future<List<Post>> searchPosts(String q);
  Future<List<Map<String, dynamic>>> searchPages(String q);
  Future<List<Map<String, dynamic>>> searchGroups(String q);

  /// places for a post: by name, or the ones near (places_near) when [q] is empty
  Future<List<Map<String, dynamic>>> findPlaces(String q, {double? lat, double? lng});

  // ---------- chat in full (chat.js): reactions, edits, pins, disappearing, search, groups, mute, archive ----------

  /// who reacted how to these messages: message → (person → emoji)
  Future<Map<int, Map<String, String>>> messageReactions(List<int> ids);

  /// my reaction on a message (null takes it away); [had] when I had one before
  Future<void> reactMessage(int id, String? emoji, {bool had = false});

  /// reactions as they change in a conversation: (message, person, emoji or null)
  Stream<(int, String, String?)> liveReactions(int convId);

  /// someone typing in a conversation (a person's id), and telling the others I am
  Stream<String> typing(int convId);
  void sendTyping(int convId);

  Future<void> editMessage(int id, String body);
  Future<void> unsendMessage(int id);
  Future<Message?> message(int id);

  /// the pinned message and the disappearing time (seconds) of a conversation
  Future<(int?, int?)> chatMeta(int convId);
  Future<void> pinMessage(int convId, int? id);
  Future<void> setChatTtl(int convId, int? seconds);

  /// when the others last saw the conversation (read receipts)
  Future<Map<String, DateTime?>> chatSeen(int convId);

  /// muted until (null: sound on), in the archive or not
  Future<void> muteChat(int convId, DateTime? until);
  Future<void> archiveChat(int convId, bool on);

  /// messages with the words, newest first
  Future<List<Message>> searchMessages(int convId, String q);

  /// photos, links and places shared in a conversation
  Future<({List<Message> photos, List<Message> links, List<Message> places})> chatMedia(int convId);

  /// a group conversation: made with friends (its id), more added, renamed, left
  Future<int> createGroupChat(String title, List<String> members);
  Future<void> addToGroupChat(int convId, List<String> members);
  Future<void> renameGroupChat(int convId, String title);
  Future<void> leaveGroupChat(int convId);

  /// days in a row of writing to each other (dm_streaks): conversation → days
  Future<Map<int, int>> streaks();

  // ---------- my data and my account (settings.js) ----------

  /// everything of mine in one map: profile, posts, comments, listings, events, friendships, coins, gifts
  Future<Map<String, dynamic>> exportMyData();

  /// deletes my account for good (the account function)
  Future<void> deleteAccount();

  // ---------- groups, channels and business pages (community.js) ----------

  static const groupSel = 'id,name,hue,is_private,description,owner,created_at,rules,join_mode,post_approval,avatar_url,kind,category';
  static const pageSel = 'id,name,kind,hue,verified,category,owner,description,avatar_url,rating,reviews';

  /// a group's or a page's own screen: also its cover, the pinned post and (groups) topics, questions, filter words,
  /// chat; (pages) the business's contacts, hours and main button
  static const groupFull = '$groupSel,cover_url,pinned_post,questions,topics,blocked_words,conv_id';
  static const pageFull = '$pageSel,cover_url,address,phone,website,hours,action,pinned_post';

  /// the groups I am in (ids) and the newest groups
  Future<(Set<int>, List<Map<String, dynamic>>)> groups();

  /// one group with its members' count, my role ('owner', 'admin', 'member' or null) and my request ('pending' or null)
  Future<({Map<String, dynamic> g, int count, String? role, String? request})?> group(int id);
  Future<List<Post>> groupPosts(int id, {String? topic});
  Future<int> createGroup({required String name, String description = '', bool private = false, String? avatarUrl, String category = 'other'});

  /// the groups page in one look (group_cards): every group with members, last fortnight's posts, my friends in it,
  /// whether it is mine, how popular it is and how well it fits me
  Future<List<Map<String, dynamic>>> groupCards();

  /// "for you" (feed_mix): the next part of a random mix from everywhere, leaving out what [seen] holds ('p:12',
  /// 'a:3', 'm:9'): posts, up to one shared album, up to one coming or live match
  Future<({List<int> posts, List<int> albums, List<int> matches})> feedMix(List<String> seen, {int limit = 15});
  Future<void> updateGroup(int id, Map<String, dynamic> changes);
  Future<void> deleteGroup(int id);
  Future<void> joinGroup(int id);
  Future<void> leaveGroup(int id);
  /// asking to join, with the answers to the group's questions
  Future<void> requestGroup(int id, String? note, {List<String> answers = const []});
  Future<void> cancelGroupRequest(int id);

  /// the group's own chat, made the first time someone opens it: its conversation
  Future<int> groupChat(int id);

  /// an admin keeps a member from writing for [minutes] (0 lifts it); who is muted, till when
  Future<void> muteInGroup(int id, String uid, int minutes);
  Future<Map<String, DateTime>> groupMutes(int id);

  /// for the admins: what was done (newest first), the group's numbers
  Future<List<Map<String, dynamic>>> groupLog(int id);
  Future<Map<String, dynamic>> groupStats(int id);

  /// the month's most active members (five at most)
  Future<List<({String uid, int posts, int comments})>> groupStars(int id);

  /// for the group's admins: requests to join, posts waiting, members and their roles
  Future<List<Map<String, dynamic>>> groupRequests(int id);
  Future<void> groupRespond(int id, String uid, bool accept);
  Future<List<Post>> groupPending(int id);
  Future<void> reviewGroupPost(int postId, bool ok);
  Future<List<Map<String, dynamic>>> groupMembers(int id);
  Future<void> setGroupRole(int id, String uid, String role);
  Future<void> kickFromGroup(int id, String uid);

  /// requests and posts waiting, together (the manage button's badge)
  Future<int> groupWaiting(int id);

  /// a class's or course's starosta (two at most): who they are, becoming one, stepping down
  Future<List<String>> groupStarostas(int id, String owner);
  Future<void> claimStarosta(int id);
  Future<void> leaveStarosta(int id);

  /// the pages I follow (ids) and the newest pages
  Future<(Set<int>, List<Map<String, dynamic>>)> pages();

  /// one page with its followers' count, whether I follow it and how much I am told ('all', 'highlights', 'off'), and
  /// what I am on it ('owner', 'admin', 'editor' or null)
  Future<({Map<String, dynamic> p, int count, bool following, String notify, String? role})?> page(int id);
  Future<void> pageNotify(int id, String level);

  /// the page's co-admins (the owner adds and removes them; an admin edits the page, an editor writes as it)
  Future<List<Map<String, dynamic>>> pageAdmins(int id);
  Future<void> addPageAdmin(int id, String uid, String role);
  Future<void> setPageAdmin(int id, String uid, String role);
  Future<void> removePageAdmin(int id, String uid);

  /// the page's numbers, for its owner and admins
  Future<Map<String, dynamic>> pageStats(int id);

  /// a business's reviews with stars (newest first); mine written or changed, or taken back
  Future<List<Map<String, dynamic>>> pageReviews(int id);
  Future<void> reviewPage(int id, int rating, String body);
  Future<void> deletePageReview(int id);
  Future<List<Post>> pagePosts(int id);
  Future<int> createPage({required String kind, required String name, String category = '', String description = '', String? avatarUrl});
  Future<void> updatePage(int id, Map<String, dynamic> changes);
  Future<void> deletePage(int id);
  Future<void> followPage(int id, bool on);

  /// staff: the blue mark on a page
  Future<void> verifyPage(int id, bool on);

  /// a page owner's ads: post, budget, spent, status
  Future<List<Map<String, dynamic>>> pageAds(int id);

  // ---------- events and the evening's planning (community.js) ----------

  /// events from yesterday on (of one group, when given), and who answered what
  Future<(List<Map<String, dynamic>>, List<Map<String, dynamic>>)> events({int? groupId});

  /// one event: itself, the answers, and the list of who brings what
  Future<(Map<String, dynamic>, List<Map<String, dynamic>>, List<Map<String, dynamic>>)?> event(int id);
  Future<void> rsvp(int id, String status);
  Future<void> addEventItem(int id, String name);
  Future<void> claimEventItem(int itemId, bool on);
  Future<void> deleteEventItem(int itemId);
  Future<void> deleteEvent(int id);
  Future<int> createEvent({required String title, required DateTime startsAt, required String place, String description = '', String? tamada, int? groupId, List<String> items = const []});
  Future<void> setTamada(int id, String? uid);

  /// the agenda (event_toasts): rows with pos, title, done, toast_id
  Future<List<Map<String, dynamic>>> eventAgenda(int id);
  Future<void> addAgenda(int id, List<(String, int?)> rows, int afterPos);
  Future<void> agendaDone(int rowId, bool done);
  Future<void> agendaPos(int rowId, int pos);
  Future<void> agendaDelete(int rowId);

  /// shared costs and the payments between people
  Future<(List<Map<String, dynamic>>, List<Map<String, dynamic>>)> eventCosts(int id);
  Future<void> addEventCost(int id, String paidBy, double amount, String what);
  Future<void> deleteEventCost(int costId);
  Future<void> addEventPayment(int id, String from, String to, double amount);
  Future<void> deleteEventPayment(int payId);

  /// friends invited (how many were new), the event's album (made when missing)
  Future<int> inviteToEvent(int id, List<String> users);
  Future<int?> eventAlbum(int id);
  Future<int> makeEventAlbum(int id, String title);

  // ---------- the market (community.js) ----------

  Future<List<Map<String, dynamic>>> listings({String cat = 'all', String q = ''});
  Future<(Map<String, dynamic>, bool)?> listing(int id);
  Future<void> saveListing(int id, bool on);
  Future<void> setListingStatus(int id, String status);
  Future<void> deleteListing(int id);
  Future<void> createListing({required String title, required double price, required String category, required String city, String description = '', List<Media> media = const []});

  // ---------- study (study.js): the timetable, exams and assignments, notes and tips ----------

  /// my lessons and the ones my groups share
  Future<List<Map<String, dynamic>>> lessons();
  Future<Map<String, dynamic>> putLesson(Map<String, dynamic> row);
  Future<void> deleteLesson(int id);

  /// my exams and assignments and my groups' ones; which I marked done
  Future<List<Map<String, dynamic>>> deadlines();
  Future<Map<String, dynamic>> putDeadline(Map<String, dynamic> row);
  Future<void> deleteDeadline(int id);
  Future<Set<int>> deadlinesDone();
  Future<void> markDeadline(int id, bool done);

  /// my groups for "who is it for": a class or a course shares with all its members, elsewhere only its admins
  Future<List<({int id, String name, String kind, bool admin, bool share})>> studyGroups();

  /// posts with all of these tags (and the words), the newest first
  Future<List<Post>> postsWithTags(List<String> tags, {String q = ''});

  // ---------- places (places.js): on a map, with reviews and check-ins ----------

  /// places around a point (within [km]), of a kind and with words
  Future<List<Map<String, dynamic>>> placesNear({required double lat, required double lng, double km = 30, String? kind, String? q, int limit = 60});
  Future<Map<String, dynamic>?> place(int id);
  Future<List<Map<String, dynamic>>> placeReviews(int id);
  Future<List<Post>> placePosts(int id);

  /// my review of a place (rating, body, photos), to change it
  Future<Map<String, dynamic>?> myPlaceReview(int id);
  Future<void> reviewPlace(int id, int rating, String body, List<String> photos);

  /// a new place (its id) or one changed
  Future<int> savePlace(Map<String, dynamic> row, {int? id});
  Future<void> deletePlace(int id);

  // ---------- help (help.js): blood donors, lost and found pets and things, volunteers ----------

  /// open requests (or the resolved ones too) by kind ('pets', 'items' or one kind) and region
  Future<List<Map<String, dynamic>>> helpRequests({String kind = '', String region = '', bool done = false});
  Future<(Map<String, dynamic>, List<Map<String, dynamic>>)?> helpRequest(int id);
  Future<int> createHelp(Map<String, dynamic> row);
  Future<void> offerHelp(int id, String note);
  Future<void> unofferHelp(int id);
  Future<void> resolveHelp(int id);
  Future<void> deleteHelp(int id);

  /// what help I am told about (region, blood type, kinds), or null
  Future<Map<String, dynamic>?> helperSettings();
  Future<void> saveHelper(Map<String, dynamic>? row);

  // ---------- rides (rides.js): one car between cities ----------

  Future<List<Map<String, dynamic>>> rides({String from = '', String to = '', DateTime? day, bool mine = false});

  /// the ride, the seats left, my booking, and (for its driver) everyone's bookings
  Future<({Map<String, dynamic> r, int left, Map<String, dynamic>? mine, List<Map<String, dynamic>> books})?> ride(int id);
  Future<int> createRide(Map<String, dynamic> row);
  Future<void> bookRide(int id, int seats);
  Future<void> cancelBooking(int id);
  Future<void> respondBooking(int id, String uid, bool accept);
  Future<void> cancelRide(int id);

  // ---------- the match room (sport.js): fixtures, free predictions, the chat ----------

  /// 'up', 'done' or 'mine' (with my predictions by fixture)
  Future<(List<Map<String, dynamic>>, Map<int, Map<String, dynamic>>)> fixtures(String tab);
  Future<({Map<String, dynamic> f, Map<String, dynamic>? my, Map<String, dynamic> pool})?> fixture(int id);

  /// a free prediction ('1', 'X', '2'): my coins after it
  Future<int> predict(int id, String pick);
  Future<int> createFixture({required String league, required String home, required String away, required DateTime startsAt});
  Future<void> settleFixture(int id, int home, int away);
  Future<void> cancelFixture(int id);

  /// how people predicted many matches at once (fixture_pools): id → {n, c1, cX, c2}; empty when it cannot be told
  Future<Map<int, Map<String, dynamic>>> fixturePools(List<int> ids);

  /// staff: finished matches whose score came by itself and waits to be confirmed (the payout is a person's call)
  Future<List<Map<String, dynamic>>> pendingFixtures();

  /// staff: how the automatic matches are doing ({on, took_at, error, added}); null when it cannot be told
  Future<Map<String, dynamic>?> fixtureSyncState();

  /// staff: the teams' names of a match set right (for a match that came by itself, its teams keep them)
  Future<void> renameFixtureTeams(int id, String home, String away);
  Future<List<Map<String, dynamic>>> fixtureChat(int id);
  Future<Map<String, dynamic>> sayInFixture(int id, String body);
  Stream<Map<String, dynamic>> liveFixtureChat(int id);

  // ---------- jobs (jobs.js): vacancies, applying with the CV ----------

  Future<List<Map<String, dynamic>>> jobs({String cat = '', String type = '', String q = ''});

  /// the vacancy, my application, and (for who posted it) all the applications
  Future<({Map<String, dynamic> j, Map<String, dynamic>? mine, List<Map<String, dynamic>> apps})?> job(int id);
  Future<int> createJob(Map<String, dynamic> row);
  Future<void> applyJob(int id, String cover);
  Future<void> setApplication(int job, String uid, String status);
  Future<void> setJobStatus(int id, String status);
  Future<void> deleteJob(int id);

  /// the vacancies I posted, my applications and their vacancies
  Future<({List<Map<String, dynamic>> posted, List<Map<String, dynamic>> applied, List<Map<String, dynamic>> jobs})> myJobs();

  /// my pages and channels (a vacancy's company can be one)
  Future<List<Map<String, dynamic>>> myPages();

  // ---------- calls and rooms (chat.js calls, rooms.js): signals over realtime, the same as the site's ----------

  /// the call signals sent to me (the channel 'call-<me>')
  Stream<Map<String, dynamic>> callSignals();

  /// a signal into someone's call channel ({t: offer|answer|ice|busy|decline|end, ...})
  Future<void> callSignal(String to, Map<String, dynamic> payload);

  /// the rooms open now, of a kind ('supra' study room, 'birja' discussion, 'live')
  Future<List<Map<String, dynamic>>> rooms(String kind);
  Future<Map<String, dynamic>?> room(int id);
  Future<int> createRoom({required String kind, required String title, String topic = 'other', bool private = false});
  Future<void> endRoom(int id);
  Future<int> inviteToRoom(int id, List<String> users);

  /// a group conversation's video call (a study room for its members): its room
  Future<int> startGroupCall(int convId);

  /// a gift to a live broadcast's host: my coins after it
  Future<int> liveGift(int room, String emoji);

  /// a room's channel: who is in it and what they send
  RoomLink roomLink(int id);

  /// a channel of the site's two-player games: the players' lobby ('lobby') or one game's own room ('game-<id>'),
  /// with who is in it and these events of theirs
  RoomLink gameLink(String channel, List<String> events);

  /// of these people, the ones I may play or talk with one to one (an adult and a pupil under 18 who do not know each
  /// other may not)
  Future<Set<String>> reachable(List<String> ids);

  /// a game with another person began (each player says so; the server rates it once both did)
  Future<void> matchMeet(String gid, String game, String opp, int side);

  /// a game with another person is over (1 the first player won, −1 the second): the rating's change for me, when
  /// the server already knows it
  Future<int?> matchReport(String gid, int res);
  // ---------- the team's panel (admin.js; without the games, the shop, payouts and the coin promotion) ----------

  /// the numbers: people, the last day, what is on the site, what waits (open_reports, pending_verifications, pending_ads)
  Future<Map<String, dynamic>> adminStats();

  /// reports by status ('open', 'resolved', 'dismissed')
  Future<List<Map<String, dynamic>>> reports(String status);

  /// the reported things themselves, by 'type:id'
  Future<Map<String, Map<String, dynamic>>> reportTargets(Map<String, List<String>> ids);
  Future<void> resolveReport(int id, String status);
  Future<void> adminDelete(String table, int id);

  // ---- films (films.js): the admin adds them; everyone keeps where they stopped, their list and their stars ----
  Future<List<Map<String, dynamic>>> films();
  Future<Map<String, dynamic>?> film(int id);
  Future<List<Map<String, dynamic>>> filmProgress();
  Future<void> saveFilmProgress(int id, int pos, int dur);
  Future<List<int>> filmWatchlist();
  Future<Map<int, int>> filmMyRatings();
  Future<void> filmWatch(int id, bool on);

  /// 1–5 stars, or 0 to take mine back
  Future<void> filmRate(int id, int stars);
  Future<void> filmView(int id);

  /// a new film (id null) or its changes; the film as saved
  Future<Map<String, dynamic>> saveFilm(int? id, Map<String, dynamic> row);
  Future<void> deleteFilm(int id);

  // ---- languages (langs.js): the admin's lessons; my progress, XP and streak; the week's board among friends ----
  Future<List<Map<String, dynamic>>> langLessons(String lang);
  Future<({Map<String, int> best, Map<String, dynamic>? stats})> langMine();

  /// a lesson finished: {gain, xp, week_xp, streak, best_streak}
  Future<Map<String, dynamic>> langDone(String lesson, String lang, int score);
  Future<List<Map<String, dynamic>>> langBoard();
  Future<void> saveLangLesson(int? id, Map<String, dynamic> row);
  Future<void> deleteLangLesson(int id);

  /// coins given (+) or taken (−) by the admin, with the reason; their balance after
  Future<int> adminCoins(String uid, int amount, String note);

  /// today's three challenges, the finished ones counted at once (daily_tasks):
  /// {day, tasks: [{k, title, goal, have, xp, done}], fresh, bonus, all, xp, days, best, streak, today, week}
  Future<Map<String, dynamic>> dailyTasks();
  /// friends' streaks, me among them: [{user_id, streak, xp}]
  Future<List<Map<String, dynamic>>> dailyBoard();
  /// a page or tab opened (the admin's traffic numbers)
  Future<void> hit(String page);
  /// a moderator's warning; how many the person has now
  Future<int> adminWarn(String uid, String reason, {int? report});
  /// the newest warnings of one person: [{reason, created_at}]
  Future<List<Map<String, dynamic>>> userWarnings(String uid);
  /// how many warnings each of these people has
  Future<Map<String, int>> warningCounts(List<String> uids);
  /// visits a day, the most opened pages, who came back (admin_traffic)
  Future<Map<String, dynamic>> adminTraffic({int days = 14});
  /// films by title
  Future<List<Map<String, dynamic>>> searchFilms(String q);
  Future<void> adminBan(String uid, bool banned);

  /// verification requests waiting, each with a selfie link good for ten minutes
  Future<List<Map<String, dynamic>>> verifyRequests();
  Future<void> adminVerify(int request, bool approve);

  /// pages' ads waiting or running, with their posts
  Future<List<({Map<String, dynamic> ad, Post? post})>> adsToReview();
  Future<void> reviewAd(int id, bool approve);

  /// people: by name or @username, new, limited, the team, verified (with when they came)
  Future<List<(Profile, DateTime)>> adminUsers({String q = '', String filter = 'new'});
  Future<Map<String, dynamic>> adminUserInfo(String uid);
  Future<void> adminNotifyUser(String uid, String text);
  Future<void> adminUnverify(String uid);
  Future<void> adminSetRole(String uid, String role);

  Future<List<Map<String, dynamic>>> adminPages(String q);

  Future<List<String>> badWords();
  Future<void> addBadWord(String w);
  Future<void> deleteBadWord(String w);

  /// everything of a kind, the newest first, by words, the hidden only
  Future<List<Map<String, dynamic>>> adminContent(String table, String cols, {String? textCol, String q = '', bool hiddenOnly = false, int from = 0});

  /// Peera's own ads (in the feed and among the stories)
  Future<List<Map<String, dynamic>>> adminPromos();
  Future<void> savePromo(Map<String, dynamic> row, {int? id});
  Future<void> setPromoActive(int id, bool on);
  Future<void> deletePromo(int id);

  /// a notification to many ([dry]: only how many would get it)
  Future<int> broadcast({required String text, String? link, required String aud, String? region, bool dry = false});
  Future<List<Map<String, dynamic>>> broadcasts();
  Future<void> setAppSetting(String key, Map<String, dynamic> value);

  /// the errors from people's phones (the last two weeks)
  Future<List<Map<String, dynamic>>> clientErrors();
  Future<void> deleteClientErrors(String msg, String? src);
  Future<List<Map<String, dynamic>>> adminLog();
}

/// A room's realtime channel ('room-<id>'): presence (who is in, with their name, microphone and camera) and the
/// broadcasts (sig, state, hello, clink, cmt, heart, gift, hand, end), as the site sends them.
abstract class RoomLink {
  Stream<Map<String, Map<String, dynamic>>> get presence;
  Stream<(String, Map<String, dynamic>)> get events;
  Future<void> join(Map<String, dynamic> me);
  Future<void> track(Map<String, dynamic> me);
  void send(String event, Map<String, dynamic> payload);
  Future<void> leave();

}

class SupaApi implements PeeraApi {
  SupaApi([SupabaseClient? client]) : sb = client ?? Supabase.instance.client;
  final SupabaseClient sb;
  final _rnd = Random();

  @override
  String get myId => sb.auth.currentUser?.id ?? '';

  static const _who = 'id,name,surname,username,avatar_url,hue,verified';
  static const postSel = 'id,author,body,media,poll,tags,group_id,page_id,is_clip,hidden,created_at,link,edited_at,repost_of,pending,topic,gifts,'
      'ap:profiles!posts_author_fkey($_who),page:pages!posts_page_id_fkey(id,name,hue,avatar_url,verified,kind),'
      'grp:groups!posts_group_id_fkey(id,name),pl:places!posts_place_id_fkey(id,name,kind,city)';
  static const commentSel = 'id,post_id,body,media,created_at,author,parent_id,reply_to,likes,profiles!comments_author_fkey($_who)';
  static const personSel = 'id,username,name,surname,bio,city,hue,avatar_url,cover_url,verified,last_seen,role,banned,rating,nameday,nameday_label,home_place,home_region,edu,gender,abroad,created_at,pinned_post';
  static const msgSel = 'id,conv_id,sender,body,media,kind,created_at,reply_to,edited_at,deleted,expires_at';

  String _id(int n) => List.generate(n, (_) => 'abcdefghijklmnopqrstuvwxyz0123456789'[_rnd.nextInt(36)]).join();

  /// published posts only, and none from the future (scheduled ones wait)
  PostgrestFilterBuilder<PostgrestList> _posts() => sb
      .from('posts')
      .select(postSel)
      .eq('draft', false)
      .lte('created_at', DateTime.now().toUtc().add(const Duration(minutes: 5)).toIso8601String());

  /// reposts bring their original along; a plain repost of a post that is gone is left out
  Future<List<Post>> _hydrate(PostgrestList rows) async {
    final list = rows.map(Post.fromJson).toList();
    final have = {for (final p in list) p.id: p};
    final miss = {for (final p in list) if (p.repostOf != null && !have.containsKey(p.repostOf)) p.repostOf!};
    if (miss.isNotEmpty) {
      try {
        for (final r in await _posts().inFilter('id', miss.toList())) {
          final o = Post.fromJson(r);
          have[o.id] = o;
        }
      } catch (_) {}
    }
    for (final p in list) {
      if (p.repostOf != null) p.original = have[p.repostOf];
    }
    return list.where((p) => !(p.plainRepost && p.original == null)).toList();
  }

  @override
  Future<List<Post>> feed({List<String>? authors, String? before, int limit = 15}) async {
    var q = _posts().isFilter('group_id', null).eq('hidden', false);
    if (before != null) q = q.lt('created_at', before);
    if (authors != null) q = q.inFilter('author', authors);
    return _hydrate(await q.order('created_at', ascending: false).limit(limit));
  }

  @override
  Future<List<Post>> postsBy(String uid, {String? before, int limit = 30}) async {
    var q = _posts().eq('author', uid).isFilter('group_id', null).isFilter('repost_of', null);
    if (before != null) q = q.lt('created_at', before);
    return _hydrate(await q.order('created_at', ascending: false).limit(limit));
  }

  @override
  Future<Post?> post(int id) async {
    final r = await _hydrate(await _posts().eq('id', id).limit(1));
    return r.firstOrNull;
  }

  @override
  Future<Map<int, PostStats>> stats(List<int> ids) async {
    if (ids.isEmpty) return {};
    final r = await sb.rpc('feed_stats', params: {'p_ids': ids});
    return {
      for (final s in (r as List? ?? const []))
        if (s is Map) asInt(s['post_id']): PostStats.fromJson(Map<String, dynamic>.from(s)),
    };
  }

  @override
  Future<void> react(int postId, String? emoji) async {
    if (emoji == null) {
      await sb.from('reactions').delete().eq('post_id', postId).eq('user_id', myId);
    } else {
      await sb.from('reactions').upsert({'post_id': postId, 'user_id': myId, 'emoji': emoji}, onConflict: 'post_id,user_id');
    }
  }

  @override
  Future<void> vote(int postId, int opt) =>
      sb.from('poll_votes').upsert({'post_id': postId, 'user_id': myId, 'opt': opt}, onConflict: 'post_id,user_id');

  @override
  Future<void> save(int postId, bool on) async {
    if (on) {
      await sb.from('saves').insert({'user_id': myId, 'post_id': postId});
    } else {
      await sb.from('saves').delete().eq('user_id', myId).eq('post_id', postId);
    }
  }

  @override
  Future<void> deletePost(int postId) => sb.from('posts').delete().eq('id', postId);

  @override
  Future<List<Comment>> comments(int postId) async =>
      (await sb.from('comments').select(commentSel).eq('post_id', postId).order('created_at').limit(400)).map(Comment.fromJson).toList();

  @override
  Future<String> photoAccess(String uid) async => '${await sb.rpc('photo_access', params: {'p_user': uid}) ?? 'none'}';

  @override
  Future<List<PhotoAlbum>> photoAlbums(String uid) async =>
      [for (final r in (await sb.rpc('photo_albums_of', params: {'p_user': uid}) as List? ?? const [])) PhotoAlbum.fromJson(Map<String, dynamic>.from(r as Map))];

  @override
  Future<List<Photo>> photos(String uid, {int? album, int from = 0, int count = 60}) async {
    var q = sb.from('photos').select().eq('owner', uid);
    if (album != null) q = q.eq('album_id', album);
    final r = await q.order('created_at', ascending: false).order('id', ascending: false).range(from, from + count - 1);
    return [for (final x in r) Photo.fromJson(x)];
  }

  @override
  Future<Photo> addPhoto(Media m, {int? album, String caption = ''}) async => Photo.fromJson(await sb
      .from('photos')
      .insert({'url': m.url, 'sm': m.sm ?? m.md, if (m.w > 0) 'w': m.w, if (m.h > 0) 'h': m.h, 'album_id': album, 'caption': caption})
      .select()
      .single());

  @override
  Future<void> deletePhoto(int id) => sb.from('photos').delete().eq('id', id);

  @override
  Future<void> movePhoto(int id, int? album) => sb.from('photos').update({'album_id': album}).eq('id', id);

  @override
  Future<PhotoAlbum> makePhotoAlbum(String title) async => PhotoAlbum.fromJson(await sb.from('photo_albums').insert({'title': title.trim()}).select().single());

  @override
  Future<void> renamePhotoAlbum(int id, String title) => sb.from('photo_albums').update({'title': title.trim()}).eq('id', id);

  @override
  Future<void> deletePhotoAlbum(int id) => sb.from('photo_albums').delete().eq('id', id);

  @override
  Future<List<Comment>> commentReplies(int postId, List<int> parents) async {
    if (parents.isEmpty) return const [];
    Future<List<Comment>> under(List<int> ids) async =>
        (await sb.from('comments').select(commentSel).eq('post_id', postId).inFilter('parent_id', ids).order('created_at').order('id').limit(500)).map(Comment.fromJson).toList();
    // the answers, then the answers to them (the second step)
    final one = await under(parents);
    return one.isEmpty ? one : [...one, ...await under([for (final c in one) c.id])];
  }

  @override
  Future<List<Comment>> commentsPage(int postId, {int from = 0, int count = 15}) async => (await sb
          .from('comments')
          .select(commentSel)
          .eq('post_id', postId)
          .isFilter('parent_id', null)
          .order('created_at', ascending: false)
          .order('id', ascending: false)
          .range(from, from + count - 1))
      .map(Comment.fromJson)
      .toList();

  @override
  Future<Comment> addComment(int postId, String body, {int? parentId, Map<String, dynamic>? media}) async => Comment.fromJson(await sb
      .from('comments')
      .insert({'post_id': postId, 'author': myId, 'body': body, 'parent_id': parentId, if (media != null) 'media': media})
      .select(commentSel)
      .single());

  Future<String> _put(Uint8List b) async {
    final path = '$myId/${DateTime.now().millisecondsSinceEpoch.toRadixString(36)}-${_id(6)}.jpg';
    await sb.storage
        .from('media')
        .uploadBinary(path, b, fileOptions: const FileOptions(contentType: 'image/jpeg', cacheControl: '31536000', upsert: false));
    return sb.storage.from('media').getPublicUrl(path);
  }

  @override
  Future<Media> uploadPhoto(PreparedPhoto p) async {
    final full = _put(p.full);
    final md = p.md == null ? null : _put(p.md!);
    final sm = p.sm == null ? null : _put(p.sm!);
    return Media(url: await full, w: p.w, h: p.h, md: md == null ? null : await md, sm: sm == null ? null : await sm);
  }

  @override
  Future<Post> createPost(String body, List<Media> media,
      {Poll? poll, int? placeId, bool draft = false, DateTime? publishAt, int? repostOf, int? groupId, int? pageId, String? topic}) async {
    final r = await sb
        .from('posts')
        .insert({
          'author': myId,
          'body': body,
          'media': media.map((m) => m.toJson()).toList(),
          if (poll != null) 'poll': {'q': poll.q, 'opts': poll.opts},
          if (placeId != null) 'place_id': placeId,
          if (repostOf != null) 'repost_of': repostOf,
          if (groupId != null) 'group_id': groupId,
          if (pageId != null) 'page_id': pageId,
          if (topic != null && groupId != null) 'topic': topic,
          if (draft) 'draft': true,
          if (publishAt != null) 'publish_at': publishAt.toUtc().toIso8601String(),
          if (media.length == 1 && media.first.isVideo && RegExp(r'#კლიპი|#clip', caseSensitive: false).hasMatch(body)) 'is_clip': true,
        })
        .select(postSel)
        .single();
    return Post.fromJson(r);
  }

  @override
  Future<Profile?> person(String uid) async {
    final r = await sb.from('profiles').select(personSel).eq('id', uid).maybeSingle();
    return r == null ? null : Profile.fromJson(r);
  }

  @override
  Future<Counts> counts(String uid) async {
    final f = sb.from('friendships').count(CountOption.exact).eq('status', 'accepted').or('requester.eq.$uid,addressee.eq.$uid');
    final p = sb.from('posts').count(CountOption.exact).eq('author', uid).eq('draft', false);
    // the reactions their posts got
    final l = sb.from('reactions').select('post_id,posts!inner(author)').eq('posts.author', uid).count(CountOption.exact).then<int?>((r) => r.count, onError: (_) => null);
    return Counts(await f, await p, likes: await l);
  }

  @override
  Future<List<Profile>> people(List<String> ids) async {
    if (ids.isEmpty) return [];
    return (await sb.from('profiles').select(personSel).inFilter('id', ids)).map(Profile.fromJson).toList();
  }

  @override
  Future<List<Profile>> search(String q) async {
    final s = q.replaceAll(RegExp(r'[,()%*\\:"]'), ' ').trim();
    if (s.isEmpty) return [];
    final r = await sb.from('profiles').select(personSel).or('name.ilike.%$s%,username.ilike.%$s%,surname.ilike.%$s%').eq('onboarded', true).limit(30);
    return r.map(Profile.fromJson).where((p) => p.id != myId).toList();
  }

  @override
  Future<List<Rel>> rels() async =>
      (await sb.from('friendships').select('requester,addressee,status').or('requester.eq.$myId,addressee.eq.$myId')).map(Rel.fromJson).toList();

  @override
  Future<List<Suggestion>> suggestions() async {
    final r = await sb.rpc('friend_suggestions', params: {'p_limit': 20});
    return [
      for (final s in (r as List? ?? const []))
        if (s is Map) Suggestion(Profile.fromJson(Map<String, dynamic>.from(s)), asInt(s['mutual'])),
    ];
  }

  @override
  Future<void> addFriend(String uid) => sb.from('friendships').insert({'requester': myId, 'addressee': uid});

  @override
  Future<void> acceptFriend(String uid) => sb.from('friendships').update({'status': 'accepted'}).eq('requester', uid).eq('addressee', myId);

  @override
  Future<void> removeFriend(String uid) =>
      sb.from('friendships').delete().or('and(requester.eq.$myId,addressee.eq.$uid),and(requester.eq.$uid,addressee.eq.$myId)');

  @override
  Future<List<Chat>> chats() async {
    final r = await sb.rpc('my_chats');
    final list = [
      for (final c in (r as List? ?? const []))
        if (c is Map) Chat.fromJson(Map<String, dynamic>.from(c)),
    ];
    // a group's own chat wears the group's picture
    final ids = [for (final c in list) if (c.isGroup) c.convId];
    if (ids.isNotEmpty) {
      try {
        final gs = await sb.from('groups').select('id,conv_id,avatar_url,cover_url').inFilter('conv_id', ids.take(200).toList());
        final by = {for (final g in gs) asInt(g['conv_id']): g};
        for (final c in list) {
          final g = by[c.convId];
          if (g == null) continue;
          c.groupId = asInt(g['id']);
          final u = (g['avatar_url'] as String?)?.isNotEmpty == true ? g['avatar_url'] as String : g['cover_url'] as String?;
          c.pic = (u ?? '').isEmpty ? null : u;
        }
      } catch (_) {}
    }
    return list;
  }

  @override
  Future<List<Message>> messages(int convId, {DateTime? before, int limit = 50}) async {
    var q = sb.from('messages').select(msgSel).eq('conv_id', convId);
    if (before != null) q = q.lt('created_at', before.toUtc().toIso8601String());
    return (await q.order('created_at', ascending: false).limit(limit)).map(Message.fromJson).toList();
  }

  @override
  Future<Message> send(int convId, {String body = '', String kind = 'text', Map<String, dynamic>? media, int? replyTo}) async =>
      Message.fromJson(await sb
          .from('messages')
          .insert({'conv_id': convId, 'sender': myId, 'body': body, 'kind': kind, 'media': media, if (replyTo != null) 'reply_to': replyTo})
          .select(msgSel)
          .single());

  @override
  Future<void> markRead(int convId) =>
      sb.from('conversation_members').update({'last_read_at': DateTime.now().toUtc().toIso8601String()}).eq('conv_id', convId).eq('user_id', myId);

  @override
  Future<int> startDm(String uid) async => asInt(await sb.rpc('start_dm', params: {'other': uid}));

  @override
  Stream<Message> liveMessages(int convId) {
    RealtimeChannel? ch;
    late final StreamController<Message> out;
    out = StreamController<Message>(
      onListen: () {
        ch = sb
            .channel('app-conv-$convId-${_id(5)}')
            .onPostgresChanges(
              event: PostgresChangeEvent.all,
              schema: 'public',
              table: 'messages',
              filter: PostgresChangeFilter(type: PostgresChangeFilterType.eq, column: 'conv_id', value: convId),
              callback: (pl) {
                if (pl.newRecord.isNotEmpty && !out.isClosed) out.add(Message.fromJson(pl.newRecord));
              },
            )
            .subscribe();
      },
      onCancel: () async {
        final c = ch;
        if (c != null) await sb.removeChannel(c);
      },
    );
    return out.stream;
  }

  @override
  Stream<Map<String, dynamic>> liveNotes() {
    RealtimeChannel? ch;
    late final StreamController<Map<String, dynamic>> out;
    out = StreamController<Map<String, dynamic>>(
      onListen: () {
        ch = sb
            .channel('app-notes-${_id(5)}')
            .onPostgresChanges(
              event: PostgresChangeEvent.insert,
              schema: 'public',
              table: 'notifications',
              filter: PostgresChangeFilter(type: PostgresChangeFilterType.eq, column: 'user_id', value: myId),
              callback: (pl) {
                if (!out.isClosed) out.add(pl.newRecord);
              },
            )
            .subscribe();
      },
      onCancel: () async {
        final c = ch;
        if (c != null) await sb.removeChannel(c);
      },
    );
    return out.stream;
  }

  /// "last seen", every two minutes while the app is open — unless the person hides when they are online
  @override
  Future<void> touchSeen() async {
    if (myId.isEmpty) return;
    final r = await sb.from('profiles').select('privacy').eq('id', myId).maybeSingle();
    final pv = r?['privacy'];
    if (pv is Map && pv['online'] == false) return;
    await sb.from('profiles').update({'last_seen': DateTime.now().toUtc().toIso8601String()}).eq('id', myId);
  }

  @override
  Future<void> savePushToken(String token) => sb
      .from('push_subs')
      .upsert({'user_id': myId, 'endpoint': 'fcm:$token', 'p256dh': '', 'auth': ''}, onConflict: 'endpoint', ignoreDuplicates: true);

  @override
  Future<void> removePushToken(String token) => sb.from('push_subs').delete().eq('endpoint', 'fcm:$token');

  @override
  Future<void> logError(String msg, {String stack = ''}) => sb.from('client_errors').insert({
        'user_id': myId,
        'msg': msg.length > 500 ? msg.substring(0, 500) : msg,
        'src': 'app',
        'stack': stack.length > 4000 ? stack.substring(0, 4000) : stack,
        'page': 'android',
        'ua': 'Peera app',
        'ver': appVersion,
      });

  @override
  Future<DatingMe> datingMe() async {
    final rs = await Future.wait([sb.rpc('my_profile'), sb.rpc('is_adult', params: {'u': myId})]);
    final r = rs[0], m = r is Map ? r : (r is List && r.isNotEmpty && r.first is Map ? r.first as Map : const {});
    final url = m['avatar_url'];
    return DatingMe(
      adult: rs[1] == true,
      on: m['dating'] == true,
      gender: m['gender'] as String?,
      seeking: (m['seeking'] as String?) ?? 'all',
      bio: '${m['dating_bio'] ?? ''}',
      interests: [for (final x in (m['interests'] as List? ?? const [])) '$x'],
      photo: url is String && url.isNotEmpty,
    );
  }

  @override
  Future<void> saveDating(DatingMe d) => sb.from('profiles').update({
        'dating': true,
        'gender': d.gender,
        'seeking': d.seeking,
        'dating_bio': d.bio.trim(),
        'interests': d.interests.take(6).toList(),
      }).eq('id', myId);

  @override
  Future<void> datingOff() => sb.from('profiles').update({'dating': false}).eq('id', myId);

  @override
  Future<List<DatingCard>> datingFeed({int limit = 25}) async {
    final r = await sb.rpc('dating_feed', params: {'p_limit': limit});
    return [for (final x in (r as List? ?? const [])) DatingCard.fromJson(Map<String, dynamic>.from(x as Map))];
  }

  @override
  Future<bool> swipe(String target, String kind) async => (await sb.rpc('swipe', params: {'p_target': target, 'p_kind': kind})) == true;

  @override
  Future<int> likesMeCount() async => asInt(await sb.rpc('likes_me_count'));

  @override
  Future<List<String>> matches() async {
    final rows = await sb.from('matches').select('a,b,created_at').or('a.eq.$myId,b.eq.$myId').order('created_at', ascending: false);
    return [for (final r in rows) '${r['a']}' == myId ? '${r['b']}' : '${r['a']}'];
  }

  static const _jkCols = 'id,host,len,seats,status,pub,state,updated_at';

  @override
  Future<JkTable?> jkTable(int id) async {
    final r = await sb.from('jk_tables').select(_jkCols).eq('id', id).maybeSingle();
    return r == null ? null : JkTable.fromJson(r);
  }

  @override
  Stream<JkTable> liveJkTable(int id) {
    RealtimeChannel? ch;
    late final StreamController<JkTable> out;
    out = StreamController<JkTable>(
      onListen: () {
        ch = sb
            .channel('app-jk-$id-${_id(5)}')
            .onPostgresChanges(
              event: PostgresChangeEvent.update,
              schema: 'public',
              table: 'jk_tables',
              filter: PostgresChangeFilter(type: PostgresChangeFilterType.eq, column: 'id', value: id),
              callback: (pl) {
                if (pl.newRecord.isNotEmpty && !out.isClosed) out.add(JkTable.fromJson(pl.newRecord));
              },
            )
            .subscribe();
      },
      onCancel: () async {
        final c = ch;
        if (c != null) await sb.removeChannel(c);
      },
    );
    return out.stream;
  }

  static List<Map<String, dynamic>> _cards(Object? x) => [for (final c in (x as List? ?? const [])) Map<String, dynamic>.from(c as Map)];
  static Map<String, dynamic>? _map(Object? x) => x is Map ? Map<String, dynamic>.from(x) : null;

  @override
  Future<({int seat, int deal, List<Map<String, dynamic>> cards})?> jkHand(int id) async {
    final r = _map(await sb.rpc('jks_hand', params: {'p_table': id}));
    if (r == null) return null;
    return (seat: asInt(r['seat'], -1), deal: asInt(r['deal'], -1), cards: _cards(r['cards']));
  }

  @override
  Future<Map<String, dynamic>?> jkTick(int id) async => _map(await sb.rpc('jks_tick', params: {'p_table': id}));

  @override
  Future<({Map<String, dynamic> state, List<Map<String, dynamic>>? hand})> jkAct(int id, Map<String, dynamic> move) async {
    final r = _map(await sb.rpc('jks_act', params: {'p_table': id, 'p_move': move})) ?? const {};
    return (state: _map(r['state']) ?? <String, dynamic>{}, hand: r['hand'] == null ? null : _cards(r['hand']));
  }

  @override
  Future<void> jkBack(int id) => sb.rpc('jks_back', params: {'p_table': id});

  @override
  Future<Map<String, dynamic>?> jkStart(int id) async => _map(await sb.rpc('jks_start', params: {'p_table': id}));

  @override
  Future<int> jkQuick(String len) async => asInt(await sb.rpc('jks_quick', params: {'p_len': len}));

  @override
  Future<int> jkNew() async {
    final r = await sb.from('jk_tables').insert({
      'host': myId,
      'len': 'quick',
      'seats': [myId, null, null, null],
      'state': {'srv': true},
    }).select('id').single();
    return asInt(r['id']);
  }

  @override
  Future<int> jkJoin(int id) async => asInt(await sb.rpc('jk_join', params: {'p_table': id}));

  @override
  Future<void> jkLeave(int id) => sb.rpc('jk_leave', params: {'p_table': id});

  @override
  Future<void> jkSet(int id, {String? len, bool? pub}) => sb.from('jk_tables').update({
        if (len != null) 'len': len,
        if (pub != null) 'pub': pub,
        'updated_at': DateTime.now().toUtc().toIso8601String(),
      }).eq('id', id);

  @override
  Future<void> jkClose(int id) =>
      sb.from('jk_tables').update({'status': 'closed', 'updated_at': DateTime.now().toUtc().toIso8601String()}).eq('id', id);

  @override
  Future<int> jkInvite(int id, List<String> users) async => asInt(await sb.rpc('jk_invite', params: {'p_table': id, 'p_users': users}));

  @override
  Future<List<JkTable>> jkLobby() async {
    final r = await sb.rpc('jks_lobby');
    return [for (final x in (r as List? ?? const [])) JkTable.fromJson({...Map<String, dynamic>.from(x as Map), 'srv': true})];
  }

  @override
  Future<List<JkTable>> jkMine() async {
    final since = DateTime.now().toUtc().subtract(const Duration(hours: 3)).toIso8601String();
    final r = await sb
        .from('jk_tables')
        .select('id,host,len,seats,status,pub,updated_at,srv:state->srv')
        .contains('seats', [myId])
        .inFilter('status', ['wait', 'play'])
        .gt('updated_at', since)
        .order('updated_at', ascending: false)
        .limit(10);
    return [for (final x in r) if (x['srv'] == true) JkTable.fromJson(x)];
  }

  @override
  Future<List<LiveSpot>> liveMap() async {
    final r = await sb.rpc('live_map');
    return [for (final x in (r as List? ?? const [])) LiveSpot.fromJson(Map<String, dynamic>.from(x as Map))];
  }

  @override
  Future<MyShare?> myShare() async {
    final r = await sb.from('live_locations').select('audience,approx,expires_at,dev_at').eq('user_id', myId).maybeSingle();
    if (r == null) return null;
    final ex = DateTime.tryParse('${r['expires_at'] ?? ''}')?.toLocal();
    if (ex != null && ex.isBefore(DateTime.now())) return null;
    return MyShare(audience: '${r['audience'] ?? 'friends'}', approx: r['approx'] == true, expiresAt: ex, device: r['dev_at'] != null);
  }

  @override
  Future<String> locToken() async => '${await sb.rpc('loc_device_token')}';

  @override
  Future<void> locStop() => sb.rpc('loc_stop');

  @override
  Future<bool> amMinor() async {
    final r = await sb.rpc('my_profile');
    final m = r is Map ? r : (r is List && r.isNotEmpty && r.first is Map ? r.first as Map : const {});
    final b = DateTime.tryParse('${m['birthday'] ?? ''}');
    if (b == null) return false;
    final now = DateTime.now();
    var age = now.year - b.year;
    if (now.month < b.month || (now.month == b.month && now.day < b.day)) age--;
    return age < 18;
  }

  @override
  Future<List<Notif>> notes({DateTime? before}) async {
    var q = sb.from('notifications').select('id,actor,kind,ref,read,created_at').neq('kind', 'message');
    if (before != null) q = q.lt('created_at', before.toUtc().toIso8601String());
    final r = await q.order('created_at', ascending: false).limit(40);
    return [for (final x in r) Notif.fromJson(x)];
  }

  @override
  Future<void> notesRead(List<int> ids, {bool read = true}) async {
    if (ids.isEmpty) return;
    await sb.from('notifications').update({'read': read}).inFilter('id', ids);
  }

  @override
  Future<void> deleteNotes(List<int> ids) async {
    if (ids.isEmpty) return;
    await sb.from('notifications').delete().inFilter('id', ids);
  }

  @override
  Future<void> allNotesRead() => sb.from('notifications').update({'read': true}).eq('user_id', myId).eq('read', false);

  @override
  Future<int> unreadNotes({DateTime? since}) async {
    var q = sb.from('notifications').count(CountOption.exact).eq('read', false).neq('kind', 'message');
    if (since != null) q = q.gt('created_at', since.toUtc().toIso8601String());
    return await q;
  }

  @override
  Future<Map<String, dynamic>> mySettings() async {
    final r = await sb.rpc('my_profile');
    final m = r is Map ? r : (r is List && r.isNotEmpty && r.first is Map ? r.first as Map : const {});
    return Map<String, dynamic>.from(m);
  }

  @override
  Future<void> updateMe(Map<String, dynamic> fields) => sb.from('profiles').update(fields).eq('id', myId);

  @override
  Future<List<String>> blocked() async => [for (final r in await sb.from('blocks').select('blocked').eq('blocker', myId)) '${r['blocked']}'];

  @override
  Future<void> unblock(String uid) => sb.from('blocks').delete().eq('blocker', myId).eq('blocked', uid);

  @override
  Future<int> mutualFriends(String uid) async => asInt(await sb.rpc('mutual_friends', params: {'other': uid}));

  @override
  Future<void> visit(String uid) =>
      sb.from('profile_visits').upsert({'visitor': myId, 'visited': uid, 'visited_at': DateTime.now().toUtc().toIso8601String()}, onConflict: 'visitor,visited');

  @override
  Future<JokerLine?> jokerLine(String uid) async {
    final r = await sb.from('jk_ratings').select('rating,games,wins').eq('user_id', uid).maybeSingle();
    final st = await sb.from('jk_stats').select('g,w,best').eq('user_id', uid).maybeSingle();
    if (r == null && st == null) return null;
    final g = asInt(st?['g']) > 0 ? asInt(st?['g']) : asInt(r?['games']);
    if (g == 0) return null;
    return JokerLine(rating: r == null ? null : asInt(r['rating']), games: g, wins: asInt(st?['w']) > 0 ? asInt(st?['w']) : asInt(r?['wins']));
  }

  @override
  Future<List<(String, DateTime)>> badges(String uid) async => [
        for (final r in await sb.from('achievements').select('code,created_at').eq('user_id', uid).order('created_at')) ('${r['code']}', asTime(r['created_at'])),
      ];

  @override
  Future<List<String>> checkBadges() async {
    final r = await sb.rpc('check_achievements');
    return r is List ? [for (final x in r) '$x'] : const [];
  }

  @override
  Future<List<Highlight>> highlights(String uid) async =>
      [for (final r in await sb.from('highlights').select('id,title,cover_url').eq('owner', uid).order('pos').order('id').limit(30)) Highlight.fromJson(r)];

  @override
  Future<List<Story>> highlightItems(int id) async => [
        for (final r in await sb.from('highlight_items').select('id,story_id,url,media_type,created_at').eq('highlight_id', id).order('created_at'))
          Story(
            id: r['story_id'] == null ? -asInt(r['id']) : asInt(r['story_id']),
            itemId: asInt(r['id']),
            author: '',
            url: '${r['url'] ?? ''}',
            createdAt: asTime(r['created_at']),
            video: r['media_type'] == 'video',
            seen: true,
          ),
      ];

  @override
  Future<int> newHighlight(String title, int pos) async =>
      asInt((await sb.from('highlights').insert({'owner': myId, 'title': title, 'pos': pos}).select('id').single())['id']);

  @override
  Future<bool> addToHighlight(int highlight, int story) async => asInt(await sb.rpc('add_to_highlight', params: {'p_highlight': highlight, 'p_story': story})) > 0;

  @override
  Future<void> removeHighlightItem(int itemId) => sb.from('highlight_items').delete().eq('id', itemId);

  @override
  Future<void> renameHighlight(int id, String title) => sb.from('highlights').update({'title': title}).eq('id', id);

  @override
  Future<void> deleteHighlight(int id) => sb.from('highlights').delete().eq('id', id);

  @override
  Future<List<Story>> myStories() async => [
        for (final r in await sb
            .from('stories')
            .select('id,author,media_url,media_type,created_at,expires_at,audience,post_id,poll,stickers')
            .eq('author', myId)
            .order('created_at', ascending: false)
            .limit(300))
          Story.fromJson(r, seen: true),
      ];

  @override
  Future<List<Album>> albums(String uid) async => [
        for (final r in await sb
            .from('albums')
            .select('id,owner,title,cover_url,photos,updated_at,created_at')
            .eq('owner', uid)
            .order('updated_at', ascending: false)
            .limit(40))
          Album.fromJson(r),
      ];

  @override
  Future<Map<String, dynamic>?> cv(String uid) => sb.from('cvs').select('*').eq('user_id', uid).maybeSingle();

  @override
  Future<List<String>> friendsOf(String uid) async => [
        for (final r in await sb.from('friendships').select('requester,addressee').eq('status', 'accepted').or('requester.eq.$uid,addressee.eq.$uid').limit(200))
          r['requester'] == uid ? '${r['addressee']}' : '${r['requester']}',
      ];

  @override
  Future<List<Post>> saved({int? folder}) async {
    var q = sb.from('saves').select('post_id').eq('user_id', myId);
    if (folder != null) q = q.eq('folder_id', folder);
    final ids = [for (final r in await q.order('created_at', ascending: false).limit(90)) asInt(r['post_id'])];
    if (ids.isEmpty) return [];
    final list = await _hydrate(await _posts().inFilter('id', ids));
    list.sort((a, b) => ids.indexOf(a.id).compareTo(ids.indexOf(b.id)));
    return list;
  }

  @override
  Future<List<(int, int?)>> savedItems() async => [
        for (final r in await sb.from('saves').select('post_id,folder_id').eq('user_id', myId).order('created_at', ascending: false).limit(300))
          (asInt(r['post_id']), r['folder_id'] == null ? null : asInt(r['folder_id'])),
      ];

  @override
  Future<List<(int, String)>> saveFolders() async =>
      [for (final r in await sb.from('save_folders').select('id,name').eq('user_id', myId).order('created_at')) (asInt(r['id']), '${r['name'] ?? ''}')];

  @override
  Future<List<Visit>> guests() async => [
        for (final r in await sb.from('profile_visits').select('visitor,visited_at').eq('visited', myId).order('visited_at', ascending: false).limit(50))
          Visit('${r['visitor']}', asTime(r['visited_at'])),
      ];

  @override
  Future<int> guestsSince(DateTime since) =>
      sb.from('profile_visits').count(CountOption.exact).eq('visited', myId).gt('visited_at', since.toUtc().toIso8601String());

  @override
  Future<List<GiftGot>> giftsGot() async => [
        for (final r in await sb.from('gifts').select('emoji,sender,created_at').eq('recipient', myId).order('created_at', ascending: false).limit(60))
          GiftGot('${r['emoji']}', '${r['sender']}', asTime(r['created_at'])),
      ];

  @override
  Future<int> sendGift(String uid, String emoji) async => asInt(await sb.rpc('send_gift', params: {'p_to': uid, 'p_emoji': emoji}));

  @override
  Future<({int coins, Map<String, Map<String, int>> gifts})> postGift(int postId, String emoji, int idx) async {
    final r = await sb.rpc('post_gift', params: {'p_post': postId, 'p_emoji': emoji, 'p_idx': idx});
    final m = r is Map ? r : const {};
    return (coins: asInt(m['coins']), gifts: Post.giftsOf(m['gifts']));
  }

  @override
  Future<List<Map<String, dynamic>>> postGifts(int postId) async =>
      [for (final r in (await sb.rpc('post_gifts', params: {'p_post': postId}) as List? ?? const [])) Map<String, dynamic>.from(r as Map)];

  @override
  Future<int> createAd(int postId, int budget) async => asInt(await sb.rpc('create_ad', params: {'p_post': postId, 'p_budget': budget}));

  @override
  Future<void> report(String type, String id, String reason) =>
      sb.from('reports').insert({'reporter': myId, 'target_type': type, 'target_id': id, 'reason': reason});

  @override
  Future<void> block(String uid) async {
    await sb.from('blocks').insert({'blocker': myId, 'blocked': uid});
    await sb.from('friendships').delete().or('and(requester.eq.$myId,addressee.eq.$uid),and(requester.eq.$uid,addressee.eq.$myId)');
  }

  @override
  Future<List<String>> closeFriends() async => [for (final r in await sb.from('close_friends').select('friend').eq('owner', myId)) '${r['friend']}'];

  @override
  Future<void> setClose(String uid, bool on) =>
      on ? sb.from('close_friends').insert({'owner': myId, 'friend': uid}) : sb.from('close_friends').delete().eq('owner', myId).eq('friend', uid);

  @override
  Future<List<Post>> drafts() async => _hydrate(await sb
      .from('posts')
      .select(postSel)
      .eq('author', myId)
      .or('draft.eq.true,created_at.gt.${DateTime.now().toUtc().toIso8601String()}')
      .order('created_at')
      .limit(60));

  @override
  Future<void> publishNow(int postId) => sb.from('posts').update({'draft': false, 'publish_at': null}).eq('id', postId);

  @override
  Future<void> schedulePost(int postId, DateTime at) => sb.from('posts').update({'draft': false, 'publish_at': at.toUtc().toIso8601String()}).eq('id', postId);

  @override
  Future<void> renameFolder(int id, String name) => sb.from('save_folders').update({'name': name}).eq('id', id);

  @override
  Future<void> deleteFolder(int id) => sb.from('save_folders').delete().eq('id', id);

  @override
  Future<int> gradePhoto(int postId, String grade) async => asInt(await sb.rpc('grade_photo', params: {'p_post': postId, 'p_grade': grade}));

  @override
  Future<void> banUser(String uid) => sb.rpc('admin_ban', params: {'p_user': uid, 'p_banned': true});

  @override
  Future<List<(String, int, int, int)>> gameRatings(String uid) async => [
        for (final r in await sb.from('game_ratings').select('game,rating,games,wins').eq('user_id', uid))
          ('${r['game']}', asInt(r['rating'], 1500), asInt(r['games']), asInt(r['wins'])),
      ];

  @override
  Future<int> sendCard(String uid, Map<String, dynamic> card) async {
    final conv = await startDm(uid);
    await send(conv, body: '🎉 მისალოცი ბარათი', media: {'card': card});
    return conv;
  }

  @override
  Future<Map<String, dynamic>> myCoins() async {
    final r = await sb.rpc('my_coins');
    return r is Map ? Map<String, dynamic>.from(r) : <String, dynamic>{};
  }

  @override
  Future<List<Map<String, dynamic>>> coinRules() async =>
      await sb.from('coin_rules').select('action,page,label,hint,amount,every_n,day_cap,once,active,pos').order('pos');

  @override
  Future<List<Map<String, dynamic>>> coinLog() async =>
      await sb.from('coin_log').select('amount,label,created_at,cash,n').eq('user_id', myId).order('created_at', ascending: false).limit(40);

  @override
  Future<Map<String, dynamic>> dailyBonus() async {
    final r = await sb.rpc('daily_bonus');
    return r is Map ? Map<String, dynamic>.from(r) : {'coins': asInt(r), 'got': 5};
  }

  static const _albSel = 'id,owner,title,cover_url,photos,updated_at,created_at,event_id';

  @override
  Future<(List<Album>, List<Album>, List<Album>)> albumsPage() async {
    final mine = await sb.from('albums').select(_albSel).eq('owner', myId).order('updated_at', ascending: false).limit(60);
    final mem = {for (final r in await sb.from('album_members').select('album_id').eq('user_id', myId).limit(100)) asInt(r['album_id'])};
    final other = await sb.from('albums').select(_albSel).neq('owner', myId).order('updated_at', ascending: false).limit(40);
    final o = other.map(Album.fromJson).toList();
    return (mine.map(Album.fromJson).toList(), o.where((a) => mem.contains(a.id)).toList(), o.where((a) => !mem.contains(a.id)).toList());
  }

  @override
  Future<Map<String, dynamic>?> album(int id) => sb.from('albums').select('*').eq('id', id).maybeSingle();

  @override
  Future<List<Map<String, dynamic>>> albumPhotos(int id) async =>
      await sb.from('album_photos').select('id,added_by,url,md,sm,w,h,caption,created_at').eq('album_id', id).order('created_at', ascending: false).limit(500);

  @override
  Future<List<String>> albumMembers(int id) async => [for (final r in await sb.from('album_members').select('user_id').eq('album_id', id)) '${r['user_id']}'];

  @override
  Future<bool> albumCanAdd(int id) async {
    try {
      return await sb.rpc('album_can_add', params: {'a': id, 'u': myId}) == true;
    } catch (_) {
      return false;
    }
  }

  @override
  Future<int> createAlbum(String title, String? about, String audience) async =>
      asInt((await sb.from('albums').insert({'title': title, 'about': about, 'audience': audience, 'owner': myId}).select('id').single())['id']);

  @override
  Future<void> updateAlbum(int id, String title, String? about, String audience) =>
      sb.from('albums').update({'title': title, 'about': about, 'audience': audience}).eq('id', id);

  @override
  Future<void> deleteAlbum(int id) => sb.from('albums').delete().eq('id', id);

  @override
  Future<Map<String, dynamic>> addAlbumPhoto(int id, Media m) => sb
      .from('album_photos')
      .insert({'album_id': id, 'added_by': myId, 'url': m.url, 'md': m.md, 'sm': m.sm, 'w': m.w > 0 ? m.w : null, 'h': m.h > 0 ? m.h : null})
      .select('id,added_by,url,md,sm,w,h,caption,created_at')
      .single();

  @override
  Future<void> deleteAlbumPhoto(int photoId) => sb.from('album_photos').delete().eq('id', photoId);

  @override
  Future<void> inviteToAlbum(int id, List<String> uids) =>
      sb.from('album_members').insert([for (final u in uids) {'album_id': id, 'user_id': u, 'added_by': myId}]);

  @override
  Future<void> removeFromAlbum(int id, String uid) => sb.from('album_members').delete().eq('album_id', id).eq('user_id', uid);

  @override
  Future<void> saveCv(Map<String, dynamic> cv) =>
      sb.from('cvs').upsert({...cv, 'user_id': myId, 'updated_at': DateTime.now().toUtc().toIso8601String()}, onConflict: 'user_id');

  @override
  Future<List<int>> joinEduGroups() async {
    final r = await sb.rpc('join_edu_groups');
    return r is List ? [for (final x in r) asInt(x)] : const [];
  }

  @override
  Future<List<Profile>> classmates(String k, String key) async => [
        for (final r in await sb
            .from('profiles')
            .select(personSel)
            .filter('edu', 'cs', jsonEncode([
              {'k': k, 'key': key},
            ]))
            .neq('id', myId)
            .eq('onboarded', true)
            .limit(200))
          Profile.fromJson(r),
      ];

  static const _kinSel = 'id,owner,anchor,relative,name,relation,sex,born,died,status,created_at';

  @override
  Future<List<Map<String, dynamic>>> kinOf(String uid) async => await sb.from('kin').select(_kinSel).eq('owner', uid).order('id').limit(200);

  @override
  Future<List<Map<String, dynamic>>> kinRequests() async =>
      await sb.from('kin').select('id,owner,relation,created_at').eq('relative', myId).eq('status', 'pending');

  @override
  Future<void> addKin(Map<String, dynamic> row) => sb.from('kin').insert({...row, 'owner': myId});

  @override
  Future<void> updateKin(int id, Map<String, dynamic> fields) => sb.from('kin').update(fields).eq('id', id);

  @override
  Future<void> deleteKin(int id) => sb.from('kin').delete().eq('id', id);

  @override
  Future<void> respondKin(int id, bool accept) => sb.rpc('respond_kin', params: {'p_id': id, 'p_accept': accept});

  @override
  Future<List<Profile>> surnamePeople(String s) async =>
      [for (final r in await sb.from('profiles').select(personSel).eq('surname', s).eq('onboarded', true).order('created_at').limit(80)) Profile.fromJson(r)];

  @override
  Future<int?> surnameGroup(String s) async {
    final r = await sb.from('groups').select('id').eq('place_key', 'surname:${s.toLowerCase()}').maybeSingle();
    return r == null ? null : asInt(r['id']);
  }

  @override
  Future<int> joinSurnameGroup() async => asInt(await sb.rpc('join_surname_group'));

  @override
  Future<String?> verification() async {
    final r = await sb.from('verification_requests').select('status,created_at').eq('user_id', myId).order('created_at', ascending: false).limit(1).maybeSingle();
    return r == null ? null : '${r['status']}';
  }

  @override
  Future<void> requestVerification(Uint8List selfie) async {
    // the private bucket: a path, not a public link
    final path = '$myId/${DateTime.now().millisecondsSinceEpoch.toRadixString(36)}-${_id(6)}.jpg';
    await sb.storage.from('verify').uploadBinary(path, selfie, fileOptions: const FileOptions(contentType: 'image/jpeg', upsert: false));
    await sb.from('verification_requests').insert({'user_id': myId, 'selfie_url': path});
  }

  @override
  Future<void> reportError(Map<String, dynamic> row) async {
    if (myId.isEmpty) return;
    await sb.from('client_errors').insert(row);
  }

  @override
  Future<({int coins, int reward})> gameResult(String game, bool win) async {
    final r = await sb.rpc('game_result', params: {'p_game': game, 'p_win': win});
    final m = r is Map ? r : const {};
    return (coins: asInt(m['coins']), reward: asInt(m['reward']));
  }

  @override
  Future<void> clipView(int postId) => sb.rpc('clip_view', params: {'p_post': postId});

  @override
  Future<Map<int, int>> clipCounts(List<int> ids) async {
    if (ids.isEmpty) return {};
    final r = await sb.rpc('clip_counts', params: {'p_ids': ids});
    return r is Map ? {for (final e in r.entries) asInt(e.key): asInt(e.value)} : {};
  }

  @override
  Future<List<int>> trendingClips() async {
    final r = await sb.rpc('trending_clips', params: {'p_limit': 30});
    return r is List ? [for (final x in r) asInt(x)] : [];
  }

  @override
  Future<void> pinPost(int? postId) => sb.rpc('pin_post', params: {'p_post': postId});

  @override
  Future<List<Post>> clips({String? before, int limit = 12}) async {
    var q = _posts().eq('is_clip', true).eq('hidden', false);
    if (before != null) q = q.lt('created_at', before);
    final list = await _hydrate(await q.order('created_at', ascending: false).limit(limit));
    return list.where((p) => p.media.any((m) => m.isVideo)).toList();
  }

  Future<String> _putFile(File f, String ext, String type) async {
    final path = '$myId/${DateTime.now().millisecondsSinceEpoch.toRadixString(36)}-${_id(6)}.$ext';
    await sb.storage.from('media').upload(path, f, fileOptions: FileOptions(contentType: type, cacheControl: '31536000', upsert: false));
    return sb.storage.from('media').getPublicUrl(path);
  }

  @override
  Future<String> uploadVoice(String path) => _putFile(File(path), 'm4a', 'audio/mp4');

  @override
  Future<Media> uploadVideo(VideoReady v) async {
    final mov = v.path.toLowerCase().endsWith('.mov');
    final poster = v.poster == null ? null : _putFile(File(v.poster!), 'jpg', 'image/jpeg').then<String?>((x) => x, onError: (_) => null);
    final url = await _putFile(File(v.path), mov ? 'mov' : 'mp4', mov ? 'video/quicktime' : 'video/mp4');
    return Media(url: url, type: 'video', w: v.w, h: v.h, poster: poster == null ? null : await poster, dur: v.dur > 0 ? double.parse(v.dur.toStringAsFixed(1)) : null);
  }

  @override
  Future<Post> createClip(String body, Media video) async => Post.fromJson(await sb
      .from('posts')
      .insert({'author': myId, 'body': body, 'media': [video.toJson()], 'is_clip': true})
      .select(postSel)
      .single());

  @override
  Future<List<Story>> stories() async {
    final rows = await sb
        .from('stories')
        .select('id,author,media_url,media_type,created_at,audience,post_id,poll,stickers')
        .gt('expires_at', DateTime.now().toUtc().toIso8601String())
        .order('created_at')
        .limit(200);
    if (rows.isEmpty) return [];
    final ids = rows.map((r) => asInt(r['id'])).toList();
    final seen = {
      for (final r in await sb.from('story_views').select('story_id').eq('user_id', myId).inFilter('story_id', ids.take(300).toList())) asInt(r['story_id']),
    };
    return [for (final r in rows) Story.fromJson(r, seen: seen.contains(asInt(r['id'])))];
  }

  @override
  Future<void> storySeen(int id) => sb.from('story_views').upsert({'story_id': id, 'user_id': myId}, onConflict: 'story_id,user_id');

  @override
  Future<String> uploadStoryPhoto(PreparedPhoto p) => _put(p.full);

  @override
  Future<void> addStory(String url, {bool video = false, int? postId, bool close = false, Map<String, dynamic>? poll, List<Map<String, dynamic>>? stickers}) =>
      sb.from('stories').insert({
        'author': myId,
        'media_url': url,
        'media_type': video ? 'video' : 'image',
        'audience': close ? 'close' : 'all',
        if (postId != null) 'post_id': postId,
        if (poll != null) 'poll': poll,
        if (stickers != null && stickers.isNotEmpty) 'stickers': stickers,
      });

  @override
  Future<({int? mine, int total, List<int> counts})?> storyPoll(int id) async {
    final r = await sb.rpc('story_poll', params: {'p_story': id});
    if (r is! Map) return null;
    return (
      mine: r['mine'] == null ? null : asInt(r['mine']),
      total: asInt(r['total']),
      counts: [for (final x in (r['counts'] is List ? r['counts'] as List : const [])) asInt(x)],
    );
  }

  @override
  Future<void> voteStory(int id, int opt) => sb.from('story_votes').insert({'story_id': id, 'user_id': myId, 'opt': opt});

  @override
  Future<Map<String, int>> storyVoters(int id) async => {for (final r in await sb.from('story_votes').select('user_id,opt').eq('story_id', id)) '${r['user_id']}': asInt(r['opt'])};

  @override
  Future<void> deleteStory(int id) => sb.from('stories').delete().eq('id', id);

  Future<void> _storyToChat(Story s, String body, String act) async {
    final conv = await startDm(s.author);
    await sb.from('messages').insert({'conv_id': conv, 'sender': myId, 'body': body, 'kind': 'text', 'media': {'story': s.id, 'act': act}});
  }

  @override
  Future<void> reactStory(Story s, String emoji) async {
    await sb.from('story_reactions').upsert({'story_id': s.id, 'user_id': myId, 'emoji': emoji}, onConflict: 'story_id,user_id');
    await _storyToChat(s, emoji, 'react');
  }

  @override
  Future<void> replyStory(Story s, String text) => _storyToChat(s, text, 'reply');

  @override
  Future<List<StoryWatcher>> storyViewers(int id) async {
    final views = await sb.from('story_views').select('user_id,seen_at').eq('story_id', id).order('seen_at', ascending: false);
    final rx = {for (final r in await sb.from('story_reactions').select('user_id,emoji').eq('story_id', id)) '${r['user_id']}': '${r['emoji']}'};
    return [for (final v in views) if ('${v['user_id']}' != myId) StoryWatcher('${v['user_id']}', rx['${v['user_id']}'])];
  }

  // ---- the home page ----

  @override
  Future<Map<String, dynamic>> appSettings() async {
    final rows = await sb.from('app_settings').select('key,value');
    return {for (final r in rows) '${r['key']}': r['value']};
  }

  @override
  Future<Map<String, int>> serviceCounts() async {
    final r = await sb.rpc('service_counts');
    final m = r is Map ? r : const {};
    return {for (final e in m.entries) '${e.key}': asInt(e.value)};
  }

  @override
  Future<Set<String>> tagFollows() async {
    final r = await sb.from('tag_follows').select('tag').eq('user_id', myId);
    return {for (final x in r) '${x['tag']}'};
  }

  @override
  Future<void> followTags(List<String> tags, bool on) async {
    if (tags.isEmpty) return;
    if (on) {
      final have = await tagFollows();
      final add = tags.where((t) => !have.contains(t)).toList();
      if (add.isNotEmpty) await sb.from('tag_follows').insert([for (final t in add) {'user_id': myId, 'tag': t}]);
    } else {
      await sb.from('tag_follows').delete().eq('user_id', myId).inFilter('tag', tags);
    }
  }

  @override
  Future<List<Post>> feedTagged(List<String> tags, {int limit = 5}) async {
    if (tags.isEmpty) return const [];
    return _hydrate(await _posts().isFilter('group_id', null).eq('hidden', false).overlaps('tags', tags.take(40).toList()).order('created_at', ascending: false).limit(limit));
  }

  @override
  Future<List<Post>> postsByIds(List<int> ids) async {
    if (ids.isEmpty) return const [];
    return _hydrate(await _posts().inFilter('id', ids).order('created_at', ascending: false));
  }

  static const _promoSel = 'id,kind,brand,brand_url,title,body,media_url,media_type,w,h,link,cta,every,starts_at,ends_at,active';

  @override
  Future<List<Map<String, dynamic>>> promos() async {
    final rows = await sb.from('promos').select(_promoSel).order('created_at', ascending: false).limit(30);
    final now = DateTime.now();
    return [
      for (final r in rows)
        if (r['active'] == true &&
            !(DateTime.tryParse('${r['starts_at']}')?.isAfter(now) ?? false) &&
            (r['ends_at'] == null || (DateTime.tryParse('${r['ends_at']}')?.isAfter(now) ?? true)))
          Map<String, dynamic>.from(r),
    ];
  }

  @override
  Future<void> promoHit(int id, {bool click = false}) async {
    await sb.rpc('promo_hit', params: {'p_promo': id, 'p_click': click});
  }

  @override
  Future<List<(int, Post)>> adPosts() async {
    final ads = await sb.from('ads').select('id,post_id').eq('status', 'active').limit(6);
    if (ads.isEmpty) return const [];
    final posts = await postsByIds([for (final a in ads) asInt(a['post_id'])]);
    return [
      for (final p in posts) (asInt(ads.firstWhere((a) => asInt(a['post_id']) == p.id)['id']), p),
    ];
  }

  @override
  Future<void> adImpression(int adId) async {
    await sb.rpc('ad_impression', params: {'p_ad': adId});
  }

  @override
  Future<List<Map<String, dynamic>>> friendBirthdays() async {
    final r = await sb.rpc('friend_birthdays');
    return [for (final x in (r as List? ?? const [])) if (x is Map) Map<String, dynamic>.from(x)];
  }

  @override
  Future<List<int>> myMemories() async {
    final r = await sb.rpc('my_memories');
    return [for (final x in (r as List? ?? const [])) asInt(x is Map ? x.values.first : x)];
  }

  @override
  Future<(int, bool)> firstStepsCounts() async {
    final f = await sb.from('friendships').count(CountOption.exact).or('requester.eq.$myId,and(addressee.eq.$myId,status.eq.accepted)');
    final p = await sb.from('posts').count(CountOption.exact).eq('author', myId).eq('draft', false);
    return (f, p > 0);
  }

  @override
  Future<int?> welcomeGift() async {
    final r = await sb.from('coin_log').select('amount,created_at').eq('user_id', myId).eq('action', 'welcome').limit(1);
    if (r.isEmpty) return null;
    final at = DateTime.tryParse('${r.first['created_at']}');
    if (at != null && DateTime.now().difference(at).inDays >= 3) return null;
    return asInt(r.first['amount']);
  }

  @override
  Future<Map<String, int>> inviteRules() async {
    final rows = await sb.from('coin_rules').select('action,amount,active').inFilter('action', ['welcome', 'invite']);
    return {for (final x in rows) if (x['active'] == true && asInt(x['amount']) > 0) '${x['action']}': asInt(x['amount'])};
  }

  @override
  Future<(int, int)> referrals() async {
    final rows = await sb.from('referrals').select('paid').eq('inviter', myId);
    return (rows.length, rows.where((x) => x['paid'] == true).length);
  }
  @override
  Future<Map<int, (int, int?)>> repostStats(List<int> ids) async {
    if (ids.isEmpty) return {};
    final r = await sb.rpc('repost_stats', params: {'p_ids': ids});
    return {
      for (final x in (r as List? ?? const []))
        if (x is Map) asInt(x['post_id']): (asInt(x['n']), x['mine'] == null ? null : asInt(x['mine'])),
    };
  }

  @override
  Future<int> repost(int postId) async => asInt((await sb.from('posts').insert({'author': myId, 'body': '', 'repost_of': postId}).select('id').single())['id']);

  @override
  Future<void> unrepost(int repostId) => sb.from('posts').delete().eq('id', repostId).eq('author', myId);

  @override
  Future<Post> updatePost(int id, String body, {List<Media>? media, int? placeId, bool setPlace = false}) async {
    final r = await sb
        .from('posts')
        .update({
          'body': body,
          if (media != null) 'media': media.map((m) => m.toJson()).toList(),
          if (setPlace) 'place_id': placeId,
        })
        .eq('id', id)
        .eq('author', myId)
        .select(postSel)
        .single();
    return (await _hydrate([r])).firstOrNull ?? Post.fromJson(r);
  }

  @override
  Future<void> modHide(String type, int id, bool hidden) => sb.rpc('admin_hide', params: {'p_type': type, 'p_id': id, 'p_hidden': hidden});

  @override
  Future<void> saveToFolder(int postId, int? folder) => sb.from('saves').update({'folder_id': folder}).eq('user_id', myId).eq('post_id', postId);

  @override
  Future<(int, String)> newFolder(String name) async {
    final r = await sb.from('save_folders').insert({'user_id': myId, 'name': name}).select('id,name').single();
    return (asInt(r['id']), '${r['name'] ?? name}');
  }

  @override
  Future<(String, String?)> translate(String text, String source, String target) async {
    final r = await sb.functions.invoke('translate', body: {'text': text, 'source': source, 'target': target});
    final d = r.data;
    if (d is Map && d['text'] is String && '${d['text']}'.trim().isNotEmpty) return ('${d['text']}', d['source'] as String?);
    throw Exception('თარგმნა ახლა ვერ მოხერხდა. სცადე ცოტა ხანში');
  }

  @override
  Future<Set<int>> commentLikes(List<int> ids) async {
    if (ids.isEmpty) return {};
    return {for (final r in await sb.from('comment_likes').select('comment_id').eq('user_id', myId).inFilter('comment_id', ids.take(400).toList())) asInt(r['comment_id'])};
  }

  @override
  Future<void> likeComment(int id, bool on) async {
    if (on) {
      try {
        await sb.from('comment_likes').insert({'comment_id': id, 'user_id': myId});
      } on PostgrestException catch (e) {
        if (!'${e.message}'.contains('duplicate')) rethrow;
      }
    } else {
      await sb.from('comment_likes').delete().eq('comment_id', id).eq('user_id', myId);
    }
  }

  @override
  Future<void> deleteComment(int id) => sb.from('comments').delete().eq('id', id);

  static String _like(String q) => q.replaceAll(RegExp(r'[,()%*\\:"]'), ' ').trim();

  @override
  Future<List<Profile>> mentionPeople(String prefix) async {
    final s = prefix.replaceAll(RegExp(r'[^A-Za-z0-9_.]'), '');
    if (s.isEmpty) return [];
    final r = await sb.from('profiles').select(personSel).ilike('username', '${s.replaceAll('_', r'\_')}%').eq('onboarded', true).neq('id', myId).limit(6);
    return r.map(Profile.fromJson).toList();
  }

  @override
  Future<Profile?> personByUsername(String username) async {
    final r = await sb.from('profiles').select(personSel).eq('username', username).maybeSingle();
    return r == null ? null : Profile.fromJson(r);
  }

  @override
  Future<List<Post>> postsTagged(String tag, {int limit = 40}) async =>
      _hydrate(await _posts().eq('hidden', false).contains('tags', [tag]).order('created_at', ascending: false).limit(limit));

  @override
  Future<List<(String, int)>> trendingTags() async => [
        for (final x in (await sb.rpc('trending_tags', params: {'p_limit': 12}) as List? ?? const []))
          if (x is Map) ('${x['tag']}', asInt(x['uses'])),
      ];

  @override
  Future<List<Post>> searchPosts(String q) async {
    final s = _like(q);
    if (s.isEmpty) return [];
    return _hydrate(await _posts().eq('hidden', false).ilike('body', '%$s%').order('created_at', ascending: false).limit(20));
  }

  @override
  Future<List<Map<String, dynamic>>> searchPages(String q) async {
    final s = _like(q);
    if (s.isEmpty) return [];
    return await sb.from('pages').select('id,name,kind,hue,verified,category,avatar_url').ilike('name', '%$s%').limit(30);
  }

  @override
  Future<List<Map<String, dynamic>>> searchGroups(String q) async {
    final s = _like(q);
    if (s.isEmpty) return [];
    return await sb.from('groups').select('id,name,hue,is_private,description,avatar_url').ilike('name', '%$s%').limit(30);
  }

  @override
  Future<List<Map<String, dynamic>>> findPlaces(String q, {double? lat, double? lng}) async {
    final s = _like(q);
    if (s.isNotEmpty) return await sb.from('places').select('id,name,kind,city,lat,lng').ilike('name', '%$s%').eq('hidden', false).limit(20);
    final r = await sb.rpc('places_near', params: {'p_lat': lat ?? 41.7151, 'p_lng': lng ?? 44.8271, 'p_km': 40, 'p_kind': null, 'p_q': null, 'p_limit': 20});
    return [for (final x in (r as List? ?? const [])) if (x is Map) Map<String, dynamic>.from(x)];
  }
  @override
  Future<Map<int, Map<String, String>>> messageReactions(List<int> ids) async {
    if (ids.isEmpty) return {};
    final out = <int, Map<String, String>>{};
    for (final r in await sb.from('message_reactions').select('message_id,user_id,emoji').inFilter('message_id', ids.take(400).toList())) {
      if (r['emoji'] != null) (out[asInt(r['message_id'])] ??= {})['${r['user_id']}'] = '${r['emoji']}';
    }
    return out;
  }

  @override
  Future<void> reactMessage(int id, String? emoji, {bool had = false}) async {
    Future<void> upd() => sb.from('message_reactions').update({'emoji': emoji}).eq('message_id', id).eq('user_id', myId);
    if (had || emoji == null) return upd();
    // the first reaction is a new row, a later one changes it (an upsert needs the right to change the whole row, which
    // a member does not have: that is why reactions did not stay before)
    try {
      await sb.from('message_reactions').insert({'message_id': id, 'user_id': myId, 'emoji': emoji});
    } on PostgrestException catch (e) {
      if (RegExp('duplicate|conflict', caseSensitive: false).hasMatch(e.message)) return upd();
      rethrow;
    }
  }

  @override
  Stream<(int, String, String?)> liveReactions(int convId) {
    RealtimeChannel? ch;
    late final StreamController<(int, String, String?)> out;
    out = StreamController<(int, String, String?)>(
      onListen: () {
        ch = sb
            .channel('app-react-$convId-${_id(5)}')
            .onPostgresChanges(
              event: PostgresChangeEvent.all,
              schema: 'public',
              table: 'message_reactions',
              filter: PostgresChangeFilter(type: PostgresChangeFilterType.eq, column: 'conv_id', value: convId),
              callback: (pl) {
                final r = pl.newRecord;
                if (r.isNotEmpty && r['message_id'] != null && !out.isClosed) out.add((asInt(r['message_id']), '${r['user_id']}', r['emoji'] as String?));
              },
            )
            .subscribe();
      },
      onCancel: () async {
        final c = ch;
        if (c != null) await sb.removeChannel(c);
      },
    );
    return out.stream;
  }

  final _typingCh = <int, RealtimeChannel>{};

  @override
  Stream<String> typing(int convId) {
    late final StreamController<String> out;
    out = StreamController<String>(
      onListen: () {
        _typingCh[convId] = sb.channel('conv-$convId').onBroadcast(
          event: 'typing',
          callback: (p) {
            final u = p['u'] ?? (p['payload'] is Map ? (p['payload'] as Map)['u'] : null);
            if (u != null && u != myId && !out.isClosed) out.add('$u');
          },
        )..subscribe();
      },
      onCancel: () async {
        final c = _typingCh.remove(convId);
        if (c != null) await sb.removeChannel(c);
      },
    );
    return out.stream;
  }

  @override
  void sendTyping(int convId) {
    try {
      // the site reads the message's own payload (realtime-js: {type, event, payload})
      _typingCh[convId]?.sendBroadcastMessage(event: 'typing', payload: {
        'payload': {'u': myId},
      });
    } catch (_) {}
  }

  @override
  Future<void> editMessage(int id, String body) => sb.rpc('edit_message', params: {'p_id': id, 'p_body': body});

  @override
  Future<void> unsendMessage(int id) => sb.rpc('unsend_message', params: {'p_id': id});

  @override
  Future<Message?> message(int id) async {
    final r = await sb.from('messages').select(msgSel).eq('id', id).maybeSingle();
    return r == null ? null : Message.fromJson(r);
  }

  @override
  Future<(int?, int?)> chatMeta(int convId) async {
    final r = await sb.from('conversations').select('pinned_msg,ttl').eq('id', convId).maybeSingle();
    if (r == null) return (null, null);
    return (r['pinned_msg'] == null ? null : asInt(r['pinned_msg']), r['ttl'] == null ? null : asInt(r['ttl']));
  }

  @override
  Future<void> pinMessage(int convId, int? id) => sb.rpc('pin_message', params: {'p_conv': convId, 'p_msg': id});

  @override
  Future<void> setChatTtl(int convId, int? seconds) => sb.rpc('set_chat_ttl', params: {'p_conv': convId, 'p_ttl': seconds});

  @override
  Future<Map<String, DateTime?>> chatSeen(int convId) async => {
        for (final r in await sb.from('conversation_members').select('user_id,seen_at').eq('conv_id', convId))
          if ('${r['user_id']}' != myId) '${r['user_id']}': r['seen_at'] == null ? null : asTime(r['seen_at']),
      };

  @override
  Future<void> muteChat(int convId, DateTime? until) =>
      sb.from('conversation_members').update({'muted_until': until?.toUtc().toIso8601String()}).eq('conv_id', convId).eq('user_id', myId);

  @override
  Future<void> archiveChat(int convId, bool on) => sb.from('conversation_members').update({'archived': on}).eq('conv_id', convId).eq('user_id', myId);

  @override
  Future<List<Message>> searchMessages(int convId, String q) async {
    final s = q.replaceAll(RegExp(r'[%_\\]'), ' ').trim();
    if (s.length < 2) return [];
    return (await sb.from('messages').select(msgSel).eq('conv_id', convId).eq('deleted', false).ilike('body', '%$s%').order('created_at', ascending: false).limit(40))
        .map(Message.fromJson)
        .toList();
  }

  @override
  Future<({List<Message> photos, List<Message> links, List<Message> places})> chatMedia(int convId) async {
    final ph = sb.from('messages').select(msgSel).eq('conv_id', convId).eq('kind', 'image').eq('deleted', false).order('created_at', ascending: false).limit(150);
    final lk = sb.from('messages').select(msgSel).eq('conv_id', convId).eq('deleted', false).ilike('body', '%http%').order('created_at', ascending: false).limit(80);
    final lc = sb.from('messages').select(msgSel).eq('conv_id', convId).eq('deleted', false).not('media->loc', 'is', null).order('created_at', ascending: false).limit(40);
    return (photos: (await ph).map(Message.fromJson).toList(), links: (await lk).map(Message.fromJson).toList(), places: (await lc).map(Message.fromJson).toList());
  }

  @override
  Future<int> createGroupChat(String title, List<String> members) async => asInt(await sb.rpc('create_group_chat', params: {'p_title': title, 'p_members': members}));

  @override
  Future<void> addToGroupChat(int convId, List<String> members) => sb.rpc('add_to_group_chat', params: {'c': convId, 'p_members': members});

  @override
  Future<void> renameGroupChat(int convId, String title) => sb.from('conversations').update({'title': title}).eq('id', convId);

  @override
  Future<void> leaveGroupChat(int convId) => sb.from('conversation_members').delete().eq('conv_id', convId).eq('user_id', myId);

  @override
  Future<Map<int, int>> streaks() async => {
        for (final x in (await sb.rpc('dm_streaks') as List? ?? const []))
          if (x is Map && asInt(x['streak']) > 0) asInt(x['conv_id']): asInt(x['streak']),
      };
  @override
  Future<Map<String, dynamic>> exportMyData() async {
    Future<Object?> safe(Future<Object?> f) => f.catchError((_) => <Object?>[]);
    final r = await Future.wait([
      safe(sb.rpc('my_profile')),
      safe(sb.from('posts').select('id,body,media,poll,tags,created_at').eq('author', myId)),
      safe(sb.from('comments').select('id,post_id,body,created_at').eq('author', myId)),
      safe(sb.from('listings').select().eq('seller', myId)),
      safe(sb.from('events').select().eq('host', myId)),
      safe(sb.from('friendships').select().or('requester.eq.$myId,addressee.eq.$myId')),
      safe(sb.from('coin_log').select().eq('user_id', myId)),
      safe(sb.from('gifts').select().or('sender.eq.$myId,recipient.eq.$myId')),
      safe(sb.from('payouts').select().eq('user_id', myId)),
    ]);
    return {
      'exported_at': DateTime.now().toUtc().toIso8601String(),
      'profile': r[0],
      'posts': r[1],
      'comments': r[2],
      'listings': r[3],
      'events': r[4],
      'friendships': r[5],
      'coin_log': r[6],
      'gifts': r[7],
      'payouts': r[8],
    };
  }

  @override
  Future<void> deleteAccount() async {
    final r = await sb.functions.invoke('account', body: {'action': 'delete'});
    final d = r.data;
    if (d is! Map || d['ok'] != true) throw Exception(d is Map && d['error'] != null ? '${d['error']}' : 'ანგარიში ვერ წაიშალა');
  }
  @override
  Future<(Set<int>, List<Map<String, dynamic>>)> groups() async {
    final mine = sb.from('group_members').select('group_id').eq('user_id', myId);
    final all = sb.from('groups').select(PeeraApi.groupSel).order('created_at', ascending: false).limit(60);
    return ({for (final r in await mine) asInt(r['group_id'])}, await all);
  }

  @override
  Future<List<Map<String, dynamic>>> groupCards() async {
    final r = await sb.rpc('group_cards');
    return [for (final g in (r is List ? r : const [])) if (g is Map) Map<String, dynamic>.from(g)];
  }

  @override
  Future<({List<int> posts, List<int> albums, List<int> matches})> feedMix(List<String> seen, {int limit = 15}) async {
    final r = await sb.rpc('feed_mix', params: {'p_seen': seen, 'p_limit': limit});
    List<int> ids(Object? v) => [for (final x in (v is List ? v : const [])) asInt(x)];
    final m = r is Map ? r : const {};
    return (posts: ids(m['p']), albums: ids(m['a']), matches: ids(m['m']));
  }

  @override
  Future<({Map<String, dynamic> g, int count, String? role, String? request})?> group(int id) async {
    final g = await sb.from('groups').select(PeeraApi.groupFull).eq('id', id).maybeSingle();
    if (g == null) return null;
    final n = await sb.from('group_members').count(CountOption.exact).eq('group_id', id);
    final me = await sb.from('group_members').select('role').eq('group_id', id).eq('user_id', myId).maybeSingle();
    Map<String, dynamic>? req;
    try {
      req = await sb.from('group_requests').select('status').eq('group_id', id).eq('user_id', myId).maybeSingle();
    } catch (_) {}
    final role = g['owner'] == myId ? 'owner' : (me == null ? null : (me['role'] == 'admin' ? 'admin' : 'member'));
    return (g: g, count: n, role: role, request: req?['status'] == 'pending' ? 'pending' : null);
  }

  @override
  Future<List<Post>> groupPosts(int id, {String? topic}) async {
    var q = _posts().eq('group_id', id).or('pending.eq.false,author.eq.$myId');
    if (topic != null) q = q.eq('topic', topic);
    return _hydrate(await q.order('created_at', ascending: false).limit(40));
  }

  @override
  Future<int> createGroup({required String name, String description = '', bool private = false, String? avatarUrl, String category = 'other'}) async {
    final g = await sb
        .from('groups')
        .insert({'owner': myId, 'name': name, 'category': category, 'description': description, 'is_private': private, 'hue': DateTime.now().microsecond % 360, 'avatar_url': avatarUrl})
        .select('id')
        .single();
    final id = asInt(g['id']);
    await sb.from('group_members').insert({'group_id': id, 'user_id': myId});
    return id;
  }

  @override
  Future<void> updateGroup(int id, Map<String, dynamic> changes) => sb.from('groups').update(changes).eq('id', id);

  @override
  Future<void> deleteGroup(int id) => sb.from('groups').delete().eq('id', id);

  @override
  Future<void> joinGroup(int id) => sb.from('group_members').insert({'group_id': id, 'user_id': myId});

  @override
  Future<void> leaveGroup(int id) => sb.from('group_members').delete().eq('group_id', id).eq('user_id', myId);

  @override
  Future<void> requestGroup(int id, String? note, {List<String> answers = const []}) => sb.from('group_requests').upsert({
        'group_id': id,
        'user_id': myId,
        'note': note,
        'status': 'pending',
        'created_at': DateTime.now().toUtc().toIso8601String(),
        if (answers.isNotEmpty) 'answers': answers,
      }, onConflict: 'group_id,user_id');

  @override
  Future<int> groupChat(int id) async => asInt(await sb.rpc('group_chat', params: {'p_group': id}));

  @override
  Future<void> muteInGroup(int id, String uid, int minutes) => sb.rpc('group_mute', params: {'p_group': id, 'p_user': uid, 'p_minutes': minutes});

  @override
  Future<Map<String, DateTime>> groupMutes(int id) async => {
        for (final r in await sb.from('group_mutes').select('user_id,until').eq('group_id', id).gt('until', DateTime.now().toUtc().toIso8601String()))
          '${r['user_id']}': asTime(r['until']),
      };

  @override
  Future<List<Map<String, dynamic>>> groupLog(int id) async =>
      await sb.from('group_log').select('id,actor,action,target,post_id,note,created_at').eq('group_id', id).order('created_at', ascending: false).limit(100);

  @override
  Future<Map<String, dynamic>> groupStats(int id) async => Map<String, dynamic>.from(await sb.rpc('group_stats', params: {'p_group': id}) as Map);

  @override
  Future<List<({String uid, int posts, int comments})>> groupStars(int id) async => [
        for (final r in (await sb.rpc('group_stars', params: {'p_group': id}) as List).cast<Map>())
          (uid: '${r['user_id']}', posts: asInt(r['posts']), comments: asInt(r['comments'])),
      ];

  @override
  Future<void> cancelGroupRequest(int id) => sb.from('group_requests').delete().eq('group_id', id).eq('user_id', myId);

  @override
  Future<List<Map<String, dynamic>>> groupRequests(int id) async =>
      await sb.from('group_requests').select('user_id,note,answers,created_at').eq('group_id', id).eq('status', 'pending').order('created_at');

  @override
  Future<void> groupRespond(int id, String uid, bool accept) => sb.rpc('group_respond', params: {'p_group': id, 'p_user': uid, 'p_accept': accept});

  @override
  Future<List<Post>> groupPending(int id) async => _hydrate(await _posts().eq('group_id', id).eq('pending', true).order('created_at').limit(40));

  @override
  Future<void> reviewGroupPost(int postId, bool ok) async {
    await sb.rpc('group_review_post', params: {'p_post': postId, 'p_ok': ok});
    if (!ok) await sb.from('posts').delete().eq('id', postId);
  }

  @override
  Future<List<Map<String, dynamic>>> groupMembers(int id) async =>
      await sb.from('group_members').select('user_id,role,created_at').eq('group_id', id).order('created_at').limit(500);

  @override
  Future<void> setGroupRole(int id, String uid, String role) => sb.rpc('group_set_role', params: {'p_group': id, 'p_user': uid, 'p_role': role});

  @override
  Future<void> kickFromGroup(int id, String uid) => sb.from('group_members').delete().eq('group_id', id).eq('user_id', uid);

  @override
  Future<int> groupWaiting(int id) async {
    final a = await sb.from('group_requests').count(CountOption.exact).eq('group_id', id).eq('status', 'pending');
    final b = await sb.from('posts').count(CountOption.exact).eq('group_id', id).eq('pending', true);
    return a + b;
  }

  @override
  Future<List<String>> groupStarostas(int id, String owner) async => [
        for (final r in await sb.from('group_members').select('user_id').eq('group_id', id).eq('role', 'admin').limit(5))
          if ('${r['user_id']}' != owner) '${r['user_id']}',
      ];

  @override
  Future<void> claimStarosta(int id) => sb.rpc('claim_starosta', params: {'p_group': id});

  @override
  Future<void> leaveStarosta(int id) => sb.rpc('leave_starosta', params: {'p_group': id});

  @override
  Future<(Set<int>, List<Map<String, dynamic>>)> pages() async {
    final f = sb.from('page_follows').select('page_id').eq('user_id', myId);
    final all = sb.from('pages').select(PeeraApi.pageSel).order('created_at', ascending: false).limit(80);
    return ({for (final r in await f) asInt(r['page_id'])}, await all);
  }

  @override
  Future<({Map<String, dynamic> p, int count, bool following, String notify, String? role})?> page(int id) async {
    final p = await sb.from('pages').select(PeeraApi.pageFull).eq('id', id).maybeSingle();
    if (p == null) return null;
    final n = sb.from('page_follows').count(CountOption.exact).eq('page_id', id);
    final f = sb.from('page_follows').select('notify').eq('page_id', id).eq('user_id', myId).maybeSingle();
    final a = p['owner'] == myId ? null : sb.from('page_admins').select('role').eq('page_id', id).eq('user_id', myId).maybeSingle();
    final fr = await f, ar = a == null ? null : await a;
    return (
      p: p,
      count: await n,
      following: fr != null,
      notify: '${fr?['notify'] ?? 'all'}',
      role: p['owner'] == myId ? 'owner' : (ar == null ? null : '${ar['role']}'),
    );
  }

  @override
  Future<void> pageNotify(int id, String level) => sb.from('page_follows').update({'notify': level}).eq('page_id', id).eq('user_id', myId);

  @override
  Future<List<Map<String, dynamic>>> pageAdmins(int id) async => await sb.from('page_admins').select('user_id,role,created_at').eq('page_id', id).order('created_at');

  @override
  Future<void> addPageAdmin(int id, String uid, String role) => sb.from('page_admins').insert({'page_id': id, 'user_id': uid, 'role': role});

  @override
  Future<void> setPageAdmin(int id, String uid, String role) => sb.from('page_admins').update({'role': role}).eq('page_id', id).eq('user_id', uid);

  @override
  Future<void> removePageAdmin(int id, String uid) => sb.from('page_admins').delete().eq('page_id', id).eq('user_id', uid);

  @override
  Future<Map<String, dynamic>> pageStats(int id) async => Map<String, dynamic>.from(await sb.rpc('page_stats', params: {'p': id}) as Map);

  @override
  Future<List<Map<String, dynamic>>> pageReviews(int id) async =>
      await sb.from('page_reviews').select('id,author,rating,body,created_at,updated_at').eq('page_id', id).order('created_at', ascending: false).limit(100);

  @override
  Future<void> reviewPage(int id, int rating, String body) async {
    final had = await sb.from('page_reviews').select('id').eq('page_id', id).eq('author', myId).maybeSingle();
    if (had != null) {
      await sb.from('page_reviews').update({'rating': rating, 'body': body}).eq('id', asInt(had['id']));
    } else {
      await sb.from('page_reviews').insert({'page_id': id, 'rating': rating, 'body': body});
    }
  }

  @override
  Future<void> deletePageReview(int id) => sb.from('page_reviews').delete().eq('page_id', id).eq('author', myId);

  @override
  Future<List<Post>> pagePosts(int id) async => _hydrate(await _posts().eq('page_id', id).order('created_at', ascending: false).limit(40));

  @override
  Future<int> createPage({required String kind, required String name, String category = '', String description = '', String? avatarUrl}) async {
    final p = await sb
        .from('pages')
        .insert({'owner': myId, 'kind': kind, 'name': name, 'category': category, 'description': description, 'hue': DateTime.now().microsecond % 360, 'avatar_url': avatarUrl})
        .select('id')
        .single();
    final id = asInt(p['id']);
    try {
      await sb.from('page_follows').insert({'page_id': id, 'user_id': myId});
    } catch (_) {}
    return id;
  }

  @override
  Future<void> updatePage(int id, Map<String, dynamic> changes) => sb.from('pages').update(changes).eq('id', id);

  @override
  Future<void> deletePage(int id) => sb.from('pages').delete().eq('id', id);

  @override
  Future<void> followPage(int id, bool on) =>
      on ? sb.from('page_follows').insert({'page_id': id, 'user_id': myId}) : sb.from('page_follows').delete().eq('page_id', id).eq('user_id', myId);

  @override
  Future<void> verifyPage(int id, bool on) => sb.rpc('admin_verify_page', params: {'p_page': id, 'p_verified': on});

  @override
  Future<List<Map<String, dynamic>>> pageAds(int id) async =>
      await sb.from('ads').select('id,post_id,budget,spent,status,created_at').eq('page_id', id).order('created_at', ascending: false);
  @override
  Future<(List<Map<String, dynamic>>, List<Map<String, dynamic>>)> events({int? groupId}) async {
    var q = sb.from('events').select('id,title,starts_at,place,host,hue').gte('starts_at', DateTime.now().subtract(const Duration(days: 1)).toUtc().toIso8601String());
    if (groupId != null) q = q.eq('group_id', groupId);
    final ev = await q.order('starts_at').limit(60);
    final ids = [for (final e in ev) asInt(e['id'])];
    final rs = ids.isEmpty ? <Map<String, dynamic>>[] : await sb.from('event_rsvps').select('event_id,user_id,status').inFilter('event_id', ids);
    return (ev, rs);
  }

  @override
  Future<(Map<String, dynamic>, List<Map<String, dynamic>>, List<Map<String, dynamic>>)?> event(int id) async {
    final e = await sb.from('events').select().eq('id', id).maybeSingle();
    if (e == null) return null;
    final rs = await sb.from('event_rsvps').select('user_id,status').eq('event_id', id);
    final items = await sb.from('event_items').select('id,name,added_by,claimed_by').eq('event_id', id).order('id');
    return (e, rs, items);
  }

  @override
  Future<void> rsvp(int id, String status) => sb.from('event_rsvps').upsert({'event_id': id, 'user_id': myId, 'status': status}, onConflict: 'event_id,user_id');

  @override
  Future<void> addEventItem(int id, String name) => sb.from('event_items').insert({'event_id': id, 'name': name, 'added_by': myId, 'claimed_by': myId});

  @override
  Future<void> claimEventItem(int itemId, bool on) => sb.from('event_items').update({'claimed_by': on ? myId : null}).eq('id', itemId);

  @override
  Future<void> deleteEventItem(int itemId) => sb.from('event_items').delete().eq('id', itemId);

  @override
  Future<void> deleteEvent(int id) => sb.from('events').delete().eq('id', id);

  @override
  Future<int> createEvent({required String title, required DateTime startsAt, required String place, String description = '', String? tamada, int? groupId, List<String> items = const []}) async {
    final ev = await sb
        .from('events')
        .insert({
          'host': myId,
          'title': title,
          'starts_at': startsAt.toUtc().toIso8601String(),
          'place': place,
          'description': description,
          'tamada': tamada,
          'group_id': groupId,
          'hue': DateTime.now().microsecond % 360,
        })
        .select('id')
        .single();
    final id = asInt(ev['id']);
    if (items.isNotEmpty) {
      await sb.from('event_items').insert([for (final n in items.take(30)) {'event_id': id, 'name': n.length > 60 ? n.substring(0, 60) : n, 'added_by': myId}]);
    }
    await sb.from('event_rsvps').insert({'event_id': id, 'user_id': myId, 'status': 'yes'});
    return id;
  }

  @override
  Future<void> setTamada(int id, String? uid) => sb.from('events').update({'tamada': uid}).eq('id', id);

  @override
  Future<List<Map<String, dynamic>>> eventAgenda(int id) async => await sb.from('event_toasts').select('id,pos,title,done,toast_id').eq('event_id', id).order('pos').order('id');

  @override
  Future<void> addAgenda(int id, List<(String, int?)> rows, int afterPos) => sb.from('event_toasts').insert([
        for (var i = 0; i < rows.length; i++)
          {'event_id': id, 'pos': afterPos + i + 1, 'title': rows[i].$1.length > 120 ? rows[i].$1.substring(0, 120) : rows[i].$1, 'toast_id': rows[i].$2},
      ]);

  @override
  Future<void> agendaDone(int rowId, bool done) => sb.from('event_toasts').update({'done': done}).eq('id', rowId);

  @override
  Future<void> agendaPos(int rowId, int pos) => sb.from('event_toasts').update({'pos': pos}).eq('id', rowId);

  @override
  Future<void> agendaDelete(int rowId) => sb.from('event_toasts').delete().eq('id', rowId);

  @override
  Future<(List<Map<String, dynamic>>, List<Map<String, dynamic>>)> eventCosts(int id) async {
    final c = sb.from('event_costs').select('id,paid_by,amount,what,added_by').eq('event_id', id).order('id');
    final p = sb.from('event_payments').select('id,from_user,to_user,amount,added_by').eq('event_id', id).order('id');
    return (await c, await p);
  }

  @override
  Future<void> addEventCost(int id, String paidBy, double amount, String what) =>
      sb.from('event_costs').insert({'event_id': id, 'paid_by': paidBy, 'amount': (amount * 100).round() / 100, 'what': what, 'added_by': myId});

  @override
  Future<void> deleteEventCost(int costId) => sb.from('event_costs').delete().eq('id', costId);

  @override
  Future<void> addEventPayment(int id, String from, String to, double amount) =>
      sb.from('event_payments').insert({'event_id': id, 'from_user': from, 'to_user': to, 'amount': (amount * 100).round() / 100, 'added_by': myId});

  @override
  Future<void> deleteEventPayment(int payId) => sb.from('event_payments').delete().eq('id', payId);

  @override
  Future<int> inviteToEvent(int id, List<String> users) async => asInt(await sb.rpc('invite_to_event', params: {'p_event': id, 'p_users': users}));

  @override
  Future<int?> eventAlbum(int id) async {
    final a = await sb.from('albums').select('id').eq('event_id', id).order('id').limit(1).maybeSingle();
    return a == null ? null : asInt(a['id']);
  }

  @override
  Future<int> makeEventAlbum(int id, String title) async =>
      asInt((await sb.from('albums').insert({'owner': myId, 'title': title.length > 80 ? title.substring(0, 80) : title, 'event_id': id, 'audience': 'members'}).select('id').single())['id']);

  @override
  Future<List<Map<String, dynamic>>> listings({String cat = 'all', String q = ''}) async {
    var b = sb.from('listings').select('id,title,price,city,media,status,seller,category,created_at').eq('hidden', false);
    if (cat != 'all') b = b.eq('category', cat);
    final s = _like(q);
    if (s.isNotEmpty) b = b.ilike('title', '%$s%');
    return await b.order('created_at', ascending: false).limit(60);
  }

  @override
  Future<(Map<String, dynamic>, bool)?> listing(int id) async {
    final i = await sb.from('listings').select().eq('id', id).maybeSingle();
    if (i == null) return null;
    final sv = await sb.from('listing_saves').select('listing_id').eq('listing_id', id).eq('user_id', myId).maybeSingle();
    return (i, sv != null);
  }

  @override
  Future<void> saveListing(int id, bool on) =>
      on ? sb.from('listing_saves').insert({'listing_id': id, 'user_id': myId}) : sb.from('listing_saves').delete().eq('listing_id', id).eq('user_id', myId);

  @override
  Future<void> setListingStatus(int id, String status) => sb.from('listings').update({'status': status}).eq('id', id);

  @override
  Future<void> deleteListing(int id) => sb.from('listings').delete().eq('id', id);

  @override
  Future<void> createListing({required String title, required double price, required String category, required String city, String description = '', List<Media> media = const []}) =>
      sb.from('listings').insert({
        'seller': myId,
        'title': title,
        'price': price < 0 ? 0 : price,
        'category': category,
        'city': city,
        'description': description,
        'media': media.map((m) => m.toJson()).toList(),
      });
  static Map<String, dynamic> _row(Map<String, dynamic> r) => {...r}
    ..remove('id')
    ..remove('owner')
    ..remove('created_at');

  @override
  Future<List<Map<String, dynamic>>> lessons() async => await sb.from('lessons').select().limit(500);

  @override
  Future<Map<String, dynamic>> putLesson(Map<String, dynamic> row) async {
    final id = row['id'];
    return id == null
        ? await sb.from('lessons').insert(_row(row)).select().single()
        : await sb.from('lessons').update(_row(row)).eq('id', id as Object).select().single();
  }

  @override
  Future<void> deleteLesson(int id) => sb.from('lessons').delete().eq('id', id);

  @override
  Future<List<Map<String, dynamic>>> deadlines() async => await sb.from('deadlines').select().limit(500);

  @override
  Future<Map<String, dynamic>> putDeadline(Map<String, dynamic> row) async {
    final id = row['id'];
    return id == null
        ? await sb.from('deadlines').insert(_row(row)).select().single()
        : await sb.from('deadlines').update(_row(row)).eq('id', id as Object).select().single();
  }

  @override
  Future<void> deleteDeadline(int id) => sb.from('deadlines').delete().eq('id', id);

  @override
  Future<Set<int>> deadlinesDone() async => {for (final r in await sb.from('deadline_done').select('deadline_id')) asInt(r['deadline_id'])};

  @override
  Future<void> markDeadline(int id, bool done) =>
      done ? sb.from('deadline_done').insert({'deadline_id': id}) : sb.from('deadline_done').delete().eq('deadline_id', id).eq('user_id', myId);

  @override
  Future<List<({int id, String name, String kind, bool admin, bool share})>> studyGroups() async {
    final mine = await sb.from('group_members').select('group_id,role').eq('user_id', myId).limit(300);
    final ids = [for (final x in mine) asInt(x['group_id'])];
    if (ids.isEmpty) return [];
    final role = {for (final x in mine) asInt(x['group_id']): '${x['role'] ?? ''}'};
    final gs = await sb.from('groups').select('id,name,kind,owner').inFilter('id', ids);
    int rank(String k) => const {'class': 0, 'course': 1}[k] ?? 2;
    final out = [
      for (final g in gs)
        (
          id: asInt(g['id']),
          name: '${g['name'] ?? ''}',
          kind: '${g['kind'] ?? ''}',
          admin: g['owner'] == myId || role[asInt(g['id'])] == 'admin',
          share: const ['class', 'course'].contains('${g['kind']}') || g['owner'] == myId || role[asInt(g['id'])] == 'admin',
        ),
    ];
    out.sort((a, b) => rank(a.kind) != rank(b.kind) ? rank(a.kind).compareTo(rank(b.kind)) : a.name.compareTo(b.name));
    return out;
  }

  @override
  Future<List<Post>> postsWithTags(List<String> tags, {String q = ''}) async {
    var b = _posts().contains('tags', tags).eq('hidden', false);
    final s = _like(q);
    if (s.isNotEmpty) b = b.ilike('body', '%$s%');
    return _hydrate(await b.order('created_at', ascending: false).limit(60));
  }

  // ---------- places ----------
  static const _placeSel = 'id,name,kind,region,city,address,lat,lng,phone,website,about,photo,tags,created_by,rating,reviews,hidden,created_at';

  @override
  Future<List<Map<String, dynamic>>> placesNear({required double lat, required double lng, double km = 30, String? kind, String? q, int limit = 60}) async {
    final s = _like(q ?? '');
    final r = await sb.rpc('places_near', params: {'p_lat': lat, 'p_lng': lng, 'p_km': km, 'p_kind': (kind ?? '').isEmpty ? null : kind, 'p_q': s.isEmpty ? null : s, 'p_limit': limit});
    return [for (final x in r as List) Map<String, dynamic>.from(x as Map)];
  }

  @override
  Future<Map<String, dynamic>?> place(int id) => sb.from('places').select(_placeSel).eq('id', id).maybeSingle();

  @override
  Future<List<Map<String, dynamic>>> placeReviews(int id) async =>
      await sb.from('place_reviews').select('id,author,rating,body,photos,created_at,updated_at,hidden').eq('place_id', id).order('updated_at', ascending: false).limit(60);

  @override
  Future<List<Post>> placePosts(int id) async => _hydrate(await _posts().eq('place_id', id).eq('hidden', false).order('created_at', ascending: false).limit(20));

  @override
  Future<Map<String, dynamic>?> myPlaceReview(int id) => sb.from('place_reviews').select('rating,body,photos').eq('place_id', id).eq('author', myId).maybeSingle();

  @override
  Future<void> reviewPlace(int id, int rating, String body, List<String> photos) =>
      sb.rpc('review_place', params: {'p_place': id, 'p_rating': rating, 'p_body': body, 'p_photos': photos});

  @override
  Future<int> savePlace(Map<String, dynamic> row, {int? id}) async {
    if (id != null) {
      await sb.from('places').update(row).eq('id', id);
      return id;
    }
    final r = await sb.from('places').insert({...row, 'created_by': myId}).select('id').single();
    return asInt(r['id']);
  }

  @override
  Future<void> deletePlace(int id) => sb.from('places').delete().eq('id', id);

  // ---------- help ----------
  @override
  Future<List<Map<String, dynamic>>> helpRequests({String kind = '', String region = '', bool done = false}) async {
    var b = sb.from('help_requests').select('id,author,kind,title,region,city,blood_type,urgent,status,media,created_at').eq('hidden', false);
    if (!done) b = b.eq('status', 'open').gt('expires_at', DateTime.now().toUtc().toIso8601String());
    if (region.isNotEmpty) b = b.eq('region', region);
    if (kind == 'pets') {
      b = b.inFilter('kind', ['lost_pet', 'found_pet']);
    } else if (kind == 'items') {
      b = b.inFilter('kind', ['lost_item', 'found_item']);
    } else if (kind.isNotEmpty) {
      b = b.eq('kind', kind);
    }
    return await b.order('status', ascending: false).order('urgent', ascending: false).order('created_at', ascending: false).limit(60);
  }

  @override
  Future<(Map<String, dynamic>, List<Map<String, dynamic>>)?> helpRequest(int id) async {
    final h = await sb.from('help_requests').select().eq('id', id).maybeSingle();
    if (h == null) return null;
    final o = await sb.from('help_offers').select('user_id,note,created_at').eq('request_id', id).order('created_at');
    return (h, o);
  }

  @override
  Future<int> createHelp(Map<String, dynamic> row) async => asInt((await sb.from('help_requests').insert({...row, 'author': myId}).select('id').single())['id']);

  @override
  Future<void> offerHelp(int id, String note) => sb.from('help_offers').insert({'request_id': id, 'user_id': myId, 'note': note});

  @override
  Future<void> unofferHelp(int id) => sb.from('help_offers').delete().eq('request_id', id).eq('user_id', myId);

  @override
  Future<void> resolveHelp(int id) => sb.from('help_requests').update({'status': 'resolved'}).eq('id', id);

  @override
  Future<void> deleteHelp(int id) => sb.from('help_requests').delete().eq('id', id);

  @override
  Future<Map<String, dynamic>?> helperSettings() => sb.from('helpers').select().eq('user_id', myId).maybeSingle();

  @override
  Future<void> saveHelper(Map<String, dynamic>? row) => row == null
      ? sb.from('helpers').delete().eq('user_id', myId)
      : sb.from('helpers').upsert({...row, 'user_id': myId, 'updated_at': DateTime.now().toUtc().toIso8601String()}, onConflict: 'user_id');

  // ---------- rides ----------
  @override
  Future<List<Map<String, dynamic>>> rides({String from = '', String to = '', DateTime? day, bool mine = false}) async {
    final d = day == null ? null : '${day.year}-${day.month.toString().padLeft(2, '0')}-${day.day.toString().padLeft(2, '0')}';
    final r = await sb.rpc('ride_list', params: mine ? {'p_mine': true} : {'p_from': from.isEmpty ? null : from, 'p_to': to.isEmpty ? null : to, 'p_day': d, 'p_mine': false});
    return [for (final x in r as List) Map<String, dynamic>.from(x as Map)];
  }

  @override
  Future<({Map<String, dynamic> r, int left, Map<String, dynamic>? mine, List<Map<String, dynamic>> books})?> ride(int id) async {
    final r = await sb.from('rides').select().eq('id', id).maybeSingle();
    if (r == null) return null;
    final left = asInt(await sb.rpc('ride_seats_left', params: {'p_ride': id}));
    final mine = await sb.from('ride_bookings').select().eq('ride_id', id).eq('user_id', myId).maybeSingle();
    final books = r['driver'] == myId ? await sb.from('ride_bookings').select().eq('ride_id', id).order('created_at') : <Map<String, dynamic>>[];
    return (r: r, left: left, mine: mine, books: books);
  }

  @override
  Future<int> createRide(Map<String, dynamic> row) async => asInt((await sb.from('rides').insert({...row, 'driver': myId}).select('id').single())['id']);

  @override
  Future<void> bookRide(int id, int seats) => sb.rpc('book_ride', params: {'p_ride': id, 'p_seats': seats});

  @override
  Future<void> cancelBooking(int id) => sb.rpc('cancel_booking', params: {'p_ride': id});

  @override
  Future<void> respondBooking(int id, String uid, bool accept) => sb.rpc('respond_booking', params: {'p_ride': id, 'p_user': uid, 'p_accept': accept});

  @override
  Future<void> cancelRide(int id) => sb.from('rides').update({'status': 'cancelled'}).eq('id', id);

  // ---------- the match room ----------
  @override
  Future<(List<Map<String, dynamic>>, Map<int, Map<String, dynamic>>)> fixtures(String tab) async {
    if (tab == 'mine') {
      final p = await sb.from('predictions').select('fixture_id,pick,stake,payout').eq('user_id', myId).order('created_at', ascending: false).limit(60);
      final mine = {for (final x in p) asInt(x['fixture_id']): x};
      if (mine.isEmpty) return (<Map<String, dynamic>>[], mine);
      final rows = await sb.from('fixtures').select().inFilter('id', mine.keys.toList());
      rows.sort((a, b) => asTime(b['starts_at']).compareTo(asTime(a['starts_at'])));
      return (rows, mine);
    }
    if (tab == 'up') {
      final since = DateTime.now().subtract(const Duration(hours: 3)).toUtc().toIso8601String();
      final rows = await sb.from('fixtures').select().eq('status', 'upcoming').gt('starts_at', since).order('starts_at').limit(120);
      // a finished one waiting for its confirmed result is not a coming one
      return (rows.where((f) => f['live_state'] != 'finished').toList(), <int, Map<String, dynamic>>{});
    }
    return (await sb.from('fixtures').select().or('status.neq.upcoming,live_state.eq.finished').order('starts_at', ascending: false).limit(60), <int, Map<String, dynamic>>{});
  }

  @override
  Future<({Map<String, dynamic> f, Map<String, dynamic>? my, Map<String, dynamic> pool})?> fixture(int id) async {
    final f = await sb.from('fixtures').select().eq('id', id).maybeSingle();
    if (f == null) return null;
    final my = await sb.from('predictions').select().eq('fixture_id', id).eq('user_id', myId).maybeSingle();
    final pool = await sb.rpc('fixture_pool', params: {'p_fixture': id});
    return (f: f, my: my, pool: pool is Map ? Map<String, dynamic>.from(pool) : <String, dynamic>{});
  }

  @override
  Future<int> predict(int id, String pick) async => asInt(await sb.rpc('predict', params: {'p_fixture': id, 'p_pick': pick, 'p_stake': 0}));

  @override
  Future<int> createFixture({required String league, required String home, required String away, required DateTime startsAt}) async => asInt((await sb
      .from('fixtures')
      .insert({'league': league, 'home': home, 'away': away, 'starts_at': startsAt.toUtc().toIso8601String(), 'created_by': myId})
      .select('id')
      .single())['id']);

  @override
  Future<void> settleFixture(int id, int home, int away) => sb.rpc('admin_settle_fixture', params: {'p_fixture': id, 'p_home': home, 'p_away': away});

  @override
  Future<void> cancelFixture(int id) => sb.rpc('admin_cancel_fixture', params: {'p_fixture': id});

  @override
  Future<Map<int, Map<String, dynamic>>> fixturePools(List<int> ids) async {
    if (ids.isEmpty) return const {};
    try {
      final r = await sb.rpc('fixture_pools', params: {'p_ids': ids.take(200).toList()});
      if (r is! Map) return const {};
      return {for (final e in r.entries) if (e.value is Map) asInt(e.key): Map<String, dynamic>.from(e.value as Map)};
    } catch (_) {
      return const {};
    }
  }

  @override
  Future<List<Map<String, dynamic>>> pendingFixtures() async =>
      await sb.from('fixtures').select().eq('status', 'upcoming').eq('live_state', 'finished').order('starts_at').limit(30);

  @override
  Future<Map<String, dynamic>?> fixtureSyncState() async {
    try {
      final r = await sb.rpc('fixture_sync_state');
      return r is Map ? Map<String, dynamic>.from(r) : null;
    } catch (_) {
      return null;
    }
  }

  @override
  Future<void> renameFixtureTeams(int id, String home, String away) => sb.rpc('admin_team_names', params: {'p_fixture': id, 'p_home': home, 'p_away': away});

  @override
  Future<List<Map<String, dynamic>>> fixtureChat(int id) async =>
      (await sb.from('fixture_chat').select('id,user_id,body,created_at').eq('fixture_id', id).order('created_at', ascending: false).limit(80)).reversed.toList();

  @override
  Future<Map<String, dynamic>> sayInFixture(int id, String body) =>
      sb.from('fixture_chat').insert({'fixture_id': id, 'user_id': myId, 'body': body}).select('id,user_id,body,created_at').single();

  @override
  Stream<Map<String, dynamic>> liveFixtureChat(int id) {
    RealtimeChannel? ch;
    late final StreamController<Map<String, dynamic>> out;
    out = StreamController<Map<String, dynamic>>(
      onListen: () {
        ch = sb
            .channel('app-fx-$id-${_id(5)}')
            .onPostgresChanges(
              event: PostgresChangeEvent.insert,
              schema: 'public',
              table: 'fixture_chat',
              filter: PostgresChangeFilter(type: PostgresChangeFilterType.eq, column: 'fixture_id', value: id),
              callback: (pl) {
                if (pl.newRecord.isNotEmpty && !out.isClosed) out.add(pl.newRecord);
              },
            )
            .subscribe();
      },
      onCancel: () async {
        final c = ch;
        if (c != null) await sb.removeChannel(c);
      },
    );
    return out.stream;
  }

  // ---------- jobs ----------
  static const _jobSel = 'id,poster,title,company,city,job_type,category,salary_from,salary_to,status,created_at';

  @override
  Future<List<Map<String, dynamic>>> jobs({String cat = '', String type = '', String q = ''}) async {
    var b = sb.from('jobs').select(_jobSel).eq('status', 'open').eq('hidden', false);
    if (cat.isNotEmpty) b = b.eq('category', cat);
    if (type.isNotEmpty) b = b.eq('job_type', type);
    final t = _like(q);
    if (t.isNotEmpty) b = b.or('title.ilike.%$t%,company.ilike.%$t%,city.ilike.%$t%');
    return await b.order('created_at', ascending: false).limit(60);
  }

  @override
  Future<({Map<String, dynamic> j, Map<String, dynamic>? mine, List<Map<String, dynamic>> apps})?> job(int id) async {
    final j = await sb.from('jobs').select().eq('id', id).maybeSingle();
    if (j == null) return null;
    if (j['poster'] == myId) {
      return (j: j, mine: null, apps: await sb.from('job_applications').select().eq('job_id', id).order('created_at', ascending: false));
    }
    return (j: j, mine: await sb.from('job_applications').select().eq('job_id', id).eq('user_id', myId).maybeSingle(), apps: <Map<String, dynamic>>[]);
  }

  @override
  Future<int> createJob(Map<String, dynamic> row) async => asInt((await sb.from('jobs').insert({...row, 'poster': myId}).select('id').single())['id']);

  @override
  Future<void> applyJob(int id, String cover) => sb.from('job_applications').insert({'job_id': id, 'user_id': myId, 'cover': cover});

  @override
  Future<void> setApplication(int job, String uid, String status) {
    var b = sb.from('job_applications').update({'status': status}).eq('job_id', job).eq('user_id', uid);
    // "seen" only once, when the CV is first opened
    if (status == 'seen') b = b.eq('status', 'new');
    return b;
  }

  @override
  Future<void> setJobStatus(int id, String status) => sb.from('jobs').update({'status': status}).eq('id', id);

  @override
  Future<void> deleteJob(int id) => sb.from('jobs').delete().eq('id', id);

  @override
  Future<({List<Map<String, dynamic>> posted, List<Map<String, dynamic>> applied, List<Map<String, dynamic>> jobs})> myJobs() async {
    final posted = await sb.from('jobs').select(_jobSel).eq('poster', myId).order('created_at', ascending: false);
    final applied = await sb.from('job_applications').select('job_id,status,created_at').eq('user_id', myId).order('created_at', ascending: false);
    final js = applied.isEmpty ? <Map<String, dynamic>>[] : await sb.from('jobs').select(_jobSel).inFilter('id', [for (final a in applied) a['job_id']]);
    return (posted: posted, applied: applied, jobs: js);
  }

  @override
  Future<List<Map<String, dynamic>>> myPages() async => await sb.from('pages').select('id,name').eq('owner', myId).limit(40);

  // ---------- calls and rooms ----------
  RealtimeChannel? _callMine;
  final _callOut = <String, ({RealtimeChannel ch, Completer<void> ready, Timer? t})>{};

  /// a broadcast's own payload: the site sends {type, event, payload}
  static Map<String, dynamic> _inner(Map<String, dynamic> p) => p['payload'] is Map ? Map<String, dynamic>.from(p['payload'] as Map) : p;

  @override
  Stream<Map<String, dynamic>> callSignals() {
    late final StreamController<Map<String, dynamic>> out;
    out = StreamController<Map<String, dynamic>>(
      onListen: () {
        _callMine = sb
            .channel('call-$myId', opts: const RealtimeChannelConfig(self: false))
            .onBroadcast(
              event: 'sig',
              callback: (p) {
                if (!out.isClosed) out.add(_inner(p));
              },
            )
          ..subscribe();
      },
      onCancel: () async {
        final c = _callMine;
        _callMine = null;
        if (c != null) await sb.removeChannel(c);
      },
    );
    return out.stream;
  }

  @override
  Future<void> callSignal(String to, Map<String, dynamic> payload) async {
    var o = _callOut[to];
    if (o == null) {
      final ready = Completer<void>();
      final ch = sb.channel('call-$to', opts: const RealtimeChannelConfig(self: false))
        ..subscribe((s, _) {
          if (s == RealtimeSubscribeStatus.subscribed && !ready.isCompleted) ready.complete();
        });
      o = (ch: ch, ready: ready, t: null);
    }
    o.t?.cancel();
    final ch = o.ch;
    // the channel is let go a minute after the last signal (chat.js callSend)
    _callOut[to] = (
      ch: ch,
      ready: o.ready,
      t: Timer(const Duration(minutes: 1), () {
        _callOut.remove(to);
        sb.removeChannel(ch);
      }),
    );
    await o.ready.future.timeout(const Duration(seconds: 10), onTimeout: () {});
    await ch.sendBroadcastMessage(event: 'sig', payload: {
      'payload': {...payload, 'from': myId},
    });
  }

  @override
  Future<List<Map<String, dynamic>>> rooms(String kind) async {
    final since = DateTime.now().subtract(const Duration(hours: 12)).toUtc().toIso8601String();
    return await sb.from('rooms').select('id,host,kind,title,topic,is_private,created_at').eq('live', true).eq('kind', kind).gt('created_at', since).order('created_at', ascending: false).limit(40);
  }

  @override
  Future<Map<String, dynamic>?> room(int id) => sb.from('rooms').select().eq('id', id).maybeSingle();

  @override
  Future<int> createRoom({required String kind, required String title, String topic = 'other', bool private = false}) async => asInt((await sb
      .from('rooms')
      .insert({'host': myId, 'kind': kind, 'title': title, 'topic': kind == 'birja' ? topic : 'other', 'is_private': kind == 'supra' && private})
      .select('id')
      .single())['id']);

  @override
  Future<void> endRoom(int id) => sb.from('rooms').update({'live': false, 'ended_at': DateTime.now().toUtc().toIso8601String()}).eq('id', id);

  @override
  Future<int> inviteToRoom(int id, List<String> users) async => asInt(await sb.rpc('invite_to_room', params: {'p_room': id, 'p_users': users}));

  @override
  Future<int> startGroupCall(int convId) async => asInt(await sb.rpc('start_group_call', params: {'p_conv': convId}));

  @override
  Future<int> liveGift(int room, String emoji) async => asInt(await sb.rpc('live_gift', params: {'p_room': room, 'p_emoji': emoji}));

  @override
  RoomLink roomLink(int id) => _SupaRoomLink(sb, 'room-$id', myId, _SupaRoomLink.roomEvents);

  @override
  RoomLink gameLink(String channel, List<String> events) => _SupaRoomLink(sb, channel, myId, events);

  @override
  Future<Set<String>> reachable(List<String> ids) async {
    if (ids.isEmpty) return {};
    final r = await sb.rpc('reachable_talk', params: {'p_ids': ids});
    return r is List ? {for (final x in r) '$x'} : ids.toSet();
  }

  @override
  Future<void> matchMeet(String gid, String game, String opp, int side) async {
    await sb.rpc('match_meet', params: {'p_gid': gid, 'p_game': game, 'p_opp': opp, 'p_side': side});
  }

  @override
  Future<int?> matchReport(String gid, int res) async {
    final r = await sb.rpc('match_report', params: {'p_gid': gid, 'p_res': res});
    return r is Map && r['pending'] != true && r['delta'] != null ? asInt(r['delta']) : null;
  }
  // ---------- the team's panel ----------
  @override
  Future<Map<String, dynamic>> adminStats() async {
    final r = await sb.rpc('admin_stats');
    return r is Map ? Map<String, dynamic>.from(r) : <String, dynamic>{};
  }

  @override
  Future<List<Map<String, dynamic>>> reports(String status) async => await sb
      .from('reports')
      .select('id,reporter,target_type,target_id,reason,details,status,created_at')
      .eq('status', status)
      .order('created_at', ascending: status == 'open')
      .limit(80);

  static const _targetSel = {
    'post': ('posts', 'id,author,body,media,hidden,created_at'),
    'comment': ('comments', 'id,author,body,post_id,hidden'),
    'listing': ('listings', 'id,seller,title,media,hidden'),
    'page': ('pages', 'id,name,owner,verified'),
    'story': ('stories', 'id,author,media_url,media_type'),
    'event': ('events', 'id,title,host'),
    'place': ('places', 'id,name,about,photo,created_by,hidden'),
    'review': ('place_reviews', 'id,author,body,photos,place_id,hidden'),
    'toast': ('toasts', 'id,author,title,body,hidden'),
    'help': ('help_requests', 'id,author,title,body,media,hidden'),
  };

  @override
  Future<Map<String, Map<String, dynamic>>> reportTargets(Map<String, List<String>> ids) async {
    final out = <String, Map<String, dynamic>>{};
    await Future.wait([
      for (final e in ids.entries)
        if (_targetSel[e.key] case final t?)
          () async {
            final n = [for (final x in e.value) if (int.tryParse(x) != null) int.parse(x)];
            if (n.isEmpty) return;
            try {
              for (final r in await sb.from(t.$1).select(t.$2).inFilter('id', n)) {
                out['${e.key}:${r['id']}'] = r;
              }
            } catch (_) {}
          }(),
    ]);
    return out;
  }

  @override
  Future<void> resolveReport(int id, String status) => sb.rpc('admin_resolve_report', params: {'p_id': id, 'p_status': status});

  @override
  Future<void> adminDelete(String table, int id) => sb.from(table).delete().eq('id', id);

  static const filmSel =
      'id,title,original_title,year,genres,description,poster_url,backdrop_url,video_url,trailer_url,duration_min,age,country,director,cast_names,lang,featured,hidden,views,rating,ratings,created_at';

  @override
  Future<List<Map<String, dynamic>>> films() async => await sb.from('films').select(filmSel).order('created_at', ascending: false).limit(400);

  @override
  Future<Map<String, dynamic>?> film(int id) async => await sb.from('films').select(filmSel).eq('id', id).maybeSingle();

  @override
  Future<List<Map<String, dynamic>>> filmProgress() async => await sb.from('film_progress').select('film_id,pos_sec,dur_sec,updated_at').eq('user_id', myId);

  @override
  Future<void> saveFilmProgress(int id, int pos, int dur) => sb.from('film_progress').upsert(
      {'film_id': id, 'user_id': myId, 'pos_sec': pos, 'dur_sec': dur, 'updated_at': DateTime.now().toUtc().toIso8601String()},
      onConflict: 'user_id,film_id');

  @override
  Future<List<int>> filmWatchlist() async => [for (final r in await sb.from('film_watchlist').select('film_id').eq('user_id', myId)) asInt(r['film_id'])];

  @override
  Future<Map<int, int>> filmMyRatings() async => {for (final r in await sb.from('film_ratings').select('film_id,stars').eq('user_id', myId)) asInt(r['film_id']): asInt(r['stars'])};

  @override
  Future<void> filmWatch(int id, bool on) =>
      on ? sb.from('film_watchlist').insert({'film_id': id, 'user_id': myId}) : sb.from('film_watchlist').delete().eq('film_id', id).eq('user_id', myId);

  @override
  Future<void> filmRate(int id, int stars) => stars > 0
      ? sb.from('film_ratings').upsert({'film_id': id, 'user_id': myId, 'stars': stars}, onConflict: 'user_id,film_id')
      : sb.from('film_ratings').delete().eq('film_id', id).eq('user_id', myId);

  @override
  Future<void> filmView(int id) => sb.rpc('film_view', params: {'p_film': id});

  @override
  Future<Map<String, dynamic>> saveFilm(int? id, Map<String, dynamic> row) async => id == null
      ? await sb.from('films').insert(row).select(filmSel).single()
      : await sb.from('films').update(row).eq('id', id).select(filmSel).single();

  @override
  Future<void> deleteFilm(int id) => sb.from('films').delete().eq('id', id);

  @override
  Future<List<Map<String, dynamic>>> langLessons(String lang) async =>
      await sb.from('lang_lessons').select('id,level,ord,title,grammar,items,hidden').eq('lang', lang).order('level').order('ord');

  @override
  Future<({Map<String, int> best, Map<String, dynamic>? stats})> langMine() async {
    final p = await sb.from('lang_progress').select('lesson,best').eq('user_id', myId);
    final s = await sb.from('lang_stats').select('xp,week_xp,week_start,streak,best_streak,last_day,langs').eq('user_id', myId).maybeSingle();
    return (best: {for (final r in p) '${r['lesson']}': asInt(r['best'])}, stats: s);
  }

  @override
  Future<Map<String, dynamic>> langDone(String lesson, String lang, int score) async =>
      Map<String, dynamic>.from(await sb.rpc('lang_done', params: {'p_lesson': lesson, 'p_lang': lang, 'p_score': score}) as Map);

  @override
  Future<List<Map<String, dynamic>>> langBoard() async => [for (final r in (await sb.rpc('lang_board') as List? ?? const [])) Map<String, dynamic>.from(r as Map)];

  @override
  Future<void> saveLangLesson(int? id, Map<String, dynamic> row) =>
      id == null ? sb.from('lang_lessons').insert(row) : sb.from('lang_lessons').update(row).eq('id', id);

  @override
  Future<void> deleteLangLesson(int id) => sb.from('lang_lessons').delete().eq('id', id);

  @override
  Future<int> adminCoins(String uid, int amount, String note) async => asInt(await sb.rpc('admin_coins', params: {'p_user': uid, 'p_amount': amount, 'p_note': note}));

  @override
  Future<Map<String, dynamic>> dailyTasks() async => Map<String, dynamic>.from(await sb.rpc('daily_tasks') as Map);

  @override
  Future<List<Map<String, dynamic>>> dailyBoard() async => [for (final r in (await sb.rpc('daily_board') as List? ?? const [])) Map<String, dynamic>.from(r as Map)];

  @override
  Future<void> hit(String page) async {
    try {
      await sb.rpc('hit', params: {'p_page': page});
    } catch (_) {}
  }

  @override
  Future<int> adminWarn(String uid, String reason, {int? report}) async =>
      asInt(await sb.rpc('admin_warn', params: {'p_user': uid, 'p_reason': reason, 'p_report': report}));

  @override
  Future<List<Map<String, dynamic>>> userWarnings(String uid) async => [
        for (final r in await sb.from('user_warnings').select('reason,created_at').eq('user_id', uid).order('created_at', ascending: false).limit(5))
          Map<String, dynamic>.from(r),
      ];

  @override
  Future<Map<String, int>> warningCounts(List<String> uids) async {
    if (uids.isEmpty) return {};
    final out = <String, int>{};
    for (final r in await sb.from('user_warnings').select('user_id').inFilter('user_id', uids)) {
      final u = '${r['user_id']}';
      out[u] = (out[u] ?? 0) + 1;
    }
    return out;
  }

  @override
  Future<Map<String, dynamic>> adminTraffic({int days = 14}) async => Map<String, dynamic>.from(await sb.rpc('admin_traffic', params: {'p_days': days}) as Map);

  @override
  Future<List<Map<String, dynamic>>> searchFilms(String q) async => [
        for (final r in await sb.from('films').select('id,title,year,poster_url').ilike('title', '%${q.replaceAll(RegExp(r'[%_,()]'), ' ')}%').eq('hidden', false).limit(30))
          Map<String, dynamic>.from(r),
      ];

  @override
  Future<void> adminBan(String uid, bool banned) => sb.rpc('admin_ban', params: {'p_user': uid, 'p_banned': banned});

  @override
  Future<List<Map<String, dynamic>>> verifyRequests() async {
    final rows = await sb.from('verification_requests').select('id,user_id,selfie_url,created_at').eq('status', 'pending').order('created_at').limit(30);
    if (rows.isEmpty) return rows;
    final urls = <String, String>{};
    try {
      for (final s in await sb.storage.from('verify').createSignedUrls([for (final r in rows) '${r['selfie_url']}'], 600)) {
        if (s.signedUrl.isNotEmpty) urls[s.path] = s.signedUrl;
      }
    } catch (_) {}
    return [for (final r in rows) {...r, 'signed': urls['${r['selfie_url']}']}];
  }

  @override
  Future<void> adminVerify(int request, bool approve) => sb.rpc('admin_verify', params: {'p_req': request, 'p_approve': approve});

  @override
  Future<List<({Map<String, dynamic> ad, Post? post})>> adsToReview() async {
    final rows = await sb
        .from('ads')
        .select('id,page_id,post_id,budget,spent,status,created_at,page:pages!ads_page_id_fkey(id,name,hue,verified)')
        .inFilter('status', ['pending', 'active'])
        .order('created_at', ascending: false)
        .limit(40);
    final ids = [for (final r in rows) r['post_id']];
    final posts = ids.isEmpty ? <Post>[] : await _hydrate(await _posts().inFilter('id', ids));
    return [for (final r in rows) (ad: r, post: posts.where((p) => p.id == asInt(r['post_id'])).firstOrNull)];
  }

  @override
  Future<void> reviewAd(int id, bool approve) => sb.rpc('admin_review_ad', params: {'p_ad': id, 'p_approve': approve});

  @override
  Future<List<(Profile, DateTime)>> adminUsers({String q = '', String filter = 'new'}) async {
    var b = sb.from('profiles').select('$personSel,created_at');
    final t = _like(q.replaceFirst(RegExp('^@'), ''));
    if (t.isNotEmpty) b = b.or('name.ilike.%$t%,username.ilike.%$t%');
    if (filter == 'banned') {
      b = b.eq('banned', true);
    } else if (filter == 'staff') {
      b = b.inFilter('role', ['admin', 'moderator']);
    } else if (filter == 'verified') {
      b = b.eq('verified', true);
    }
    final rows = await b.order('created_at', ascending: false).limit(40);
    return [for (final r in rows) (Profile.fromJson(r), asTime(r['created_at']))];
  }

  @override
  Future<Map<String, dynamic>> adminUserInfo(String uid) async {
    final r = await sb.rpc('admin_user_info', params: {'p_user': uid});
    return r is Map ? Map<String, dynamic>.from(r) : <String, dynamic>{};
  }

  @override
  Future<void> adminNotifyUser(String uid, String text) => sb.rpc('admin_notify_user', params: {'p_user': uid, 'p_text': text});

  @override
  Future<void> adminUnverify(String uid) => sb.rpc('admin_unverify', params: {'p_user': uid});

  @override
  Future<void> adminSetRole(String uid, String role) => sb.rpc('admin_set_role', params: {'p_user': uid, 'p_role': role});

  @override
  Future<List<Map<String, dynamic>>> adminPages(String q) async {
    var b = sb.from('pages').select('id,name,kind,hue,verified,category,owner,created_at,avatar_url');
    final t = _like(q);
    if (t.isNotEmpty) b = b.ilike('name', '%$t%');
    return await b.order('created_at', ascending: false).limit(40);
  }

  @override
  Future<List<String>> badWords() async => [for (final r in await sb.from('bad_words').select('word').order('word')) '${r['word']}'];

  @override
  Future<void> addBadWord(String w) => sb.from('bad_words').insert({'word': w});

  @override
  Future<void> deleteBadWord(String w) => sb.from('bad_words').delete().eq('word', w);

  @override
  Future<List<Map<String, dynamic>>> adminContent(String table, String cols, {String? textCol, String q = '', bool hiddenOnly = false, int from = 0}) async {
    var b = sb.from(table).select(cols);
    final t = q.replaceAll(RegExp(r'[%_,()]'), ' ').trim();
    if (t.isNotEmpty && textCol != null) b = b.ilike(textCol, '%$t%');
    if (hiddenOnly) b = b.eq('hidden', true);
    return await b.order('created_at', ascending: false).range(from, from + 39);
  }

  static const _adminPromoSel = 'id,kind,brand,brand_url,title,body,media_url,media_type,w,h,link,cta,every,starts_at,ends_at,active,reach,clicks,created_at';

  @override
  Future<List<Map<String, dynamic>>> adminPromos() async => await sb.from('promos').select(_adminPromoSel).order('created_at', ascending: false).limit(60);

  @override
  Future<void> savePromo(Map<String, dynamic> row, {int? id}) => id == null ? sb.from('promos').insert(row) : sb.from('promos').update(row).eq('id', id);

  @override
  Future<void> setPromoActive(int id, bool on) => sb.from('promos').update({'active': on}).eq('id', id);

  @override
  Future<void> deletePromo(int id) => sb.from('promos').delete().eq('id', id);

  @override
  Future<int> broadcast({required String text, String? link, required String aud, String? region, bool dry = false}) async =>
      asInt(await sb.rpc('admin_broadcast', params: {'p_text': text, 'p_link': link, 'p_aud': aud, 'p_region': region, 'p_dry': dry}));

  @override
  Future<List<Map<String, dynamic>>> broadcasts() async => await sb.from('broadcasts').select('id,sent_by,text,link,audience,sent,created_at').order('created_at', ascending: false).limit(30);

  @override
  Future<void> setAppSetting(String key, Map<String, dynamic> value) => sb.from('app_settings').upsert({'key': key, 'value': value}, onConflict: 'key');

  @override
  Future<List<Map<String, dynamic>>> clientErrors() async =>
      await sb.from('client_errors').select('id,user_id,created_at,msg,src,line,col,stack,page,ua,ver').order('created_at', ascending: false).limit(400);

  @override
  Future<void> deleteClientErrors(String msg, String? src) {
    var b = sb.from('client_errors').delete().eq('msg', msg);
    b = src == null ? b.isFilter('src', null) : b.eq('src', src);
    return b;
  }

  @override
  Future<List<Map<String, dynamic>>> adminLog() async => await sb.from('admin_log').select('id,actor,action,target,detail,created_at').order('created_at', ascending: false).limit(100);
}

class _SupaRoomLink implements RoomLink {
  _SupaRoomLink(this.sb, this.name, this.me, this._names);
  final SupabaseClient sb;
  final String name;
  final String me;
  final List<String> _names;
  RealtimeChannel? _ch;
  final _presence = StreamController<Map<String, Map<String, dynamic>>>.broadcast();
  final _events = StreamController<(String, Map<String, dynamic>)>.broadcast();
  static const roomEvents = ['sig', 'state', 'hello', 'clink', 'cmt', 'heart', 'gift', 'hand', 'end'];

  @override
  Stream<Map<String, Map<String, dynamic>>> get presence => _presence.stream;
  @override
  Stream<(String, Map<String, dynamic>)> get events => _events.stream;

  @override
  Future<void> join(Map<String, dynamic> meta) async {
    final c = sb.channel(name, opts: RealtimeChannelConfig(key: me, self: false));
    _ch = c;
    for (final e in _names) {
      c.onBroadcast(
        event: e,
        callback: (p) {
          if (!_events.isClosed) _events.add((e, SupaApi._inner(p)));
        },
      );
    }
    c.onPresenceSync((_) {
      final now = <String, Map<String, dynamic>>{};
      for (final s in c.presenceState()) {
        if (s.presences.isNotEmpty) now[s.key] = Map<String, dynamic>.from(s.presences.last.payload);
      }
      if (!_presence.isClosed) _presence.add(now);
    });
    final ready = Completer<void>();
    c.subscribe((s, _) {
      if (s == RealtimeSubscribeStatus.subscribed && !ready.isCompleted) ready.complete();
    });
    await ready.future.timeout(const Duration(seconds: 12), onTimeout: () {});
    await track(meta);
  }

  /// an empty one: not shown among those in the channel (still hearing it)
  @override
  Future<void> track(Map<String, dynamic> meta) async {
    try {
      if (meta.isEmpty) {
        await _ch?.untrack();
      } else {
        await _ch?.track(meta);
      }
    } catch (_) {}
  }

  @override
  void send(String event, Map<String, dynamic> payload) {
    try {
      _ch?.sendBroadcastMessage(event: event, payload: {
        'payload': {...payload, 'from': me},
      });
    } catch (_) {}
  }

  @override
  Future<void> leave() async {
    final c = _ch;
    _ch = null;
    if (c != null) {
      try {
        await c.untrack();
      } catch (_) {}
      await sb.removeChannel(c);
    }
    await _presence.close();
    await _events.close();
  }

}
