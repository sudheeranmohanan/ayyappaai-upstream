import { router } from 'expo-router';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { BrandHeader } from '@/components/ui/brand-header';
import { PrimaryButton, SecondaryButton } from '@/components/ui/button';
import { DraftNotice } from '@/components/ui/draft-notice';
import { FadeIn } from '@/components/ui/fade-in';
import { LanguageSelector } from '@/components/ui/language-selector';
import { ScreenContainer } from '@/components/ui/screen-container';
import { layout, spacing } from '@/design-system/spacing';
import { languages } from '@/i18n/languages';
import { useUiLanguage } from '@/i18n/ui-language-context';

export function WelcomeScreen() {
  const { uiLanguage, setUiLanguage, t } = useUiLanguage();
  const { width, height } = useWindowDimensions();
  const compact = width < layout.compactWidth || height < layout.compactHeight;

  const greeting = t('welcome.greeting');
  const description = t('welcome.description');
  const getStarted = t('welcome.getStarted');
  const login = t('welcome.login');

  return (
    <ScreenContainer>
      <LanguageSelector
        label={t('language.selectorLabel')}
        closeLabel={t('common.close')}
        options={languages}
        selected={uiLanguage}
        onSelect={setUiLanguage}
      />
      <DraftNotice />

      <FadeIn
        testID="welcome-hero"
        style={[styles.hero, compact ? styles.heroCompact : styles.heroRegular]}
      >
        <BrandHeader
          name={t('brand.name').text}
          tagline={t('brand.tagline').text}
          compact={compact}
        />
        <View style={styles.message}>
          <AppText variant="greeting" align="center" language={greeting.language}>
            {greeting.text}
          </AppText>
          <AppText color="textSecondary" align="center" language={description.language}>
            {description.text}
          </AppText>
        </View>
      </FadeIn>

      <View style={styles.actions}>
        <PrimaryButton
          label={getStarted.text}
          language={getStarted.language}
          onPress={() => router.push('/register')}
        />
        <SecondaryButton
          label={login.text}
          language={login.language}
          onPress={() => router.push('/login')}
        />
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  hero: { flexGrow: 1, justifyContent: 'center' },
  heroRegular: { gap: spacing.xl, paddingVertical: spacing.xxl },
  heroCompact: { gap: spacing.md, paddingVertical: spacing.md },
  message: { gap: spacing.md },
  actions: { gap: spacing.md },
});
