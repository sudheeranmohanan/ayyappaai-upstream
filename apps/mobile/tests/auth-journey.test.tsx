import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, renderRouter, screen, testRouter } from 'expo-router/testing-library';

import { en } from '@/i18n/locales/en';
import { ml } from '@/i18n/locales/ml';
import { mockAuthConfig } from '@/integrations/auth/mock/mock-auth-adapter';

// Runs the real routes, guards and mock adapter together.

const NAME = 'അയ്യപ്പൻ Nair';
const PHONE = '9876543210';

const advance = (ms: number) => act(async () => void (await jest.advanceTimersByTimeAsync(ms)));
const button = (name: string | RegExp) => screen.getByRole('button', { name });
const press = async (name: string | RegExp) => {
  await fireEvent.press(button(name));
  await advance(0);
};
const type = (label: string, text: string) =>
  fireEvent.changeText(screen.getByLabelText(label), text);

async function open(initialUrl = '/') {
  await renderRouter('./app', { initialUrl });
  await advance(1000);
}

async function submitLogin() {
  await press('Login');
  await type('Mobile number', PHONE);
  await press('Continue');
  await advance(mockAuthConfig.latencyMs);
}

async function enterCode(code: string) {
  await type('Verification code', code);
  await press('Verify');
  await advance(mockAuthConfig.latencyMs);
}

beforeEach(async () => {
  jest.useFakeTimers();
  process.env.EXPO_PUBLIC_AUTH_MODE = 'mock';
  await AsyncStorage.clear();
});
afterEach(() => {
  jest.useRealTimers();
  delete process.env.EXPO_PUBLIC_AUTH_MODE;
});

describe('registration', () => {
  it('verifies the number and opens the chat console', async () => {
    await open();
    await press('Get Started');
    expect(screen).toHavePathname('/register');
    await type('Full name', NAME);
    await type('Mobile number', PHONE);
    await press('Continue');
    expect(button('Continue')).toBeBusy();
    await advance(mockAuthConfig.latencyMs);
    expect(screen).toHavePathname('/verify');
    expect(screen.getByText('Enter the 4-digit code for +91 98765 43210.')).toBeOnTheScreen();
    await enterCode(mockAuthConfig.code);
    expect(screen).toHavePathname('/chat');
    expect(screen.getByText(en['chat.welcome'])).toBeOnTheScreen();
  });

  it('explains missing and invalid fields and stays put', async () => {
    await open('/register');
    await press('Continue');
    expect(screen.getByText(en['auth.error.nameRequired'])).toBeOnTheScreen();
    expect(screen.getByText(en['auth.error.phoneRequired'])).toBeOnTheScreen();
    await type('Full name', NAME);
    await type('Mobile number', '12345');
    expect(screen.queryByText(en['auth.error.nameRequired'])).toBeNull();
    expect(screen.getByText(en['auth.error.phoneInvalid'])).toBeOnTheScreen();
    await press('Continue');
    await advance(mockAuthConfig.latencyMs);
    expect(screen).toHavePathname('/register');
  });

  it('validates the number against the chosen country', async () => {
    await open('/register');
    await type('Full name', NAME);
    await type('Mobile number', '501234567');
    await press('Continue');
    expect(screen.getByText(en['auth.error.phoneInvalid'])).toBeOnTheScreen();
    await press('Country code: India +91');
    await type('Search by country or code', 'emirates');
    await fireEvent.press(screen.getByRole('radio', { name: 'United Arab Emirates +971' }));
    expect(screen.queryByText(en['auth.error.phoneInvalid'])).toBeNull();
    await press('Continue');
    await advance(mockAuthConfig.latencyMs);
    expect(screen).toHavePathname('/verify');
  });
});

describe('login', () => {
  it('signs in, then logs out with no way back to the chat', async () => {
    await open();
    await submitLogin();
    await enterCode(mockAuthConfig.code);
    expect(screen).toHavePathname('/chat');
    expect(testRouter.canGoBack()).toBe(false);

    await press('Log out');
    expect(screen).toHavePathname('/');
    expect(testRouter.canGoBack()).toBe(false);
    expect(button('Get Started')).toBeOnTheScreen();
  });

  it('requires a valid number', async () => {
    await open('/login');
    await press('Continue');
    expect(screen.getByText(en['auth.error.phoneRequired'])).toBeOnTheScreen();
    await type('Mobile number', '12345');
    expect(screen.getByText(en['auth.error.phoneInvalid'])).toBeOnTheScreen();
    expect(screen).toHavePathname('/login');
  });

  it('swaps with registration instead of stacking, and keeps the number', async () => {
    await open();
    await press('Login');
    await type('Mobile number', PHONE);
    await press(en['auth.login.toRegister']);
    expect(screen).toHavePathname('/register');
    expect(screen.getByLabelText('Mobile number')).toHaveDisplayValue(PHONE);
    await press('Back');
    expect(screen).toHavePathname('/');
  });
});

