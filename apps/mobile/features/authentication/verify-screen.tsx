import { Redirect, router } from 'expo-router';
import { useRef, useState, type ComponentRef } from 'react';
import type { TextInput } from 'react-native';

import { PrimaryButton, TextButton } from '@/components/ui/button';
import { FormMessage } from '@/components/ui/form-message';
import { useSecondsUntil } from '@/hooks/use-seconds-until';
import type { TranslationKey } from '@/i18n/locales/en';
import { useUiLanguage } from '@/i18n/ui-language-context';

import { useAuth, type PendingVerification } from './auth-context';
import { authFailureMessages } from './auth-errors';
import { AuthScreenLayout } from './auth-screen-layout';
import { OtpInput } from './otp-input';
import { formatPhoneNumber } from './phone';

export function VerifyScreen() {
  const { pending, session } = useAuth();
  if (pending) {
    return <VerifyForm pending={pending} />;
  }
  // After success the route guards open the chat. Otherwise there is nothing to verify.
  return session ? null : <Redirect href="/" />;
}

type Feedback = { tone: 'error' | 'info'; key: TranslationKey };

function VerifyForm({ pending }: { pending: PendingVerification }) {
  const { t } = useUiLanguage();
  const { verifyCode, resendCode } = useAuth();
  const { id, codeLength, resendAvailableAt } = pending.challenge;
  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState<'verify' | 'resend' | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  const label = t('auth.otp.field');
  const verify = t('auth.otp.verify');
  const changeNumber = t('auth.otp.changeNumber');
  const message = feedback && t(feedback.key, { length: codeLength });

  const submit = async () => {
    if (busy) {
      return;
    }
    if (code.length < codeLength) {
      setFeedback({ tone: 'error', key: 'auth.error.codeIncomplete' });
      return;
    }
    setBusy('verify');
    setFeedback(null);
    const outcome = await verifyCode(code);
    setBusy(null);
    if (!outcome.ok) {
      setFeedback({ tone: 'error', key: authFailureMessages[outcome.reason] });
      setCode('');
      inputRef.current?.focus();
    }
  };

  const requestNewCode = async () => {
    setBusy('resend');
    setFeedback(null);
    const outcome = await resendCode();
    setBusy(null);
    if (outcome.ok) {
      setCode('');
      setFeedback({ tone: 'info', key: 'auth.otp.resent' });
      inputRef.current?.focus();
    } else {
      setFeedback({ tone: 'error', key: authFailureMessages[outcome.reason] });
    }
  };

  return (
    <AuthScreenLayout
      title={t('auth.otp.title')}
      subtitle={t('auth.otp.subtitle', {
        length: codeLength,
        phone: formatPhoneNumber(pending.phoneNumber),
      })}
    >
      <OtpInput
        ref={inputRef}
        label={label.text}
        hint={feedback?.tone === 'error' ? message?.text : undefined}
        length={codeLength}
        value={code}
        onChange={(next) => {
          setCode(next);
          setFeedback(null);
        }}
        onSubmit={() => void submit()}
        editable={busy === null}
        invalid={feedback?.tone === 'error'}
      />
      <FormMessage message={message} tone={feedback?.tone} />
      <PrimaryButton
        label={verify.text}
        language={verify.language}
        loading={busy === 'verify'}
        disabled={busy !== null}
        onPress={() => void submit()}
      />
      <ResendButton
        // A new challenge needs a fresh countdown.
        key={id}
        availableAt={resendAvailableAt}
        disabled={busy !== null}
        onPress={() => void requestNewCode()}
      />
      <TextButton
        label={changeNumber.text}
        language={changeNumber.language}
        disabled={busy !== null}
        onPress={() => router.back()}
      />
    </AuthScreenLayout>
  );
}

interface ResendButtonProps {
  availableAt: number;
  disabled: boolean;
  onPress: () => void;
}

function ResendButton({ availableAt, disabled, onPress }: ResendButtonProps) {
  const { t } = useUiLanguage();
  const seconds = useSecondsUntil(availableAt);
  const label = seconds > 0 ? t('auth.otp.resendIn', { seconds }) : t('auth.otp.resend');
  return (
    <TextButton
      label={label.text}
      language={label.language}
      disabled={disabled || seconds > 0}
      onPress={onPress}
    />
  );
}
