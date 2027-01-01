import { languages } from '@/i18n/languages';
import { en, type TranslationKey } from '@/i18n/locales/en';
import { translate } from '@/i18n/translate';

describe('translate', () => {
  it('returns text in the requested language when it exists', () => {
    expect(translate('ml', 'welcome.greeting').language).toBe('ml');
  });

  it('falls back to English and reports English as the language', () => {
    expect(translate('ml', 'brand.tagline')).toEqual({
      text: en['brand.tagline'],
      language: 'en',
    });
  });

  it('gives non-empty text for every key in every language', () => {
    const keys = Object.keys(en) as TranslationKey[];
    for (const { code } of languages) {
      for (const key of keys) {
        expect(translate(code, key).text).not.toBe('');
      }
    }
  });

  it('marks every language except English as an unreviewed draft', () => {
    const drafts = languages.filter((l) => l.translationStatus === 'draft').map((l) => l.code);
    expect(drafts).toEqual(['ml', 'ta', 'hi', 'kn', 'te']);
  });
});

describe('placeholders', () => {
  it('are filled in', () => {
    expect(translate('en', 'auth.otp.resendIn', { seconds: 5 }).text).toBe('Resend code in 5s');
  });

  it('match the English text in every translation', () => {
    const placeholders = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort();
    for (const { code } of languages) {
      for (const key of Object.keys(en) as TranslationKey[]) {
        expect([code, key, placeholders(translate(code, key).text)]).toEqual([
          code,
          key,
          placeholders(en[key]),
        ]);
      }
    }
  });
});
