import type { ConversationAdapter } from './conversation-adapter';
import { unavailableConversationAdapter } from './unavailable-conversation-adapter';

/**
 * Picks the conversation adapter. The mock needs EXPO_PUBLIC_CHAT_MODE=mock
 * and either a development build or the `internal-test` profile in eas.json, which
 * sets EXPO_PUBLIC_INTERNAL_TEST. Everything else fails closed.
 *
 * These values are fixed when the app is built. Keep the whole condition here, around
 * the `require`, so that other release bundles leave the mock out entirely.
 */
export function createConversationAdapter(): ConversationAdapter {
  if (
    (__DEV__ || process.env.EXPO_PUBLIC_INTERNAL_TEST === 'true') &&
    process.env.EXPO_PUBLIC_CHAT_MODE === 'mock'
  ) {
    const { createMockConversationAdapter } =
      require('./mock/mock-conversation-adapter') as typeof import('./mock/mock-conversation-adapter');
    return createMockConversationAdapter();
  }
  return unavailableConversationAdapter;
}
