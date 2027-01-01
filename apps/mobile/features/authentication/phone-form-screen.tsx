import { router, useNavigation } from 'expo-router';
import { useRef, useState, type ComponentRef } from 'react';
import type { TextInput } from 'react-native';

import { PrimaryButton, TextButton } from '@/components/ui/button';
import { FormMessage } from '@/components/ui/form-message';
import { TextField } from '@/components/ui/text-field';
import type { TranslationKey } from '@/i18n/locales/en';
import { useUiLanguage } from '@/i18n/ui-language-context';
import type { ChallengePurpose } from '@/integrations/auth/auth-adapter';

import { useAuth } from './auth-context';
import { authFailureMessages } from './auth-errors';
import { AuthScreenLayout } from './auth-screen-layout';
import { CountryPicker } from './country-picker';
import { toMobileE164 } from './phone';
import { MAX_NAME_LENGTH, normalizeName, validateName, validatePhone } from './validation';

const content = {
  registration: {
    title: 'auth.register.title',
    subtitle: 'auth.register.subtitle',
    switchLabel: 'auth.register.toLogin',
    switchTo: '/login',
  },
  login: {
    title: 'auth.login.title',
    subtitle: 'auth.login.subtitle',
    switchLabel: 'auth.login.toRegister',
    switchTo: '/register',
  },
} as const;

/** Registration and login. They differ only in wording and the name field. */
export function PhoneFormScreen({ purpose }: { purpose: ChallengePurpose }) {
  const { t } = useUiLanguage();
  const { form, updateForm, requestCode } = useAuth();
  const navigation = useNavigation();
  const phoneRef = useRef<ComponentRef<typeof TextInput>>(null);
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [failure, setFailure] = useState<TranslationKey | null>(null);

  const isRegistration = purpose === 'registration';
  const { title, subtitle, switchLabel, switchTo } = content[purpose];
  const switchText = t(switchLabel);
  const continueText = t('common.continue');

  // Errors appear on the first Continue, then update as the user types.
  const nameError = submitted && isRegistration ? validateName(form.fullName) : null;
  const phoneError = submitted ? validatePhone(form.phone, form.country) : null;

  const submit = async () => {
    setSubmitted(true);
    setFailure(null);
    const phoneNumber = toMobileE164(form.phone, form.country);
    if (loading || !phoneNumber || (isRegistration && validateName(form.fullName))) {
      return;
    }
    setLoading(true);
    const outcome = await requestCode({
      purpose,
      phoneNumber,
      ...(isRegistration && { fullName: normalizeName(form.fullName) }),
    });
    setLoading(false);
    if (!outcome.ok) {
      setFailure(authFailureMessages[outcome.reason]);
    } else if (navigation.isFocused()) {
      // Skipped if the user left while the code was being requested.
      router.push('/verify');
    }
  };

  return (
    <AuthScreenLayout title={t(title)} subtitle={t(subtitle)}>
      {isRegistration && (
        <TextField
          label={t('auth.field.fullName')}
          error={nameError && t(nameError)}
          value={form.fullName}
          onChangeText={(fullName) => updateForm({ fullName })}
          editable={!loading}
          maxLength={MAX_NAME_LENGTH}
          autoCapitalize="words"
          autoComplete="name"
          textContentType="name"
          autoCorrect={false}
          returnKeyType="next"
          submitBehavior="submit"
          onSubmitEditing={() => phoneRef.current?.focus()}
        />
      )}
      <TextField
        ref={phoneRef}
        label={t('auth.field.mobileNumber')}
        error={phoneError && t(phoneError)}
        leading={
          <CountryPicker
            selected={form.country}
            onSelect={(country) => updateForm({ country })}
            disabled={loading}
          />
        }
        value={form.phone}
        onChangeText={(phone) => updateForm({ phone: phone.replace(/[^\d+\s()-]/g, '') })}
        editable={!loading}
        maxLength={24}
        keyboardType="phone-pad"
        autoComplete="tel"
        textContentType="telephoneNumber"
        returnKeyType="done"
        onSubmitEditing={() => void submit()}
      />
      <FormMessage message={failure && t(failure)} />
      <PrimaryButton
        label={continueText.text}
        language={continueText.language}
        loading={loading}
        onPress={() => void submit()}
      />
      <TextButton
        label={switchText.text}
        language={switchText.language}
        disabled={loading}
        // Replacing keeps Welcome directly behind whichever form is open.
        onPress={() => router.replace(switchTo)}
      />
    </AuthScreenLayout>
  );
}
