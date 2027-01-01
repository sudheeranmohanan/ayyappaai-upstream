import type {
  CardKind,
  ConversationAdapter,
  PromptTopic,
  ReplyFailure,
  ReplyResult,
} from '@/integrations/conversation/conversation-adapter';

import { createReplyBuffer } from './reply-buffer';

export interface UserMessage {
  id: string;
  role: 'user';
  text: string;
  topic?: PromptTopic;
}

export type ReplyStatus = 'responding' | 'complete' | 'stopped' | ReplyFailure;

export interface AssistantMessage {
  id: string;
  role: 'assistant';
  text: string;
  cards: readonly CardKind[];
  status: ReplyStatus;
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
}

export interface ConversationStore {
  getState: () => ConversationState;
  subscribe: (listener: () => void) => () => void;
  setDraft: (text: string) => void;
  /** Returns false if the message is empty or a reply is still in progress. */
  send: (text: string, topic?: PromptTopic) => boolean;
  /** Ends the active conversation's reply and keeps the text received so far. */
  stop: () => void;
  /** Asks again for the active conversation's last reply. */
  retry: () => void;
  startNew: () => void;
  open: (conversationId: string) => void;
  setReducedMotion: (reduced: boolean) => void;
  /** Ends every reply in progress. */
  dispose: () => void;
}

const NEW_CONVERSATION = 'new';

export function getActiveConversation(state: ConversationState): Conversation | null {
  return state.conversations.find(({ id }) => id === state.activeId) ?? null;
}

export function isResponding(conversation: Conversation | null): boolean {
  const last = conversation?.messages.at(-1);
  return last?.role === 'assistant' && last.status === 'responding';
}

/**
 * Conversation state for one signed-in session. It lives in memory only, so it ends
 * with the session and nothing a pilgrim types is written to the device.
 *
 * A plain store rather than React state: each call sees the result of the one before
 * it, so a double tap can't send twice.
 */
export function createConversationStore(adapter: ConversationAdapter): ConversationStore {
  let state: ConversationState = { conversations: [], activeId: null, viewId: 0, draft: '' };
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

  const requestReply = async (conversationId: string, replyId: string, question: UserMessage) => {
    const controller = new AbortController();
    const buffer = createReplyBuffer(
      (text) => updateReply(conversationId, replyId, (reply) => ({ text: reply.text + text })),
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
      finish('stopped');
      controller.abort();
    });

    let result: ReplyResult;
    try {
      result = await adapter.reply(
        { conversationId, replyId, text: question.text, topic: question.topic },
        (event) => {
          if (finished) {
            return;
          }
          if (event.type === 'text') {
            buffer.push(event.text);
          } else {
            buffer.flush();
            updateReply(conversationId, replyId, ({ cards }) => ({ cards: [...cards, event.card] }));
          }
        },
        controller.signal,
      );
    } catch {
      result = { ok: false, reason: 'interrupted' };
    }
    finish(result.ok ? 'complete' : result.reason);
  };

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
      if (!text.trim() || isResponding(active)) {
        return false;
      }
      const question: UserMessage = { id: nextId('message'), role: 'user', text, topic };
      const reply: AssistantMessage = {
        id: nextId('message'),
        role: 'assistant',
        text: '',
        cards: [],
        status: 'responding',
      };
      const conversation: Conversation = {
        id: active?.id ?? nextId('conversation'),
        title: active?.title ?? text.trim().replace(/\s+/g, ' '),
        messages: [...(active?.messages ?? []), question, reply],
      };
      if (!active) {
        drafts.delete(NEW_CONVERSATION);
      }
      setState({
        conversations: [
          conversation,
          ...state.conversations.filter(({ id }) => id !== conversation.id),
        ],
        activeId: conversation.id,
        // A suggested prompt leaves whatever the user was typing alone.
        draft: topic ? state.draft : '',
      });
      void requestReply(conversation.id, reply.id, question);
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
        reply.status === 'responding' ||
        reply.status === 'complete'
      ) {
        return;
      }
      updateReply(active.id, reply.id, () => ({ text: '', cards: [], status: 'responding' }));
      void requestReply(active.id, reply.id, question);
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

    dispose: () => [...activeReplies.values()].forEach((stop) => stop()),
  };
}
