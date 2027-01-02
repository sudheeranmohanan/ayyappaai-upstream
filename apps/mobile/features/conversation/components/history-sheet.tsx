import { FlatList, Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { BottomSheet } from '@/components/ui/bottom-sheet';
import { SecondaryButton } from '@/components/ui/button';
import { colors } from '@/design-system/colors';
import { layout, radii, spacing } from '@/design-system/spacing';
import { fontLanguageFor } from '@/i18n/script';
import { useUiLanguage } from '@/i18n/ui-language-context';

import { canRetry, type Conversation } from '../conversation-store';

interface HistorySheetProps {
  visible: boolean;
  onClose: () => void;
  conversations: readonly Conversation[];
  activeId: string | null;
  onOpen: (conversationId: string) => void;
  onNew: () => void;
}

export function HistorySheet({
  visible,
  onClose,
  conversations,
  activeId,
  onOpen,
  onNew,
}: HistorySheetProps) {
  const { t } = useUiLanguage();
  const newChat = t('chat.newChat');
  const empty = t('chat.historyEmpty');
  const incomplete = t('chat.historyIncomplete');

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title={t('chat.history')}
      closeLabel={t('common.close')}
    >
      <SecondaryButton
        label={newChat.text}
        language={newChat.language}
        onPress={() => {
          onNew();
          onClose();
        }}
      />
      <FlatList
        data={conversations}
        keyExtractor={({ id }) => id}
        style={styles.list}
        ListEmptyComponent={
          <AppText color="textSecondary" language={empty.language} style={styles.empty}>
            {empty.text}
          </AppText>
        }
        renderItem={({ item }) => {
          const selected = item.id === activeId;
          const last = item.messages.at(-1);
          const isIncomplete = last?.role === 'assistant' && canRetry(last.status);
          return (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={item.title}
              accessibilityHint={isIncomplete ? incomplete.text : undefined}
              accessibilityState={{ selected }}
              onPress={() => {
                onOpen(item.id);
                onClose();
              }}
              style={({ pressed }) => [styles.row, pressed && styles.pressed]}
            >
              <View style={styles.title}>
                <AppText
                  color={selected ? 'accent' : 'textPrimary'}
                  language={fontLanguageFor(item.title)}
                  numberOfLines={1}
                >
                  {item.title}
                </AppText>
                {isIncomplete && (
                  <AppText variant="caption" color="textSecondary" language={incomplete.language}>
                    {incomplete.text}
                  </AppText>
                )}
              </View>
              {selected && <View style={styles.selectedMark} />}
            </Pressable>
          );
        }}
      />
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  list: { marginTop: spacing.sm },
  empty: { paddingVertical: spacing.md },
  row: {
    minHeight: layout.minTouchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  pressed: { opacity: 0.7 },
  title: { flex: 1 },
  selectedMark: {
    width: spacing.sm,
    height: spacing.sm,
    borderRadius: radii.pill,
    backgroundColor: colors.accent,
  },
});
