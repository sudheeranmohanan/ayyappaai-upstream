import {
  createContext,
  use,
  useEffect,
  useMemo,
  useState,
  type PropsWithChildren,
} from 'react';

import { DEFAULT_UI_LANGUAGE, type UiLanguage } from './languages';
import type { TranslationKey } from './locales/en';
import { translate, type Translation, type TranslationParams } from './translate';
import { loadUiLanguage, saveUiLanguage } from './ui-language-storage';

interface UiLanguageContextValue {
  uiLanguage: UiLanguage;
  setUiLanguage: (language: UiLanguage) => void;
  t: (key: TranslationKey, params?: TranslationParams) => Translation;
}

const UiLanguageContext = createContext<UiLanguageContextValue | null>(null);

interface UiLanguageProviderProps extends PropsWithChildren {
  /** Skips restoring the saved language. */
  initialLanguage?: UiLanguage;
}

/** Holds the interface language and remembers it on this device. */
export function UiLanguageProvider({ initialLanguage, children }: UiLanguageProviderProps) {
  const [uiLanguage, setUiLanguage] = useState<UiLanguage | null>(initialLanguage ?? null);
  const restoring = uiLanguage === null;

  useEffect(() => {
    if (!restoring) {
      return;
    }
    let active = true;
    void loadUiLanguage().then((saved) => {
      if (active) {
        setUiLanguage(saved ?? DEFAULT_UI_LANGUAGE);
      }
    });
    return () => {
      active = false;
    };
  }, [restoring]);

  const value = useMemo<UiLanguageContextValue | null>(
    () =>
      uiLanguage && {
        uiLanguage,
        setUiLanguage: (language) => {
          setUiLanguage(language);
          void saveUiLanguage(language);
        },
        t: (key, params) => translate(uiLanguage, key, params),
      },
    [uiLanguage],
  );

  // The splash screen still covers the app here, so the wrong language never shows.
  return value && <UiLanguageContext value={value}>{children}</UiLanguageContext>;
}

export function useUiLanguage(): UiLanguageContextValue {
  const value = use(UiLanguageContext);
  if (!value) {
    throw new Error('useUiLanguage must be used inside UiLanguageProvider');
  }
  return value;
}
