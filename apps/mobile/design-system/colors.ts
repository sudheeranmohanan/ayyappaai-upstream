/** Approved AyyappaAI brand palette. */
export const palette = {
  premiumBlack: '#111111',
  templeGold: '#C9A24D',
  surface: '#1B1B1B',
  primaryText: '#F8F6F0',
  pureWhite: '#FFFFFF',
  silver: '#B8BDC5',
  sandalwoodIvory: '#FAF6ED',
  graphite: '#525252',
} as const;

/** Semantic roles. Components use these rather than the raw palette. */
export const colors = {
  background: palette.premiumBlack,
  surface: palette.surface,
  accent: palette.templeGold,
  onAccent: palette.premiumBlack,
  textPrimary: palette.primaryText,
  textSecondary: palette.silver,
  border: palette.graphite,
  /** Not part of the approved brand palette; pending design review. */
  error: '#F2A09A',
} as const;

export type ColorToken = keyof typeof colors;
