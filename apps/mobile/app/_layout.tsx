import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';

import { colors } from '@/design-system/colors';
import { FontProvider } from '@/hooks/font-context';
import { UiLanguageProvider } from '@/i18n/ui-language-context';

void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  return (
    <UiLanguageProvider>
      <FontProvider onInitialFontsSettled={SplashScreen.hide}>
        <StatusBar style="light" />
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: colors.background },
          }}
        />
      </FontProvider>
    </UiLanguageProvider>
  );
}
