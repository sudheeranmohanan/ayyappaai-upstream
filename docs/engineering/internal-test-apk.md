# Internal testing APK

A standalone Android app for testers. It runs without Expo Go, a computer or a backend, using the same mock sign-in and sample replies as development. **It is not a production release. Don't publish it or give it to pilgrims.**

## Build it

You need a free [Expo account](https://expo.dev/signup). The app is built on Expo's servers from the files in your working folder, including changes that aren't committed. Commit first, so that the build can be traced to a commit.

```bash
cd apps/mobile
npx eas-cli login
npx eas-cli init
npx eas-cli build --platform android --profile internal-test
```

- `init` is needed once. It creates the project in your Expo account and adds its ID to `app.json`. Commit that change. The ID isn't a secret.
- At the first build, answer **Yes** to generating a new Android keystore. Expo keeps it. Don't add a keystore to the repository.

When the build finishes, download it under the expected name:

```bash
curl -L -o ayyappaai.apk "<artifact URL from the build output>"
```

## Install it

1. Open the build link on the Android phone, or copy `ayyappaai.apk` to it.
2. Open the file. If Android asks, allow your browser or file app to install unknown apps.
3. Play Protect may warn that it doesn't know the app. Choose to install it anyway only if you got the file from this build.
4. Open **AyyappaAI**, enter a valid mobile number such as `9876543210`, and use the code `1234`.

Then follow the checklists in [authentication-ui.md](authentication-ui.md) and [chat-console.md](chat-console.md). Later builds install over earlier ones.

## How the mocks stay out of production

The mocks run in a release build only if all of these were set when it was built:

| Variable | Value |
|---|---|
| `EXPO_PUBLIC_INTERNAL_TEST` | `true` |
| `EXPO_PUBLIC_AUTH_MODE` | `mock` |
| `EXPO_PUBLIC_CHAT_MODE` | `mock` |

- Only the `internal-test` profile in `eas.json` sets them. `tests/internal-build.test.tsx` fails if another profile does.
- Never add `EXPO_PUBLIC_INTERNAL_TEST` to another profile, to an EAS environment or to an `.env` file.
- Without the first variable the mock code isn't in the bundle at all.
- The app ID is `com.ayyappaai.mobile.internaltest`. It is separate from the production ID, which hasn't been chosen. Choose it before adding a production profile.

## Known limitations

- There is no real sign-in, SMS, AI, trip or booking.
- Sample conversations are saved on the phone without encryption. Testers shouldn't type real personal details.
- Anyone who has the APK can sign in with `1234`.
- The app doesn't update itself. Install each new build by hand.
