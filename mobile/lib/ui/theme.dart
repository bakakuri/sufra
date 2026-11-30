import 'dart:math' as math;
import 'dart:ui' as ui;

import 'package:flutter/material.dart';

import 'look.dart';

/// The site's colours (css/base.css), light and dark: a cool clean base, one indigo accent, amber for highlights.
@immutable
class PeeraColors extends ThemeExtension<PeeraColors> {
  const PeeraColors({
    required this.bg,
    required this.surface,
    required this.sunk,
    required this.ink,
    required this.muted,
    required this.line,
    required this.accent,
    required this.accentSoft,
    required this.onAccent,
    required this.vine,
    required this.gold,
    required this.nope,
  });

  final Color bg, surface, sunk, ink, muted, line, accent, accentSoft, onAccent, vine, gold, nope;

  static const light = PeeraColors(
    bg: Color(0xFFF5F6FA),
    surface: Color(0xFFFFFFFF),
    sunk: Color(0xFFEDEFF5),
    ink: Color(0xFF141726),
    muted: Color(0xFF636A7F),
    line: Color(0xFFE2E5EE),
    accent: Color(0xFF4F46E5),
    accentSoft: Color(0xFFE8E7FD),
    onAccent: Color(0xFFFFFFFF),
    vine: Color(0xFF0F9F76),
    gold: Color(0xFFE08A00),
    nope: Color(0xFFE5484D),
  );

  static const dark = PeeraColors(
    bg: Color(0xFF0C0E14),
    surface: Color(0xFF151821),
    sunk: Color(0xFF1E2230),
    ink: Color(0xFFEEF0F7),
    muted: Color(0xFF9AA1B5),
    line: Color(0xFF272C3B),
    accent: Color(0xFF8D86FF),
    accentSoft: Color(0xFF25244A),
    onAccent: Color(0xFF0D0B26),
    vine: Color(0xFF3CCB9A),
    gold: Color(0xFFF5B544),
    nope: Color(0xFFE5484D),
  );

  @override
  PeeraColors copyWith({
    Color? bg,
    Color? surface,
    Color? sunk,
    Color? ink,
    Color? muted,
    Color? line,
    Color? accent,
    Color? accentSoft,
    Color? onAccent,
    Color? vine,
    Color? gold,
    Color? nope,
  }) =>
      PeeraColors(
        bg: bg ?? this.bg,
        surface: surface ?? this.surface,
        sunk: sunk ?? this.sunk,
        ink: ink ?? this.ink,
        muted: muted ?? this.muted,
        line: line ?? this.line,
        accent: accent ?? this.accent,
        accentSoft: accentSoft ?? this.accentSoft,
        onAccent: onAccent ?? this.onAccent,
        vine: vine ?? this.vine,
        gold: gold ?? this.gold,
        nope: nope ?? this.nope,
      );

  @override
  PeeraColors lerp(ThemeExtension<PeeraColors>? other, double t) {
    if (other is! PeeraColors) return this;
    Color l(Color a, Color b) => Color.lerp(a, b, t)!;
    return PeeraColors(
      bg: l(bg, other.bg),
      surface: l(surface, other.surface),
      sunk: l(sunk, other.sunk),
      ink: l(ink, other.ink),
      muted: l(muted, other.muted),
      line: l(line, other.line),
      accent: l(accent, other.accent),
      accentSoft: l(accentSoft, other.accentSoft),
      onAccent: l(onAccent, other.onAccent),
      vine: l(vine, other.vine),
      gold: l(gold, other.gold),
      nope: l(nope, other.nope),
    );
  }
}

/// The background moves slowly and softly (as on the site): the picture breathes and light bubbles rise along the sides,
/// swaying a little. Off in the tests (they wait for a still screen), in the economy mode and when the phone asks for
/// less motion.
bool backdropMoves = true;

/// The background picture of every page, as on the site: purple and gold waves at the top and the bottom, soft bubbles
/// at the sides, on the page colour; in the dark it shows faintly.
class PeeraBackdrop extends StatefulWidget {
  const PeeraBackdrop({super.key, required this.child});
  final Widget child;
  static const picture = AssetImage('assets/bg/peera-bg.webp');

