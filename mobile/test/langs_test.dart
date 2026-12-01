// Languages: the course as a path, a lesson's cards read aloud, then the exercises; and the pictures.
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:peera/home/services.dart' show openService;
import 'package:peera/langs/langs.dart';

import 'fake_api.dart';
import 'helpers.dart';

void main() {
  final said = <String>[];
  setUpAll(() async {
    await loadFonts();
    useTestImages();
    langSay = (t, v) async => said.add('$v $t');
  });

  for (final dark in [false, true]) {
    final m = dark ? ThemeMode.dark : ThemeMode.light, k = dark ? 'dark' : 'light';
    testWidgets('a course, a lesson read aloud, the exercises ($k)', (t) async {
      phone(t);
      langs.cur = '';
      said.clear();
      await shell(t, mode: m, api: FakeApi());
      final ctx = t.element(find.byKey(const ValueKey('services')));
      await t.runAsync(() => langs.course(ctx, 'de'));
      openService(t.element(find.byKey(const ValueKey('services'))), 'langs', arg: 'de');
      await settle(t);
      expect(find.byType(LangsScreen), findsOneWidget);
      expect(find.text('🔥 3'), findsOneWidget);
      expect(find.byKey(const ValueKey('lgn-de-1')), findsOneWidget);
      await expectLater(find.byType(MaterialApp), matchesGoldenFile('goldens/127-langs-$k.png'));
      await t.tap(find.byKey(const ValueKey('lgn-de-2')));
      await settle(t);
      expect(find.byType(LessonScreen), findsOneWidget);
      expect(find.textContaining('ორიდან', findRichText: true), findsNothing);
      await t.tap(find.byKey(const ValueKey('ls-next')));
      await settle(t);
      expect(said, contains('de-DE eins'));
      await expectLater(find.byType(MaterialApp), matchesGoldenFile('goldens/128-lesson-$k.png'));
      for (var i = 0; i < 12 && find.byKey(const ValueKey('ls-next')).evaluate().isNotEmpty; i++) {
        await t.tap(find.byKey(const ValueKey('ls-next')));
        await settle(t);
      }
      expect(find.byKey(const ValueKey('ls-card-quiz-11-0')), findsOneWidget);
      await expectLater(find.byType(MaterialApp), matchesGoldenFile('goldens/129-quiz-$k.png'));
      await t.binding.handlePopRoute();
      await settle(t);
      expect(find.byType(LessonScreen), findsNothing);
      expect(find.byType(LangsScreen), findsOneWidget);
    });
  }
}
