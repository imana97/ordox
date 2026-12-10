// React Native Paper MD3 Theme Type Definitions
import type { MD3Theme } from 'react-native-paper';

export interface MD3Colors {
  primary: string;
  onPrimary: string;
  primaryContainer: string;
  onPrimaryContainer: string;
  secondary: string;
  onSecondary: string;
  secondaryContainer: string;
  onSecondaryContainer: string;
  tertiary: string;
  onTertiary: string;
  tertiaryContainer: string;
  onTertiaryContainer: string;
  error: string;
  onError: string;
  errorContainer: string;
  onErrorContainer: string;
  background: string;
  onBackground: string;
  surface: string;
  onSurface: string;
  surfaceVariant: string;
  onSurfaceVariant: string;
  outline: string;
  outlineVariant: string;
  shadow: string;
  scrim: string;
  inverseSurface: string;
  inverseOnSurface: string;
  inversePrimary: string;
  elevation: {
    level0: string;
    level1: string;
    level2: string;
    level3: string;
    level4: string;
    level5: string;
  };
  surfaceDisabled: string;
  onSurfaceDisabled: string;
  backdrop: string;
}

export interface MD3TypescaleKey {
  fontFamily: string;
  letterSpacing: number;
  fontWeight: 'normal' | 'bold' | '100' | '200' | '300' | '400' | '500' | '600' | '700' | '800' | '900';
  lineHeight: number;
  fontSize: number;
}

export interface MD3Typescale {
  displayLarge: MD3TypescaleKey;
  displayMedium: MD3TypescaleKey;
  displaySmall: MD3TypescaleKey;
  headlineLarge: MD3TypescaleKey;
  headlineMedium: MD3TypescaleKey;
  headlineSmall: MD3TypescaleKey;
  titleLarge: MD3TypescaleKey;
  titleMedium: MD3TypescaleKey;
  titleSmall: MD3TypescaleKey;
  labelLarge: MD3TypescaleKey;
  labelMedium: MD3TypescaleKey;
  labelSmall: MD3TypescaleKey;
  bodyLarge: MD3TypescaleKey;
  bodyMedium: MD3TypescaleKey;
  bodySmall: MD3TypescaleKey;
}

export type CustomTheme = MD3Theme;

export interface SavedTheme {
  id: string;
  name: string;
  isBuiltIn: boolean;
  lightTheme: MD3Theme;
  darkTheme: MD3Theme;
  createdAt: number;
  updatedAt: number;
}

