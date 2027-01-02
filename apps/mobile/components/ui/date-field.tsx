import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { useState } from 'react';
import { Keyboard, Platform, Pressable, StyleSheet, View } from 'react-native';

import { colors } from '@/design-system/colors';
import { layout, radii, spacing } from '@/design-system/spacing';
import type { Translation } from '@/i18n/translate';

import { AppText } from './app-text';
import { FormMessage } from './form-message';

interface DateFieldProps {
  label: Translation;
  /** Shown while there is no date. */
  placeholder: Translation;
  value: Date | null;
  /** The date as the user should read it. */
  displayValue: Translation;
  minimumDate: Date;
  error?: Translation | null;
  disabled?: boolean;
  /** iOS only. Android's calendar uses the phone's language. */
  locale: string;
  onChange: (date: Date) => void;
}

/** Opens the phone's own calendar: a dialog on Android, and below the field on iOS. */
export function DateField({
  label,
  placeholder,
  value,
  displayValue,
  minimumDate,
  error,
  disabled = false,
  locale,
  onChange,
}: DateFieldProps) {
  const [expanded, setExpanded] = useState(false);
  const shown = value ? displayValue : placeholder;
  const picker = {
    mode: 'date',
    value: value ?? minimumDate,
    minimumDate,
    onValueChange: (_event: unknown, date: Date) => onChange(date),
  } as const;

  const open = () => {
    Keyboard.dismiss();
    if (Platform.OS === 'android') {
      DateTimePickerAndroid.open(picker);
    } else {
      setExpanded(!expanded);
      // The iOS calendar marks a day as soon as it opens, so that day has to count.
      if (!expanded && !value) {
        onChange(minimumDate);
      }
    }
  };

  return (
    <View style={styles.container}>
      <AppText
        variant="caption"
        color="textSecondary"
        language={label.language}
        // The button carries the same label, so reading this too would repeat it.
        accessibilityElementsHidden
        importantForAccessibility="no"
      >
        {label.text}
      </AppText>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label.text}
        accessibilityValue={{ text: shown.text }}
        accessibilityHint={error?.text}
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPress={open}
        style={({ pressed }) => [styles.box, !!error && styles.invalid, pressed && styles.pressed]}
      >
        <AppText color={value ? 'textPrimary' : 'textSecondary'} language={shown.language}>
          {shown.text}
        </AppText>
      </Pressable>
      {expanded && !disabled && (
        <DateTimePicker
          {...picker}
          display="inline"
          themeVariant="dark"
          accentColor={colors.accent}
          locale={locale}
        />
      )}
      <FormMessage message={error ?? null} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.xs },
  box: {
    minHeight: layout.buttonHeight,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
  },
  invalid: { borderColor: colors.error },
  pressed: { opacity: 0.7 },
});
