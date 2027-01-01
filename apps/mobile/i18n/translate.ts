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

export type TranslationParams = Record<string, string | number>;

/**
 * Looks up a key, falling back to English when the catalog has no entry, and
 * replaces `{name}` placeholders with `params.name`.
 */
export function translate(
  language: UiLanguage,
  key: TranslationKey,
  params: TranslationParams = {},
): Translation {
  const localized = catalogs[language][key];
  const template = localized || en[key];
  return {
    text: template.replace(/\{(\w+)\}/g, (match, name: string) => String(params[name] ?? match)),
    language: localized ? language : DEFAULT_UI_LANGUAGE,
  };
}
