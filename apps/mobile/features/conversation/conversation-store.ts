import type { Card, CardInteraction, CardResponse } from '@/integrations/conversation/cards';
import type {
  ConversationAdapter,
  PromptTopic,
  ReplyFailure,
  ReplyResult,
} from '@/integrations/conversation/conversation-adapter';

import { findResponseProblem, getConversationContext } from './card-rules';
import { createReplyBuffer } from './reply-buffer';

export interface UserMessage {
  id: string;
  role: 'user';
  text: string;
  topic?: PromptTopic;
  /** Set when this message is an answer to a card. */
  interaction?: CardInteraction;
}

/** Before the first reply a conversation is idle, which needs no status of its own. */
export type ReplyStatus =
  /** Sent, and nothing has arrived yet. */
  | 'submitting'
  | 'responding'
  | 'completed'
  /** Stopped by the user. */
  | 'cancelled'
  | ReplyFailure;

export interface CardState {
  card: Card;
  /** Chosen or entered, but not submitted. */
  draft?: string;
  /** Once set, it never changes, so an answer can't be given twice. */
  response?: CardResponse;
}

export interface AssistantMessage {
  id: string;
  role: 'assistant';
  text: string;
  cards: readonly CardState[];
  status: ReplyStatus;
  /** How many times this reply has been asked for. */
  attempt: number;
}

export type Message = UserMessage | AssistantMessage;

export interface Conversation {
  id: string;
  /** The first thing the user said. */
  title: string;
  messages: readonly Message[];
}

export interface ConversationState {
  /** Most recently used first. A conversation is listed once it has a message. */
  conversations: readonly Conversation[];
  /** Null while a new conversation has no messages. */
  activeId: string | null;
  /** Changes when the user opens another conversation, not when a new one gets its ID. */
  viewId: number;
  draft: string;
  /** Saved conversations are still loading, so nothing can be sent yet. */
  restoring: boolean;
}

export type SavedConversations = Pick<ConversationState, 'conversations' | 'activeId'>;

export interface ConversationStore {
  getState: () => ConversationState;
  subscribe: (listener: () => void) => () => void;
  setDraft: (text: string) => void;
  /** Returns false if the message is empty or a reply is still in progress. */
  send: (text: string, topic?: PromptTopic) => boolean;
  /** Keeps a choice that hasn't been submitted. */
  setCardDraft: (messageId: string, cardId: string, draft: string) => void;
  /**
   * Answers a card in the active conversation's latest reply. `text` is the answer in
   * words. Returns false if the answer isn't valid or the card can't be answered.
   */
  respondToCard: (
    messageId: string,
    cardId: string,
    response: CardResponse,
    text: string,
  ) => boolean;
  /** Ends the active conversation's reply and keeps the text received so far. */
  stop: () => void;
  /** Asks again for the active conversation's last reply. */
  retry: () => void;
  startNew: () => void;
  open: (conversationId: string) => void;
  setReducedMotion: (reduced: boolean) => void;
  /** Finishes restoring. Call once, with null if nothing was saved. */
  restore: (saved: SavedConversations | null) => void;
  /** Ends every reply in progress. */
  dispose: () => void;
}

const NEW_CONVERSATION = 'new';

export function getActiveConversation(state: ConversationState): Conversation | null {
  return state.conversations.find(({ id }) => id === state.activeId) ?? null;
}

export function isResponding(conversation: Conversation | null): boolean {
  const last = conversation?.messages.at(-1);
  return last?.role === 'assistant' && isInProgress(last.status);
}

export function isInProgress(status: ReplyStatus): boolean {
  return status === 'submitting' || status === 'responding';
}

export function canRetry(status: ReplyStatus): boolean {
  return !isInProgress(status) && status !== 'completed' && status !== 'rejected';
}

interface ConversationStoreOptions {
  /** True when `restore` will be called. */
  restoring?: boolean;
}

