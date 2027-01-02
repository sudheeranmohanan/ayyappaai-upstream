# Authentication UI (M2)

Registration, login and code verification for the mobile app, running on **mock authentication**. No SMS is sent, no identity is checked and no token is created. Real authentication needs the official AyyappaAI Mobile SDK, as set out in [ADR-009](../architecture/ADR-009-sdk-first-architecture.md).

## Journey

```text
Welcome ─┬─ Register ─┐
         └─ Login ────┴─ Verify ── Chat Console ── Log out ── Welcome
```

- Register and Login replace each other, so Back always returns to Welcome.
- What the user typed is kept in memory while they move between Register, Login and Verify. It is cleared on sign-in and logout.
- `app/_layout.tsx` guards the routes with `Stack.Protected`. Signing in or out closes one set of screens and removes it from the history, so Back can't return to it.
- The guards only control what is shown. Authorization belongs to Downstream.

## Structure

```text
Screens                 features/authentication/*-screen.tsx
   ↓
Feature state           features/authentication/auth-context.tsx
   ↓
Adapter interface       integrations/auth/auth-adapter.ts
   ↓
create-auth-adapter.ts ─┬─ mock/mock-auth-adapter.ts      development only
                        └─ unavailable-auth-adapter.ts    everything else
```

| State | Where it lives |
|---|---|
| Loading and error messages | Each screen |
| Name, country and number | `form` in `auth-context.tsx` |
| Current challenge shown on Verify | `pending` in `auth-context.tsx` |
| Mock challenge, including its expiry | Inside the mock adapter |
| Session | `session` in `auth-context.tsx`, in memory only |

The adapter interface is internal to this app. It is **not** an SDK or API contract, and Downstream shouldn't treat it as a proposal.

## Mock behaviour

These values are development assumptions, set in `mockAuthConfig`. They are not production rules.

| Setting | Value |
|---|---|
| Code | `1234` |
| Code expiry | 5 minutes |
| Wait before resending | 30 seconds |
| Simulated delay | 0.6 seconds |

- Any valid mobile number works for both registration and login. The mock doesn't record who has registered.
- Resending replaces the challenge. The new code is also `1234`, but it gets a fresh expiry.
- There is no limit on wrong attempts.
- Reloading or restarting the app signs the user out.

## Production boundary

The mock runs only when **both** are true:

1. It is a development build (`__DEV__`), or an [internal testing APK](internal-test-apk.md).
2. `EXPO_PUBLIC_AUTH_MODE` is `mock`. `.env.development` sets this, and `expo start` loads it.

Otherwise the app uses the unavailable adapter, which refuses every request and shows "Sign-in isn’t available right now." A failing real adapter must never switch to the mock.

These conditions are decided when the app is built, so the mock and its code are left out of every other release bundle. Keep the mock's `require` inside the condition, because a normal `import` would put it back. To check:

```bash
EXPO_PUBLIC_AUTH_MODE=mock npx expo export --platform android --no-bytecode
grep -rc "mock-challenge" dist/_expo/static/js/android   # expect 0
```

Never log codes, names or phone numbers.

## Input rules

- **Names** can use any script, including the invisible joiners in Indian scripts. Digits and most symbols are rejected.
- **Mobile numbers** are checked by `libphonenumber-js` against the selected country. Landlines are rejected.
- **Country names** are in English only.

## Test on an Android phone

Start the app as described in [mobile-setup.md](mobile-setup.md), then check:

- [ ] Get Started opens registration, and Continue with empty fields shows two errors.
- [ ] A name in Malayalam or another Indian script is accepted.
- [ ] The country list opens, search works, and the keyboard doesn't cover the results.
- [ ] The keyboard doesn't cover the field being typed in or make Continue unreachable.
- [ ] The number keyboard opens on Verify, and pasting a code works.
- [ ] `0000` is rejected and `1234` opens the Chat Console.
- [ ] Resend becomes available after 30 seconds.
- [ ] After 5 minutes, `1234` is rejected until a new code is requested.
- [ ] The Android back button goes Verify → form → Welcome.
- [ ] On the Chat Console, the back button leaves the app instead of returning to Verify.
- [ ] Options → Log out returns to Welcome, and Back doesn't reopen the Chat Console.
- [ ] The chosen language is kept after closing and reopening the app.
- [ ] TalkBack reads field names, errors, the code field and the resend button.
- [ ] Nothing is cut off with the largest system font size.

## Needed from the Mobile SDK

Real sign-in is blocked until Master Architecture confirms:

1. The SDK's package name, version policy, and Expo compatibility, including whether it needs a development build instead of Expo Go.
2. How verification is started, resent and completed, with the code length, expiry and limits.
3. How registration differs from login, including numbers that are already registered or unknown.
4. Error types, so they can be mapped to messages.
5. Session restore, refresh, expiry and logout, and who owns secure storage.
6. How DEV, UAT and PROD are selected.

To integrate, add an SDK-backed adapter beside the mock and select it in `create-auth-adapter.ts`. The screens should need little change unless the real flow differs.
