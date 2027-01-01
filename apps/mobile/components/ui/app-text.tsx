import { StyleSheet, Text, type TextProps } from 'react-native';

import { colors, type ColorToken } from '@/design-system/colors';
import { getTextStyle, type TypographyVariant } from '@/design-system/typography';
import { useFontStatus } from '@/hooks/font-context';
import { DEFAULT_UI_LANGUAGE, type UiLanguage } from '@/i18n/languages';

export interface AppTextProps extends TextProps {
  variant?: TypographyVariant;
  color?: ColorToken;
  align?: 'left' | 'center';
  /** Language the text is written in, which selects the font. */
  language?: UiLanguage;
}

export function AppText({
  variant = 'body',
  color = 'textPrimary',
  align = 'left',
  language = DEFAULT_UI_LANGUAGE,
  style,
  ...rest
}: AppTextProps) {
  const { isFontReady } = useFontStatus();
  return (
    <Text
      accessibilityLanguage={language}
      style={[
        getTextStyle(variant, language, !isFontReady(language)),
        { color: colors[color] },
        align === 'center' && styles.center,
        style,
      ]}
      {...rest}
    />
  );
}

const styles = StyleSheet.create({
  center: { textAlign: 'center' },
});