/**
 * Conversation state for one signed-in session. The store itself writes nothing to the
 * device; see `conversation-history.ts`.
 *
 * A plain store rather than React state: each call sees the result of the one before
 * it, so a double tap can't send twice.
 */
export function createConversationStore(
  adapter: ConversationAdapter,
  { restoring = false }: ConversationStoreOptions = {},
): ConversationStore {
  let state: ConversationState = {
    conversations: [],
    activeId: null,
    viewId: 0,
    draft: '',
    restoring,
  };
  let reducedMotion = false;
  let sequence = 0;
  const listeners = new Set<() => void>();
  /** Unsent text of the conversations that aren't open. */
  const drafts = new Map<string, string>();
  /** Stops a conversation's reply, by conversation ID. */
  const activeReplies = new Map<string, () => void>();

  const nextId = (prefix: string) => `${prefix}-${(sequence += 1)}`;

  const setState = (changes: Partial<ConversationState>) => {
    state = { ...state, ...changes };
    listeners.forEach((listener) => listener());
  };

  const updateReply = (
    conversationId: string,
    replyId: string,
    update: (reply: AssistantMessage) => Partial<AssistantMessage>,
  ) => {
    setState({
      conversations: state.conversations.map((conversation) =>
        conversation.id !== conversationId
          ? conversation
          : {
              ...conversation,
              messages: conversation.messages.map((message) =>
                message.id === replyId && message.role === 'assistant'
                  ? { ...message, ...update(message) }
                  : message,
              ),
            },
      ),
    });
  };

  const requestReply = async (
    conversation: Conversation,
    reply: AssistantMessage,
    question: UserMessage,
  ) => {
    const conversationId = conversation.id;
    const replyId = reply.id;
    const controller = new AbortController();
    const buffer = createReplyBuffer(
      (text) =>
        updateReply(conversationId, replyId, (current) => ({
          text: current.text + text,
          status: 'responding',
        })),
      () => reducedMotion,
    );
    let finished = false;
    const finish = (status: ReplyStatus) => {
      if (finished) {
        return;
      }
      finished = true;
      activeReplies.delete(conversationId);
      buffer.flush();
      updateReply(conversationId, replyId, () => ({ status }));
    };
    activeReplies.set(conversationId, () => {
      finish('cancelled');
      controller.abort();
    });

    let result: ReplyResult;
    try {
      result = await adapter.reply(
        {
          conversationId,
          replyId,
          attempt: reply.attempt,
          text: question.text,
          topic: question.topic,
          interaction: question.interaction,
          context: getConversationContext(conversation.messages),
        },
        (event) => {
          if (finished) {
            return;
          }
          if (event.type === 'text') {
            buffer.push(event.text);
          } else {
            buffer.flush();
            updateReply(conversationId, replyId, ({ cards }) => ({
              cards: [...cards, { card: event.card }],
              status: 'responding',
            }));
          }
        },
        controller.signal,
      );
    } catch {
      result = { ok: false, reason: 'interrupted' };
    }
    finish(result.ok ? 'completed' : result.reason);
  };

  /** Adds a message and its empty reply, then asks for the reply. */
  const ask = (
    active: Conversation | null,
    question: Omit<UserMessage, 'id' | 'role'>,
    draft: string,
  ) => {
    const message: UserMessage = { ...question, id: nextId('message'), role: 'user' };
    const reply: AssistantMessage = {
      id: nextId('message'),
      role: 'assistant',
      text: '',
      cards: [],
      status: 'submitting',
      attempt: 1,
    };
    const conversation: Conversation = {
      id: active?.id ?? nextId('conversation'),
      title: active?.title ?? question.text.trim().replace(/\s+/g, ' '),
      messages: [...(active?.messages ?? []), message, reply],
    };
    setState({
      conversations: [
        conversation,
        ...state.conversations.filter(({ id }) => id !== conversation.id),
      ],
      activeId: conversation.id,
      draft,
    });
    void requestReply(conversation, reply, message);
  };

  /** The card, if it can be answered now. Older cards expire when the conversation moves on. */
  const findOpenCard = (messageId: string, cardId: string) => {
    const conversation = getActiveConversation(state);
    const message = conversation?.messages.at(-1);
    if (
      !conversation ||
      message?.role !== 'assistant' ||
      message.id !== messageId ||
      message.status !== 'completed'
    ) {
      return null;
    }
    const item = message.cards.find(({ card }) => card.id === cardId);
    return item && !item.response ? { conversation, message, item } : null;
  };

  const updateCard = (
    conversationId: string,
    messageId: string,
    cardId: string,
    changes: Partial<CardState>,
  ) =>
    updateReply(conversationId, messageId, ({ cards }) => ({
      cards: cards.map((item) => (item.card.id === cardId ? { ...item, ...changes } : item)),
    }));

  const switchTo = (activeId: string | null) => {
    if (activeId === state.activeId) {
      return;
    }
    drafts.set(state.activeId ?? NEW_CONVERSATION, state.draft);
    setState({
      activeId,
      viewId: state.viewId + 1,
      draft: drafts.get(activeId ?? NEW_CONVERSATION) ?? '',
    });
  };

  return {
    getState: () => state,

    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },

    setDraft: (draft) => setState({ draft }),

    send(text, topic) {
      const active = getActiveConversation(state);
      if (state.restoring || !text.trim() || isResponding(active)) {
        return false;
      }
      if (!active) {
        drafts.delete(NEW_CONVERSATION);
      }
      // A suggested prompt leaves whatever the user was typing alone.
      ask(active, { text, topic }, topic ? state.draft : '');
      return true;
    },

    setCardDraft(messageId, cardId, draft) {
      const open = findOpenCard(messageId, cardId);
      if (open) {
        updateCard(open.conversation.id, messageId, cardId, { draft });
      }
    },

    respondToCard(messageId, cardId, response, text) {
      const open = findOpenCard(messageId, cardId);
      if (!open || findResponseProblem(open.item.card, response)) {
        return false;
      }
      updateCard(open.conversation.id, messageId, cardId, { response });
      ask(
        getActiveConversation(state),
        { text, interaction: { id: `${messageId}:${cardId}`, cardId, response } },
        state.draft,
      );
      return true;
    },

    stop() {
      if (state.activeId) {
        activeReplies.get(state.activeId)?.();
      }
    },

    retry() {
      const active = getActiveConversation(state);
      const reply = active?.messages.at(-1);
      const question = active?.messages.at(-2);
      if (
        !active ||
        reply?.role !== 'assistant' ||
        question?.role !== 'user' ||
        !canRetry(reply.status)
      ) {
        return;
      }
      // The new attempt replaces the incomplete text, in the same message.
      const next: AssistantMessage = {
        ...reply,
        text: '',
        cards: [],
        status: 'submitting',
        attempt: reply.attempt + 1,
      };
      updateReply(active.id, reply.id, () => next);
      void requestReply(active, next, question);
    },

    startNew: () => switchTo(null),

    open(conversationId) {
      if (state.conversations.some(({ id }) => id === conversationId)) {
        switchTo(conversationId);
      }
    },

    setReducedMotion(reduced) {
      reducedMotion = reduced;
    },

    restore(saved) {
      if (!state.restoring) {
        return;
      }
      const conversations = saved?.conversations ?? [];
      // New IDs continue after the restored ones, so they stay unique.
      for (const id of conversations.flatMap((c) => [c.id, ...c.messages.map((m) => m.id)])) {
        sequence = Math.max(sequence, Number(id.split('-').at(-1)) || 0);
      }
      setState({
        conversations,
        activeId: conversations.some(({ id }) => id === saved?.activeId) ? saved!.activeId : null,
        viewId: state.viewId + 1,
        restoring: false,
      });
    },

    dispose: () => [...activeReplies.values()].forEach((stop) => stop()),
  };
}
