import type { ComponentRef, Ref } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { colors } from '@/design-system/colors';
import { radii, spacing } from '@/design-system/spacing';

interface OtpInputProps {
  label: string;
  hint?: string;
  length: number;
  value: string;
  onChange: (code: string) => void;
  onSubmit: () => void;
  editable: boolean;
  invalid: boolean;
  ref?: Ref<ComponentRef<typeof TextInput>>;
}

/**
 * One text input laid invisibly over the digit boxes. Compared with one input per
 * digit, paste, SMS autofill, deletion and screen readers work without extra code.
 */
export function OtpInput({
  label,
  hint,
  length,
  value,
  onChange,
  onSubmit,
  editable,
  invalid,
  ref,
}: OtpInputProps) {
  return (
    <View>
      <View
        style={styles.boxes}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        {Array.from({ length }, (_, index) => (
          <View
            key={index}
            style={[
              styles.box,
              index === value.length && styles.current,
              invalid && styles.invalid,
            ]}
          >
            <AppText variant="greeting">{value[index] ?? ''}</AppText>
          </View>
        ))}
      </View>
      <TextInput
        ref={ref}
        accessibilityLabel={label}
        accessibilityHint={hint}
        value={value}
        // No maxLength: it would cut a pasted "12 34" before the space is removed.
        onChangeText={(text) => onChange(text.replace(/\D/g, '').slice(0, length))}
        onSubmitEditing={onSubmit}
        editable={editable}
        autoFocus
        keyboardType="number-pad"
        keyboardAppearance="dark"
        autoComplete="one-time-code"
        textContentType="oneTimeCode"
        returnKeyType="done"
        caretHidden
        selectionColor="transparent"
        underlineColorAndroid="transparent"
        style={[StyleSheet.absoluteFill, styles.input]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  boxes: { flexDirection: 'row', gap: spacing.md },
  box: {
    flex: 1,
    minHeight: 64,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  current: { borderColor: colors.accent },
  invalid: { borderColor: colors.error },
  input: { color: 'transparent', backgroundColor: 'transparent' },
});
