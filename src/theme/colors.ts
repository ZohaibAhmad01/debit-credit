// Obsidian Monochrome Design System
// All color decisions flow from these tokens — never hardcode hex values in components

export const Colors = {
  // ── Backgrounds & Surfaces ──────────────────────────────────────────
  background: '#0D0D0E',
  surface: '#18181B',
  surfaceElevated: '#202023',
  surfaceHigh: '#28282C',

  // ── Borders ─────────────────────────────────────────────────────────
  border: '#27272A',
  borderStrong: '#3F3F46',
  borderSubtle: '#1C1C1F',

  // ── Text ────────────────────────────────────────────────────────────
  textPrimary: '#FAFAFA',
  textSecondary: '#A1A1AA',
  textMuted: '#71717A',
  textSubtle: '#52525B',

  // ── Semantic ────────────────────────────────────────────────────────
  positive: '#22C55E',       // receivable / money coming in
  positiveSubtle: '#14532D', // tinted background
  negative: '#EF4444',       // payable / money going out / overdue
  negativeSubtle: '#450A0A', // tinted background
  warning: '#F59E0B',        // overdue, due soon
  warningSubtle: '#451A03',  // tinted background

  // ── Neutrals (for monochrome accent picker) ──────────────────────────
  neutral100: '#F4F4F5',
  neutral200: '#E4E4E7',
  neutral300: '#D4D4D8',
  neutral400: '#A1A1AA',
  neutral500: '#71717A',
  neutral600: '#52525B',
  neutral700: '#3F3F46',
  neutral800: '#27272A',
  neutral900: '#18181B',

  // ── Static ──────────────────────────────────────────────────────────
  white: '#FFFFFF',
  black: '#000000',
  transparent: 'transparent',
} as const;

export type ColorKey = keyof typeof Colors;
