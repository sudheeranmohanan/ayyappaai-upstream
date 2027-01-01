import { StyleSheet, View } from 'react-native';

import { colors } from '@/design-system/colors';
import { spacing } from '@/design-system/spacing';

import { AppText } from './app-text';

interface BrandHeaderProps {
  name: string;
  tagline: string;
  compact?: boolean;
}

export function BrandHeader({ name, tagline, compact = false }: BrandHeaderProps) {
  return (
    <View style={styles.container}>
      <AppText
        accessibilityRole="header"
        variant={compact ? 'brandCompact' : 'brand'}
        color="accent"
        align="center"
      >
        {name}
      </AppText>
      <AppText variant="tagline" color="textSecondary" align="center">
        {tagline}
      </AppText>
      <View style={[styles.rule, compact && styles.ruleCompact]} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', gap: spacing.xs },
  rule: {
    width: 40,
    height: 1,
    backgroundColor: colors.accent,
    marginTop: spacing.xl,
  },
  ruleCompact: { marginTop: spacing.md },
});
