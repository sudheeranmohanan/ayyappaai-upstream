import { useState } from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { BottomSheet } from '@/components/ui/bottom-sheet';
import { TextField } from '@/components/ui/text-field';
import { colors } from '@/design-system/colors';
import { layout, radii, spacing } from '@/design-system/spacing';
import { useUiLanguage } from '@/i18n/ui-language-context';

import { getCountry, searchCountries, type CountryCode } from './phone';

interface CountryPickerProps {
  selected: CountryCode;
  onSelect: (country: CountryCode) => void;
  disabled?: boolean;
}

export function CountryPicker({ selected, onSelect, disabled }: CountryPickerProps) {
  const { t } = useUiLanguage();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const current = getCountry(selected);
  const title = t('auth.field.countryCode');
  const empty = t('auth.country.empty');

  const close = () => {
    setOpen(false);
    setQuery('');
  };

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${title.text}: ${current.name} ${current.dialCode}`}
        accessibilityState={{ expanded: open, disabled: !!disabled }}
        disabled={disabled}
        onPress={() => setOpen(true)}
        style={({ pressed }) => [styles.trigger, pressed && styles.pressed]}
      >
        <AppText>{`${current.code} ${current.dialCode}`}</AppText>
      </Pressable>

      <BottomSheet visible={open} onClose={close} title={title} closeLabel={t('common.close')}>
        <TextField
          label={t('auth.country.search')}
          value={query}
          onChangeText={setQuery}
          autoCorrect={false}
          autoCapitalize="none"
        />
        <FlatList
          data={searchCountries(query)}
          keyExtractor={({ code }) => code}
          keyboardShouldPersistTaps="handled"
          accessibilityRole="radiogroup"
          style={styles.list}
          ListEmptyComponent={
            <AppText color="textSecondary" language={empty.language} style={styles.empty}>
              {empty.text}
            </AppText>
          }
          renderItem={({ item }) => {
            const checked = item.code === selected;
            return (
              <Pressable
                accessibilityRole="radio"
                accessibilityLabel={`${item.name} ${item.dialCode}`}
                accessibilityState={{ checked }}
                onPress={() => {
                  onSelect(item.code);
                  close();
                }}
                style={({ pressed }) => [styles.option, pressed && styles.pressed]}
              >
                <AppText color={checked ? 'accent' : 'textPrimary'} style={styles.name}>
                  {item.name}
                </AppText>
                <AppText color="textSecondary">{item.dialCode}</AppText>
                {checked && <View style={styles.selectedMark} />}
              </Pressable>
            );
          }}
        />
      </BottomSheet>
    </>
  );
}

const styles = StyleSheet.create({
  trigger: {
    minHeight: layout.minTouchTarget,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    borderRightWidth: 1,
    borderRightColor: colors.border,
  },
  pressed: { opacity: 0.7 },
  list: { marginTop: spacing.sm },
  empty: { paddingVertical: spacing.md },
  option: {
    minHeight: layout.minTouchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm,
  },
  name: { flex: 1 },
  selectedMark: {
    width: spacing.sm,
    height: spacing.sm,
    borderRadius: radii.pill,
    backgroundColor: colors.accent,
  },
});