  @override
  State<PeeraBackdrop> createState() => _PeeraBackdropState();
}

class _PeeraBackdropState extends State<PeeraBackdrop> with SingleTickerProviderStateMixin {
  // one slow round of 70 seconds: the bubbles rise once, the picture breathes in and out a few times
  late final AnimationController _c = AnimationController(vsync: this, duration: const Duration(seconds: 70));
  bool _on = false;

  @override
  void initState() {
    super.initState();
    ecoMode.addListener(_sync);
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _sync(rebuild: false);
  }

  void _sync({bool rebuild = true}) {
    if (!mounted) return;
    final on = backdropMoves && !ecoMode.value && !MediaQuery.disableAnimationsOf(context);
    if (on == _on) return;
    _on = on;
    if (on) {
      _c.repeat();
    } else {
      _c.stop();
    }
    if (rebuild) setState(() {});
  }

  @override
  void dispose() {
    ecoMode.removeListener(_sync);
    _c.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final c = context.pc, dark = Theme.of(context).brightness == Brightness.dark;
    final picture = RepaintBoundary(child: Image(image: PeeraBackdrop.picture, fit: BoxFit.fill, opacity: AlwaysStoppedAnimation<double>(dark ? .55 : 1.0)));
    return ColoredBox(
      color: c.bg,
      child: Stack(fit: StackFit.expand, children: [
        Positioned.fill(
          child: IgnorePointer(
            child: !_on
                ? Transform.scale(scale: 1.02, child: picture)
                : AnimatedBuilder(
                    animation: _c,
                    child: picture,
                    builder: (_, pic) {
                      // the picture breathes: a little bigger and higher, then back, about every 28 seconds
                      final b = .5 - .5 * math.cos(_c.value * 2 * math.pi * 2.5);
                      return Transform.translate(offset: Offset(0, -10 * b), child: Transform.scale(scale: 1.02 + .035 * b, child: pic));
                    },
                  ),
          ),
        ),
        if (_on) Positioned.fill(child: IgnorePointer(child: RepaintBoundary(child: CustomPaint(painter: _Bubbles(_c, dark))))),
        widget.child,
      ]),
    );
  }
}

/// light bubbles rising along the sides of the screen, each swaying a little on its way up
class _Bubbles extends CustomPainter {
  _Bubbles(this.t, this.dark) : super(repaint: t);
  final Animation<double> t;
  final bool dark;
  // where across (0–1), how big, where on its way at the start, how fast (rounds per 70 s)
  static const _b = [
    (.04, 26.0, .12, 1.0), (.94, 34.0, .22, 1.0), (.09, 16.0, .38, 2.0), (.89, 22.0, .47, 1.0), (.03, 30.0, .63, 1.0), (.96, 18.0, .71, 2.0),
    (.12, 22.0, .84, 1.0), (.86, 28.0, .92, 1.0), (.20, 10.0, .55, 2.0), (.80, 12.0, .30, 2.0), (.15, 14.0, .05, 1.0), (.92, 9.0, .58, 2.0),
  ];

  @override
  void paint(Canvas canvas, Size size) {
    final a = dark ? .35 : 1.0;
    for (final (x, r, at, speed) in _b) {
      final p = (at + t.value * speed) % 1;
      // from below the bottom to above the top; faint at both ends
      final y = size.height * (1.1 - p * 1.25), fade = math.min(1.0, math.min(p, 1 - p) * 6);
      final cx = size.width * x + 6 * math.sin((t.value * speed * 8 + at * 6) * math.pi);
      final o = Offset(cx, y), k = a * fade;
      canvas.drawCircle(
        o,
        r,
        Paint()
          ..shader = RadialGradient(colors: [
            Color.fromRGBO(255, 255, 255, .38 * k),
            Color.fromRGBO(206, 186, 255, .20 * k),
            Color.fromRGBO(168, 132, 245, .34 * k),
            const Color.fromRGBO(168, 132, 245, 0),
          ], stops: const [0, .62, .9, 1]).createShader(Rect.fromCircle(center: o, radius: r)),
      );
    }
  }

