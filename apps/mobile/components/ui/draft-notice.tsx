import { StyleSheet } from 'react-native';

import { spacing } from '@/design-system/spacing';
import { isDraftLanguage } from '@/i18n/languages';
import { useUiLanguage } from '@/i18n/ui-language-context';

import { AppText } from './app-text';

/** Says so when the interface language is still an unreviewed translation. */
export function DraftNotice() {
  const { uiLanguage, t } = useUiLanguage();
  if (!isDraftLanguage(uiLanguage)) {
    return null;
  }
  const notice = t('language.draftNotice');
  return (
    <AppText
      variant="caption"
      color="textSecondary"
      language={notice.language}
      style={styles.notice}
    >
      {notice.text}
    </AppText>
  );
}

const styles = StyleSheet.create({
  notice: { alignSelf: 'flex-end', marginTop: spacing.sm },
});
