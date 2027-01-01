import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { TextButton } from '@/components/ui/button';
import { DraftNotice } from '@/components/ui/draft-notice';
import { ScreenContainer } from '@/components/ui/screen-container';
import { colors } from '@/design-system/colors';
import { layout, radii, spacing } from '@/design-system/spacing';
import { useAuth } from '@/features/authentication/auth-context';
import { useUiLanguage } from '@/i18n/ui-language-context';

/** M2 placeholder for the landing screen after sign-in. The real console is M4. */
export function ChatConsoleScreen() {
  const { t } = useUiLanguage();
  const { logout } = useAuth();
  const tagline = t('brand.tagline');
  const logoutText = t('chat.logout');
  const greeting = t('welcome.greeting');
  const welcome = t('chat.welcome');
  const composer = t('chat.composerPlaceholder');

  return (
    <ScreenContainer>
      <View style={styles.header}>
        <View style={styles.brand}>
          <AppText variant="label" color="accent">
            {t('brand.name').text}
          </AppText>
          <AppText variant="caption" color="textSecondary" language={tagline.language}>
            {tagline.text}
          </AppText>
        </View>
        <TextButton label={logoutText.text} language={logoutText.language} onPress={() => void logout()} />
      </View>
      <DraftNotice />

      <View style={styles.conversation}>
        <AppText
          accessibilityRole="header"
          variant="greeting"
          align="center"
          language={greeting.language}
        >
          {greeting.text}
        </AppText>
        <AppText color="textSecondary" align="center" language={welcome.language}>
          {welcome.text}
        </AppText>
      </View>

      <View style={styles.composer}>
        <AppText color="textSecondary" language={composer.language}>
          {composer.text}
        </AppText>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  brand: { flexShrink: 1 },
  conversation: {
    flexGrow: 1,
    justifyContent: 'center',
    gap: spacing.md,
    paddingVertical: spacing.xl,
  },
  composer: {
    minHeight: layout.buttonHeight,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
});