  @override
  bool shouldRepaint(_Bubbles old) => old.dark != dark;
}

/// a page's usual way in and out, with the background picture under the page
class _OnBackdrop extends PageTransitionsBuilder {
  const _OnBackdrop(this.base);
  final PageTransitionsBuilder base;

  @override
  Widget buildTransitions<T>(PageRoute<T> route, BuildContext context, Animation<double> animation, Animation<double> secondaryAnimation, Widget child) {
    // a page inside a tab sits on the picture the whole screen already shows (behind the top bar and the tabs too); a
    // picture of its own, squeezed between the bars, started under the top bar and cut the picture's top off
    final nested = route.navigator != null && route.navigator != Navigator.maybeOf(context, rootNavigator: true);
    return base.buildTransitions<T>(route, context, animation, secondaryAnimation, nested ? child : PeeraBackdrop(child: child));
  }
}

extension PeeraTheme on BuildContext {
  PeeraColors get pc => Theme.of(this).extension<PeeraColors>()!;
}

const fontBody = 'NotoSansGeorgian';
const fontLogo = 'NotoSansGeorgianCondensed';

/// Latin letters (e-mails, @names) fall back to these: the system's own font on a phone, Noto Sans in the screenshots.
const fontFallback = ['NotoSans', 'Roboto', 'NotoColorEmoji'];

ThemeData peeraTheme(Brightness b) {
  final c = b == Brightness.dark ? PeeraColors.dark : PeeraColors.light;
  final scheme = ColorScheme(
    brightness: b,
    primary: c.accent,
    onPrimary: c.onAccent,
    secondary: c.gold,
    onSecondary: const Color(0xFF1A1205),
    error: c.nope,
    onError: Colors.white,
    surface: c.surface,
    onSurface: c.ink,
    surfaceContainerHighest: c.sunk,
    outline: c.line,
  );
  final base = ThemeData(
    useMaterial3: true,
    brightness: b,
    colorScheme: scheme,
    fontFamily: fontBody,
    fontFamilyFallback: fontFallback,
    // the pages are see-through: each one stands on the background picture (PeeraBackdrop, put under every page by
    // the page transitions below)
    // every screen lays a see-through veil over the picture, so nothing stands on the bare picture; the feed keeps it clear
    scaffoldBackgroundColor: veilOf(c),
    extensions: [c],
    pageTransitionsTheme: PageTransitionsTheme(builders: {
      for (final e in const PageTransitionsTheme().builders.entries) e.key: _OnBackdrop(e.value),
    }),
  );
  final r = BorderRadius.circular(14);
  return base.copyWith(
    textTheme: base.textTheme.apply(bodyColor: c.ink, displayColor: c.ink, fontFamily: fontBody, fontFamilyFallback: fontFallback),
    dividerColor: c.line,
    appBarTheme: AppBarTheme(
      backgroundColor: c.surface.withValues(alpha: .74),
      foregroundColor: c.ink,
      elevation: 0,
      scrolledUnderElevation: 0,
      centerTitle: false,
      shape: Border(bottom: BorderSide(color: c.line)),
      titleTextStyle: TextStyle(fontFamily: fontBody, fontFamilyFallback: fontFallback, fontSize: 18, fontWeight: FontWeight.w700, color: c.ink),
    ),
    inputDecorationTheme: InputDecorationTheme(
      filled: true,
      fillColor: c.sunk,
      contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 15),
      border: OutlineInputBorder(borderRadius: r, borderSide: BorderSide.none),
      enabledBorder: OutlineInputBorder(borderRadius: r, borderSide: BorderSide(color: c.line)),
      focusedBorder: OutlineInputBorder(borderRadius: r, borderSide: BorderSide(color: c.accent, width: 2)),
      errorBorder: OutlineInputBorder(borderRadius: r, borderSide: BorderSide(color: c.nope)),
      labelStyle: TextStyle(color: c.muted),
      hintStyle: TextStyle(color: c.muted),
    ),
    filledButtonTheme: FilledButtonThemeData(
      style: FilledButton.styleFrom(
        backgroundColor: c.accent,
        foregroundColor: c.onAccent,
        minimumSize: const Size.fromHeight(52),
        shape: RoundedRectangleBorder(borderRadius: r),
        textStyle: const TextStyle(fontFamily: fontBody, fontFamilyFallback: fontFallback, fontSize: 16, fontWeight: FontWeight.w700),
      ),
    ),
    outlinedButtonTheme: OutlinedButtonThemeData(
      style: OutlinedButton.styleFrom(
        foregroundColor: c.ink,
        minimumSize: const Size.fromHeight(48),
        side: BorderSide(color: c.line),
        shape: RoundedRectangleBorder(borderRadius: r),
        textStyle: const TextStyle(fontFamily: fontBody, fontFamilyFallback: fontFallback, fontSize: 15, fontWeight: FontWeight.w600),
      ),
    ),
    textButtonTheme: TextButtonThemeData(
      style: TextButton.styleFrom(foregroundColor: c.accent, textStyle: const TextStyle(fontFamily: fontBody, fontFamilyFallback: fontFallback, fontWeight: FontWeight.w600)),
    ),
    snackBarTheme: SnackBarThemeData(
      behavior: SnackBarBehavior.floating,
      backgroundColor: c.ink,
      contentTextStyle: TextStyle(fontFamily: fontBody, fontFamilyFallback: fontFallback, color: c.bg, fontSize: 14),
      shape: RoundedRectangleBorder(borderRadius: r),
    ),
    cardTheme: CardThemeData(
      color: c.surface,
      elevation: 0,
      margin: EdgeInsets.zero,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(18), side: BorderSide(color: c.line)),
    ),
  );
}

