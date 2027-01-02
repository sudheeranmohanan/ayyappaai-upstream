# AyyappaAI Upstream — Claude Code Project Instructions

> **Status:** Reconstructed working draft for review (2026-12-27). This file is not a verbatim recovery of the original WSL `CLAUDE.md`. Compare with the original if it becomes available.

## 1. Project identity

- **Product:** AyyappaAI
- **Tagline:** The Pilgrim Companion
- **Purpose:** AI-first, multilingual Sabarimala pilgrimage companion.
- **Experience:** Premium, conversational-first, mobile-native; not a traditional travel-booking dashboard.
- **Repository:** `sudheeranmohanan/ayyappaai-upstream`
- **Primary client:** React Native + Expo, Android first; preserve iOS compatibility.
- **Deferred client:** Next.js web/PWA; do not implement unless explicitly requested.
- **Development environment:** GitHub Codespaces; Claude Code.

## 2. Mandatory working rules

1. Inspect repository status and existing code before edits. Preserve source, history, docs, and uncommitted changes.
2. Work only in the Upstream repository. Never modify `sudheeranmohanan/ayyappaai` (Downstream) without explicit authorization.
3. Follow **ADR-009: Upstream–Downstream SDK-First Architecture** (`docs/architecture/ADR-009-sdk-first-architecture.md`).
4. Upstream consumes Downstream capabilities **only through the official Mobile SDK**, owned by Downstream. Do not invent SDK package names, methods, endpoints, or schemas.
5. Do **not** directly call Downstream APIs or internal backend services, access databases, connect to NATS, duplicate SDK transport/authentication/retry logic, or implement privileged AI orchestration or backend business logic.
6. Isolate frontend adapters and contract-compliant mocks from presentation components. Label mocks clearly; do not ship mock-authenticated flows as production functionality.
7. Use strict TypeScript, idiomatic React Native and Expo Router, reusable components, accessible interactions, and minimal dependencies.
8. Implement one approved milestone at a time. Do not expand scope without review.
9. Never silently alter architecture decisions. Record unresolved SDK/contracts questions for the Master Architecture discussion.
10. No secrets or credentials in the repository, logs, screenshots, or examples.
11. Do not switch branches, merge, push, deploy, or release automatically unless instructed for that specific action.

## 3. Branching and environments

- `feature/*` → `develop` → `uat` → `main`.
- `develop` = DEV integration; `uat` = validation; `main` = production release baseline.
- Use pull requests and checks for promotions. Avoid force pushes.
- Do not conflate branch names with runtime environment configuration. Explicitly configure DEV/UAT/PROD builds, app identifiers, EAS profiles, and approved SDK environments.

## 4. Application architecture

```text
React Native / Expo screens
        ↓
Frontend feature + application state
        ↓
Upstream application adapter
        ↓
Official AyyappaAI Mobile SDK (Downstream-owned)
        ↓
Downstream public APIs → Frames / AI Engines
```

- Keep presentation state separate from remote/server state.
- SDK may handle transport, authentication lifecycle, versioning, retry, and telemetry according to its published contract.
- Never embed backend credentials or private business rules in the mobile app.
- Use secure device storage for sensitive tokens only as specified by SDK/auth contracts; never use AsyncStorage for secrets.

## 5. Product navigation

1. Welcome / language selection.
2. Registration or login.
3. Verification using the approved identity flow (OTP is a proposed UX; do not invent production mechanics).
4. After authentication, land directly in the **AI Chat Console** (no dashboard).
5. Chat-driven trip creation, pilgrim/group management, photo attachments, confirmation, Trip Workspace and subsequent services.

## 6. Design system

- Premium Black: `#111111`
- Temple Gold: `#C9A24D`
- Surface: `#1B1B1B`
- Primary Text: `#F8F6F0`
- White: `#FFFFFF`; Silver: `#B8BDC5`; Sandalwood Ivory: `#FAF6ED`; Graphite: `#525252`
- Typography: Manrope headings, DM Sans UI, Noto Sans families for Indian scripts, with appropriate system fallback.
- Design principle: **premium sacred minimalism**—mobile-first, accessible, conversational, minimal navigation, restrained motion and rich contextual action cards.

## 7. Supported languages

English (`en`), Malayalam (`ml`), Tamil (`ta`), Hindi (`hi`), Kannada (`kn`), Telugu (`te`). English default.

- Keep all UI strings localizable.
- UI language and conversational AI language are independent.
- Draft translations require fluent review; do not silently present them as approved.
- Persist language selection when implemented; respect language-appropriate font loading.

## 8. Chat interaction expectations

- First messages remain visible at conversation start.
- Introduce messages progressively, one at a time; progressive/streaming assistant rendering where supported.
- Natural, gentle conditional auto-scrolling; do not pull users away from historical messages.
- Preserve history; provide contextual action cards and attachment affordances.
- Respect reduced-motion preferences; avoid prominent progress-bar animation.
- Mock data stays in isolated adapters until official SDK contracts exist.

## 9. Engineering quality

- Expo-managed app under `apps/mobile/` unless repository inspection dictates otherwise.
- TypeScript strict mode; lint; Expo compatibility checks; unit/component tests with React Native Testing Library; E2E/device testing when available.
- Proper loading, empty, error, offline/network-interruption and retry experiences.
- Accessibility: labels, focus, contrast, touch targets, screen-reader semantics and reduced motion.
- Review `npm audit` findings by actual runtime exposure; no `npm audit fix --force` without approval.
- Document changes under `docs/engineering/`, designs under `docs/design/`, architecture decisions under `docs/architecture/`.

## 10. Milestones and review gates

- **M1:** Expo foundation, design system, welcome screen, localization foundation, Android preview.
- **M2:** Registration, login and verification UI using isolated mocks; no invented production auth contract.
- **M3:** Mobile AI Chat Console with progressive replies, history and contextual cards, using isolated mocks.
- **M4:** Conversation reliability (stop, retry, recovery, restored history) and interactive cards, using isolated mocks.
- **M5:** SDK-backed authentication and session behavior when approved contract exists.
- **M6:** Conversational trip creation.
- **M7:** Pilgrim and group management.
- **M8:** Photos and Trip Workspace.
- **M9:** Approved full SDK integration and regression testing.
- **M10:** Android MVP release readiness.

For each milestone: inspect, implement only approved scope, run relevant checks, report changed files/tests/risks/open contracts, then stop for review.

## 11. Current checkpoint note

As of 2027-01-02:

- **M1** to **M4** are complete in code and promoted through `develop` and `uat` to `main`.
- Authentication and chat replies are development mocks. Release builds refuse both until the Mobile SDK is integrated, except the `internal-test` APK (`docs/engineering/internal-test-apk.md`).
- The `internal-test` APK was built on 2027-01-02 (version code 3). The owner confirmed that it opens, logs in, replies and shows the travel date calendar on an Android phone. The owner approved its use of mocks, and its public download from ayyappaai.com, as exceptions for now.
- After every successful `internal-test` build, publish the APK to the same public link by following the `publish-apk` skill (`.claude/skills/publish-apk/SKILL.md`). The owner gave standing approval for this on 2027-01-02. It covers no other build profile.
- Automated checks pass for all four. **The full Android checklists have not been confirmed for any milestone.**

Verify actual repository state before taking further action.
