import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';

import { colors } from '@/design-system/colors';
import { AuthProvider, useAuth } from '@/features/authentication/auth-context';
import { FontProvider } from '@/hooks/font-context';
import { UiLanguageProvider } from '@/i18n/ui-language-context';

void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  return (
    <UiLanguageProvider>
      <FontProvider onInitialFontsSettled={SplashScreen.hide}>
        <StatusBar style="light" />
        <AuthProvider>
          <RootNavigator />
        </AuthProvider>
      </FontProvider>
    </UiLanguageProvider>
  );
}

/**
 * The guards do the navigation for signing in and out. When one closes, its screens
 * leave the history, so Back can't return to them. They control what is shown;
 * enforcing authorization is Downstream's job.
 */
function RootNavigator() {
  const { session } = useAuth();
  const signedIn = session !== null;
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <Stack.Protected guard={!signedIn} redirectTo={{ name: 'chat' }}>
        <Stack.Screen name="index" />
        {/* Singular, so a double tap can't stack the same screen twice. */}
        <Stack.Screen name="register" dangerouslySingular />
        <Stack.Screen name="login" dangerouslySingular />
        <Stack.Screen name="verify" dangerouslySingular />
      </Stack.Protected>
      <Stack.Protected guard={signedIn} redirectTo={{ name: 'index' }}>
        <Stack.Screen name="chat" />
      </Stack.Protected>
    </Stack>
  );
}
