import AsyncStorage from '@react-native-async-storage/async-storage';

import type { LocalHistory } from '../conversation-adapter';

export const MOCK_HISTORY_KEY = 'ayyappaai.mockConversations';

/**
 * DEVELOPMENT ONLY. Keeps sample conversations so that restarting the app can be
 * tested. The storage is not encrypted, so real conversations must never use it.
 *
 * There is one slot on the device. Another account signing in empties it.
 */
export function createMockLocalHistory(): LocalHistory {
  // One at a time, so a save that is still running can't undo a later clear.
  let last: Promise<unknown> = Promise.resolve();
  const inOrder = <T>(operation: () => Promise<T>, fallback: T): Promise<T> => {
    const result = last.then(operation).catch(() => {
      console.warn('The sample conversations could not be read or saved.');
      return fallback;
    });
    last = result;
    return result;
  };

  return {
    load: (accountId) =>
      inOrder<unknown>(async () => {
        const saved = await AsyncStorage.getItem(MOCK_HISTORY_KEY);
        if (saved === null) {
          return null;
        }
        try {
          const entry = JSON.parse(saved);
          if (entry?.accountId === accountId) {
            return entry.snapshot;
          }
        } catch {
          // Damaged data is removed below.
        }
        await AsyncStorage.removeItem(MOCK_HISTORY_KEY);
        return null;
      }, null),

    save: (accountId, snapshot) =>
      inOrder(
        () => AsyncStorage.setItem(MOCK_HISTORY_KEY, JSON.stringify({ accountId, snapshot })),
        undefined,
      ),

    clear: () => inOrder(() => AsyncStorage.removeItem(MOCK_HISTORY_KEY), undefined),
  };
}
