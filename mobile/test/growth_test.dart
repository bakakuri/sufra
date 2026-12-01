// Coming back and staying: the daily challenges (the card on the home page and their page), the search that finds the
// services and the words of the courses and keeps the recent searches, a moderator's warning, the traffic numbers.
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:peera/home/daily.dart';
import 'package:peera/home/services.dart';
import 'package:peera/langs/langs.dart';
import 'package:peera/people/person_screen.dart';
import 'package:peera/people/search_screen.dart';
import 'package:peera/profile/profile.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'fake_api.dart';
import 'helpers.dart';

final _admin = Profile(id: 'u1', name: 'ნინო ბერიძე', surname: 'ბერიძე', username: 'nino.beridze', city: 'ქუთაისი', hue: 312, onboarded: true, role: 'admin');

Finder _k(String key) => find.byKey(ValueKey(key));

Future<void> _tap(WidgetTester t, String key) async {
  await reveal(t, find.byKey(ValueKey(key), skipOffstage: false));
  await t.ensureVisible(find.byKey(ValueKey(key), skipOffstage: false));
  await settle(t);
  await t.tap(_k(key));
  await settle(t);
}

void main() {
  setUpAll(() async {
    await loadFonts();
    useTestImages();
  });

  for (final dark in [false, true]) {
    final m = dark ? ThemeMode.dark : ThemeMode.light, k = dark ? 'dark' : 'light';
    testWidgets('the daily challenges: the card on the home page opens their page; the week, the tasks, friends ($k)', (t) async {
      phone(t);
      dailyCardOn = true;
      SharedPreferences.setMockInitialValues({});
      dailyShowLoaded = false;
      dailyShow.value = true;
      addTearDown(() {
        dailyCardOn = false;
        dailyShow.value = true;
      });
      daily.data = null;
      await shell(t, mode: m, api: FakeApi());
      expect(_k('daily-card'), findsOneWidget);
      expect(find.descendant(of: _k('daily-card'), matching: find.textContaining('დღის გამოწვევები · 1/3')), findsOneWidget);
      await _tap(t, 'daily-open');
      expect(find.byType(DailyScreen), findsOneWidget);
      expect(_k('daily-hero'), findsOneWidget);
      expect(find.text('340'), findsOneWidget);
      expect(find.text('დღიანი სერია'), findsOneWidget);
      expect(find.descendant(of: find.byType(DailyScreen), matching: _k('daily-lesson')), findsOneWidget);
      await expectLater(find.byType(MaterialApp), matchesGoldenFile('goldens/130-daily-$k.png'));
      await t.drag(_k('daily-hero'), const Offset(0, -600));
      await settle(t);
      expect(_k('daily-board-${mariam.id}'), findsOneWidget);
      expect(find.text('🔥 14'), findsOneWidget);
      expect(_k('daily-card-switch'), findsOneWidget);
      await t.binding.handlePopRoute();
      await settle(t);
      expect(find.byType(DailyScreen), findsNothing);
      // the cross closes the card over the feed (the page can bring it back)
      await _tap(t, 'daily-x');
      expect(_k('daily-card'), findsNothing);
    });
  }

  testWidgets('search: a service by its name, a word of a course both ways, the recent searches kept and cleared', (t) async {
    phone(t);
    SharedPreferences.setMockInitialValues({});
    langs.courses.clear();
    await shell(t, api: FakeApi());
    final ctx = t.element(find.byKey(const ValueKey('services')));
    await t.runAsync(() => langs.course(ctx, 'de'));
    await t.tap(_k('top-search'));
    await settle(t);
    expect(find.byType(SearchScreen), findsOneWidget);
    await t.enterText(_k('s-q'), 'ფილმ');
    await t.pump(const Duration(milliseconds: 400));
    await settle(t);
    expect(_k('ssv-films'), findsOneWidget);
    await t.enterText(_k('s-q'), 'Hallo');
    await t.pump(const Duration(milliseconds: 400));
    await settle(t);
    expect(_k('sword-de-1-Hallo'), findsOneWidget);
    expect(find.textContaining('გამარჯობა'), findsWidgets);
    await t.pump(const Duration(seconds: 2));
    await settle(t);
    // the Georgian word finds the German one too
    await t.enterText(_k('s-q'), 'გამარჯობა');
    await t.pump(const Duration(milliseconds: 400));
    await settle(t);
    expect(_k('sword-de-1-Hallo'), findsOneWidget);
    await t.pump(const Duration(seconds: 2));
    // an empty field shows what was searched
    await t.enterText(_k('s-q'), '');
    await t.pump(const Duration(milliseconds: 400));
    await settle(t);
    expect(_k('recent-Hallo'), findsOneWidget);
    expect(_k('recent-გამარჯობა'), findsOneWidget);
    await t.tap(_k('s-forget'));
    await settle(t);
    expect(_k('recent-Hallo'), findsNothing);
  });

  testWidgets('the team: a warning from a profile sheet and from a report, the traffic in numbers', (t) async {
    phone(t);
    final api = await shell(t, me: _admin);
    await toProfile(t);
    await settle(t);
    openService(t.element(find.byType(PersonScreen).first), 'admin');
    await settle(t);
    await reveal(t, find.text('64%', skipOffstage: false));
    expect(find.text('64%', skipOffstage: false), findsOneWidget);
    await reveal(t, _k('atop-home').hitTestable());
    expect(find.byKey(const ValueKey('atop-home'), skipOffstage: false), findsOneWidget);

    await _tap(t, 'at-reports');
    expect(find.textContaining('გაფრთხილება აქვს'), findsWidgets);
    final card = find.descendant(of: _k('rep-user-u6'), matching: _k('rep-warn'));
    await t.ensureVisible(card);
    await settle(t);
    await t.tap(card);
    await settle(t);
    await t.tap(_k('warn-why-1'));
    await settle(t);
    await t.tap(_k('warn-send'));
    await settle(t);
    expect(api.calls.where((c) => c.startsWith('warn u6 შეურაცხყოფა.')), isNotEmpty);
    expect(api.calls, contains('resolve report 3 resolved'));
  });
}
