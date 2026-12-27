import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors } from '@/design-system/colors';
import { layout, radii, spacing } from '@/design-system/spacing';
import { DEFAULT_UI_LANGUAGE, type LanguageInfo, type UiLanguage } from '@/i18n/languages';
import type { Translation } from '@/i18n/translate';

import { AppText } from './app-text';

interface LanguageSelectorProps {
  label: Translation;
  options: readonly LanguageInfo[];
  selected: UiLanguage;
  onSelect: (language: UiLanguage) => void;
}

/** A compact button that opens a sheet listing the available interface languages. */
export function LanguageSelector({ label, options, selected, onSelect }: LanguageSelectorProps) {
  const [open, setOpen] = useState(false);
  const insets = useSafeAreaInsets();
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

      <Modal
        visible={open}
        transparent
        animationType="fade"
        onRequestClose={close}
        statusBarTranslucent
        navigationBarTranslucent
      >
        <View style={styles.overlay}>
          {/* Screen readers close the sheet with the back gesture or by choosing a language. */}
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={close}
            accessible={false}
            importantForAccessibility="no"
          />
          <View
            accessibilityViewIsModal
            onAccessibilityEscape={close}
            style={[styles.sheet, { paddingBottom: insets.bottom + spacing.md }]}
          >
            <AppText
              accessibilityRole="header"
              variant="label"
              color="textSecondary"
              language={label.language}
              style={styles.sheetTitle}
            >
              {label.text}
            </AppText>
            <ScrollView accessibilityRole="radiogroup" alwaysBounceVertical={false}>
              {options.map((option) => {
                const checked = option.code === selected;
                return (
                  <Pressable
                    key={option.code}
                    accessibilityRole="radio"
                    accessibilityLabel={option.englishName}
                    accessibilityState={{ checked }}
                    onPress={() => {
                      onSelect(option.code);
                      close();
                    }}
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
          </View>
        </View>
      </Modal>
    </>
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
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
  },
  sheet: {
    width: '100%',
    maxWidth: layout.maxContentWidth,
    maxHeight: '80%',
    paddingTop: spacing.lg,
    paddingHorizontal: spacing.lg,
    borderTopLeftRadius: spacing.lg,
    borderTopRightRadius: spacing.lg,
    backgroundColor: colors.surface,
  },
  sheetTitle: { marginBottom: spacing.sm },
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
