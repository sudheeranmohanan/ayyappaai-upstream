import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { AppState } from 'react-native';

import { useReducedMotion } from '@/hooks/use-reduced-motion';
import { createConversationAdapter } from '@/integrations/conversation/create-conversation-adapter';

import { startHistorySync, type HistorySync } from './conversation-history';
import { createConversationStore } from './conversation-store';

/**
 * Conversations for the signed-in account. Logging out removes the chat screen and
 * what was saved, so the next person to sign in starts with none.
 */
export function useConversations(accountId: string | null) {
  const [adapter] = useState(createConversationAdapter);
  const localHistory = accountId === null ? null : adapter.localHistory;
  const [store] = useState(() =>
    createConversationStore(adapter, { restoring: localHistory !== null }),
  );
  const sync = useRef<HistorySync | null>(null);
  const state = useSyncExternalStore(store.subscribe, store.getState);
  const reducedMotion = useReducedMotion();

  useEffect(() => store.setReducedMotion(reducedMotion), [store, reducedMotion]);
  useEffect(() => () => store.dispose(), [store]);

  useEffect(() => {
    if (!localHistory || accountId === null) {
      return;
    }
    const current = startHistorySync(store, localHistory, accountId);
    sync.current = current;
    const subscription = AppState.addEventListener('change', (appState) => {
      if (appState !== 'active') {
        current.flush();
      }
    });
    return () => {
      subscription.remove();
      current.stop();
    };
  }, [store, localHistory, accountId]);

  /** Call when logging out. */
  const endSession = () => {
    store.dispose();
    sync.current?.clear();
  };

  return { store, state, isMock: adapter.isMock, endSession };
}
