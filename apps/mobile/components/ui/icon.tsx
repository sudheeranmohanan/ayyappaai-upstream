import { StyleSheet, View } from 'react-native';

import { colors, type ColorToken } from '@/design-system/colors';

export type IconName = 'menu' | 'more' | 'plus' | 'send' | 'stop' | 'down';

interface IconProps {
  name: IconName;
  color?: ColorToken;
}

/** The few simple shapes the app needs, drawn with views instead of an icon library. */
export function Icon({ name, color = 'textPrimary' }: IconProps) {
  const fill = { backgroundColor: colors[color] };
  const stroke = { borderColor: colors[color] };
  return (
    <View
      style={styles.frame}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {name === 'menu' &&
        [0, 1, 2].map((line) => <View key={line} style={[styles.menuLine, fill]} />)}
      {name === 'more' && [0, 1, 2].map((dot) => <View key={dot} style={[styles.dot, fill]} />)}
      {name === 'plus' && (
        <>
          <View style={[styles.bar, fill]} />
          <View style={[styles.bar, styles.vertical, fill]} />
        </>
      )}
      {name === 'send' && (
        <>
          <View style={[styles.arrowStem, fill]} />
          <View style={[styles.arrowHead, styles.up, stroke]} />
        </>
      )}
      {name === 'down' && <View style={[styles.arrowHead, styles.down, stroke]} />}
      {name === 'stop' && <View style={[styles.square, fill]} />}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { width: 20, height: 20, alignItems: 'center', justifyContent: 'center' },
  menuLine: { width: 18, height: 2, borderRadius: 1, marginVertical: 2 },
  dot: { width: 4, height: 4, borderRadius: 2, marginVertical: 1.5 },
  bar: { position: 'absolute', width: 16, height: 2, borderRadius: 1 },
  vertical: { transform: [{ rotate: '90deg' }] },
  arrowStem: { position: 'absolute', width: 2, height: 15, borderRadius: 1 },
  arrowHead: { position: 'absolute', width: 9, height: 9, borderTopWidth: 2, borderLeftWidth: 2 },
  up: { top: 3.5, transform: [{ rotate: '45deg' }] },
  down: { top: 3, transform: [{ rotate: '225deg' }] },
  square: { width: 12, height: 12, borderRadius: 2 },
});
