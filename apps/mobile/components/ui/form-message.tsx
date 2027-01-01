import { useEffect } from 'react';
import { AccessibilityInfo, Platform, View } from 'react-native';

import type { ColorToken } from '@/design-system/colors';
import type { Translation } from '@/i18n/translate';

import { AppText } from './app-text';

interface FormMessageProps {
  message: Translation | null;
  tone?: 'error' | 'info';
}

const toneColors: Record<NonNullable<FormMessageProps['tone']>, ColorToken> = {
  error: 'error',
  info: 'textPrimary',
};

/** Shows feedback below a field or form and announces it to screen readers. */
export function FormMessage({ message, tone = 'error' }: FormMessageProps) {
  const text = message?.text;

  useEffect(() => {
    // Android announces the live region below; iOS has no equivalent.
    if (text && Platform.OS === 'ios') {
      AccessibilityInfo.announceForAccessibility(text);
    }
  }, [text]);

  return (
    <View accessibilityLiveRegion="polite">
      {message && (
        <AppText variant="caption" color={toneColors[tone]} language={message.language}>
          {message.text}
        </AppText>
      )}
    </View>
  );
}
