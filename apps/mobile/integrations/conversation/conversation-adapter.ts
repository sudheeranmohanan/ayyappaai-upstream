import type { Card, CardInteraction } from './cards';

/**
 * Frontend boundary for assistant replies. These are internal presentation types,
 * NOT an AyyappaAI Mobile SDK or Downstream API contract. Once the SDK contract is
 * approved, an SDK-backed adapter will map its events to these types.
 */
export type PromptTopic = 'plan' | 'about' | 'group' | 'prepare';

/** Answers given on this conversation's cards, by card ID. The latest answer wins. */
export type ConversationContext = Readonly<Record<string, string>>;

export interface ReplyRequest {
  conversationId: string;
  /** Identifies the reply. A retry uses the same ID. */
  replyId: string;
  /** 1 for the first request, then one more for each retry. */
  attempt: number;
  text: string;
  /** Set when the user tapped a suggested prompt, whatever language it was shown in. */
  topic?: PromptTopic;
  /** Set when the user answered a card. `text` then describes the answer. */
  interaction?: CardInteraction;
  /**
   * For the development mock only. Downstream will own the real conversation context,
   * so an SDK adapter should not need this.
   */
  context: ConversationContext;
}

export type ReplyEvent =
  /** The next piece of text, to be added to what came before. Any size. */
  { type: 'text'; text: string } | { type: 'card'; card: Card };

export type ReplyFailure =
  /** The connection was lost. */
  | 'interrupted'
  | 'timeout'
  /** A temporary problem. */
  | 'failed'
  /** Asking again won't help. */
  | 'rejected'
  /** No assistant is connected. */
  | 'unavailable';

export type ReplyResult = { ok: true } | { ok: false; reason: ReplyFailure };

/**
 * Keeps one account's conversations on this device. Neither method rejects: a storage
 * problem must not stop the conversation.
 */
export interface LocalHistory {
  /** Null when there is nothing for this account. The data is not validated. */
  load(accountId: string): Promise<unknown>;
  /** Replaces whatever was kept, including for another account. */
  save(accountId: string, snapshot: object): Promise<void>;
  clear(): Promise<void>;
}

export interface ConversationAdapter {
  readonly isMock: boolean;
  /** Null when conversations must not be written to this device. */
  readonly localHistory: LocalHistory | null;
  /** Settles when the reply ends. After `signal` aborts, events are ignored. */
  reply(
    request: ReplyRequest,
    onEvent: (event: ReplyEvent) => void,
    signal: AbortSignal,
  ): Promise<ReplyResult>;
}
