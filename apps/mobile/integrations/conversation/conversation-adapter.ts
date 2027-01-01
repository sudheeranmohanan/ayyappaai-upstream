/**
 * Frontend boundary for assistant replies. These are internal presentation types,
 * NOT an AyyappaAI Mobile SDK or Downstream API contract. Once the SDK contract is
 * approved, an SDK-backed adapter will map its events to these types.
 */
export type PromptTopic = 'plan' | 'about' | 'group' | 'prepare';

export type CardKind = 'trip' | 'group' | 'information';

export interface ReplyRequest {
  conversationId: string;
  /** Identifies the reply. A retry uses the same ID. */
  replyId: string;
  text: string;
  /** Set when the user tapped a suggested prompt, whatever language it was shown in. */
  topic?: PromptTopic;
}

export type ReplyEvent =
  /** The next piece of text, to be added to what came before. Any size. */
  { type: 'text'; text: string } | { type: 'card'; card: CardKind };

export type ReplyFailure = 'unavailable' | 'interrupted';

export type ReplyResult = { ok: true } | { ok: false; reason: ReplyFailure };

export interface ConversationAdapter {
  readonly isMock: boolean;
  /** Settles when the reply ends. After `signal` aborts, events are ignored. */
  reply(
    request: ReplyRequest,
    onEvent: (event: ReplyEvent) => void,
    signal: AbortSignal,
  ): Promise<ReplyResult>;
}
