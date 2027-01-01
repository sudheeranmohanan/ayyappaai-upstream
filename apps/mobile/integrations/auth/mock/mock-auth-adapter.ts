import type { AuthAdapter, OtpChallenge } from '../auth-adapter';

/** Development assumptions, not production authentication rules. */
export const mockAuthConfig = {
  code: '1234',
  expiryMs: 5 * 60 * 1000,
  resendCooldownMs: 30 * 1000,
  latencyMs: 600,
} as const;

/**
 * DEVELOPMENT ONLY. Simulates one-time codes in memory. Sends no SMS, creates no
 * tokens, keeps no personal details and accepts any phone number.
 */
export function createMockAuthAdapter(): AuthAdapter {
  if (!__DEV__) {
    throw new Error('Mock authentication cannot run in a release build.');
  }

  let sequence = 0;
  let active: { id: string; expiresAt: number; resendAvailableAt: number } | null = null;

  const delay = () => new Promise<void>((resolve) => setTimeout(resolve, mockAuthConfig.latencyMs));

  const issueChallenge = (): OtpChallenge => {
    const now = Date.now();
    sequence += 1;
    active = {
      id: `mock-challenge-${sequence}`,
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

    async requestChallenge() {
      await delay();
      return { ok: true, value: issueChallenge() };
    },

    async resendChallenge(challengeId) {
      await delay();
      if (active?.id !== challengeId) {
        return { ok: false, reason: 'unknownChallenge' };
      }
      if (Date.now() < active.resendAvailableAt) {
        return { ok: false, reason: 'resendTooSoon' };
      }
      return { ok: true, value: issueChallenge() };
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
      active = null;
      return { ok: true, value: { isMock: true } };
    },

    async logout() {
      active = null;
    },
  };
}
