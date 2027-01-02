import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { colors } from '@/design-system/colors';
import { layout, radii, spacing } from '@/design-system/spacing';
import { fontLanguageFor } from '@/i18n/script';

interface CardOptionsProps {
  /** Read out when a screen reader enters the group. */
  label: string;
  options: readonly { id: string; label: string }[];
  selected: string | undefined;
  disabled: boolean;
  onSelect: (optionId: string) => void;
}

export function CardOptions({ label, options, selected, disabled, onSelect }: CardOptionsProps) {
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} style={styles.group}>
      {options.map((option) => {
        const checked = option.id === selected;
        return (
          <Pressable
            key={option.id}
            accessibilityRole="radio"
            accessibilityLabel={option.label}
            accessibilityState={{ checked, disabled }}
            disabled={disabled}
            onPress={() => onSelect(option.id)}
            style={({ pressed }) => [
              styles.option,
              checked && styles.optionChecked,
              pressed && styles.pressed,
            ]}
          >
            <View style={[styles.ring, checked && styles.ringChecked]}>
              {checked && <View style={styles.dot} />}
            </View>
            <AppText
              language={fontLanguageFor(option.label)}
              color={disabled && !checked ? 'textSecondary' : 'textPrimary'}
              style={styles.label}
            >
              {option.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  group: { gap: spacing.sm },
  option: {
    minHeight: layout.minTouchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  optionChecked: { borderColor: colors.accent },
  pressed: { opacity: 0.7 },
  ring: {
    width: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.pill,
    borderWidth: 2,
    borderColor: colors.textSecondary,
  },
  ringChecked: { borderColor: colors.accent },
  // Selection must not rely on colour alone.
  dot: { width: 10, height: 10, borderRadius: radii.pill, backgroundColor: colors.accent },
  label: { flexShrink: 1 },
});
