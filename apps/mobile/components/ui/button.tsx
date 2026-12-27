import { Pressable, StyleSheet, type PressableProps } from 'react-native';

import { colors } from '@/design-system/colors';
import { layout, radii, spacing } from '@/design-system/spacing';
import type { UiLanguage } from '@/i18n/languages';

import { AppText } from './app-text';

export interface ButtonProps extends Omit<PressableProps, 'children' | 'style'> {
  label: string;
  language?: UiLanguage;
}

interface BaseButtonProps extends ButtonProps {
  variant: 'primary' | 'secondary';
}

function BaseButton({ label, language, variant, ...rest }: BaseButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.base, styles[variant], pressed && styles.pressed]}
      {...rest}
    >
      <AppText
        variant="label"
        language={language}
        color={variant === 'primary' ? 'onAccent' : 'accent'}
        align="center"
      >
        {label}
      </AppText>
    </Pressable>
  );
}

export function PrimaryButton(props: ButtonProps) {
  return <BaseButton variant="primary" {...props} />;
}

export function SecondaryButton(props: ButtonProps) {
  return <BaseButton variant="secondary" {...props} />;
}

const styles = StyleSheet.create({
  base: {
    // minHeight, not height, so large system font sizes can grow the button.
    minHeight: layout.buttonHeight,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  primary: { backgroundColor: colors.accent },
  secondary: { backgroundColor: 'transparent' },
  pressed: { opacity: 0.75 },
});
