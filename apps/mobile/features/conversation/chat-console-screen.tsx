import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, KeyboardAvoidingView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/ui/app-text';
import { colors } from '@/design-system/colors';
import { layout, spacing } from '@/design-system/spacing';
import { useAuth } from '@/features/authentication/auth-context';
import { useKeyboardVisible } from '@/hooks/use-keyboard-visible';
import { useUiLanguage } from '@/i18n/ui-language-context';
import type { PromptTopic } from '@/integrations/conversation/conversation-adapter';

import type { CardActions } from './components/cards/card-view';
import { ChatHeader } from './components/chat-header';
import { Composer } from './components/composer';
import { HistorySheet } from './components/history-sheet';
import { MessageList, type MessageListHandle } from './components/message-list';
import { OptionsSheet } from './components/options-sheet';
import {
  getActiveConversation,
  isInProgress,
  isResponding,
  type Message,
} from './conversation-store';
import { useConversations } from './use-conversations';

const NO_MESSAGES: readonly Message[] = [];

export function ChatConsoleScreen() {
  const { t } = useUiLanguage();
  const { session, logout } = useAuth();
  const { store, state, isMock, endSession } = useConversations(session?.accountId ?? null);
  const insets = useSafeAreaInsets();
  const keyboardVisible = useKeyboardVisible();
  const listRef = useRef<MessageListHandle>(null);
  const [sheet, setSheet] = useState<'history' | 'options' | null>(null);

  const active = getActiveConversation(state);
  const responding = isResponding(active);
  const mockNotice = t('chat.mockNotice');
  const closeSheet = () => setSheet(null);

  const send = useCallback(
    (text: string, topic?: PromptTopic) => {
      if (store.send(text, topic)) {
        listRef.current?.follow();
      }
    },
    [store],
  );

  const retry = useCallback(() => {
    store.retry();
    listRef.current?.follow();
  }, [store]);

  const respondToCard = useCallback<CardActions['onRespond']>(
    (...answer) => {
      if (store.respondToCard(...answer)) {
        listRef.current?.follow();
      }
    },
    [store],
  );
  const cardActions = useMemo<CardActions>(
    () => ({ onDraft: store.setCardDraft, onRespond: respondToCard }),
    [store, respondToCard],
  );

  // Announced once at the end. Reading every streamed piece aloud would be unusable.
  const last = active?.messages.at(-1);
  const replyId = last?.id;
  const replyStatus = last?.role === 'assistant' ? last.status : null;
  const replyReady = t('chat.replyReady').text;
  const awaitedReplyId = useRef<string | null>(null);
  useEffect(() => {
    if (!replyId) {
      return;
    }
    if (replyStatus && isInProgress(replyStatus)) {
      awaitedReplyId.current = replyId;
    } else if (replyStatus === 'completed' && awaitedReplyId.current === replyId) {
      awaitedReplyId.current = null;
      AccessibilityInfo.announceForAccessibility(replyReady);
    }
  }, [replyId, replyStatus, replyReady]);

  return (
    <KeyboardAvoidingView
      behavior="padding"
      style={[
        styles.screen,
        { paddingTop: insets.top, paddingLeft: insets.left, paddingRight: insets.right },
      ]}
    >
      <ChatHeader
        title={active?.title ?? null}
        onOpenHistory={() => setSheet('history')}
        onOpenOptions={() => setSheet('options')}
      />

      {state.restoring ? (
        <View style={styles.restoring} />
      ) : (
        <MessageList
          key={state.viewId}
          ref={listRef}
          messages={active?.messages ?? NO_MESSAGES}
          responding={responding}
          onPrompt={send}
          onRetry={retry}
          cardActions={cardActions}
        />
      )}

      <View
        style={[
          styles.footer,
          // The keyboard already covers the system navigation bar.
          { paddingBottom: spacing.sm + (keyboardVisible ? 0 : insets.bottom) },
        ]}
      >
        <Composer
          value={state.draft}
          onChange={store.setDraft}
          onSend={() => send(state.draft)}
          onStop={store.stop}
          responding={responding}
        />
        {isMock && (
          <AppText
            variant="caption"
            color="textSecondary"
            align="center"
            language={mockNotice.language}
          >
            {mockNotice.text}
          </AppText>
        )}
      </View>

      <HistorySheet
        visible={sheet === 'history'}
        onClose={closeSheet}
        conversations={state.conversations}
        activeId={state.activeId}
        onOpen={store.open}
        onNew={store.startNew}
      />
      <OptionsSheet
        visible={sheet === 'options'}
        onClose={closeSheet}
        onLogout={() => {
          endSession();
          void logout();
        }}
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  restoring: { flex: 1 },
  footer: {
    width: '100%',
    maxWidth: layout.maxContentWidth,
    alignSelf: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
  },
});
