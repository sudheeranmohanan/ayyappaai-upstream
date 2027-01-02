import AsyncStorage from '@react-native-async-storage/async-storage';

import {
  createSnapshot,
  readSnapshot,
  SAVE_INTERVAL_MS,
  startHistorySync,
} from '@/features/conversation/conversation-history';
import {
  createConversationStore,
  getActiveConversation,
  type AssistantMessage,
  type Conversation,
} from '@/features/conversation/conversation-store';
import type {
  ConversationAdapter,
  ReplyEvent,
  ReplyResult,
} from '@/integrations/conversation/conversation-adapter';
import {
  createMockLocalHistory,
  MOCK_HISTORY_KEY,
} from '@/integrations/conversation/mock/mock-local-history';

const tick = (ms = SAVE_INTERVAL_MS) => jest.advanceTimersByTimeAsync(ms);

beforeEach(async () => {
  jest.useFakeTimers();
  await AsyncStorage.clear();
});
afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

/** Starts the chat for an account, as opening the app and signing in does. */
async function start(accountId = 'a') {
  const calls: { emit: (event: ReplyEvent) => void; settle: (result: ReplyResult) => void }[] = [];
  const adapter: ConversationAdapter = {
    isMock: true,
    localHistory: createMockLocalHistory(),
    reply: (_request, emit) => new Promise((settle) => calls.push({ emit, settle })),
  };
  const store = createConversationStore(adapter, { restoring: true });
  const sync = startHistorySync(store, adapter.localHistory!, accountId);
  await tick(0);
  const active = () => getActiveConversation(store.getState());
  return { store, sync, calls, active };
}

const conversation = (id: string, size = 2, length = 2): Conversation => ({
  id,
  title: id,
  messages: Array.from({ length: size }, (_, index) =>
    index % 2 === 0
      ? { id: `${id}-m-${index}`, role: 'user', text: 'x'.repeat(length) }
      : {
          id: `${id}-m-${index}`,
          role: 'assistant',
          text: 'x'.repeat(length),
          cards: [],
          status: 'completed',
          attempt: 1,
        },
  ),
});

