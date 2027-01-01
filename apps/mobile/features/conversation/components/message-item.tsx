import { memo } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { TextButton } from '@/components/ui/button';
import { colors } from '@/design-system/colors';
import { radii, spacing } from '@/design-system/spacing';
import type { TranslationKey } from '@/i18n/locales/en';
import { fontLanguageFor } from '@/i18n/script';
import { useUiLanguage } from '@/i18n/ui-language-context';

import type { AssistantMessage, Message, ReplyStatus, UserMessage } from '../conversation-store';
import { ActionCard } from './action-card';
import { RespondingIndicator } from './responding-indicator';

interface MessageItemProps {
  message: Message;
  /** Only the latest reply can be asked for again. */
  canRetry: boolean;
  onRetry: () => void;
}

/** Memoized, so a streaming reply re-renders only its own row. */
export const MessageItem = memo(function MessageItem({
  message,
  canRetry,
  onRetry,
}: MessageItemProps) {
  return message.role === 'user' ? (
    <UserMessageView message={message} />
  ) : (
    <AssistantMessageView message={message} canRetry={canRetry} onRetry={onRetry} />
  );
});

function UserMessageView({ message }: { message: UserMessage }) {
  const { t } = useUiLanguage();
  return (
    <View style={styles.user}>
      <AppText
        accessibilityLabel={t('chat.youSaid', { text: message.text }).text}
        language={fontLanguageFor(message.text)}
      >
        {message.text}
      </AppText>
    </View>
  );
}

const statusMessages: Partial<Record<ReplyStatus, TranslationKey>> = {
  stopped: 'chat.stopped',
  interrupted: 'chat.error.interrupted',
  unavailable: 'chat.error.unavailable',
};

function AssistantMessageView({
  message,
  canRetry,
  onRetry,
}: Omit<MessageItemProps, 'message'> & { message: AssistantMessage }) {
  const { t } = useUiLanguage();
  const statusKey = statusMessages[message.status];
  const status = statusKey && t(statusKey);
  const retry = t('chat.retry');

  return (
    <View style={styles.assistant}>
      {message.text !== '' && (
        <AppText
          accessibilityLabel={`AyyappaAI: ${message.text}`}
          language={fontLanguageFor(message.text)}
        >
          {message.text.trimEnd()}
        </AppText>
      )}
      {message.status === 'responding' && <RespondingIndicator />}
      {message.cards.map((card) => (
        <ActionCard
          key={card}
          title={t(`chat.card.${card}.title`)}
          description={t(`chat.card.${card}.description`)}
          actionLabel={t(`chat.card.${card}.action`)}
          unavailableLabel={t('chat.notAvailable')}
        />
      ))}
      {status && (
        <View style={styles.status} accessibilityLiveRegion="polite">
          <AppText
            variant="caption"
            color={message.status === 'stopped' ? 'textSecondary' : 'error'}
            language={status.language}
            style={styles.statusText}
          >
            {status.text}
          </AppText>
          {canRetry && (
            <TextButton label={retry.text} language={retry.language} onPress={onRetry} />
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  user: {
    alignSelf: 'flex-end',
    maxWidth: '85%',
    marginBottom: spacing.lg,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    borderRadius: radii.md,
    backgroundColor: colors.surface,
  },
  assistant: { gap: spacing.md, marginBottom: spacing.lg },
  status: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing.sm },
  statusText: { flexShrink: 1 },
});
