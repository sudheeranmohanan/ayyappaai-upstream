import type { AuthAdapter, OtpChallenge } from '../auth-adapter';

/** Development assumptions, not production authentication rules. */
export const mockAuthConfig = {
  code: '1234',
  expiryMs: 5 * 60 * 1000,
  resendCooldownMs: 30 * 1000,
  latencyMs: 600,
} as const;

/** FNV-1a. Tells test accounts apart without storing their numbers. Not a security measure. */
function accountIdFor(phoneNumber: string): string {
  let hash = 0x811c9dc5;
  for (const character of phoneNumber) {
    hash = Math.imul(hash ^ character.charCodeAt(0), 0x01000193);
  }
  return `mock-account-${(hash >>> 0).toString(16)}`;
}

/**
 * DEVELOPMENT ONLY. Simulates one-time codes in memory. Sends no SMS, creates no
 * tokens, keeps no personal details and accepts any phone number.
 */
export function createMockAuthAdapter(): AuthAdapter {
  if (!__DEV__ && process.env.EXPO_PUBLIC_INTERNAL_TEST !== 'true') {
    throw new Error('Mock authentication cannot run in a release build.');
  }

  let sequence = 0;
  let active: {
    id: string;
    accountId: string;
    expiresAt: number;
    resendAvailableAt: number;
  } | null = null;

  const delay = () => new Promise<void>((resolve) => setTimeout(resolve, mockAuthConfig.latencyMs));

  const issueChallenge = (accountId: string): OtpChallenge => {
    const now = Date.now();
    sequence += 1;
    active = {
      id: `mock-challenge-${sequence}`,
      accountId,
      expiresAt: now + mockAuthConfig.expiryMs,
      resendAvailableAt: now + mockAuthConfig.resendCooldownMs,
    };
    return {
      id: active.id,
      codeLength: mockAuthConfig.code.length,
      resendAvailableAt: active.resendAvailableAt,
    };
  };

  return {
    isMock: true,

    async requestChallenge({ phoneNumber }) {
      await delay();
      return { ok: true, value: issueChallenge(accountIdFor(phoneNumber)) };
    },

    async resendChallenge(challengeId) {
      await delay();
      if (active?.id !== challengeId) {
        return { ok: false, reason: 'unknownChallenge' };
      }
      if (Date.now() < active.resendAvailableAt) {
        return { ok: false, reason: 'resendTooSoon' };
      }
      return { ok: true, value: issueChallenge(active.accountId) };
    },

    async verifyChallenge(challengeId, code) {
      await delay();
      if (active?.id !== challengeId) {
        return { ok: false, reason: 'unknownChallenge' };
      }
      if (Date.now() >= active.expiresAt) {
        return { ok: false, reason: 'expiredCode' };
      }
      if (code !== mockAuthConfig.code) {
        return { ok: false, reason: 'incorrectCode' };
      }
      const { accountId } = active;
      active = null;
      return { ok: true, value: { isMock: true, accountId } };
    },

    async logout() {
      active = null;
    },
  };
}
