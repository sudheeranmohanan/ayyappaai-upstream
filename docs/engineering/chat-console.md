# Chat Console (M3 and M4)

The landing screen after sign-in, running on **sample replies**. No AI, backend or network is used. Real replies need the official AyyappaAI Mobile SDK, as set out in [ADR-009](../architecture/ADR-009-sdk-first-architecture.md).

## Structure

```text
Chat screen             features/conversation/chat-console-screen.tsx
   ↓
Conversation state      features/conversation/conversation-store.ts
   ↓
Adapter interface       integrations/conversation/conversation-adapter.ts
   ↓
create-conversation-adapter.ts ─┬─ mock/                                  development only
                                └─ unavailable-conversation-adapter.ts    everything else
```

The adapter interface is internal to this app. It is **not** an SDK or API contract, and Downstream shouldn't treat it as a proposal.

| Component | Purpose |
|---|---|
| `chat-header` | Brand, conversation title, and the Conversations and Options buttons |
| `message-list` | The list, scrolling and **Jump to latest** |
| `welcome-panel` | Greeting and suggested prompts |
| `message-item`, `message-text` | User messages, and replies with paragraphs, bullets, cards and errors |
| `cards/` | The five card types. See [Cards](#cards) |
| `composer` | Message field, Send or Stop, and the attachment button |
| `history-sheet`, `options-sheet` | Conversations; language and logout |

## Conversation state

`conversation-store.ts` is a small plain store, read with `useSyncExternalStore`. Each call sees the result of the previous one, so a double tap can't send twice.

- A conversation is created by its first message, which becomes its title.
- Conversations and messages keep the same ID for life, including after a restart.
- Each reply belongs to one conversation and one message ID. A reply continues in its own conversation if the user opens another.
- Unsent text and unsubmitted card choices are kept with their conversation.

### Reply lifecycle

```text
submitting ──▶ responding ──┬──▶ completed
     │                      ├──▶ cancelled      the user pressed Stop
     └──────────────────────┴──▶ interrupted, timeout, failed, rejected, unavailable
```

A conversation with no reply yet is idle, which needs no stored status. These are internal states, not SDK events.

| Status | Meaning | Try again |
|---|---|---|
| `submitting` | Sent, and nothing has arrived | |
| `responding` | Text or cards are arriving | |
| `completed` | Finished | No |
| `cancelled` | Stopped by the user | Yes |
| `interrupted` | The connection was lost, or the app closed | Yes |
| `timeout`, `failed` | A temporary problem | Yes |
| `rejected` | Asking again won't help | No |
| `unavailable` | No assistant is connected | Yes |

- **A reply ends once.** After that, late text, cards and a second ending are ignored. This covers Stop, a retry that overlaps the old attempt, and logging out.
- **Stop** keeps the text received so far.
- **Try again replaces the incomplete reply**, in the same message. The user's message is never repeated. The request has the same reply ID and an `attempt` number that goes up by one.
- The app sets no timeout of its own. Deciding that a request took too long belongs to the SDK.

### Saved conversations

In development, sample conversations are saved on the device so that restarting can be tested.

- `conversation-history.ts` saves at most once a second, and when the app goes to the background. Up to a second of a reply can be lost if the app is killed.
- After a restart, sign in with the same number to get the conversations back. The one that was open opens again.
- A reply that was still arriving is marked `interrupted`. Nothing is sent again until the user asks.
- Saved data is checked before use. A damaged conversation is left out, and data in another schema version is ignored. Raise `SNAPSHOT_VERSION` if the saved shape changes.
- The oldest conversations are dropped beyond about 400,000 characters, because Android can't read back values over 2 MB.
- Unsent messages are not saved.

**Privacy:** the storage is AsyncStorage, which isn't encrypted, so it belongs to the mock adapter and isn't in release bundles, except the [internal testing APK](internal-test-apk.md). The real history will come from the Mobile SDK. There is one slot on the device. Logging out deletes it, and so does signing in with another number. The mock account ID is a short hash that tells test numbers apart. It isn't a security measure.

## Cards

A reply can carry cards. Their types are in `integrations/conversation/cards.ts`, and are internal to this app.

| Card | Purpose | Answer |
|---|---|---|
| Information | Text, label and value pairs, one optional action | The action |
| Selection | One choice from a list | The option |
| Input | One date, today or later, from the phone's own calendar | The date, as YYYY-MM-DD |
| Review | A summary, with **Continue** and **Edit** | Which one |
| Confirmation | **Confirm** and **Change** | Which one |

```text
Card ──▶ conversation store ──▶ CardInteraction ──▶ adapter ──▶ next reply
         checks the answer
```

- A card only collects an answer. It never calls an adapter or decides what happens next.
- `card-rules.ts` checks every answer, for the error shown on the card and again in the store.
- The answer appears as a user message and is sent with a `CardInteraction`. Its ID comes from the message and card, so a retry has the same ID.
- A card can be answered once, and only in the latest completed reply. If the conversation moves on, it shows "No longer active".
- Reopening a conversation shows the answers and never sends them again.
- Card text comes from the assistant, so it is in the conversation's language. Buttons, errors and dates use the interface language.

### Context

`getConversationContext` lists the choices made on one conversation's cards, so a sample reply can say "by road on 15 January 2027". It is worked out from that conversation's messages and isn't stored separately, so it can't leak into another conversation or account.

It exists for the mock only. Downstream will own the real conversation context and every decision based on it.

## How replies appear

1. The adapter sends pieces of text of any size.
2. `reply-buffer.ts` groups them into one screen update every 100 ms at most.
3. Only the row being written renders again.
4. `message-blocks.ts` splits the text into paragraphs and bullets. There is no other formatting.

With reduced motion, whole paragraphs appear at a time and scrolling isn't animated.

Screen readers hear that AyyappaAI is responding, then "Reply ready" once at the end.

## Scrolling

`use-follow-scroll.ts` holds the rules:

- A new conversation stays at the greeting until the user sends something. The greeting is part of the list, so starting a conversation never makes the screen jump.
- While the user is at the end, the list follows when the content gets taller. That is once per line, not once per piece of text.
- Any upward scroll stops following. The app only ever scrolls down, so upward movement always comes from the user.
- A new message, or more of a reply, then shows **Jump to latest**. A card changing height doesn't. Tapping it, or scrolling back to the end, starts following again.
- Opening the keyboard keeps the latest message visible.
- Reopening a conversation jumps to its latest message, drawing 50 rows at a time without animation. The last row's layout ends this. Don't use `onEndReached` for it without measuring.

Scroll to the measured content height, not with `FlatList.scrollToEnd`. That method uses row sizes that are out of date while a row is growing, and it stopped up to 169 px short in testing.

## Sample replies

`.env.development` sets `EXPO_PUBLIC_CHAT_MODE=mock`. The mock also needs a development build or the [internal testing APK](internal-test-apk.md), and it is left out of other release bundles, in the same way as the [authentication mock](authentication-ui.md#production-boundary). Otherwise every message gets "AyyappaAI isn’t available right now."

Replies are in English, whatever the interface language. They are general background for development, **not reviewed pilgrimage guidance**, and must not be shipped.

To see the cards, tap **Plan my Sabarimala pilgrimage** and answer the questions. It is a fixed script: **no trip is created**, and the group size is an example.

To test other situations, send one of these as the whole message. Each gives the same result every time. Except for `/reject`, **Try again** then succeeds.

| Message | Result |
|---|---|
| `/long` | A reply of about 20 seconds, for Stop and scrolling |
| `/slow` | Nothing for 6 seconds, then a reply |
| `/interrupt` | Stops partway through |
| `/timeout` | Times out after 8 seconds |
| `/fail` | Fails before any text |
| `/reject` | Fails every time, with no Try again |

## Long conversations

Measured in desktop Chromium at phone size, using a development build. **This shows how the list behaves, not how fast a phone is.**

| Messages | Time to the latest message | Typical frame while a reply streams |
|---|---|---|
| 50 | Under 0.1 s | 17 ms |
| 100 | Under 0.1 s | 17 ms |
| 200 | Under 0.5 s | 17 ms |

## Test on an Android phone

Stop any Expo server that is already running, start a new one as described in [mobile-setup.md](mobile-setup.md), then sign in with code `1234`.

- [ ] Signing in opens the Chat Console with the greeting and four suggestions.
- [ ] The message field stays above the keyboard, without a gap or overlap.
- [ ] The field grows to about five lines, then scrolls.
- [ ] Back closes the keyboard first, then any open sheet, then leaves the app.
- [ ] A suggestion appears as a message at once, and the reply appears gradually.
- [ ] The list follows a long reply smoothly, and ends with the whole card visible.
- [ ] Scrolling up during a reply isn't interrupted, and **Jump to latest** works.
- [ ] Stop keeps the partial reply of `/long`, and the text stops at once.
- [ ] `/interrupt`, `/timeout` and `/fail` recover with Try again. `/reject` offers no Try again.
- [ ] **Plan my Sabarimala pilgrimage** goes through selection, date, review and confirmation.
- [ ] The selection card asks for a choice if Submit is pressed first.
- [ ] The date card opens Android's calendar, and days before today can't be chosen.
- [ ] Edit and Change start the questions again. Answered cards can't be changed.
- [ ] Quickly tapping Submit or Confirm twice sends one message.
- [ ] A choice that isn't submitted is still there after opening another conversation and coming back.
- [ ] After closing the app during `/long` and signing in with the same number, the reply is marked interrupted and can be retried.
- [ ] After sending `/long` several times, scrolling and reopening stay smooth.
- [ ] New chat, reopening a conversation, and unsent text all work.
- [ ] Indian-language messages show without clipped letters.
- [ ] Changing the language keeps the conversation, and changes card buttons and dates.
- [ ] Logging out and signing in again shows no earlier conversations, with the same number or another.
- [ ] TalkBack reads messages, the responding state, "Reply ready" and every button.
- [ ] Nothing is cut off with the largest font size, or with animations turned off.

## Known limitations

- Attachments, and adding pilgrims from a card, are shown as not available.
- Conversations can't be renamed, deleted or searched.
- Replies have paragraphs and bullets. Links, bold text and tables aren't supported.
- A selection card takes one choice, and an input card takes one date.
- Android's calendar dialog uses the phone's language, not the app's.
- New interface text in the five Indian languages is an unreviewed draft.

## Needed from the Mobile SDK

Real replies are blocked until Master Architecture confirms:

1. How replies are streamed, including event types, ordering, completion and cancellation.
2. How an interrupted reply is resumed or retried without being duplicated.
3. Message and conversation IDs, and who creates them.
4. How history is listed, loaded in pages, stored and deleted.
5. The structure of cards, how answers are sent, how repeated answers are recognized, and when a card expires.
6. The text format, and how the conversation language is chosen.
7. Error types, which of them can be retried, timeouts, limits and offline behaviour.
8. Attachment types, permissions and upload.
9. A stable account ID, to keep one account's data apart from another's on a shared phone.
10. Whether history may be kept on the device, and how it must be encrypted.
