import type { TranslationKey } from '@/i18n/locales/en';

import { toMobileE164, type CountryCode } from './phone';

export const MAX_NAME_LENGTH = 100;

// Lists what a name can't contain, so letters, vowel signs and the invisible
// joiners used by Indian scripts are all accepted.
const DISALLOWED_IN_NAME = /[0-9<>@#$%^&*_+=[\]{}|\\/:;"!?~`]/;
const HAS_NAME_CHARACTER = /[^\s.,'’()-]/;

export function normalizeName(input: string): string {
  return input.trim().replace(/\s+/g, ' ').normalize('NFC');
}

export function validateName(input: string): TranslationKey | null {
  const name = normalizeName(input);
  if (!name) {
    return 'auth.error.nameRequired';
  }
  return DISALLOWED_IN_NAME.test(name) || !HAS_NAME_CHARACTER.test(name)
    ? 'auth.error.nameInvalid'
    : null;
}

export function validatePhone(input: string, country: CountryCode): TranslationKey | null {
  if (!input.trim()) {
    return 'auth.error.phoneRequired';
  }
  return toMobileE164(input, country) ? null : 'auth.error.phoneInvalid';
}