/// The site's frosted glass for bars (--glass: the surface at 74 %, blurred 18 px behind): the background picture shows
/// through, so a bar never cuts it off with a solid strip. In eco mode only the see-through colour stays, as on the site.
/// The blur sits behind the child and never clips it, so what stands out of a bar (the tabs' round chat button) stays whole.
class Glass extends StatelessWidget {
  const Glass({super.key, required this.child, this.radius = BorderRadius.zero});
  final Widget child;
  final BorderRadius radius;
  @override
  Widget build(BuildContext context) => Stack(fit: StackFit.passthrough, clipBehavior: Clip.none, children: [
        Positioned.fill(
          child: IgnorePointer(
            child: ValueListenableBuilder<bool>(
              valueListenable: ecoMode,
              builder: (_, eco, __) => eco
                  ? const SizedBox.shrink()
                  : ClipRRect(
                      borderRadius: radius,
                      child: BackdropFilter(filter: ui.ImageFilter.blur(sigmaX: 18, sigmaY: 18), child: const SizedBox.expand()),
                    ),
            ),
          ),
        ),
        child,
      ]);
}

/// the colour of the site's glass bars
Color glassOf(PeeraColors c) => c.surface.withValues(alpha: .74);

/// the see-through veil every screen lays over the background picture (the site's --veil)
Color veilOf(PeeraColors c) => c.bg.withValues(alpha: .6);

/// A full-width pane of glass under the top bar, rounded below (the feed's stories and services; the site's .fhead).
class GlassBand extends StatelessWidget {
  const GlassBand({super.key, required this.child});
  final Widget child;
  @override
  Widget build(BuildContext context) {
    final c = context.pc;
    const r = BorderRadius.vertical(bottom: Radius.circular(24));
    return Padding(
      padding: const EdgeInsets.only(bottom: 10),
      child: Glass(
        radius: r,
        child: Container(
          padding: const EdgeInsets.only(bottom: 6),
          decoration: BoxDecoration(color: glassOf(c), borderRadius: r, border: Border(bottom: BorderSide(color: c.line.withValues(alpha: .6)))),
          child: child,
        ),
      ),
    );
  }
}
