import { useRef, type Ref, useImperativeHandle } from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { Icon } from '@/components/ui/icon';
import { colors } from '@/design-system/colors';
import { layout, radii, spacing } from '@/design-system/spacing';
import { useReducedMotion } from '@/hooks/use-reduced-motion';
import { useUiLanguage } from '@/i18n/ui-language-context';
import type { PromptTopic } from '@/integrations/conversation/conversation-adapter';

import type { Message } from '../conversation-store';
import { useFollowScroll } from '../use-follow-scroll';
import type { CardActions } from './cards/card-view';
import { MessageItem } from './message-item';
import { WelcomePanel } from './welcome-panel';

export interface MessageListHandle {
  /** Keeps the end in view from now on. */
  follow: () => void;
}

interface MessageListProps {
  messages: readonly Message[];
  responding: boolean;
  onPrompt: (text: string, topic: PromptTopic) => void;
  onRetry: () => void;
  cardActions: CardActions;
  ref?: Ref<MessageListHandle>;
}

/** Mount a new one for each conversation, because it remembers the scroll position. */
export function MessageList({
  messages,
  responding,
  onPrompt,
  onRetry,
  cardActions,
  ref,
}: MessageListProps) {
  const { t } = useUiLanguage();
  const reducedMotion = useReducedMotion();
  const listRef = useRef<FlatList<Message>>(null);
  const { hasUnseen, follow, jumpToLatest, onLastRowLayout, listProps } = useFollowScroll({
    listRef,
    latest: messages.at(-1),
    responding,
    startAtEnd: messages.length > 0,
    animated: !reducedMotion,
  });
  const jump = t('chat.jumpToLatest');
  const lastId = messages.at(-1)?.id;

  useImperativeHandle(ref, () => ({ follow }));

  return (
    <View style={styles.container}>
      <FlatList
        ref={listRef}
        testID="message-list"
        data={messages}
        keyExtractor={({ id }) => id}
        renderItem={({ item }) => (
          <View onLayout={item.id === lastId ? onLastRowLayout : undefined}>
            <MessageItem
              message={item}
              isLatest={item.id === lastId}
              onRetry={onRetry}
              cardActions={cardActions}
            />
          </View>
        )}
        ListHeaderComponent={<WelcomePanel onPrompt={onPrompt} disabled={responding} />}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        contentContainerStyle={styles.content}
        {...listProps}
      />
      {hasUnseen && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={jump.text}
          onPress={jumpToLatest}
          style={({ pressed }) => [styles.jump, pressed && styles.pressed]}
        >
          <AppText variant="caption" language={jump.language}>
            {jump.text}
          </AppText>
          <Icon name="down" color="accent" />
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: {
    width: '100%',
    maxWidth: layout.maxContentWidth,
    alignSelf: 'center',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
  },
  jump: {
    position: 'absolute',
    bottom: spacing.sm,
    alignSelf: 'center',
    minHeight: layout.minTouchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  pressed: { opacity: 0.7 },
});
