import { DEFAULT_UI_LANGUAGE, type UiLanguage } from './languages';

const scripts: readonly [RegExp, UiLanguage][] = [
  [/[\u0900-\u097f]/, 'hi'],
  [/[\u0b80-\u0bff]/, 'ta'],
  [/[\u0c00-\u0c7f]/, 'te'],
  [/[\u0c80-\u0cff]/, 'kn'],
  [/[\u0d00-\u0d7f]/, 'ml'],
];

/**
 * Chooses the font and line height for text the user or assistant wrote. It looks at
 * the script, not the language, and has no effect on the interface language.
 */
export function fontLanguageFor(text: string): UiLanguage {
  return scripts.find(([pattern]) => pattern.test(text))?.[1] ?? DEFAULT_UI_LANGUAGE;
}
