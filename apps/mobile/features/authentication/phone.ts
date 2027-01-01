import {
  getCountries,
  getCountryCallingCode,
  parsePhoneNumberFromString,
  type CountryCode,
} from 'libphonenumber-js/mobile';

import { countryNames } from './country-names';

export type { CountryCode };

export interface Country {
  code: CountryCode;
  /** English name. */
  name: string;
  /** For example "+91". */
  dialCode: string;
}

export const DEFAULT_COUNTRY: CountryCode = 'IN';

export function getCountry(code: CountryCode): Country {
  return {
    code,
    name: countryNames[code] ?? code,
    dialCode: `+${getCountryCallingCode(code)}`,
  };
}

export const countries: readonly Country[] = getCountries()
  .map(getCountry)
  .sort((a, b) => a.name.localeCompare(b.name));

/** Lets "cote" find "Côte d’Ivoire". */
function fold(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

/** Matches country names, dialing codes with or without "+", and ISO codes. */
export function searchCountries(query: string): readonly Country[] {
  const term = fold(query.trim());
  if (!term) {
    return countries;
  }
  const digits = term.replace(/^\+/, '');
  return countries.filter(
    ({ code, name, dialCode }) =>
      fold(name).includes(term) ||
      code.toLowerCase() === term ||
      (/^\d+$/.test(digits) && dialCode.slice(1).startsWith(digits)),
  );
}

/** Returns the E.164 number, or null if it isn't a mobile number for the country. */
export function toMobileE164(input: string, country: CountryCode): string | null {
  const parsed = parsePhoneNumberFromString(input, country);
  if (!parsed?.isValid() || parsed.countryCallingCode !== getCountryCallingCode(country)) {
    return null;
  }
  return parsed.number;
}

export function formatPhoneNumber(e164: string): string {
  return parsePhoneNumberFromString(e164)?.formatInternational() ?? e164;
}
