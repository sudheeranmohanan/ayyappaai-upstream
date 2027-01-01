import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { DraftNotice } from '@/components/ui/draft-notice';
import { colors } from '@/design-system/colors';
import { layout, radii, spacing } from '@/design-system/spacing';
import { useUiLanguage } from '@/i18n/ui-language-context';
import type { PromptTopic } from '@/integrations/conversation/conversation-adapter';

const topics: readonly PromptTopic[] = ['plan', 'about', 'group', 'prepare'];

interface WelcomePanelProps {
  onPrompt: (text: string, topic: PromptTopic) => void;
  disabled: boolean;
}

/**
 * The top of every conversation. It stays there once messages arrive and scrolls away
 * with them, so starting a conversation never makes the screen jump.
 */
export function WelcomePanel({ onPrompt, disabled }: WelcomePanelProps) {
  const { t } = useUiLanguage();
  const greeting = t('welcome.greeting');
  const welcome = t('chat.welcome');
  const supporting = t('chat.supporting');

  return (
    <View style={styles.container}>
      <DraftNotice />
      <View style={styles.greeting}>
        <AppText
          accessibilityRole="header"
          variant="greeting"
          align="center"
          language={greeting.language}
        >
          {greeting.text}
        </AppText>
        <AppText align="center" language={welcome.language}>
          {welcome.text}
        </AppText>
        <AppText
          variant="caption"
          color="textSecondary"
          align="center"
          language={supporting.language}
        >
          {supporting.text}
        </AppText>
      </View>
      {topics.map((topic) => {
        const prompt = t(`chat.prompt.${topic}`);
        return (
          <Pressable
            key={topic}
            accessibilityRole="button"
            accessibilityLabel={prompt.text}
            accessibilityState={{ disabled }}
            disabled={disabled}
            onPress={() => onPrompt(prompt.text, topic)}
            style={({ pressed }) => [styles.prompt, pressed && styles.pressed]}
          >
            <AppText variant="caption" language={prompt.language}>
              {prompt.text}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.sm, marginBottom: spacing.xl },
  greeting: { gap: spacing.sm, paddingVertical: spacing.lg },
  prompt: {
    minHeight: layout.minTouchTarget,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  pressed: { opacity: 0.7, borderColor: colors.accent },
});
