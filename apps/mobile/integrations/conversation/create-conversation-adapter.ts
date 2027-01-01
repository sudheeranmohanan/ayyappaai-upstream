import type { ConversationAdapter } from './conversation-adapter';
import { unavailableConversationAdapter } from './unavailable-conversation-adapter';

/**
 * Picks the conversation adapter. The mock needs both a development build and
 * EXPO_PUBLIC_CHAT_MODE=mock. Everything else fails closed.
 *
 * `__DEV__` is a compile-time `false` in release bundles. Keep the `require`
 * inside this branch so that the mock is left out of them entirely.
 */
export function createConversationAdapter(): ConversationAdapter {
  if (__DEV__ && process.env.EXPO_PUBLIC_CHAT_MODE === 'mock') {
    const { createMockConversationAdapter } =
      require('./mock/mock-conversation-adapter') as typeof import('./mock/mock-conversation-adapter');
    return createMockConversationAdapter();
  }
  return unavailableConversationAdapter;
}
