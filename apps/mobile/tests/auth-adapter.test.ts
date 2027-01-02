import type { AuthAdapter } from '@/integrations/auth/auth-adapter';
import { createAuthAdapter } from '@/integrations/auth/create-auth-adapter';
import { createMockAuthAdapter, mockAuthConfig } from '@/integrations/auth/mock/mock-auth-adapter';

const request = { purpose: 'login', phoneNumber: '+919876543210' } as const;
const globals = globalThis as unknown as { __DEV__: boolean };

beforeEach(() => jest.useFakeTimers());
afterEach(() => {
  jest.useRealTimers();
  globals.__DEV__ = true;
  delete process.env.EXPO_PUBLIC_AUTH_MODE;
});

async function finish<T>(operation: Promise<T>): Promise<T> {
  await jest.advanceTimersByTimeAsync(mockAuthConfig.latencyMs);
  return operation;
}

async function challenge(adapter: AuthAdapter) {
  const result = await finish(adapter.requestChallenge(request));
  if (!result.ok) {
    throw new Error(result.reason);
  }
  return result.value;
}

describe('mock adapter', () => {
  it('accepts the development code once', async () => {
    const adapter = createMockAuthAdapter();
    const { id } = await challenge(adapter);
    expect(await finish(adapter.verifyChallenge(id, mockAuthConfig.code))).toEqual({
      ok: true,
      value: { isMock: true, accountId: expect.stringMatching(/^mock-account-/) },
    });
    expect(await finish(adapter.verifyChallenge(id, mockAuthConfig.code))).toEqual({
      ok: false,
      reason: 'unknownChallenge',
    });
  });

  it('tells accounts apart without revealing the number', async () => {
    const accountFor = async (phoneNumber: string) => {
      const adapter = createMockAuthAdapter();
      const issued = await finish(adapter.requestChallenge({ purpose: 'login', phoneNumber }));
      const result =
        issued.ok && (await finish(adapter.verifyChallenge(issued.value.id, mockAuthConfig.code)));
      return result && result.ok ? result.value.accountId : null;
    };
    const first = await accountFor('+919876543210');
    expect(await accountFor('+919876543210')).toBe(first);
    expect(await accountFor('+919123456780')).not.toBe(first);
    expect(first).not.toContain('9876543210');
  });

  it('rejects a wrong code but keeps the challenge usable', async () => {
    const adapter = createMockAuthAdapter();
    const { id } = await challenge(adapter);
    expect(await finish(adapter.verifyChallenge(id, '0000'))).toEqual({
      ok: false,
      reason: 'incorrectCode',
    });
    expect((await finish(adapter.verifyChallenge(id, mockAuthConfig.code))).ok).toBe(true);
  });

  it('rejects the right code after five minutes', async () => {
    const adapter = createMockAuthAdapter();
    const { id } = await challenge(adapter);
    await jest.advanceTimersByTimeAsync(5 * 60 * 1000);
    expect(await finish(adapter.verifyChallenge(id, mockAuthConfig.code))).toEqual({
      ok: false,
      reason: 'expiredCode',
    });
  });

  it('enforces the resend cooldown, then replaces the challenge', async () => {
    const adapter = createMockAuthAdapter();
    const first = await challenge(adapter);
    expect(await finish(adapter.resendChallenge(first.id))).toEqual({
      ok: false,
      reason: 'resendTooSoon',
    });
    await jest.advanceTimersByTimeAsync(30 * 1000);
    const second = await finish(adapter.resendChallenge(first.id));
    expect(second.ok && second.value.id).not.toBe(first.id);
    expect(await finish(adapter.verifyChallenge(first.id, mockAuthConfig.code))).toEqual({
      ok: false,
      reason: 'unknownChallenge',
    });
  });
});

describe('adapter selection', () => {
  it('uses the mock only in a development build that asks for it', () => {
    process.env.EXPO_PUBLIC_AUTH_MODE = 'mock';
    expect(createAuthAdapter().isMock).toBe(true);
  });

  it('fails closed in development when mock mode is not set', () => {
    expect(createAuthAdapter().isMock).toBe(false);
  });

  it('fails closed in a release build even when mock mode is set', async () => {
    process.env.EXPO_PUBLIC_AUTH_MODE = 'mock';
    globals.__DEV__ = false;
    const adapter = createAuthAdapter();
    const unavailable = { ok: false, reason: 'unavailable' };
    expect(adapter.isMock).toBe(false);
    expect(await adapter.requestChallenge(request)).toEqual(unavailable);
    expect(await adapter.resendChallenge('any')).toEqual(unavailable);
    expect(await adapter.verifyChallenge('any', mockAuthConfig.code)).toEqual(unavailable);
  });

  it('refuses to construct the mock directly in a release build', () => {
    globals.__DEV__ = false;
    expect(() => createMockAuthAdapter()).toThrow('release build');
  });
});
