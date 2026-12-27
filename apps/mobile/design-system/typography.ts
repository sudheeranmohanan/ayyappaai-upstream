import type { TextStyle } from 'react-native';

import type { UiLanguage } from '@/i18n/languages';

/** Family names registered with expo-font. See hooks/use-app-fonts.ts. */
export const fontFamilies = {
  headingBold: 'Manrope_700Bold',
  headingSemiBold: 'Manrope_600SemiBold',
  body: 'DMSans_400Regular',
  bodySemiBold: 'DMSans_600SemiBold',
} as const;

type IndicLanguage = Exclude<UiLanguage, 'en'>;

/** Manrope and DM Sans have no glyphs for these scripts. */
export const indicFontFamilies: Record<IndicLanguage, { regular: string; semiBold: string }> = {
  ml: { regular: 'NotoSansMalayalam_400Regular', semiBold: 'NotoSansMalayalam_600SemiBold' },
  ta: { regular: 'NotoSansTamil_400Regular', semiBold: 'NotoSansTamil_600SemiBold' },
  hi: { regular: 'NotoSansDevanagari_400Regular', semiBold: 'NotoSansDevanagari_600SemiBold' },
  kn: { regular: 'NotoSansKannada_400Regular', semiBold: 'NotoSansKannada_600SemiBold' },
  te: { regular: 'NotoSansTelugu_400Regular', semiBold: 'NotoSansTelugu_600SemiBold' },
};

interface VariantSpec {
  family: keyof typeof fontFamilies;
  fontSize: number;
  lineHeight: number;
  letterSpacing?: number;
}

const variants = {
  brand: { family: 'headingBold', fontSize: 40, lineHeight: 48, letterSpacing: -0.5 },
  brandCompact: { family: 'headingBold', fontSize: 32, lineHeight: 40, letterSpacing: -0.5 },
  greeting: { family: 'headingSemiBold', fontSize: 24, lineHeight: 34 },
  tagline: { family: 'body', fontSize: 16, lineHeight: 24, letterSpacing: 0.4 },
  body: { family: 'body', fontSize: 16, lineHeight: 25 },
  label: { family: 'bodySemiBold', fontSize: 16, lineHeight: 24 },
  caption: { family: 'body', fontSize: 14, lineHeight: 21 },
} as const satisfies Record<string, VariantSpec>;

export type TypographyVariant = keyof typeof variants;

/** Indic scripts stack marks above and below the baseline and clip at Latin line heights. */
const INDIC_LINE_HEIGHT_SCALE = 1.2;

/**
 * Text style for a variant in the language the text is actually written in.
 * With `useSystemFont`, the family is omitted so the OS picks its own font.
 */
export function getTextStyle(
  variant: TypographyVariant,
  language: UiLanguage,
  useSystemFont = false,
): TextStyle {
  const spec: VariantSpec = variants[variant];
  const isSemiBold = spec.family !== 'body';

  const base: TextStyle = {
    fontSize: spec.fontSize,
    lineHeight:
      language === 'en' ? spec.lineHeight : Math.round(spec.lineHeight * INDIC_LINE_HEIGHT_SCALE),
    // Letter spacing breaks up joined Indic glyphs.
    letterSpacing: language === 'en' ? spec.letterSpacing : undefined,
  };

  if (useSystemFont) {
    return { ...base, fontWeight: isSemiBold ? '600' : '400' };
  }
  if (language === 'en') {
    return { ...base, fontFamily: fontFamilies[spec.family] };
  }
  const indic = indicFontFamilies[language];
  return { ...base, fontFamily: isSemiBold ? indic.semiBold : indic.regular };
}
