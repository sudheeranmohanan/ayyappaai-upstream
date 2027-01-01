import { createContext, use, useMemo, useState, type PropsWithChildren } from 'react';

import type {
  AuthAdapter,
  AuthFailure,
  AuthResult,
  AuthSession,
  ChallengeRequest,
  OtpChallenge,
} from '@/integrations/auth/auth-adapter';
import { createAuthAdapter } from '@/integrations/auth/create-auth-adapter';

import { DEFAULT_COUNTRY, type CountryCode } from './phone';

/** What the user has typed, shared by registration and login. Held in memory only. */
export interface AuthForm {
  fullName: string;
  country: CountryCode;
  phone: string;
}

export interface PendingVerification {
  phoneNumber: string;
  challenge: OtpChallenge;
}

export type AuthOutcome = { ok: true } | { ok: false; reason: AuthFailure };

interface AuthContextValue {
  isMock: boolean;
  session: AuthSession | null;
  form: AuthForm;
  updateForm: (changes: Partial<AuthForm>) => void;
  pending: PendingVerification | null;
  requestCode: (request: ChallengeRequest) => Promise<AuthOutcome>;
  resendCode: () => Promise<AuthOutcome>;
  verifyCode: (code: string) => Promise<AuthOutcome>;
  logout: () => Promise<void>;
}

const emptyForm: AuthForm = { fullName: '', country: DEFAULT_COUNTRY, phone: '' };

const AuthContext = createContext<AuthContextValue | null>(null);

/** Treats an unexpected adapter error as "unavailable" so that it can't sign anyone in. */
async function settle<T>(operation: Promise<AuthResult<T>>): Promise<AuthResult<T>> {
  try {
    return await operation;
  } catch {
    return { ok: false, reason: 'unavailable' };
  }
}

interface AuthProviderProps extends PropsWithChildren {
  /** Replaces the default adapter in tests. */
  adapter?: AuthAdapter;
}

export function AuthProvider({ adapter: providedAdapter, children }: AuthProviderProps) {
  const [adapter] = useState(() => providedAdapter ?? createAuthAdapter());
  const [session, setSession] = useState<AuthSession | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [pending, setPending] = useState<PendingVerification | null>(null);

  const value = useMemo<AuthContextValue>(
    () => ({
      isMock: adapter.isMock,
      session,
      form,
      updateForm: (changes) => setForm((previous) => ({ ...previous, ...changes })),
      pending,

      async requestCode(request) {
        const result = await settle(adapter.requestChallenge(request));
        if (!result.ok) {
          return result;
        }
        setPending({ phoneNumber: request.phoneNumber, challenge: result.value });
        return { ok: true };
      },

      async resendCode() {
        if (!pending) {
          return { ok: false, reason: 'unknownChallenge' };
        }
        const result = await settle(adapter.resendChallenge(pending.challenge.id));
        if (!result.ok) {
          return result;
        }
        setPending({ ...pending, challenge: result.value });
        return { ok: true };
      },

      async verifyCode(code) {
        if (!pending) {
          return { ok: false, reason: 'unknownChallenge' };
        }
        const result = await settle(adapter.verifyChallenge(pending.challenge.id, code));
        if (!result.ok) {
          return result;
        }
        // The route guards in app/_layout.tsx react to the session and open the chat.
        setSession(result.value);
        setPending(null);
        setForm(emptyForm);
        return { ok: true };
      },

      async logout() {
        // Sign out on the device first, so a failing adapter can't keep the user signed in.
        setSession(null);
        setPending(null);
        setForm(emptyForm);
        try {
          await adapter.logout();
        } catch {
          console.warn('The authentication adapter failed to log out.');
        }
      },
    }),
    [adapter, session, form, pending],
  );

  return <AuthContext value={value}>{children}</AuthContext>;
}

export function useAuth(): AuthContextValue {
  const value = use(AuthContext);
  if (!value) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return value;
}
