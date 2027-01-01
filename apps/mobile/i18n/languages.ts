/**
 * Languages for the app's interface text only. The language a pilgrim uses to
 * talk with the assistant is a separate setting and must not be derived from this.
 */
export type UiLanguage = 'en' | 'ml' | 'ta' | 'hi' | 'kn' | 'te';

export const DEFAULT_UI_LANGUAGE: UiLanguage = 'en';

export interface LanguageInfo {
  code: UiLanguage;
  englishName: string;
  nativeName: string;
  /** Change to 'reviewed' only after a fluent speaker has approved the catalog. */
  translationStatus: 'reviewed' | 'draft';
}

export const languages: readonly LanguageInfo[] = [
  { code: 'en', englishName: 'English', nativeName: 'English', translationStatus: 'reviewed' },
  { code: 'ml', englishName: 'Malayalam', nativeName: 'മലയാളം', translationStatus: 'draft' },
  { code: 'ta', englishName: 'Tamil', nativeName: 'தமிழ்', translationStatus: 'draft' },
  { code: 'hi', englishName: 'Hindi', nativeName: 'हिन्दी', translationStatus: 'draft' },
  { code: 'kn', englishName: 'Kannada', nativeName: 'ಕನ್ನಡ', translationStatus: 'draft' },
  { code: 'te', englishName: 'Telugu', nativeName: 'తెలుగు', translationStatus: 'draft' },
];

export function isDraftLanguage(code: UiLanguage): boolean {
  return languages.some((l) => l.code === code && l.translationStatus === 'draft');
}
