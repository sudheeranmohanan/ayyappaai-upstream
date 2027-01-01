import { useState, type ComponentProps, type ReactNode } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { colors } from '@/design-system/colors';
import { layout, radii, spacing } from '@/design-system/spacing';
import { getTextStyle } from '@/design-system/typography';
import { useFontStatus } from '@/hooks/font-context';
import type { Translation } from '@/i18n/translate';

import { AppText } from './app-text';
import { FormMessage } from './form-message';

export interface TextFieldProps extends Omit<ComponentProps<typeof TextInput>, 'style'> {
  label: Translation;
  error?: Translation | null;
  /** Shown inside the field, before the text. */
  leading?: ReactNode;
}

export function TextField({ label, error, leading, onFocus, onBlur, ...rest }: TextFieldProps) {
  const { isFontReady } = useFontStatus();
  const [focused, setFocused] = useState(false);
  const { fontFamily, fontSize } = getTextStyle('body', 'en', !isFontReady('en'));

  return (
    <View style={styles.container}>
      <AppText
        variant="caption"
        color="textSecondary"
        language={label.language}
        // The input carries the same label, so reading this too would repeat it.
        accessibilityElementsHidden
        importantForAccessibility="no"
      >
        {label.text}
      </AppText>
      <View style={[styles.box, focused && styles.focused, !!error && styles.invalid]}>
        {leading}
        <TextInput
          accessibilityLabel={label.text}
          accessibilityHint={error?.text}
          placeholderTextColor={colors.textSecondary}
          selectionColor={colors.accent}
          cursorColor={colors.accent}
          keyboardAppearance="dark"
          onFocus={(event) => {
            setFocused(true);
            onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            onBlur?.(event);
          }}
          style={[styles.input, { fontFamily, fontSize }]}
          {...rest}
        />
      </View>
      <FormMessage message={error ?? null} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.xs },
  box: {
    minHeight: layout.buttonHeight,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  focused: { borderColor: colors.accent },
  invalid: { borderColor: colors.error },
  input: {
    flex: 1,
    minHeight: layout.minTouchTarget,
    paddingHorizontal: spacing.md,
    color: colors.textPrimary,
  },
});
