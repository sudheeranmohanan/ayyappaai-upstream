import type { AuthAdapter } from './auth-adapter';

const unavailable = async () => ({ ok: false, reason: 'unavailable' }) as const;

/** Fails closed: nobody can sign in while no real integration exists. */
export const unavailableAuthAdapter: AuthAdapter = {
  isMock: false,
  requestChallenge: unavailable,
  resendChallenge: unavailable,
  verifyChallenge: unavailable,
  logout: async () => {},
};
