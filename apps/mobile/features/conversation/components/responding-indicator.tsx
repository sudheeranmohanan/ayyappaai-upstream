import { useEffect, useState } from 'react';
import { Animated, StyleSheet, View } from 'react-native';

import { colors } from '@/design-system/colors';
import { radii, spacing } from '@/design-system/spacing';
import { useReducedMotion } from '@/hooks/use-reduced-motion';
import { useUiLanguage } from '@/i18n/ui-language-context';

/** A quietly pulsing dot. It stays still with reduced motion. */
export function RespondingIndicator() {
  const { t } = useUiLanguage();
  const reducedMotion = useReducedMotion();
  const [opacity] = useState(() => new Animated.Value(1));

  useEffect(() => {
    if (reducedMotion) {
      opacity.setValue(1);
      return;
    }
    const fade = (toValue: number) =>
      Animated.timing(opacity, { toValue, duration: 700, useNativeDriver: true });
    const pulse = Animated.loop(Animated.sequence([fade(0.3), fade(1)]));
    pulse.start();
    return () => pulse.stop();
  }, [opacity, reducedMotion]);

  return (
    <View
      accessible
      accessibilityLabel={t('chat.responding').text}
      accessibilityLiveRegion="polite"
      style={styles.container}
    >
      <Animated.View style={[styles.dot, { opacity }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { height: 25, justifyContent: 'center' },
  dot: {
    width: spacing.sm + 2,
    height: spacing.sm + 2,
    borderRadius: radii.pill,
    backgroundColor: colors.accent,
  },
});
