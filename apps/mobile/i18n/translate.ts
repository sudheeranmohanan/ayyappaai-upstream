import { DEFAULT_UI_LANGUAGE, type UiLanguage } from './languages';
import { en, type Catalog, type TranslationKey } from './locales/en';
import { hi } from './locales/hi';
import { kn } from './locales/kn';
import { ml } from './locales/ml';
import { ta } from './locales/ta';
import { te } from './locales/te';

const catalogs: Record<UiLanguage, Catalog> = { en, ml, ta, hi, kn, te };

export interface Translation {
  text: string;
  /** Language of `text`. Differs from the requested language after a fallback. */
  language: UiLanguage;
}

/** Looks up a key, falling back to English when the catalog has no entry. */
export function translate(language: UiLanguage, key: TranslationKey): Translation {
  const text = catalogs[language][key];
  return text ? { text, language } : { text: en[key], language: DEFAULT_UI_LANGUAGE };
}
