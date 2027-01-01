import { router } from 'expo-router';
import type { PropsWithChildren } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { TextButton } from '@/components/ui/button';
import { DraftNotice } from '@/components/ui/draft-notice';
import { ScreenContainer } from '@/components/ui/screen-container';
import { spacing } from '@/design-system/spacing';
import type { Translation } from '@/i18n/translate';
import { useUiLanguage } from '@/i18n/ui-language-context';

import { useAuth } from './auth-context';

interface AuthScreenLayoutProps extends PropsWithChildren {
  title: Translation;
  subtitle: Translation;
}

export function AuthScreenLayout({ title, subtitle, children }: AuthScreenLayoutProps) {
  const { t } = useUiLanguage();
  const { isMock } = useAuth();
  const back = t('common.back');
  const mockNotice = t('auth.mockNotice');

  return (
    <ScreenContainer>
      <View style={styles.back}>
        <TextButton
          label={back.text}
          language={back.language}
          // A deep link can open this screen with nothing behind it.
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
        />
      </View>
      <DraftNotice />
      <View style={styles.heading}>
        <AppText accessibilityRole="header" variant="greeting" language={title.language}>
          {title.text}
        </AppText>
        <AppText color="textSecondary" language={subtitle.language}>
          {subtitle.text}
        </AppText>
      </View>
      <View style={styles.form}>{children}</View>
      {isMock && (
        <AppText
          variant="caption"
          color="textSecondary"
          align="center"
          language={mockNotice.language}
          style={styles.mockNotice}
        >
          {mockNotice.text}
        </AppText>
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  back: { alignSelf: 'flex-start', marginLeft: -spacing.sm },
  heading: { gap: spacing.sm, marginTop: spacing.lg, marginBottom: spacing.xl },
  form: { gap: spacing.md },
  mockNotice: { marginTop: spacing.lg },
});
