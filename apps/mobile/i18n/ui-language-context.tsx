import { createContext, use, useMemo, useState, type PropsWithChildren } from 'react';

import { DEFAULT_UI_LANGUAGE, type UiLanguage } from './languages';
import type { TranslationKey } from './locales/en';
import { translate, type Translation } from './translate';

interface UiLanguageContextValue {
  uiLanguage: UiLanguage;
  setUiLanguage: (language: UiLanguage) => void;
  t: (key: TranslationKey) => Translation;
}

const UiLanguageContext = createContext<UiLanguageContextValue | null>(null);

interface UiLanguageProviderProps extends PropsWithChildren {
  initialLanguage?: UiLanguage;
}

/** Holds the interface language for this session. It is not saved between launches yet. */
export function UiLanguageProvider({
  initialLanguage = DEFAULT_UI_LANGUAGE,
  children,
}: UiLanguageProviderProps) {
  const [uiLanguage, setUiLanguage] = useState<UiLanguage>(initialLanguage);
  const value = useMemo(
    () => ({
      uiLanguage,
      setUiLanguage,
      t: (key: TranslationKey) => translate(uiLanguage, key),
    }),
    [uiLanguage],
  );
  return <UiLanguageContext value={value}>{children}</UiLanguageContext>;
}

export function useUiLanguage(): UiLanguageContextValue {
  const value = use(UiLanguageContext);
  if (!value) {
    throw new Error('useUiLanguage must be used inside UiLanguageProvider');
  }
  return value;
}
