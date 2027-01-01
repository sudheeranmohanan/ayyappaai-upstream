import type { ConversationAdapter } from './conversation-adapter';

/** Fails closed: there are no replies while no real integration exists. */
export const unavailableConversationAdapter: ConversationAdapter = {
  isMock: false,
  reply: async () => ({ ok: false, reason: 'unavailable' }),
};
