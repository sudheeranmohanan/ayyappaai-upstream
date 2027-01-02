# Mobile application setup

The AyyappaAI mobile app is in `apps/mobile`. It uses Expo SDK 58, React Native 0.88 and Expo Router. Android is the first release target, and the code stays compatible with iOS.

## Prerequisites

- Node.js 22.13 or later in the 22 line, or 24.3 or later in the 24 line. M1 was built with Node.js 24.22.2 and npm 11.19.1.
- An Android phone with a version of Expo Go that supports SDK 58. If the Play Store version doesn't, install it from [expo.dev/go](https://expo.dev/go).

Android Studio and the Android SDK are not needed.

## Install

```bash
cd apps/mobile
npm ci
```

To add a package that Expo or React Native depends on, use `npx expo install <package>`. It picks the version that matches the SDK.

## Run on an Android phone

A phone can't reach a Codespace directly, so start Expo with a tunnel:

```bash
npm run start:tunnel
```

1. Wait for `Tunnel ready` and the QR code.
2. In Expo Go, choose **Scan QR code** and scan it.
3. The first load takes longer while the bundle builds.

Sign-in uses mock authentication in development, with the code `1234`. The Chat Console uses sample replies. See [authentication-ui.md](authentication-ui.md) and [chat-console.md](chat-console.md) for how they work and for testing checklists.

Press `Ctrl+C` to stop. While the tunnel is running, anyone with its URL can load the development build.

The script runs `npx expo start --tunnel ngrok`, which needs no account. In SDK 58, plain `npx expo start --tunnel` uses Expo's own tunnel and fails until you run `npx expo login`.

If the phone and development machine share a network, `npm start` works without a tunnel.

## Checks

| Command | Purpose |
|---|---|
| `npm run check` | Type check, lint and tests |
| `npm run typecheck` | TypeScript in strict mode |
| `npm run lint` | ESLint; warnings fail |
| `npm test` | Jest and React Native Testing Library |
| `npm run doctor` | Expo configuration and dependency versions |
| `npx expo export --platform android` | Confirms the Android bundle builds; writes to `dist/` |

## Structure

| Folder | Contents |
|---|---|
| `app/` | Expo Router routes. Route files stay thin and render a screen from `features/` |
| `features/` | Screens and logic, grouped by feature |
| `components/ui/` | Reusable interface components |
| `design-system/` | Colour, typography and spacing tokens |
| `i18n/` | Interface languages, text catalogs and fallback |
| `integrations/` | Boundaries to outside systems. Holds the authentication and conversation adapter interfaces and their development mocks |
| `hooks/` | Shared hooks and font loading |
| `assets/` | App icon and splash images |
| `tests/` | Automated tests |

Folders for trips and pilgrims will be added with their first real code. There is no SDK adapter yet, because the Mobile SDK's package name and interfaces are not confirmed.

## Interface text and languages

- Add every interface string to `i18n/locales/en.ts`, then read it with `t()` from `useUiLanguage()`.
- `t()` returns the text and the language it is written in. Pass that language to `AppText` so it uses the right font. Missing translations fall back to English.
- Malayalam, Tamil, Hindi, Kannada and Telugu are unreviewed drafts, and the app says so when one is selected. After a fluent speaker approves a catalog, set its `translationStatus` to `reviewed` in `i18n/languages.ts`.
- The interface language is separate from the language used to talk with the assistant. Don't derive one from the other.

Manrope and DM Sans load at startup. Each Noto Sans font loads when its language is selected. Text uses the phone's own font until then, or if loading fails. The chosen language is saved on the device.

## Known limitations

- Sign-in is a development mock. Release builds can't sign in until the Mobile SDK is integrated.
- Chat replies are samples, and conversations are saved on the device only when the mocks are in use. Release builds can't reply until the Mobile SDK is integrated.
- The app icon and splash image are placeholders until brand artwork is approved.
- `package.json` overrides `react-dom` to match Expo's React version. Without it, npm can't resolve the dependencies. Review the override at each SDK upgrade.
- EAS Build is configured for the internal testing APK only. See [internal-test-apk.md](internal-test-apk.md). There is no production profile or production app ID yet.
