---
name: publish-apk
description: Build the AyyappaAI internal-test Android APK on Expo (EAS) and replace the public download on ayyappaai.com. Use when the user asks for a new APK or Android build, to update or publish the APK, or to connect to the DigitalOcean server that hosts the download.
---

# Build and publish the test APK

Background, install steps and limitations: `docs/engineering/internal-test-apk.md`.

## Rules

- Build only when the user asks. After a successful `internal-test` build, publish it without asking again (owner's standing approval, 2027-01-02).
- Only the `internal-test` profile may be published, and only to the existing link. App stores, other sites and other profiles need new approval.
- Don't commit, push or merge unless the user asks.
- Never print, log or commit the SSH key or a password. Never commit an APK.
- Don't claim that an APK was built, published or tested unless it was. Only the user can confirm that it works on a phone.
- On the server, change only the files that the publish script handles. Anything else needs the user's go-ahead. `sudo` needs the user, who runs the command on the server.

## Steps

Run these from `apps/mobile`.

1. **Check.** Run `git status`, `npm run typecheck`, `npm run lint`, `npx jest --maxWorkers=2`, `npm run doctor` and `npm ci --dry-run`. Stop if one fails. If there are uncommitted changes, tell the user that the build will include them.
2. **Build.** Run `npx eas-cli@latest whoami`. If it isn't logged in, ask the user to run `npx eas-cli login`. Then:
   ```bash
   npx eas-cli@latest build --platform android --profile internal-test --non-interactive --no-wait --json
   ```
   Wait in the background with `npx eas-cli@latest build:view <ID> --json`. A build takes about 20 minutes. If it fails, read its log, explain the cause and don't publish.
3. **Download.** Save `artifacts.buildUrl` as `ayyappaai.apk` in `apps/mobile`. Git ignores it.
4. **Connect.** Run `ssh -o BatchMode=yes ayyappaai-do true`. If it fails, run `../../.claude/skills/publish-apk/setup-ssh.sh`. If the host key has changed, stop and tell the user.
5. **Publish.** Run `scripts/publish-apk.sh ayyappaai.apk`. It must end with "Live and identical".
6. **Record.** Add the version code, date and SHA-256 to the table in `docs/engineering/internal-test-apk.md`.
7. **Report.** Give the public link, build ID, source commit, version code, login steps and what hasn't been tested on a phone. Ask whether to commit the record.
