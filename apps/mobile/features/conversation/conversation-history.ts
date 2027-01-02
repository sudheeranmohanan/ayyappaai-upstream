import type { Card, CardResponse } from '@/integrations/conversation/cards';
import type { LocalHistory } from '@/integrations/conversation/conversation-adapter';

import { parseIsoDate } from './card-rules';
import type {
  CardState,
  Conversation,
  ConversationStore,
  Message,
  ReplyStatus,
  SavedConversations,
} from './conversation-store';

/** Change this when the saved shape changes. Other versions are ignored. */
const SNAPSHOT_VERSION = 1;
/** Android can't read back a stored value over 2 MB. Indian scripts take 3 bytes a letter. */
const MAX_SNAPSHOT_LENGTH = 400_000;
export const SAVE_INTERVAL_MS = 1000;

interface Snapshot extends SavedConversations {
  version: typeof SNAPSHOT_VERSION;
}

/** Keeps the most recent conversations that fit. */
export function createSnapshot(
  { conversations, activeId }: SavedConversations,
  maxLength = MAX_SNAPSHOT_LENGTH,
): Snapshot {
  let remaining = maxLength;
  const kept: Conversation[] = [];
  for (const conversation of conversations) {
    let start = conversation.messages.length;
    while (start > 0) {
      const { length } = JSON.stringify(conversation.messages[start - 1]);
      if (length > remaining) {
        break;
      }
      remaining -= length;
      start -= 1;
    }
    if (start === 0) {
      kept.push(conversation);
      continue;
    }
    // Only the newest conversation is worth keeping in part.
    if (kept.length === 0) {
      kept.push({ ...conversation, messages: conversation.messages.slice(start) });
    }
    break;
  }
  return { version: SNAPSHOT_VERSION, activeId, conversations: kept };
}

type Fields = Record<string, unknown>;

const isObject = (value: unknown): value is Fields => typeof value === 'object' && value !== null;
const isText = (value: unknown): value is string => typeof value === 'string';
const isTextOrMissing = (value: unknown) => value === undefined || isText(value);
const isListOf = (value: unknown, isItem: (item: unknown) => boolean) =>
  Array.isArray(value) && value.every(isItem);

const isDetail = (value: unknown) => isObject(value) && isText(value.label) && isText(value.value);
const isOption = (value: unknown) => isObject(value) && isText(value.id) && isText(value.label);

function isCard(value: unknown): value is Card {
  if (
    !isObject(value) ||
    !isText(value.id) ||
    !isText(value.title) ||
    !isTextOrMissing(value.description)
  ) {
    return false;
  }
  switch (value.type) {
    case 'information':
      return (
        (value.details === undefined || isListOf(value.details, isDetail)) &&
        (value.action === undefined || isOption(value.action))
      );
    case 'selection':
      return isListOf(value.options, isOption);
    case 'input':
      return value.input === 'date' && isText(value.label);
    case 'review':
      return isListOf(value.details, isDetail);
    case 'confirmation':
      return true;
    default:
      return false;
  }
}

function isResponse(value: unknown): value is CardResponse {
  if (!isObject(value)) {
    return false;
  }
  switch (value.type) {
    case 'information':
      return isText(value.actionId);
    case 'selection':
      return isText(value.optionId);
    case 'input':
      return isText(value.value) && parseIsoDate(value.value) !== null;
    case 'review':
      return value.decision === 'edit' || value.decision === 'continue';
    case 'confirmation':
      return value.decision === 'confirm' || value.decision === 'change';
    default:
      return false;
  }
}

const isCardState = (value: unknown): value is CardState =>
  isObject(value) &&
  isCard(value.card) &&
  isTextOrMissing(value.draft) &&
  (value.response === undefined ||
    (isResponse(value.response) && value.response.type === value.card.type));

const isInteraction = (value: unknown) =>
  isObject(value) && isText(value.id) && isText(value.cardId) && isResponse(value.response);

const statuses: Record<ReplyStatus, true> = {
  submitting: true,
  responding: true,
  completed: true,
  cancelled: true,
  interrupted: true,
  timeout: true,
  failed: true,
  rejected: true,
  unavailable: true,
};

function isMessage(value: unknown): value is Message {
  if (!isObject(value) || !isText(value.id) || !isText(value.text)) {
    return false;
  }
  return value.role === 'user'
    ? isTextOrMissing(value.topic) &&
        (value.interaction === undefined || isInteraction(value.interaction))
    : value.role === 'assistant' &&
        isListOf(value.cards, isCardState) &&
        isText(value.status) &&
        Object.hasOwn(statuses, value.status) &&
        Number.isInteger(value.attempt);
}

const isConversation = (value: unknown): value is Conversation =>
  isObject(value) &&
  isText(value.id) &&
  isText(value.title) &&
  isListOf(value.messages, isMessage) &&
  (value.messages as unknown[]).length > 0;

/** No reply survives a restart, so one that was still arriving was interrupted. */
function endReply(message: Message): Message {
  return message.role === 'assistant' &&
    (message.status === 'submitting' || message.status === 'responding')
    ? { ...message, status: 'interrupted' }
    : message;
}

/**
 * Reads a snapshot without trusting it. A damaged conversation is left out, and the
 * others are kept. Returns null when nothing can be used.
 */
export function readSnapshot(data: unknown): SavedConversations | null {
  if (!isObject(data) || data.version !== SNAPSHOT_VERSION || !Array.isArray(data.conversations)) {
    return null;
  }
  const seen = new Set<string>();
  const conversations = data.conversations.filter(isConversation).filter((conversation) => {
    const ids = [conversation.id, ...conversation.messages.map(({ id }) => id)];
    const unique = new Set(ids).size === ids.length && !ids.some((id) => seen.has(id));
    ids.forEach((id) => seen.add(id));
    return unique;
  });
  return {
    conversations: conversations.map((conversation) => ({
      ...conversation,
      messages: conversation.messages.map(endReply),
    })),
    activeId: isText(data.activeId) ? data.activeId : null,
  };
}

export interface HistorySync {
  /** Saves now, for example because the app is leaving the screen. */
  flush: () => void;
  /** Stops saving and leaves what was saved. */
  stop: () => void;
  /** Stops saving and deletes what was saved. */
  clear: () => void;
}

/** Restores an account's conversations into the store, then keeps them saved. */
export function startHistorySync(
  store: ConversationStore,
  history: LocalHistory,
  accountId: string,
): HistorySync {
  let stopped = false;
  let timer: ReturnType<typeof setTimeout> | null = null;
  let unsubscribe = () => {};
  let saved: SavedConversations | null = null;

  const stopTimer = () => {
    if (timer) {
      clearTimeout(timer);
      timer = null;
    }
  };

  const hasChanges = () => {
    const { conversations, activeId } = store.getState();
    return saved !== null && (saved.conversations !== conversations || saved.activeId !== activeId);
  };

  const flush = () => {
    stopTimer();
    if (!stopped && hasChanges()) {
      saved = store.getState();
      void history.save(accountId, createSnapshot(saved));
    }
  };

  const stop = () => {
    stopped = true;
    stopTimer();
    unsubscribe();
  };

  void history.load(accountId).then((data) => {
    if (stopped) {
      return;
    }
    store.restore(readSnapshot(data));
    saved = store.getState();
    unsubscribe = store.subscribe(() => {
      // At most once per interval, because a streaming reply changes constantly.
      if (!timer && hasChanges()) {
        timer = setTimeout(flush, SAVE_INTERVAL_MS);
      }
    });
  });

  return {
    flush,
    stop,
    clear() {
      stop();
      void history.clear();
    },
  };
}
