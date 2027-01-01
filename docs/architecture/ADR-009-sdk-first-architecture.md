# ADR-009 — Upstream–Downstream SDK-First Architecture

> **Status:** Reconstruction for architecture review, **not** a recovered copy of the original approved ADR. The SDK-first decision below is taken from the established AyyappaAI project context. Reconcile with the canonical Master Architecture ADR before marking this document `Accepted`.

- **Decision ID:** ADR-009
- **Scope:** AyyappaAI client applications and Downstream integration
- **Owner for canonical architecture decision:** AyyappaAI Master Architecture
- **Review status:** Pending canonical-document comparison

## Context

AyyappaAI is a multilingual, AI-first Sabarimala pilgrimage companion. Upstream delivers user experiences; Downstream owns backend capabilities, public APIs, AI orchestration, data, integrations, and official SDKs. The first Upstream release is a React Native + Expo mobile application (Android first, iOS compatible). A future Next.js web app is deferred.

Client applications must remain decoupled from backend implementation, transport changes, and privileged business logic.

## Decision

**Every Upstream–Downstream interaction must go through the official, Downstream-owned client SDK for the relevant platform.**

```text
AyyappaAI React Native Mobile Upstream
                ↓
        Upstream UI / feature layer
                ↓
    Upstream SDK application adapter
                ↓
    Official AyyappaAI Mobile SDK
                ↓
       Downstream Public APIs
                ↓
       Frames / AI Engines
```

For the deferred web client:

```text
AyyappaAI Next.js Web Upstream
              ↓
      Official Web SDK
              ↓
      Downstream Public APIs
```

### Ownership and boundaries

**Upstream owns:** native UI, navigation, accessibility, localization, presentation state, user interaction and local UI orchestration, SDK adapters, and isolated development mocks.

**Downstream owns:** official Mobile/Web SDKs, public API contracts, authentication/service transport behavior as specified by SDK, backend domain services, databases, events, AI/agent orchestration, authorization, and server-side workflows.

### Prohibited in Upstream

- Direct backend/internal service calls or bypassing the official SDK.
- Direct database or NATS connections.
- Duplicating SDK authentication, retries, transport, streaming protocol, or telemetry internals.
- Privileged AI orchestration, backend business logic or backend authorization checks as a substitute for Downstream enforcement.
- Inventing production endpoints, payloads, SDK package names, or method names.

### Development before SDK readiness

- UI development may use typed **frontend presentation models** and isolated mock adapters.
- Mock contracts are internal placeholders, **not** public backend or official SDK contracts.
- Real integration must wait for reviewed Downstream SDK contracts; map approved SDK models into frontend presentation models in one adapter layer.
- Never use development mocks as production identity/authentication or data persistence.

## Consequences

**Benefits:** decoupled releases, consistent integration patterns, testability, platform-specific SDK behavior, clear security ownership, and reduced duplicate client transport code.

**Costs/trade-offs:** Upstream depends on versioned SDK readiness; SDK contract changes require coordination; mock-to-real adapter verification is mandatory.

## MVP implications

- Mobile first: Welcome → Register/Login → Verification → Chat Console → Trip Creation → Pilgrim Management → Trip Workspace.
- The Chat Console is the primary authenticated landing experience; no conventional dashboard.
- Mobile authentication, assistant streaming, persistence, photos and trip operations require approved SDK support for production.
- DEV/UAT/PROD environments must be aligned across clients and Downstream through explicit configuration; branch names alone must not decide target environments.

## Open items for Master Architecture

1. Canonical Mobile SDK package name, version policy and distribution channel.
2. Identity, OTP/verification, session refresh and logout contracts.
3. Conversation streaming and message history interfaces.
4. Trip/pilgrim/group data and confirmation contracts.
5. Attachment/photo upload permissions and handling.
6. Offline behavior, SDK error mapping and compatibility testing.
7. Exact reference and status of the original ADR-009 document.

## Compliance checks

- Feature code imports the approved SDK only through an adapter boundary.
- No direct `fetch`/HTTP calls to Downstream in the mobile frontend.
- No database, event broker or internal-service dependencies in Upstream.
- Mocks are environment-gated and isolated.
- Any new contract proposal is reviewed through the Master Architecture process rather than silently implemented.
