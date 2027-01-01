import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { BottomSheet } from '@/components/ui/bottom-sheet';
import { IconButton } from '@/components/ui/icon-button';
import { colors } from '@/design-system/colors';
import { layout, spacing } from '@/design-system/spacing';
import { getTextStyle } from '@/design-system/typography';
import { useFontStatus } from '@/hooks/font-context';
import { useUiLanguage } from '@/i18n/ui-language-context';

const MAX_MESSAGE_LENGTH = 2000;
const attachmentTypes = ['camera', 'gallery', 'document'] as const;

interface ComposerProps {
  value: string;
  onChange: (text: string) => void;
  onSend: () => void;
  onStop: () => void;
  responding: boolean;
}

export function Composer({ value, onChange, onSend, onStop, responding }: ComposerProps) {
  const { t } = useUiLanguage();
  const { isFontReady } = useFontStatus();
  const [attachOpen, setAttachOpen] = useState(false);
  const { fontFamily, fontSize } = getTextStyle('body', 'en', !isFontReady('en'));
  const unavailable = t('chat.attach.unavailable');

  return (
    <View style={styles.composer}>
      <IconButton
        icon="plus"
        label={t('chat.attach').text}
        onPress={() => setAttachOpen(true)}
      />
      <TextInput
        accessibilityLabel={t('chat.messageField').text}
        value={value}
        onChangeText={onChange}
        placeholder={t('chat.composerPlaceholder').text}
        placeholderTextColor={colors.textSecondary}
        selectionColor={colors.accent}
        cursorColor={colors.accent}
        keyboardAppearance="dark"
        multiline
        maxLength={MAX_MESSAGE_LENGTH}
        style={[styles.input, { fontFamily, fontSize }]}
      />
      {/* While a reply arrives the next message can be written, but not sent. */}
      {responding ? (
        <IconButton icon="stop" variant="filled" label={t('chat.stop').text} onPress={onStop} />
      ) : (
        <IconButton
          icon="send"
          variant="filled"
          label={t('chat.send').text}
          disabled={!value.trim()}
          onPress={onSend}
        />
      )}

      <BottomSheet
        visible={attachOpen}
        onClose={() => setAttachOpen(false)}
        title={t('chat.attach')}
        closeLabel={t('common.close')}
      >
        <AppText variant="caption" language={unavailable.language}>
          {unavailable.text}
        </AppText>
        {attachmentTypes.map((type) => {
          const label = t(`chat.attach.${type}`);
          return (
            <View
              key={type}
              accessible
              accessibilityRole="button"
              accessibilityLabel={label.text}
              accessibilityState={{ disabled: true }}
              style={styles.attachment}
            >
              <AppText color="textSecondary" language={label.language}>
                {label.text}
              </AppText>
            </View>
          );
        })}
      </BottomSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  composer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.xs,
    padding: spacing.xs,
    borderRadius: 28,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  input: {
    flex: 1,
    minHeight: layout.minTouchTarget,
    // About five lines. Longer messages scroll inside the field.
    maxHeight: 136,
    paddingHorizontal: spacing.xs,
    paddingTop: 13,
    paddingBottom: 13,
    textAlignVertical: 'center',
    color: colors.textPrimary,
  },
  attachment: { minHeight: layout.minTouchTarget, justifyContent: 'center' },
});
