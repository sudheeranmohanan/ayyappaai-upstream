# Chat Console (M3)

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
| `message-item` | User messages, and replies with their cards and errors |
| `action-card` | Cards inside replies. Without `onAction`, the card says it isn't available |
| `composer` | Message field, Send or Stop, and the attachment button |
| `history-sheet`, `options-sheet` | Conversations; language and logout |

## Conversation state

`conversation-store.ts` is a small plain store, read with `useSyncExternalStore`. Each call sees the result of the previous one, so a double tap can't send twice.

- A conversation is created by its first message, which becomes its title.
- Each reply belongs to one conversation and one message ID. A reply continues in its own conversation if the user opens another.
- Stopping keeps the text received so far and ignores anything that arrives later.
- A failed or stopped reply keeps the user's message. **Try again** reuses the same reply, so nothing is duplicated.
- Unsent text is kept with its conversation.

### History and privacy

Conversations are held **in memory only**. Logging out removes the chat screen and everything in it, so the next person to sign in starts with none. Closing the app has the same effect, because the mock session also ends. Nothing a pilgrim types is written to the device. Lasting history will come from the Mobile SDK.

## How replies appear

1. The adapter sends pieces of text of any size.
2. `reply-buffer.ts` groups them into one screen update every 100 ms at most.
3. Only the row being written renders again.

With reduced motion, whole paragraphs appear at a time and scrolling isn't animated.

Screen readers hear that AyyappaAI is responding, then "Reply ready" once at the end.

## Scrolling

`use-follow-scroll.ts` holds the rules:

- A new conversation stays at the greeting until the user sends something. The greeting is part of the list, so starting a conversation never makes the screen jump.
- While the user is at the end, the list follows when the content gets taller. That is once per line, not once per piece of text.
- Any upward scroll stops following. The app only ever scrolls down, so upward movement always comes from the user.
- New content then shows **Jump to latest**. Tapping it, or scrolling back to the end, starts following again.
- Opening the keyboard keeps the latest message visible.

Scroll to the measured content height, not with `FlatList.scrollToEnd`. That method uses row sizes that are out of date while a row is growing, and it stopped up to 169 px short in testing.

## Sample replies

`.env.development` sets `EXPO_PUBLIC_CHAT_MODE=mock`. The mock also needs a development build, and it is left out of release bundles, in the same way as the [authentication mock](authentication-ui.md#production-boundary). Otherwise every message gets "AyyappaAI isn’t available right now."

Replies are in English, whatever the interface language. They are general background for development, **not reviewed pilgrimage guidance**, and must not be shipped.

To test errors, send one of these as the whole message. **Try again** then succeeds.

| Message | Result |
|---|---|
| `/fail` | Fails before any text |
| `/interrupt` | Stops partway through |

## Test on an Android phone

Stop any Expo server that is already running, start a new one as described in [mobile-setup.md](mobile-setup.md), then sign in with code `1234`.

- [ ] Signing in opens the Chat Console with the greeting and four suggestions.
- [ ] The message field stays above the keyboard, without a gap or overlap.
- [ ] The field grows to about five lines, then scrolls.
- [ ] Back closes the keyboard first, then any open sheet, then leaves the app.
- [ ] A suggestion appears as a message at once, and the reply appears gradually.
- [ ] The list follows a long reply smoothly, and ends with the whole card visible.
- [ ] Scrolling up during a reply isn't interrupted, and **Jump to latest** works.
- [ ] Stop keeps the partial reply, and `/fail` and `/interrupt` recover with Try again.
- [ ] New chat, reopening a conversation, and unsent text all work.
- [ ] Indian-language messages show without clipped letters.
- [ ] Changing the language keeps the conversation.
- [ ] Logging out and signing in again shows no earlier conversations.
- [ ] TalkBack reads messages, the responding state, "Reply ready" and every button.
- [ ] Nothing is cut off with the largest font size, or with animations turned off.

## Known limitations

- Attachments and card actions are shown as not available.
- Conversations can't be renamed, deleted or searched.
- Replies are plain text. Links, bold text and tables aren't supported.
- New interface text in the five Indian languages is an unreviewed draft.

## Needed from the Mobile SDK

Real replies are blocked until Master Architecture confirms:

1. How replies are streamed, including event types, ordering, completion and cancellation.
2. How an interrupted reply is resumed or retried without being duplicated.
3. Message and conversation IDs, and who creates them.
4. How history is listed, loaded in pages, stored and deleted.
5. The structure of cards, and how their actions are confirmed.
6. The text format, and how the conversation language is chosen.
7. Error types, limits and offline behaviour.
8. Attachment types, permissions and upload.
