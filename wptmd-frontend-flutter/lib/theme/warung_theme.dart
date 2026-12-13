import 'package:flutter/material.dart';

class WarungColors {
  static const chiliRed = Color(0xFFC8402F);
  static const turmericYellow = Color(0xFFF2A93B);
  static const successGreen = Color(0xFF2E7D4F);
  static const warmOffWhite = Color(0xFFFBF7F0);
  static const darkBrown = Color(0xFF2B211C);

  static const primary = chiliRed;
  static const onPrimary = Colors.white;
  static const primaryContainer = Color(0xFFFFEDEA);
  static const onPrimaryContainer = Color(0xFF680100);

  static const accent = turmericYellow;
  static const onAccent = darkBrown;
  static const accentContainer = Color(0xFFFFEEDD);
  static const onAccentContainer = Color(0xFF452B00);

  static const success = successGreen;
  static const onSuccess = Colors.white;
  static const successContainer = Color(0xFFC2FFD2);
  static const onSuccessContainer = Color(0xFF00391D);

  static const surface = warmOffWhite;
  static const onSurface = darkBrown;
  static const surfaceCard = Colors.white;
  static const surfaceMuted = Color(0xFFF1DFD7);
  static const onSurfaceMuted = Color(0xFF50443E);
  static const surfaceDisabled = Color(0xFFEDE6DF);
  static const onSurfaceDisabled = Color(0xFF695C55);

  static const outline = Color(0xFFD5C3BB);
  static const outlineVariant = Color(0xFFE6D9D1);
}

class WarungTextStyles {
  static const displayTable = TextStyle(
    fontSize: 32,
    height: 38 / 32,
    letterSpacing: -0.5,
    fontWeight: FontWeight.w800,
    color: WarungColors.onSurface,
    fontFeatures: [FontFeature.tabularFigures()],
  );

  static const headlineLg = TextStyle(
    fontSize: 28,
    height: 34 / 28,
    letterSpacing: -0.4,
    fontWeight: FontWeight.w700,
    color: WarungColors.onSurface,
  );

  static const headlineMd = TextStyle(
    fontSize: 22,
    height: 28 / 22,
    letterSpacing: -0.2,
    fontWeight: FontWeight.w700,
    color: WarungColors.onSurface,
  );

  static const titleLg = TextStyle(
    fontSize: 18,
    height: 24 / 18,
    fontWeight: FontWeight.w700,
    color: WarungColors.onSurface,
  );

  static const titleMd = TextStyle(
    fontSize: 16,
    height: 22 / 16,
    fontWeight: FontWeight.w700,
    color: WarungColors.onSurface,
  );

  static const bodyLg = TextStyle(
    fontSize: 18,
    height: 26 / 18,
    fontWeight: FontWeight.w400,
    color: WarungColors.onSurface,
  );

  static const bodyMd = TextStyle(
    fontSize: 16,
    height: 24 / 16,
    fontWeight: FontWeight.w400,
    color: WarungColors.onSurface,
  );

  static const labelLg = TextStyle(
    fontSize: 16,
    height: 22 / 16,
    fontWeight: FontWeight.w600,
    color: WarungColors.onSurface,
  );

  static const labelMd = TextStyle(
    fontSize: 14,
    height: 20 / 14,
    letterSpacing: 0.1,
    fontWeight: FontWeight.w600,
    color: WarungColors.onSurface,
  );
}

ThemeData buildWarungTheme() {
  return ThemeData(
    useMaterial3: true,
    scaffoldBackgroundColor: WarungColors.surface,
    colorScheme: const ColorScheme.light(
      primary: WarungColors.primary,
      onPrimary: WarungColors.onPrimary,
      primaryContainer: WarungColors.primaryContainer,
      onPrimaryContainer: WarungColors.onPrimaryContainer,
      secondary: WarungColors.accent,
      onSecondary: WarungColors.onAccent,
      secondaryContainer: WarungColors.accentContainer,
      onSecondaryContainer: WarungColors.onAccentContainer,
      surface: WarungColors.surface,
      onSurface: WarungColors.onSurface,
      outline: WarungColors.outline,
      outlineVariant: WarungColors.outlineVariant,
    ),
    dividerColor: WarungColors.outlineVariant,
    appBarTheme: const AppBarTheme(
      backgroundColor: WarungColors.surface,
      foregroundColor: WarungColors.onSurface,
      elevation: 0,
      scrolledUnderElevation: 0,
    ),
  );
}
