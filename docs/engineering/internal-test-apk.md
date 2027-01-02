# Internal testing APK

A standalone Android app for testers. It runs without Expo Go, a computer or a backend, using the same mock sign-in and sample replies as development. **It is not a production release.** Don't publish it anywhere except the [approved website download](#website-download).

## Build it

You need an [Expo account](https://expo.dev/signup) with access to the `ayyappa-ai` organization. The app is built on Expo's servers from the files in your working folder, including changes that aren't committed. Commit first, so that the build can be traced to a commit.

```bash
cd apps/mobile
npx eas-cli login
npx eas-cli build --platform android --profile internal-test
```

- The app is already linked to the Expo project `@ayyappa-ai/ayyappa-ai` in `app.json`. The project ID isn't a secret.
- Expo created the signing keystore at the first build and keeps it. Don't add a keystore to the repository.
- Keep `react-native-worklets`, `react-native-reanimated` and `react-native-gesture-handler` in `package.json`, at the versions `npx expo install` picks. Without them npm installs newer versions that don't compile with this Expo SDK. Expo Go doesn't show the problem.
- Expo warns about a Gradle advisory, [GHSA-586q-8676-p43g](https://github.com/gradle/gradle/security/advisories/GHSA-586q-8676-p43g). It affects only builds with precompiled script plugins. As of 2027-01-02 this app and the Expo and React Native build plugins have none. Don't change the Gradle version alone: that breaks an SDK 58 build. Check again when upgrading the Expo SDK.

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

## Website download

The current test APK is public at <https://ayyappaai.com/downloads/ayyappaai.apk>, behind the site's **Download Android** button. Anyone can install it and sign in with `1234`, and the replies are samples.

**Approved exception (owner, 2027-01-02):** every new `internal-test` build replaces the file at this link. The approval doesn't cover app stores, other sites or other build profiles.

After each build, download the APK as shown above, then publish it:

```bash
cd apps/mobile
scripts/publish-apk.sh ayyappaai.apk
```

The script accepts only a signed `internal-test` APK. It replaces the file in one step, then downloads it from the website to check that it's identical.

It needs an SSH host called `ayyappaai-do` in `~/.ssh/config`, using the key in the Codespaces secret `AYYAPPAAI_DO_SSH_KEY`. In a new or rebuilt Codespace, run `.claude/skills/publish-apk/setup-ssh.sh` from the repository root to set it up. Keep the key outside the repository.

Claude Code follows the whole process with the `publish-apk` skill. Type `/publish-apk`, or ask for a new APK.

- **Go back one build:** the script keeps the replaced file as `~/ayyappaai.previous.apk` on the server. Copy it back to `downloads/ayyappaai.apk`. Phones that already have the newer build must uninstall it first, which deletes its saved chats.
- **Withdraw the app:** delete `downloads/ayyappaai.apk` in the website folder. Installed copies keep working.
- Replace it with the real release when one exists.

| Version code | Published | SHA-256 |
|---|---|---|
| 3 | 2027-01-02 | `faaa38e5b268772ca27f73f016bc0625ca5e66adb4ee56d198afdd3a528cb1cd` |

## How the mocks stay out of production

**Approved exception (owner, 2027-01-02):** the `internal-test` APK may use mock sign-in and sample replies in a release build, for now. This covers only the `internal-test` profile. Every other release build must keep refusing the mocks. Review it when the Mobile SDK is integrated.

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
