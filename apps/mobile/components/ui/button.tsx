import { ActivityIndicator, Pressable, StyleSheet, type PressableProps } from 'react-native';

import { colors } from '@/design-system/colors';
import { layout, radii, spacing } from '@/design-system/spacing';
import type { UiLanguage } from '@/i18n/languages';

import { AppText } from './app-text';

export interface ButtonProps extends Omit<PressableProps, 'children' | 'style'> {
  label: string;
  language?: UiLanguage;
  /** Shows a spinner and blocks presses. */
  loading?: boolean;
}

interface BaseButtonProps extends ButtonProps {
  variant: 'primary' | 'secondary';
}

function BaseButton({
  label,
  language,
  variant,
  loading = false,
  disabled,
  ...rest
}: BaseButtonProps) {
  const color = variant === 'primary' ? 'onAccent' : 'accent';
  const blocked = loading || !!disabled;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: blocked, busy: loading }}
      disabled={blocked}
      style={({ pressed }) => [
        styles.base,
        styles[variant],
        (pressed || blocked) && styles.dimmed,
      ]}
      {...rest}
    >
      {loading ? (
        <ActivityIndicator color={colors[color]} />
      ) : (
        <AppText variant="label" language={language} color={color} align="center">
          {label}
        </AppText>
      )}
    </Pressable>
  );
}

export function PrimaryButton(props: ButtonProps) {
  return <BaseButton variant="primary" {...props} />;
}

export function SecondaryButton(props: ButtonProps) {
  return <BaseButton variant="secondary" {...props} />;
}

/** A low-emphasis action, for example a link to another screen. */
export function TextButton({ label, language, disabled, ...rest }: Omit<ButtonProps, 'loading'>) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      style={({ pressed }) => [styles.text, pressed && styles.dimmed]}
      {...rest}
    >
      <AppText
        variant="caption"
        language={language}
        color={disabled ? 'textSecondary' : 'accent'}
        align="center"
      >
        {label}
      </AppText>
    </Pressable>
  );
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
  text: {
    minHeight: layout.minTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.sm,
  },
  dimmed: { opacity: 0.75 },
});
