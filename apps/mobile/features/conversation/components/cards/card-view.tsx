import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { PrimaryButton, SecondaryButton, TextButton } from '@/components/ui/button';
import { DateField } from '@/components/ui/date-field';
import { FormMessage } from '@/components/ui/form-message';
import { colors } from '@/design-system/colors';
import { radii, spacing } from '@/design-system/spacing';
import type { TranslationKey } from '@/i18n/locales/en';
import { fontLanguageFor } from '@/i18n/script';
import { useUiLanguage } from '@/i18n/ui-language-context';
import type { Card, CardResponse } from '@/integrations/conversation/cards';

import {
  findResponseProblem,
  parseIsoDate,
  toIsoDate,
  type CardAvailability,
} from '../../card-rules';
import type { CardState } from '../../conversation-store';
import { CardDetails } from './card-details';
import { CardOptions } from './card-options';

/** Stable functions, so that a card renders again only when its own message changes. */
export interface CardActions {
  onDraft: (messageId: string, cardId: string, draft: string) => void;
  onRespond: (messageId: string, cardId: string, response: CardResponse, text: string) => void;
}

interface CardViewProps {
  messageId: string;
  item: CardState;
  availability: CardAvailability;
  actions: CardActions;
}

/** One card inside a reply. It only collects an answer: the conversation store acts on it. */
export function CardView({ messageId, item, availability, actions }: CardViewProps) {
  const { card, draft, response } = item;
  const { t, uiLanguage } = useUiLanguage();
  const [problem, setProblem] = useState<TranslationKey | null>(null);
  const isOpen = availability === 'open';

  const formatDate = (isoDate: string) =>
    parseIsoDate(isoDate)?.toLocaleDateString(`${uiLanguage}-IN`, {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }) ?? '';

  const changeDraft = (value: string) => {
    setProblem(null);
    actions.onDraft(messageId, card.id, value);
  };

  const submit = (answer: CardResponse) => {
    const found = findResponseProblem(card, answer);
    setProblem(found);
    if (!found) {
      actions.onRespond(messageId, card.id, answer, describe(answer));
    }
  };

  const describe = (answer: CardResponse): string => {
    switch (answer.type) {
      case 'information':
        return card.type === 'information' ? (card.action?.label ?? '') : '';
      case 'selection':
        return card.type === 'selection'
          ? (card.options.find(({ id }) => id === answer.optionId)?.label ?? '')
          : '';
      case 'input':
        return formatDate(answer.value);
      case 'review':
        return t(answer.decision === 'edit' ? 'chat.card.edit' : 'common.continue').text;
      case 'confirmation':
        return t(answer.decision === 'confirm' ? 'chat.card.confirm' : 'chat.card.change').text;
    }
  };

  /** A button with fixed interface text. */
  const action = (key: TranslationKey, answer: CardResponse) => {
    const label = t(key);
    return {
      label: label.text,
      language: label.language,
      disabled: !isOpen,
      onPress: () => submit(answer),
    };
  };

  const renderBody = (content: Card) => {
    switch (content.type) {
      case 'information':
        return (
          <>
            {content.details && <CardDetails details={content.details} />}
            {content.action && !response && (
              <View style={styles.link}>
                <TextButton
                  label={content.action.label}
                  language={fontLanguageFor(content.action.label)}
                  accessibilityHint={
                    content.action.available ? undefined : t('chat.notAvailable').text
                  }
                  disabled={!isOpen || !content.action.available}
                  onPress={() => submit({ type: 'information', actionId: content.action!.id })}
                />
              </View>
            )}
          </>
        );

      case 'selection':
        return (
          <>
            <CardOptions
              label={content.title}
              options={content.options}
              selected={response?.type === 'selection' ? response.optionId : draft}
              disabled={!isOpen}
              onSelect={changeDraft}
            />
            <FormMessage message={problem && t(problem)} />
            {!response && (
              <SecondaryButton
                {...action('chat.card.submit', { type: 'selection', optionId: draft ?? '' })}
              />
            )}
          </>
        );

      case 'input': {
        const value = response?.type === 'input' ? response.value : draft;
        return (
          <>
            <DateField
              label={{ text: content.label, language: fontLanguageFor(content.label) }}
              placeholder={t('chat.card.chooseDate')}
              value={value ? parseIsoDate(value) : null}
              displayValue={{ text: value ? formatDate(value) : '', language: uiLanguage }}
              minimumDate={new Date()}
              error={problem && t(problem)}
              disabled={!isOpen}
              locale={`${uiLanguage}-IN`}
              onChange={(date) => changeDraft(toIsoDate(date))}
            />
            {!response && (
              <SecondaryButton
                {...action('chat.card.submit', { type: 'input', value: draft ?? '' })}
              />
            )}
          </>
        );
      }

      case 'review':
        return (
          <>
            <CardDetails details={content.details} />
            {!response && (
              <View style={styles.buttons}>
                <SecondaryButton
                  {...action('common.continue', { type: 'review', decision: 'continue' })}
                />
                <TextButton {...action('chat.card.edit', { type: 'review', decision: 'edit' })} />
              </View>
            )}
          </>
        );

      case 'confirmation':
        return (
          !response && (
            <View style={styles.buttons}>
              <PrimaryButton
                {...action('chat.card.confirm', { type: 'confirmation', decision: 'confirm' })}
              />
              <TextButton
                {...action('chat.card.change', { type: 'confirmation', decision: 'change' })}
              />
            </View>
          )
        );
    }
  };

  const hasAction = card.type !== 'information' || card.action !== undefined;
  const isUnavailable = card.type === 'information' && card.action?.available === false;
  const footer = response
    ? t('chat.card.answer', { answer: describe(response) })
    : isUnavailable
      ? t('chat.notAvailable')
      : availability === 'expired' && hasAction
        ? t('chat.card.expired')
        : null;

  return (
    <View style={styles.card}>
      <View style={styles.heading}>
        <AppText variant="label" language={fontLanguageFor(card.title)}>
          {card.title}
        </AppText>
        {card.description && (
          <AppText
            variant="caption"
            color="textSecondary"
            language={fontLanguageFor(card.description)}
          >
            {card.description}
          </AppText>
        )}
      </View>
      {renderBody(card)}
      {footer && (
        <AppText variant="caption" color="textSecondary" language={footer.language}>
          {footer.text}
        </AppText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  heading: { gap: spacing.xs },
  buttons: { gap: spacing.xs },
  // Lines the label up with the text above, and keeps the 48 dp touch target.
  link: { alignSelf: 'flex-start', marginLeft: -spacing.sm, marginVertical: -spacing.sm },
});