describe('verification', () => {
  it('blocks input while checking and rejects a wrong code', async () => {
    await open();
    await submitLogin();
    await type('Verification code', '0 0-0 09');
    expect(screen.getByLabelText('Verification code')).toHaveDisplayValue('0000');
    await press('Verify');
    expect(button('Verify')).toBeBusy();
    await advance(mockAuthConfig.latencyMs);
    expect(screen.getByText(en['auth.error.incorrectCode'])).toBeOnTheScreen();
    expect(screen).toHavePathname('/verify');
    await enterCode(mockAuthConfig.code);
    expect(screen).toHavePathname('/chat');
  });

  it('asks for all digits', async () => {
    await open();
    await submitLogin();
    await enterCode('12');
    expect(screen.getByText('Enter all 4 digits.')).toBeOnTheScreen();
  });

  it('rejects an expired code, then accepts it after a resend', async () => {
    await open();
    await submitLogin();
    await advance(mockAuthConfig.expiryMs);
    await enterCode(mockAuthConfig.code);
    expect(screen.getByText(en['auth.error.expiredCode'])).toBeOnTheScreen();
    await press('Resend code');
    await advance(mockAuthConfig.latencyMs);
    expect(screen.getByText(en['auth.otp.resent'])).toBeOnTheScreen();
    await enterCode(mockAuthConfig.code);
    expect(screen).toHavePathname('/chat');
  });

  it('counts down before allowing a resend, and restarts afterwards', async () => {
    await open();
    await submitLogin();
    expect(button('Resend code in 30s')).toBeDisabled();
    await advance(10_000);
    expect(button('Resend code in 20s')).toBeDisabled();
    await advance(20_000);
    expect(button('Resend code')).toBeEnabled();
    // Waiting long past the cooldown must not lengthen the next one.
    await advance(120_000);
    await press('Resend code');
    await advance(mockAuthConfig.latencyMs);
    expect(button('Resend code in 30s')).toBeDisabled();
  });

  it('returns to the filled-in form to change the number', async () => {
    await open();
    await submitLogin();
    await press('Change mobile number');
    expect(screen).toHavePathname('/login');
    expect(screen.getByLabelText('Mobile number')).toHaveDisplayValue(PHONE);
  });
});

describe('route protection', () => {
  it.each(['/chat', '/verify'])('sends a signed-out visitor from %s to Welcome', async (url) => {
    await open(url);
    expect(screen).toHavePathname('/');
    expect(screen.queryByText(en['chat.welcome'])).toBeNull();
  });

  it('does not sign in when no authentication is available', async () => {
    delete process.env.EXPO_PUBLIC_AUTH_MODE;
    await open();
    await submitLogin();
    expect(screen.getByText(en['auth.error.unavailable'])).toBeOnTheScreen();
    expect(screen).toHavePathname('/login');
    expect(screen.queryByText(en['auth.mockNotice'])).toBeNull();
  });
});

describe('language', () => {
  it('stays selected through the journey and after a restart', async () => {
    await open();
    await press('App language: English');
    await fireEvent.press(screen.getByRole('radio', { name: 'Malayalam' }));
    await press(ml['welcome.login']!);
    expect(screen.getByText(ml['auth.login.title']!)).toBeOnTheScreen();
    expect(screen.getByText(en['language.draftNotice'])).toBeOnTheScreen();
    // Not translated yet, so it falls back to English.
    expect(screen.getByText(en['auth.mockNotice'])).toBeOnTheScreen();

    await screen.unmount();
    await open();
    expect(screen.getByText(ml['welcome.greeting']!)).toBeOnTheScreen();
  });

  it('ignores an unknown saved language', async () => {
    await AsyncStorage.setItem('ayyappaai.uiLanguage', 'xx');
    await open();
    expect(screen.getByText(en['welcome.greeting'])).toBeOnTheScreen();
  });
});
