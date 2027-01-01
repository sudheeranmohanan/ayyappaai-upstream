import { Pressable, StyleSheet, type PressableProps } from 'react-native';

import { colors } from '@/design-system/colors';
import { layout, radii } from '@/design-system/spacing';

import { Icon, type IconName } from './icon';

interface IconButtonProps extends Omit<PressableProps, 'children' | 'style'> {
  icon: IconName;
  label: string;
  variant?: 'plain' | 'filled';
}

export function IconButton({
  icon,
  label,
  variant = 'plain',
  disabled,
  accessibilityState,
  ...rest
}: IconButtonProps) {
  const filled = variant === 'filled';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ ...accessibilityState, disabled: !!disabled }}
      disabled={disabled}
      style={({ pressed }) => [
        styles.base,
        filled && styles.filled,
        filled && disabled && styles.filledDisabled,
        pressed && styles.pressed,
      ]}
      {...rest}
    >
      <Icon name={icon} color={filled && !disabled ? 'onAccent' : 'textPrimary'} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    width: layout.minTouchTarget,
    height: layout.minTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.pill,
  },
  filled: { backgroundColor: colors.accent },
  filledDisabled: { backgroundColor: colors.border },
  pressed: { opacity: 0.7 },
});
