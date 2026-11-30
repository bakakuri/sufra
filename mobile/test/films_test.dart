// Films: the cinema's page (the hero, continue watching, my list, the rows), a film's page, my stars and my list,
// the admin's form; and the pictures of the films' pages.
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:peera/films/films.dart';
import 'package:peera/profile/profile.dart';

import 'fake_api.dart';
import 'helpers.dart';

final _admin = Profile(id: 'u1', name: 'ნინო ბერიძე', surname: 'ბერიძე', username: 'nino.beridze', city: 'ქუთაისი', hue: 312, onboarded: true, role: 'admin');

void main() {
  setUpAll(() async {
    await loadFonts();
    useTestImages();
  });

  for (final dark in [false, true]) {
    final m = dark ? ThemeMode.dark : ThemeMode.light, k = dark ? 'dark' : 'light';
    testWidgets('the films and one film ($k)', (t) async {
      phone(t);
      films.list = null;
      final api = await shell(t, mode: m, api: FakeApi(), me: _admin);
      await t.tap(find.byKey(const ValueKey('services')));
      await settle(t);
      await t.ensureVisible(find.byKey(const ValueKey('menu-films'), skipOffstage: false));
      await settle(t);
      await t.tap(find.byKey(const ValueKey('menu-films'), skipOffstage: false));
      await settle(t);
      expect(find.byType(FilmsScreen), findsOneWidget);
      expect(find.text('ფიროსმანი'), findsWidgets);
      expect(find.text('გააგრძელე ყურება'), findsOneWidget);
      expect(find.byKey(const ValueKey('film-new')), findsOneWidget);
      await expectLater(find.byType(MaterialApp), matchesGoldenFile('goldens/125-films-$k.png'));
      await t.drag(find.byWidgetPredicate((w) => w is Scrollable && w.axisDirection == AxisDirection.down).last, const Offset(0, -500));
      await settle(t);
      await t.tap(find.byKey(const ValueKey('film-3')).first);
      await settle(t);
      expect(find.byType(FilmScreen), findsOneWidget);
      await t.tap(find.byKey(const ValueKey('film-wl')));
      await settle(t);
      expect(api.calls, contains('fwatch 3 true'));
      await t.tap(find.byKey(const ValueKey('frate-4')));
      await settle(t);
      expect(api.calls, contains('frate 3 4'));
      await expectLater(find.byType(MaterialApp), matchesGoldenFile('goldens/126-film-$k.png'));
      await t.binding.handlePopRoute();
      await settle(t);
      expect(find.byType(FilmScreen), findsNothing);
      expect(find.byType(FilmsScreen), findsOneWidget);
    });
  }
}
