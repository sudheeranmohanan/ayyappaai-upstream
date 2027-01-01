import type { TranslationKey } from '@/i18n/locales/en';
import type { AuthFailure } from '@/integrations/auth/auth-adapter';

export const authFailureMessages: Record<AuthFailure, TranslationKey> = {
  unavailable: 'auth.error.unavailable',
  incorrectCode: 'auth.error.incorrectCode',
  expiredCode: 'auth.error.expiredCode',
  resendTooSoon: 'auth.error.resendTooSoon',
  unknownChallenge: 'auth.error.expiredCode',
};
