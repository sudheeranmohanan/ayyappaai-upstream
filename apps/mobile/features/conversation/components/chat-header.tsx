import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { IconButton } from '@/components/ui/icon-button';
import { colors } from '@/design-system/colors';
import { spacing } from '@/design-system/spacing';
import { fontLanguageFor } from '@/i18n/script';
import { useUiLanguage } from '@/i18n/ui-language-context';

interface ChatHeaderProps {
  /** Null in a new conversation, which shows the tagline instead. */
  title: string | null;
  onOpenHistory: () => void;
  onOpenOptions: () => void;
}

export function ChatHeader({ title, onOpenHistory, onOpenOptions }: ChatHeaderProps) {
  const { t } = useUiLanguage();
  const tagline = t('brand.tagline');
  return (
    <View style={styles.header}>
      <IconButton icon="menu" label={t('chat.history').text} onPress={onOpenHistory} />
      <View style={styles.titles}>
        <AppText accessibilityRole="header" variant="label" color="accent">
          {t('brand.name').text}
        </AppText>
        <AppText
          testID="chat-subtitle"
          variant="caption"
          color="textSecondary"
          language={title === null ? tagline.language : fontLanguageFor(title)}
          numberOfLines={1}
        >
          {title ?? tagline.text}
        </AppText>
      </View>
      <IconButton icon="more" label={t('chat.options').text} onPress={onOpenOptions} />
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  titles: { flex: 1 },
});
