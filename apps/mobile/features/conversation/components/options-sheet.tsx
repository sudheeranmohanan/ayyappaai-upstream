import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { BottomSheet } from '@/components/ui/bottom-sheet';
import { SecondaryButton } from '@/components/ui/button';
import { LanguageOptions } from '@/components/ui/language-selector';
import { spacing } from '@/design-system/spacing';
import { languages } from '@/i18n/languages';
import { useUiLanguage } from '@/i18n/ui-language-context';

interface OptionsSheetProps {
  visible: boolean;
  onClose: () => void;
  onLogout: () => void;
}

export function OptionsSheet({ visible, onClose, onLogout }: OptionsSheetProps) {
  const { t, uiLanguage, setUiLanguage } = useUiLanguage();
  const languageLabel = t('language.selectorLabel');
  const logout = t('chat.logout');

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title={t('chat.options')}
      closeLabel={t('common.close')}
    >
      <AppText variant="caption" color="textSecondary" language={languageLabel.language}>
        {languageLabel.text}
      </AppText>
      <View style={styles.languages}>
        <LanguageOptions
          options={languages}
          selected={uiLanguage}
          onSelect={(language) => {
            setUiLanguage(language);
            onClose();
          }}
        />
      </View>
      <SecondaryButton label={logout.text} language={logout.language} onPress={onLogout} />
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  // Shrinks and scrolls on short screens, so Log out stays visible.
  languages: { flexShrink: 1, marginBottom: spacing.md },
});
