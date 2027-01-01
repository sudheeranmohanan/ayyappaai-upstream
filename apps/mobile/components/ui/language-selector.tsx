import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { colors } from '@/design-system/colors';
import { layout, radii, spacing } from '@/design-system/spacing';
import { DEFAULT_UI_LANGUAGE, type LanguageInfo, type UiLanguage } from '@/i18n/languages';
import type { Translation } from '@/i18n/translate';

import { AppText } from './app-text';
import { BottomSheet } from './bottom-sheet';

interface LanguageSelectorProps {
  label: Translation;
  closeLabel: Translation;
  options: readonly LanguageInfo[];
  selected: UiLanguage;
  onSelect: (language: UiLanguage) => void;
}

/** A compact button that opens a sheet listing the available interface languages. */
export function LanguageSelector({
  label,
  closeLabel,
  options,
  selected,
  onSelect,
}: LanguageSelectorProps) {
  const [open, setOpen] = useState(false);
  const current = options.find((option) => option.code === selected);
  const close = () => setOpen(false);

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label.text}: ${current?.englishName ?? selected}`}
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen(true)}
        style={({ pressed }) => [styles.trigger, pressed && styles.pressed]}
      >
        <AppText variant="caption" language={selected}>
          {current?.nativeName ?? selected}
        </AppText>
        <View style={styles.chevron} />
      </Pressable>

      <BottomSheet visible={open} onClose={close} title={label} closeLabel={closeLabel}>
        <LanguageOptions
          options={options}
          selected={selected}
          onSelect={(language) => {
            onSelect(language);
            close();
          }}
        />
      </BottomSheet>
    </>
  );
}

type LanguageOptionsProps = Pick<LanguageSelectorProps, 'options' | 'selected' | 'onSelect'>;

export function LanguageOptions({ options, selected, onSelect }: LanguageOptionsProps) {
  return (
    <ScrollView accessibilityRole="radiogroup" alwaysBounceVertical={false}>
      {options.map((option) => {
        const checked = option.code === selected;
        return (
          <Pressable
            key={option.code}
            accessibilityRole="radio"
            accessibilityLabel={option.englishName}
            accessibilityState={{ checked }}
            onPress={() => onSelect(option.code)}
            style={({ pressed }) => [styles.option, pressed && styles.pressed]}
          >
            <AppText language={option.code} color={checked ? 'accent' : 'textPrimary'}>
              {option.nativeName}
            </AppText>
            <View style={styles.optionDetail}>
              {option.code !== DEFAULT_UI_LANGUAGE && (
                <AppText variant="caption" color="textSecondary">
                  {option.englishName}
                </AppText>
              )}
              {checked && <View testID="selected-mark" style={styles.selectedMark} />}
            </View>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  trigger: {
    minHeight: layout.minTouchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-end',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chevron: {
    width: 7,
    height: 7,
    marginTop: -spacing.xs,
    borderRightWidth: 1.5,
    borderBottomWidth: 1.5,
    borderColor: colors.accent,
    transform: [{ rotate: '45deg' }],
  },
  pressed: { opacity: 0.7 },
  option: {
    minHeight: layout.buttonHeight,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  optionDetail: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  // Selection must not rely on colour alone.
  selectedMark: {
    width: spacing.sm,
    height: spacing.sm,
    borderRadius: radii.pill,
    backgroundColor: colors.accent,
  },
});
