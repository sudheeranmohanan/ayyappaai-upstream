import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { spacing } from '@/design-system/spacing';
import { fontLanguageFor } from '@/i18n/script';

import { splitIntoBlocks } from '../message-blocks';

/** A reply's text. Screen readers read it as one message. */
export function MessageText({ text }: { text: string }) {
  const language = fontLanguageFor(text);
  return (
    <View
      accessible
      accessibilityLabel={`AyyappaAI: ${text}`}
      accessibilityLanguage={language}
      style={styles.blocks}
    >
      {/* Text only ever grows at the end, so a block's position identifies it. */}
      {splitIntoBlocks(text).map((block, index) =>
        block.type === 'paragraph' ? (
          <AppText key={index} language={language}>
            {block.text}
          </AppText>
        ) : (
          <View key={index} style={styles.bullets}>
            {block.items.map((item, position) => (
              <View key={position} style={styles.bullet}>
                <AppText color="accent" language={language}>
                  •
                </AppText>
                <AppText language={language} style={styles.item}>
                  {item}
                </AppText>
              </View>
            ))}
          </View>
        ),
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  blocks: { gap: spacing.md },
  bullets: { gap: spacing.xs },
  bullet: { flexDirection: 'row', gap: spacing.sm },
  item: { flex: 1 },
});
