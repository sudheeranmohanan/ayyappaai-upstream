import type { AuthAdapter } from './auth-adapter';
import { unavailableAuthAdapter } from './unavailable-auth-adapter';

/**
 * Picks the authentication adapter once, at startup. The mock needs EXPO_PUBLIC_AUTH_MODE=mock
 * and either a development build or the `internal-test` profile in eas.json, which
 * sets EXPO_PUBLIC_INTERNAL_TEST. Everything else fails closed.
 *
 * These values are fixed when the app is built. Keep the whole condition here, around
 * the `require`, so that other release bundles leave the mock out entirely.
 */
export function createAuthAdapter(): AuthAdapter {
  if (
    (__DEV__ || process.env.EXPO_PUBLIC_INTERNAL_TEST === 'true') &&
    process.env.EXPO_PUBLIC_AUTH_MODE === 'mock'
  ) {
    const { createMockAuthAdapter } =
      require('./mock/mock-auth-adapter') as typeof import('./mock/mock-auth-adapter');
    return createMockAuthAdapter();
  }
  return unavailableAuthAdapter;
}
