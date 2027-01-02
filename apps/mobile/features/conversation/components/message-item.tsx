import { memo } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { TextButton } from '@/components/ui/button';
import { colors } from '@/design-system/colors';
import { radii, spacing } from '@/design-system/spacing';
import type { TranslationKey } from '@/i18n/locales/en';
import { fontLanguageFor } from '@/i18n/script';
import { useUiLanguage } from '@/i18n/ui-language-context';

import { getCardAvailability } from '../card-rules';
import {
  canRetry,
  isInProgress,
  type AssistantMessage,
  type Message,
  type ReplyStatus,
  type UserMessage,
} from '../conversation-store';
import { CardView, type CardActions } from './cards/card-view';
import { MessageText } from './message-text';
import { RespondingIndicator } from './responding-indicator';

interface MessageItemProps {
  message: Message;
  /** Only the latest reply can be asked for again, or have its cards answered. */
  isLatest: boolean;
  onRetry: () => void;
  cardActions: CardActions;
}

/** Memoized, so a streaming reply re-renders only its own row. */
export const MessageItem = memo(function MessageItem({ message, ...rest }: MessageItemProps) {
  return message.role === 'user' ? (
    <UserMessageView message={message} />
  ) : (
    <AssistantMessageView message={message} {...rest} />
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
  cancelled: 'chat.stopped',
  interrupted: 'chat.error.interrupted',
  timeout: 'chat.error.timeout',
  failed: 'chat.error.failed',
  rejected: 'chat.error.rejected',
  unavailable: 'chat.error.unavailable',
};

function AssistantMessageView({
  message,
  isLatest,
  onRetry,
  cardActions,
}: Omit<MessageItemProps, 'message'> & { message: AssistantMessage }) {
  const { t } = useUiLanguage();
  const statusKey = statusMessages[message.status];
  const status = statusKey && t(statusKey);
  const retry = t('chat.retry');

  return (
    <View style={styles.assistant}>
      {message.text !== '' && <MessageText text={message.text} />}
      {isInProgress(message.status) && <RespondingIndicator />}
      {message.cards.map((item) => (
        <CardView
          key={item.card.id}
          messageId={message.id}
          item={item}
          availability={getCardAvailability(item, message, isLatest)}
          actions={cardActions}
        />
      ))}
      {status && (
        <View style={styles.status} accessibilityLiveRegion="polite">
          <AppText
            variant="caption"
            color={message.status === 'cancelled' ? 'textSecondary' : 'error'}
            language={status.language}
            style={styles.statusText}
          >
            {status.text}
          </AppText>
          {isLatest && canRetry(message.status) && (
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
