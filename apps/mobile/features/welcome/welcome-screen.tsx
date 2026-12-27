import { useState } from 'react';
import { AccessibilityInfo, Platform, StyleSheet, useWindowDimensions, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { BrandHeader } from '@/components/ui/brand-header';
import { PrimaryButton, SecondaryButton } from '@/components/ui/button';
import { FadeIn } from '@/components/ui/fade-in';
import { LanguageSelector } from '@/components/ui/language-selector';
import { ScreenContainer } from '@/components/ui/screen-container';
import { layout, spacing } from '@/design-system/spacing';
import { isDraftLanguage, languages } from '@/i18n/languages';
import type { TranslationKey } from '@/i18n/locales/en';
import { useUiLanguage } from '@/i18n/ui-language-context';

export function WelcomeScreen() {
  const { uiLanguage, setUiLanguage, t } = useUiLanguage();
  const { width, height } = useWindowDimensions();
  const compact = width < layout.compactWidth || height < layout.compactHeight;
  const [noticeKey, setNoticeKey] = useState<TranslationKey | null>(null);

  // M1 placeholder: replaced by navigation to the authentication routes in M2.
  const showUnavailable = (key: TranslationKey) => {
    setNoticeKey(key);
    // Android announces the live region below; iOS has no equivalent.
    if (Platform.OS === 'ios') {
      AccessibilityInfo.announceForAccessibility(t(key).text);
    }
  };

  const greeting = t('welcome.greeting');
  const description = t('welcome.description');
  const getStarted = t('welcome.getStarted');
  const login = t('welcome.login');
  const draftNotice = t('language.draftNotice');
  const notice = noticeKey ? t(noticeKey) : null;

  return (
    <ScreenContainer>
      <LanguageSelector
        label={t('language.selectorLabel')}
        options={languages}
        selected={uiLanguage}
        onSelect={setUiLanguage}
      />
      {isDraftLanguage(uiLanguage) && (
        <AppText
          variant="caption"
          color="textSecondary"
          language={draftNotice.language}
          style={styles.draftNotice}
        >
          {draftNotice.text}
        </AppText>
      )}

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
        <View accessibilityLiveRegion="polite" style={styles.notice}>
          {notice && (
            <AppText variant="caption" align="center" language={notice.language}>
              {notice.text}
            </AppText>
          )}
        </View>
        <PrimaryButton
          label={getStarted.text}
          language={getStarted.language}
          onPress={() => showUnavailable('welcome.getStartedUnavailable')}
        />
        <SecondaryButton
          label={login.text}
          language={login.language}
          onPress={() => showUnavailable('welcome.loginUnavailable')}
        />
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  draftNotice: { alignSelf: 'flex-end', marginTop: spacing.sm },
  hero: { flexGrow: 1, justifyContent: 'center' },
  heroRegular: { gap: spacing.xl, paddingVertical: spacing.xxl },
  heroCompact: { gap: spacing.md, paddingVertical: spacing.md },
  message: { gap: spacing.md },
  actions: { gap: spacing.md },
  // Reserves two caption lines so the buttons don't jump when a notice appears.
  notice: { minHeight: 42, justifyContent: 'flex-end' },
});