describe('after a restart', () => {
  it('restores conversations, their order, IDs and the open one', async () => {
    const before = await start();
    before.store.send('First');
    before.calls[0]!.emit({ type: 'text', text: 'Answer' });
    before.calls[0]!.settle({ ok: true });
    before.store.startNew();
    before.store.send('Second');
    before.calls[1]!.settle({ ok: true });
    await tick();
    before.sync.stop();

    const after = await start();
    expect(after.store.getState().conversations).toEqual(before.store.getState().conversations);
    expect(after.active()?.title).toBe('Second');

    after.store.startNew();
    after.store.send('Third');
    const ids = after.store
      .getState()
      .conversations.flatMap(({ id, messages }) => [id, ...messages.map((m) => m.id)]);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('marks an unfinished reply as interrupted and lets it be retried', async () => {
    const before = await start();
    before.store.send('Hi');
    before.calls[0]!.emit({ type: 'text', text: 'Part' });
    await tick();
    before.sync.stop();

    const after = await start();
    expect(after.active()?.messages.at(-1)).toMatchObject({ text: 'Part', status: 'interrupted' });
    expect(after.calls).toHaveLength(0);
    after.store.retry();
    after.calls[0]!.emit({ type: 'text', text: 'Whole' });
    after.calls[0]!.settle({ ok: true });
    await tick();
    expect(after.active()?.messages).toHaveLength(2);
    expect(after.active()?.messages.at(-1)).toMatchObject({ text: 'Whole', status: 'completed' });
  });

  it('keeps card answers and does not send them again', async () => {
    const before = await start();
    before.store.send('Plan');
    before.calls[0]!.emit({
      type: 'card',
      card: { type: 'confirmation', id: 'c', title: 'Sure?' },
    });
    before.calls[0]!.settle({ ok: true });
    await tick();
    const messageId = before.active()!.messages[1]!.id;
    const answer = { type: 'confirmation', decision: 'confirm' } as const;
    before.store.respondToCard(messageId, 'c', answer, 'Confirm');
    before.calls[1]!.settle({ ok: true });
    await tick();
    before.sync.stop();

    const after = await start();
    expect((after.active()!.messages[1] as AssistantMessage).cards[0]?.response).toEqual(answer);
    expect(after.store.respondToCard(messageId, 'c', answer, 'Confirm')).toBe(false);
    expect(after.calls).toHaveLength(0);
  });

  it('accepts nothing until restoring has finished', async () => {
    const adapter: ConversationAdapter = {
      isMock: true,
      localHistory: null,
      reply: async () => ({ ok: true }),
    };
    const store = createConversationStore(adapter, { restoring: true });
    expect(store.send('Too early')).toBe(false);
    store.restore(null);
    expect(store.send('Now')).toBe(true);
  });
});

describe('accounts', () => {
  it('never shows one account another’s conversations, and removes them', async () => {
    const first = await start('a');
    first.store.send('Private');
    await tick();
    first.sync.stop();
    const second = await start('b');
    expect(second.store.getState().conversations).toEqual([]);
    expect(await AsyncStorage.getItem(MOCK_HISTORY_KEY)).toBeNull();
  });

  it('deletes everything on logout, even with a save under way', async () => {
    const { store, sync } = await start();
    store.send('Private');
    sync.flush();
    sync.clear();
    store.send('Later');
    await tick(5000);
    expect(await AsyncStorage.getItem(MOCK_HISTORY_KEY)).toBeNull();
  });
});

describe('saving', () => {
  it('is limited while a reply streams', async () => {
    const save = jest.mocked(AsyncStorage.setItem);
    save.mockClear();
    const { store, calls } = await start();
    store.send('Hi');
    for (let i = 0; i < 30; i += 1) {
      calls[0]!.emit({ type: 'text', text: 'word ' });
      await tick(100);
    }
    expect(save.mock.calls.length).toBeLessThanOrEqual(3);
    expect(save.mock.calls.length).toBeGreaterThan(0);
  });

  it('does not store the unsent message', async () => {
    const { store, sync } = await start();
    store.send('Sent');
    store.setDraft('my unsent secret');
    sync.flush();
    await tick();
    expect(await AsyncStorage.getItem(MOCK_HISTORY_KEY)).not.toContain('secret');
  });

  it('keeps the newest conversations that fit, and the end of a very long one', () => {
    const all = [conversation('new'), conversation('mid'), conversation('old', 2, 5000)];
    const ids = createSnapshot({ conversations: all, activeId: null }, 2000).conversations.map(
      ({ id }) => id,
    );
    expect(ids).toEqual(['new', 'mid']);

    const long = conversation('long', 200, 100);
    const [kept] = createSnapshot({ conversations: [long], activeId: null }, 5000).conversations;
    expect(kept!.messages.length).toBeLessThan(200);
    expect(kept!.messages.at(-1)).toBe(long.messages.at(-1));
  });

  it('carries on when storage fails', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    jest.spyOn(AsyncStorage, 'getItem').mockRejectedValue(new Error('broken'));
    const { store } = await start();
    expect(store.send('Hi')).toBe(true);
    expect(warn).toHaveBeenCalled();
  });
});

describe('damaged data', () => {
  it.each([
    ['nothing', null],
    ['text', 'hello'],
    ['an older version', { version: 0, conversations: [conversation('a')], activeId: 'a' }],
    ['a newer version', { version: 2, conversations: [conversation('a')], activeId: 'a' }],
    ['no list', { version: 1, conversations: {} }],
  ])('starts empty with %s', (_, data) => {
    expect(readSnapshot(data)).toBeNull();
  });

  it('leaves out damaged conversations and keeps the rest', () => {
    const good = conversation('good');
    const withCard = (card: unknown) => ({
      ...conversation('bad'),
      messages: [
        {
          id: 'z',
          role: 'assistant',
          text: '',
          status: 'completed',
          attempt: 1,
          cards: [{ card }],
        },
      ],
    });
    const read = readSnapshot({
      version: 1,
      activeId: 7,
      conversations: [
        null,
        { id: 'x', title: 'No messages', messages: [] },
        { ...conversation('y'), messages: [{ id: 'q', role: 'robot', text: '' }] },
        withCard({ type: 'hologram', id: 'h', title: 'h' }),
        withCard({ type: 'selection', id: 'h', title: 'h' }),
        good,
        good,
      ],
    });
    expect(read).toEqual({ conversations: [good], activeId: null });
  });

  it('starts empty when the file is not JSON', async () => {
    await AsyncStorage.setItem(MOCK_HISTORY_KEY, '{"accountId":"a","snap');
    const { store } = await start();
    expect(store.getState()).toMatchObject({ conversations: [], restoring: false });
  });
});
