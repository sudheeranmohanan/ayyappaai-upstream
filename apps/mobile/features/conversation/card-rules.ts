import type { TranslationKey } from '@/i18n/locales/en';
import type { Card, CardResponse } from '@/integrations/conversation/cards';
import type { ConversationContext } from '@/integrations/conversation/conversation-adapter';

import type { AssistantMessage, CardState, Message } from './conversation-store';

/** YYYY-MM-DD for the date on the user's own calendar. */
export function toIsoDate(date: Date): string {
  const pad = (value: number, length: number) => String(value).padStart(length, '0');
  return `${pad(date.getFullYear(), 4)}-${pad(date.getMonth() + 1, 2)}-${pad(date.getDate(), 2)}`;
}

/** Null unless `text` is a real date in the form YYYY-MM-DD. */
export function parseIsoDate(text: string): Date | null {
  const match = text.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) {
    return null;
  }
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  // JavaScript turns 31 February into 3 March.
  return toIsoDate(date) === text ? date : null;
}

/** What to tell the user when an answer can't be submitted. Null when it can. */
export function findResponseProblem(card: Card, response: CardResponse): TranslationKey | null {
  if (card.type === 'selection' && response.type === 'selection') {
    return card.options.some(({ id }) => id === response.optionId)
      ? null
      : 'chat.card.error.optionRequired';
  }
  if (card.type === 'input' && response.type === 'input') {
    if (!parseIsoDate(response.value)) {
      return 'chat.card.error.dateRequired';
    }
    // ISO dates sort as text.
    return response.value < toIsoDate(new Date()) ? 'chat.card.error.datePast' : null;
  }
  if (card.type === 'information' && response.type === 'information') {
    return card.action?.available && card.action.id === response.actionId
      ? null
      : 'chat.notAvailable';
  }
  return card.type === response.type ? null : 'chat.notAvailable';
}

export type CardAvailability =
  | 'open'
  /** The reply that holds it is still arriving. */
  | 'waiting'
  | 'answered'
  /** The conversation moved on without an answer. */
  | 'expired';

export function getCardAvailability(
  item: CardState,
  message: AssistantMessage,
  isLatest: boolean,
): CardAvailability {
  if (item.response) {
    return 'answered';
  }
  if (!isLatest) {
    return 'expired';
  }
  switch (message.status) {
    case 'completed':
      return 'open';
    case 'submitting':
    case 'responding':
      return 'waiting';
    default:
      return 'expired';
  }
}

/**
 * The choices made on a conversation's cards. Worked out from its own messages instead
 * of being stored separately, so it can't leak into another conversation or account.
 */
export function getConversationContext(messages: readonly Message[]): ConversationContext {
  const context: Record<string, string> = {};
  for (const message of messages) {
    if (message.role === 'user' && message.interaction) {
      const { cardId, response } = message.interaction;
      if (response.type === 'selection') {
        context[cardId] = response.optionId;
      } else if (response.type === 'input') {
        context[cardId] = response.value;
      }
    }
  }
  return context;
}
