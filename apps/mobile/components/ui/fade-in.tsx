import { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, type ViewProps } from 'react-native';

const DURATION_MS = 500;

/** Fades content in once. Shows it immediately when the user prefers reduced motion. */
export function FadeIn({ style, ...rest }: ViewProps) {
  const [opacity] = useState(() => new Animated.Value(0));

  useEffect(() => {
    let active = true;
    const show = (duration: number) => {
      if (active) {
        Animated.timing(opacity, { toValue: 1, duration, useNativeDriver: true }).start();
      }
    };
    AccessibilityInfo.isReduceMotionEnabled().then(
      (reduceMotion) => show(reduceMotion ? 0 : DURATION_MS),
      () => show(0),
    );
    return () => {
      active = false;
      opacity.stopAnimation();
    };
  }, [opacity]);

  return <Animated.View style={[style, { opacity }]} {...rest} />;
}
