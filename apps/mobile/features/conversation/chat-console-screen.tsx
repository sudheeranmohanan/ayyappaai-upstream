import { useCallback, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, KeyboardAvoidingView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/ui/app-text';
import { colors } from '@/design-system/colors';
import { layout, spacing } from '@/design-system/spacing';
import { useAuth } from '@/features/authentication/auth-context';
import { useKeyboardVisible } from '@/hooks/use-keyboard-visible';
import { useUiLanguage } from '@/i18n/ui-language-context';
import type { PromptTopic } from '@/integrations/conversation/conversation-adapter';

import { ChatHeader } from './components/chat-header';
import { Composer } from './components/composer';
import { HistorySheet } from './components/history-sheet';
import { MessageList, type MessageListHandle } from './components/message-list';
import { OptionsSheet } from './components/options-sheet';
import { getActiveConversation, isResponding } from './conversation-store';
import { useConversations } from './use-conversations';

export function ChatConsoleScreen() {
  const { t } = useUiLanguage();
  const { logout } = useAuth();
  const { store, state, isMock } = useConversations();
  const insets = useSafeAreaInsets();
  const keyboardVisible = useKeyboardVisible();
  const listRef = useRef<MessageListHandle>(null);
  const [sheet, setSheet] = useState<'history' | 'options' | null>(null);

  const active = getActiveConversation(state);
  const responding = isResponding(active);
  const mockNotice = t('chat.mockNotice');
  const closeSheet = () => setSheet(null);

  const send = (text: string, topic?: PromptTopic) => {
    if (store.send(text, topic)) {
      listRef.current?.follow();
    }
  };

  const retry = useCallback(() => {
    store.retry();
    listRef.current?.follow();
  }, [store]);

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
    if (replyStatus === 'responding') {
      awaitedReplyId.current = replyId;
    } else if (replyStatus === 'complete' && awaitedReplyId.current === replyId) {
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

      <MessageList
        key={state.viewId}
        ref={listRef}
        messages={active?.messages ?? []}
        responding={responding}
        onPrompt={send}
        onRetry={retry}
      />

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
        onLogout={() => void logout()}
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  footer: {
    width: '100%',
    maxWidth: layout.maxContentWidth,
    alignSelf: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
  },
});
