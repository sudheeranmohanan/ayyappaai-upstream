import { screen } from 'expo-router/testing-library';

import appConfig from '../app.json';
import easConfig from '../eas.json';
import { en } from '@/i18n/locales/en';
import { createAuthAdapter } from '@/integrations/auth/create-auth-adapter';
import { mockAuthConfig } from '@/integrations/auth/mock/mock-auth-adapter';
import { createConversationAdapter } from '@/integrations/conversation/create-conversation-adapter';

import { advance, enterCode, open, press, setUpMockedApp, submitLogin } from './support/journey';

setUpMockedApp();

const globals = globalThis as unknown as { __DEV__: boolean };
beforeEach(() => {
  globals.__DEV__ = false;
});
afterEach(() => {
  globals.__DEV__ = true;
  delete process.env.EXPO_PUBLIC_INTERNAL_TEST;
});

const usesMocks = () => [createAuthAdapter().isMock, createConversationAdapter().isMock];

it('signs in and chats in a release build made for internal testing', async () => {
  process.env.EXPO_PUBLIC_INTERNAL_TEST = 'true';
  await open();
  await submitLogin();
  await enterCode(mockAuthConfig.code);
  await press(en['chat.prompt.plan']);
  await advance(15_000);
  expect(screen.getByText('How will you be travelling?')).toBeOnTheScreen();
  expect(screen.getByText(en['chat.mockNotice'])).toBeOnTheScreen();
});

it('needs the mock modes as well as the internal flag', () => {
  process.env.EXPO_PUBLIC_INTERNAL_TEST = 'true';
  delete process.env.EXPO_PUBLIC_AUTH_MODE;
  delete process.env.EXPO_PUBLIC_CHAT_MODE;
  expect(usesMocks()).toEqual([false, false]);
});

it.each([undefined, '', 'false', '1'])('refuses mocks in other release builds (%p)', (flag) => {
  if (flag !== undefined) {
    process.env.EXPO_PUBLIC_INTERNAL_TEST = flag;
  }
  expect(usesMocks()).toEqual([false, false]);
});

it('allows mocks in no other build profile', () => {
  for (const [name, profile] of Object.entries(easConfig.build)) {
    if (name !== 'internal-test') {
      expect(JSON.stringify(profile)).not.toMatch(/EXPO_PUBLIC_|"extends":"internal-test"/);
    }
  }
  expect(easConfig.build['internal-test'].android.buildType).toBe('apk');
  // Keeps the production identifier free, and the two apps apart on a phone.
  expect(appConfig.expo.android.package).toMatch(/\.internaltest$/);
});
