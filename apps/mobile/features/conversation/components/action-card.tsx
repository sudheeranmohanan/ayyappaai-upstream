import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { TextButton } from '@/components/ui/button';
import { colors } from '@/design-system/colors';
import { radii, spacing } from '@/design-system/spacing';
import type { Translation } from '@/i18n/translate';

interface ActionCardProps {
  title: Translation;
  description: Translation;
  actionLabel: Translation;
  /** Leave out when the action isn't available. */
  onAction?: () => void;
  /** Explains a missing action. */
  unavailableLabel: Translation;
}

export function ActionCard({
  title,
  description,
  actionLabel,
  onAction,
  unavailableLabel,
}: ActionCardProps) {
  return (
    <View style={styles.card}>
      <AppText variant="label" language={title.language}>
        {title.text}
      </AppText>
      <AppText variant="caption" color="textSecondary" language={description.language}>
        {description.text}
      </AppText>
      <View style={styles.footer}>
        <TextButton
          label={actionLabel.text}
          language={actionLabel.language}
          accessibilityHint={onAction ? undefined : unavailableLabel.text}
          disabled={!onAction}
          onPress={onAction}
        />
        {!onAction && (
          <AppText variant="caption" color="textSecondary" language={unavailableLabel.language}>
            {unavailableLabel.text}
          </AppText>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
    paddingBottom: spacing.xs,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  footer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    columnGap: spacing.md,
    marginLeft: -spacing.sm,
  },
});
