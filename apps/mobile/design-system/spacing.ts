export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
} as const;

export const radii = {
  md: 14,
  pill: 999,
} as const;

export const layout = {
  /** Android's recommended minimum; also exceeds the 44pt iOS minimum. */
  minTouchTarget: 48,
  buttonHeight: 56,
  /** Keeps content readable on tablets and foldables. */
  maxContentWidth: 480,
  /** Below either value, screens use their compact layout. */
  compactWidth: 360,
  compactHeight: 680,
} as const;
