/**
 * Frontend boundary for authentication. These are internal presentation types,
 * NOT an AyyappaAI Mobile SDK or Downstream API contract. Once the SDK contract
 * is approved, an SDK-backed adapter will map its models to these types.
 */
export type ChallengePurpose = 'registration' | 'login';

export interface ChallengeRequest {
  purpose: ChallengePurpose;
  /** E.164 format, for example +919876543210. */
  phoneNumber: string;
  /** Registration only. */
  fullName?: string;
}

export interface OtpChallenge {
  id: string;
  codeLength: number;
  /** Epoch milliseconds. */
  resendAvailableAt: number;
}

export interface AuthSession {
  /** True for development sessions, which prove nothing about identity. */
  isMock: boolean;
  /** Opaque. Keeps data stored on this device separate for each account. */
  accountId: string;
}

export type AuthFailure =
  'unavailable' | 'incorrectCode' | 'expiredCode' | 'resendTooSoon' | 'unknownChallenge';

export type AuthResult<T> = { ok: true; value: T } | { ok: false; reason: AuthFailure };

export interface AuthAdapter {
  readonly isMock: boolean;
  requestChallenge(request: ChallengeRequest): Promise<AuthResult<OtpChallenge>>;
  /** Replaces the challenge; codes for the old one stop working. */
  resendChallenge(challengeId: string): Promise<AuthResult<OtpChallenge>>;
  verifyChallenge(challengeId: string, code: string): Promise<AuthResult<AuthSession>>;
  logout(): Promise<void>;
}
