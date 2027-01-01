import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, renderRouter, screen } from 'expo-router/testing-library';

import { mockAuthConfig } from '@/integrations/auth/mock/mock-auth-adapter';

export const PHONE = '9876543210';

export const advance = (ms: number) =>
  act(async () => void (await jest.advanceTimersByTimeAsync(ms)));

export const button = (name: string | RegExp) => screen.getByRole('button', { name });

export const press = async (name: string | RegExp) => {
  await fireEvent.press(button(name));
  await advance(0);
};

export const type = (label: string, text: string) =>
  fireEvent.changeText(screen.getByLabelText(label), text);

/** Starts the real app, with its routes, guards and mock adapters. */
export async function open(initialUrl = '/') {
  await renderRouter('./app', { initialUrl });
  await advance(1000);
}

export async function submitLogin(phone = PHONE) {
  await press('Login');
  await type('Mobile number', phone);
  await press('Continue');
  await advance(mockAuthConfig.latencyMs);
}

export async function enterCode(code: string) {
  await type('Verification code', code);
  await press('Verify');
  await advance(mockAuthConfig.latencyMs);
}

/** Call at the top of a test file that runs the whole app. */
export function setUpMockedApp() {
  beforeEach(async () => {
    jest.useFakeTimers();
    process.env.EXPO_PUBLIC_AUTH_MODE = 'mock';
    process.env.EXPO_PUBLIC_CHAT_MODE = 'mock';
    await AsyncStorage.clear();
  });
  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
    delete process.env.EXPO_PUBLIC_AUTH_MODE;
    delete process.env.EXPO_PUBLIC_CHAT_MODE;
  });
}
