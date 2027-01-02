import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { spacing } from '@/design-system/spacing';
import { fontLanguageFor } from '@/i18n/script';
import type { CardDetail } from '@/integrations/conversation/cards';

/** Labels and values. Each pair wraps onto two lines when it doesn't fit on one. */
export function CardDetails({ details }: { details: readonly CardDetail[] }) {
  return (
    <View style={styles.list}>
      {details.map(({ label, value }) => (
        <View key={label} accessible accessibilityLabel={`${label}: ${value}`} style={styles.row}>
          <AppText variant="caption" color="textSecondary" language={fontLanguageFor(label)}>
            {label}
          </AppText>
          <AppText variant="caption" language={fontLanguageFor(value)}>
            {value}
          </AppText>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing.sm },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    columnGap: spacing.md,
  },
});
