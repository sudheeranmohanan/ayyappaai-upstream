import { fireEvent, render, screen } from '@testing-library/react-native';
import { Dimensions, StyleSheet } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { layout } from '@/design-system/spacing';
import { WelcomeScreen } from '@/features/welcome/welcome-screen';
import type { UiLanguage } from '@/i18n/languages';
import { en } from '@/i18n/locales/en';
import { ml } from '@/i18n/locales/ml';
import { UiLanguageProvider } from '@/i18n/ui-language-context';

const metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 24, bottom: 24, left: 0, right: 0 },
};

function renderWelcome(initialLanguage?: UiLanguage) {
  return render(
    <SafeAreaProvider initialMetrics={metrics}>
      <UiLanguageProvider initialLanguage={initialLanguage}>
        <WelcomeScreen />
      </UiLanguageProvider>
    </SafeAreaProvider>,
  );
}

const originalWindow = Dimensions.get('window');

function setWindow(width: number, height: number) {
  const size = { width, height, scale: 2, fontScale: 1 };
  Dimensions.set({ window: size, screen: size });
}

afterEach(() => setWindow(originalWindow.width, originalWindow.height));

describe('WelcomeScreen', () => {
  it('shows the brand, greeting and description', async () => {
    await renderWelcome();
    expect(screen.getByRole('header', { name: 'AyyappaAI' })).toBeOnTheScreen();
    expect(screen.getByText('The Pilgrim Companion')).toBeOnTheScreen();
    expect(screen.getByText('Swamiye Saranam Ayyappa')).toBeOnTheScreen();
    expect(screen.getByText(en['welcome.description'])).toBeOnTheScreen();
  });

  it.each(['Get Started', 'Login'])('exposes "%s" as a large enough button', async (name) => {
    await renderWelcome();
    const button = screen.getByRole('button', { name });
    const { minHeight } = StyleSheet.flatten(button.props.style);
    expect(minHeight).toBeGreaterThanOrEqual(layout.minTouchTarget);
  });

  it.each([
    ['Get Started', en['welcome.getStartedUnavailable']],
    ['Login', en['welcome.loginUnavailable']],
  ])('explains that "%s" is not available yet', async (name, message) => {
    await renderWelcome();
    expect(screen.queryByText(message)).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name }));
    expect(screen.getByText(message)).toBeOnTheScreen();
  });

  it('switches language, marks it as a draft and falls back to English', async () => {
    await renderWelcome();
    expect(screen.queryByText(en['language.draftNotice'])).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'App language: English' }));
    expect(screen.getByRole('radio', { name: 'English' })).toBeChecked();
    expect(screen.getAllByTestId('selected-mark')).toHaveLength(1);
    await fireEvent.press(screen.getByRole('radio', { name: 'Malayalam' }));
    expect(screen.getByText(ml['welcome.greeting']!)).toBeOnTheScreen();
    expect(screen.getByText(en['language.draftNotice'])).toBeOnTheScreen();
    expect(screen.getByText('The Pilgrim Companion')).toBeOnTheScreen();
  });

  it.each([
    ['small phone', 320, 568, 32],
    ['regular phone', 412, 915, 40],
  ])('sizes the brand for a %s', async (_label, width, height, fontSize) => {
    setWindow(width, height);
    await renderWelcome();
    const brand = screen.getByRole('header', { name: 'AyyappaAI' });
    expect(StyleSheet.flatten(brand.props.style).fontSize).toBe(fontSize);
  });
});
