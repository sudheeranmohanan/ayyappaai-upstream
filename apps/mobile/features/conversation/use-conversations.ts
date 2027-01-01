import { useEffect, useState, useSyncExternalStore } from 'react';

import { useReducedMotion } from '@/hooks/use-reduced-motion';
import { createConversationAdapter } from '@/integrations/conversation/create-conversation-adapter';

import { createConversationStore } from './conversation-store';

/**
 * Conversations for the signed-in session. Logging out removes the chat screen, which
 * discards them, so the next person to sign in starts with none.
 */
export function useConversations() {
  const [adapter] = useState(createConversationAdapter);
  const [store] = useState(() => createConversationStore(adapter));
  const state = useSyncExternalStore(store.subscribe, store.getState);
  const reducedMotion = useReducedMotion();

  useEffect(() => store.setReducedMotion(reducedMotion), [store, reducedMotion]);
  useEffect(() => () => store.dispose(), [store]);

  return { store, state, isMock: adapter.isMock };
}
