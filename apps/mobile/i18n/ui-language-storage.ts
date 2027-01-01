import AsyncStorage from '@react-native-async-storage/async-storage';

import { languages, type UiLanguage } from './languages';

const STORAGE_KEY = 'ayyappaai.uiLanguage';

/** Returns null when nothing valid is saved or storage can't be read. */
export async function loadUiLanguage(): Promise<UiLanguage | null> {
  try {
    const saved = await AsyncStorage.getItem(STORAGE_KEY);
    return languages.find(({ code }) => code === saved)?.code ?? null;
  } catch {
    return null;
  }
}

export async function saveUiLanguage(language: UiLanguage): Promise<void> {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, language);
  } catch {
    console.warn('Could not save the app language. It will reset on the next launch.');
  }
}
