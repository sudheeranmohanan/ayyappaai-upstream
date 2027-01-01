import { DMSans_400Regular } from '@expo-google-fonts/dm-sans/400Regular';
import { DMSans_600SemiBold } from '@expo-google-fonts/dm-sans/600SemiBold';
import { Manrope_600SemiBold } from '@expo-google-fonts/manrope/600SemiBold';
import { Manrope_700Bold } from '@expo-google-fonts/manrope/700Bold';
import { NotoSansDevanagari_400Regular } from '@expo-google-fonts/noto-sans-devanagari/400Regular';
import { NotoSansDevanagari_600SemiBold } from '@expo-google-fonts/noto-sans-devanagari/600SemiBold';
import { NotoSansKannada_400Regular } from '@expo-google-fonts/noto-sans-kannada/400Regular';
import { NotoSansKannada_600SemiBold } from '@expo-google-fonts/noto-sans-kannada/600SemiBold';
import { NotoSansMalayalam_400Regular } from '@expo-google-fonts/noto-sans-malayalam/400Regular';
import { NotoSansMalayalam_600SemiBold } from '@expo-google-fonts/noto-sans-malayalam/600SemiBold';
import { NotoSansTamil_400Regular } from '@expo-google-fonts/noto-sans-tamil/400Regular';
import { NotoSansTamil_600SemiBold } from '@expo-google-fonts/noto-sans-tamil/600SemiBold';
import { NotoSansTelugu_400Regular } from '@expo-google-fonts/noto-sans-telugu/400Regular';
import { NotoSansTelugu_600SemiBold } from '@expo-google-fonts/noto-sans-telugu/600SemiBold';
import { loadAsync, type FontSource } from 'expo-font';
import {
  createContext,
  use,
  useEffect,
  useMemo,
  useState,
  type PropsWithChildren,
} from 'react';

import { DEFAULT_UI_LANGUAGE, type UiLanguage } from '@/i18n/languages';
import { useUiLanguage } from '@/i18n/ui-language-context';

const fontSources: Record<UiLanguage, Record<string, FontSource>> = {
  en: { Manrope_600SemiBold, Manrope_700Bold, DMSans_400Regular, DMSans_600SemiBold },
  ml: { NotoSansMalayalam_400Regular, NotoSansMalayalam_600SemiBold },
  ta: { NotoSansTamil_400Regular, NotoSansTamil_600SemiBold },
  hi: { NotoSansDevanagari_400Regular, NotoSansDevanagari_600SemiBold },
  kn: { NotoSansKannada_400Regular, NotoSansKannada_600SemiBold },
  te: { NotoSansTelugu_400Regular, NotoSansTelugu_600SemiBold },
};

type FontState = 'ready' | 'failed';

interface FontStatus {
  isFontReady: (language: UiLanguage) => boolean;
}

/** Without a provider, text uses system fonts. */
const FontContext = createContext<FontStatus>({ isFontReady: () => false });

interface FontProviderProps extends PropsWithChildren {
  /** Called once the brand fonts have loaded, or failed and fallen back. */
  onInitialFontsSettled?: () => void;
}

/**
 * Loads the brand fonts at startup and each Indic font only when its language is
 * chosen. Until a font is ready, or if it fails, text uses the system font.
 */
export function FontProvider({ onInitialFontsSettled, children }: FontProviderProps) {
  const { uiLanguage } = useUiLanguage();
  const [states, setStates] = useState<Partial<Record<UiLanguage, FontState>>>({});

  useEffect(() => {
    let active = true;
    const load = async (language: UiLanguage) => {
      let state: FontState = 'ready';
      try {
        await loadAsync(fontSources[language]);
      } catch (error) {
        state = 'failed';
        console.warn(`Could not load fonts for "${language}"; using system fonts.`, error);
      }
      if (active) {
        setStates((previous) => ({ ...previous, [language]: state }));
      }
    };
    void load(DEFAULT_UI_LANGUAGE);
    if (uiLanguage !== DEFAULT_UI_LANGUAGE) {
      void load(uiLanguage);
    }
    return () => {
      active = false;
    };
  }, [uiLanguage]);

  const initialSettled = states[DEFAULT_UI_LANGUAGE] !== undefined;
  useEffect(() => {
    if (initialSettled) {
      onInitialFontsSettled?.();
    }
  }, [initialSettled, onInitialFontsSettled]);

  const value = useMemo<FontStatus>(
    () => ({ isFontReady: (language) => states[language] === 'ready' }),
    [states],
  );

  return <FontContext value={value}>{initialSettled ? children : null}</FontContext>;
}

export function useFontStatus(): FontStatus {
  return use(FontContext);
}
