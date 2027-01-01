import type { AuthAdapter } from './auth-adapter';
import { unavailableAuthAdapter } from './unavailable-auth-adapter';

/**
 * Picks the authentication adapter once, at startup. The mock needs both a
 * development build and EXPO_PUBLIC_AUTH_MODE=mock. Everything else fails closed.
 *
 * `__DEV__` is a compile-time `false` in release bundles. Keep the `require`
 * inside this branch so that the mock is left out of them entirely.
 */
export function createAuthAdapter(): AuthAdapter {
  if (__DEV__ && process.env.EXPO_PUBLIC_AUTH_MODE === 'mock') {
    const { createMockAuthAdapter } =
      require('./mock/mock-auth-adapter') as typeof import('./mock/mock-auth-adapter');
    return createMockAuthAdapter();
  }
  return unavailableAuthAdapter;
}
