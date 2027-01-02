import {
  createConversationStore,
  getActiveConversation,
  isResponding,
  type AssistantMessage,
  type ConversationStore,
} from '@/features/conversation/conversation-store';
import { fontLanguageFor } from '@/i18n/script';
import type {
  ConversationAdapter,
  ReplyEvent,
  ReplyRequest,
  ReplyResult,
} from '@/integrations/conversation/conversation-adapter';
import { createConversationAdapter } from '@/integrations/conversation/create-conversation-adapter';
import type { Card, CardResponse } from '@/integrations/conversation/cards';
import {
  createMockConversationAdapter,
  mockConversationConfig,
  mockScenarios,
} from '@/integrations/conversation/mock/mock-conversation-adapter';
import { findMockReply } from '@/integrations/conversation/mock/mock-replies';

interface Call {
  request: ReplyRequest;
  emit: (event: ReplyEvent) => void;
  signal: AbortSignal;
  settle: (result: ReplyResult) => void;
  fail: () => void;
}

/** An adapter the test drives by hand. */
function setup() {
  const calls: Call[] = [];
  const adapter: ConversationAdapter = {
    isMock: true,
    localHistory: null,
    reply: (request, emit, signal) =>
      new Promise((settle, reject) => {
        calls.push({ request, emit, signal, settle, fail: () => reject(new Error('lost')) });
      }),
  };
  return { store: createConversationStore(adapter), calls };
}

const tick = (ms = 100) => jest.advanceTimersByTimeAsync(ms);
const active = (store: ConversationStore) => getActiveConversation(store.getState());
const lastReply = (store: ConversationStore) => active(store)?.messages.at(-1) as AssistantMessage;
const texts = (store: ConversationStore) => active(store)?.messages.map(({ text }) => text);
const say = (text: string): ReplyEvent => ({ type: 'text', text });

const modeCard: Card = {
  type: 'selection',
  id: 'travel-mode',
  title: 'How?',
  options: [
    { id: 'road', label: 'By Road' },
    { id: 'air', label: 'By Air' },
  ],
};
const road: CardResponse = { type: 'selection', optionId: 'road' };

/** Sends a message and completes its reply with the card. Returns the reply's ID. */
async function askWithCard(store: ConversationStore, calls: Call[], text = 'Plan') {
  store.send(text);
  const call = calls.at(-1)!;
  call.emit({ type: 'card', card: modeCard });
  call.settle({ ok: true });
  await tick();
  return lastReply(store).id;
}

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

describe('sending', () => {
  it('adds the message and a responding reply at once, and clears the draft', () => {
    const { store } = setup();
    store.setDraft('  Namaskaram\nSwami ');
    expect(store.send(store.getState().draft)).toBe(true);
    expect(texts(store)).toEqual(['  Namaskaram\nSwami ', '']);
    expect(active(store)?.title).toBe('Namaskaram Swami');
    expect(isResponding(active(store))).toBe(true);
    expect(store.getState().draft).toBe('');
  });

  it('ignores empty messages and a second send while responding', () => {
    const { store, calls } = setup();
    expect(store.send(' \n ')).toBe(false);
    expect(store.send('One')).toBe(true);
    expect(store.send('One')).toBe(false);
    expect(store.getState().conversations).toHaveLength(1);
    expect(calls).toHaveLength(1);
  });

  it('keeps several turns in order with unique, stable IDs', async () => {
    const { store, calls } = setup();
    for (const [index, text] of ['One', 'Two', 'Three'].entries()) {
      store.send(text);
      calls[index]!.emit(say(`Reply ${text}`));
      calls[index]!.settle({ ok: true });
      await tick();
    }
    expect(texts(store)).toEqual(['One', 'Reply One', 'Two', 'Reply Two', 'Three', 'Reply Three']);
    expect(new Set(active(store)?.messages.map(({ id }) => id)).size).toBe(6);
  });
});

describe('streaming', () => {
  it('groups fast pieces into one update and never loses text', async () => {
    const { store, calls } = setup();
    store.send('Hi');
    const listener = jest.fn();
    store.subscribe(listener);
    for (const letter of 'Swamiye') {
      calls[0]!.emit(say(letter));
    }
    expect(listener).not.toHaveBeenCalled();
    await tick();
    expect(listener).toHaveBeenCalledTimes(1);
    expect(lastReply(store).text).toBe('Swamiye');
    calls[0]!.emit(say(' Saranam'));
    calls[0]!.emit({ type: 'card', card: modeCard });
    calls[0]!.settle({ ok: true });
    await tick();
    expect(lastReply(store)).toMatchObject({
      text: 'Swamiye Saranam',
      cards: [{ card: modeCard }],
      status: 'completed',
    });
  });

  it('shows whole paragraphs with reduced motion', async () => {
    const { store, calls } = setup();
    store.setReducedMotion(true);
    store.send('Hi');
    calls[0]!.emit(say('First para'));
    await tick();
    expect(lastReply(store).text).toBe('');
    calls[0]!.emit(say('graph.\n\nSecond'));
    await tick();
    expect(lastReply(store).text.trim()).toBe('First paragraph.');
    calls[0]!.settle({ ok: true });
    await tick();
    expect(lastReply(store).text).toBe('First paragraph.\n\nSecond');
  });

  it('leaves other messages untouched, so their rows need not render again', async () => {
    const { store, calls } = setup();
    store.send('Hi');
    const question = active(store)?.messages[0];
    calls[0]!.emit(say('Hello'));
    await tick();
    expect(active(store)?.messages[0]).toBe(question);
  });
});

describe('stopping and errors', () => {
  it('keeps the text so far and ignores anything that arrives later', async () => {
    const { store, calls } = setup();
    store.send('Hi');
    calls[0]!.emit(say('Partial'));
    store.stop();
    expect(calls[0]!.signal.aborted).toBe(true);
    expect(lastReply(store)).toMatchObject({ text: 'Partial', status: 'cancelled' });
    calls[0]!.emit(say(' late'));
    calls[0]!.settle({ ok: true });
    await tick();
    expect(lastReply(store)).toMatchObject({ text: 'Partial', status: 'cancelled' });
  });

  it.each(['settle', 'throw'])('keeps the question when a reply fails (%s)', async (how) => {
    const { store, calls } = setup();
    store.send('Hi');
    calls[0]!.emit(say('Partial'));
    if (how === 'throw') {
      calls[0]!.fail();
    } else {
      calls[0]!.settle({ ok: false, reason: 'interrupted' });
    }
    await tick();
    expect(texts(store)).toEqual(['Hi', 'Partial']);
    expect(lastReply(store).status).toBe('interrupted');
  });

  it('retries in place without duplicating messages', async () => {
    const { store, calls } = setup();
    store.send('Hi', 'plan');
    const { id } = lastReply(store);
    calls[0]!.settle({ ok: false, reason: 'interrupted' });
    await tick();
    store.retry();
    store.retry();
    expect(calls).toHaveLength(2);
    expect(calls[1]!.request).toEqual({ ...calls[0]!.request, attempt: 2 });
    calls[1]!.emit(say('Better'));
    calls[1]!.settle({ ok: true });
    await tick();
    expect(texts(store)).toEqual(['Hi', 'Better']);
    expect(lastReply(store).id).toBe(id);
  });
});

describe('lifecycle', () => {
  it('goes from submitting to responding to completed', async () => {
    const { store, calls } = setup();
    store.send('Hi');
    expect(lastReply(store).status).toBe('submitting');
    calls[0]!.emit(say('Hello'));
    await tick();
    expect(lastReply(store).status).toBe('responding');
    calls[0]!.settle({ ok: true });
    await tick();
    expect(lastReply(store).status).toBe('completed');
  });

  it.each(['interrupted', 'timeout', 'failed', 'unavailable'] as const)(
    'can try again after "%s"',
    async (reason) => {
      const { store, calls } = setup();
      store.send('Hi');
      calls[0]!.settle({ ok: false, reason });
      await tick();
      expect(lastReply(store).status).toBe(reason);
      store.retry();
      expect(lastReply(store).status).toBe('submitting');
      expect(calls).toHaveLength(2);
    },
  );

  it('does not ask again after a rejection or a completed reply', async () => {
    const { store, calls } = setup();
    store.send('Hi');
    calls[0]!.settle({ ok: false, reason: 'rejected' });
    await tick();
    store.retry();
    store.send('Hi again');
    calls[1]!.settle({ ok: true });
    await tick();
    store.retry();
    expect(calls).toHaveLength(2);
  });

  it('ignores a stopped attempt that carries on while its retry runs', async () => {
    const { store, calls } = setup();
    store.send('Hi');
    calls[0]!.emit(say('Old'));
    store.stop();
    store.stop();
    store.retry();
    calls[0]!.emit(say(' stale'));
    calls[0]!.emit({ type: 'card', card: modeCard });
    calls[0]!.settle({ ok: true });
    calls[1]!.emit(say('New'));
    await tick();
    expect(lastReply(store)).toMatchObject({ text: 'New', cards: [], status: 'responding' });
    calls[1]!.settle({ ok: true });
    await tick();
    calls[1]!.emit(say(' after the end'));
    await tick();
    expect(lastReply(store)).toMatchObject({ text: 'New', status: 'completed' });
  });

  it('stops only the open conversation', () => {
    const { store, calls } = setup();
    store.send('First');
    store.startNew();
    store.send('Second');
    store.stop();
    expect(calls.map(({ signal }) => signal.aborted)).toEqual([false, true]);
  });
});

describe('answering cards', () => {
  it('sends one structured answer, however often it is tapped', async () => {
    const { store, calls } = setup();
    const messageId = await askWithCard(store, calls);
    store.setDraft('half-typed');
    expect(store.respondToCard(messageId, 'travel-mode', road, 'By Road')).toBe(true);
    expect(store.respondToCard(messageId, 'travel-mode', road, 'By Road')).toBe(false);
    expect(calls).toHaveLength(2);
    expect(calls[1]!.request).toMatchObject({
      text: 'By Road',
      interaction: { id: `${messageId}:travel-mode`, cardId: 'travel-mode', response: road },
      context: { 'travel-mode': 'road' },
    });
    expect(store.getState().draft).toBe('half-typed');
    expect(active(store)?.messages[1]).toMatchObject({ cards: [{ response: road }] });
  });

  it('retries an answer with the same interaction ID and no second message', async () => {
    const { store, calls } = setup();
    const messageId = await askWithCard(store, calls);
    store.respondToCard(messageId, 'travel-mode', road, 'By Road');
    calls[1]!.settle({ ok: false, reason: 'interrupted' });
    await tick();
    store.retry();
    expect(calls[2]!.request.interaction).toEqual(calls[1]!.request.interaction);
    expect(texts(store)).toEqual(['Plan', '', 'By Road', '']);
  });

  it.each<[string, CardResponse]>([
    ['an unknown option', { type: 'selection', optionId: 'boat' }],
    ['the wrong kind of answer', { type: 'confirmation', decision: 'confirm' }],
  ])('refuses %s', async (_, response) => {
    const { store, calls } = setup();
    const messageId = await askWithCard(store, calls);
    expect(store.respondToCard(messageId, 'travel-mode', response, 'x')).toBe(false);
    expect(calls).toHaveLength(1);
  });

  it('refuses a card once the conversation has moved on', async () => {
    const { store, calls } = setup();
    const messageId = await askWithCard(store, calls);
    store.send('Something else');
    calls[1]!.settle({ ok: true });
    await tick();
    expect(store.respondToCard(messageId, 'travel-mode', road, 'By Road')).toBe(false);
  });

  it('refuses a card while its reply is still arriving', () => {
    const { store, calls } = setup();
    store.send('Plan');
    calls[0]!.emit({ type: 'card', card: modeCard });
    expect(store.respondToCard(lastReply(store).id, 'travel-mode', road, 'By Road')).toBe(false);
  });

  it('keeps choices and context inside their own conversation', async () => {
    const { store, calls } = setup();
    const firstReply = await askWithCard(store, calls, 'First');
    const firstId = store.getState().activeId!;
    store.setCardDraft(firstReply, 'travel-mode', 'air');
    store.startNew();
    const secondReply = await askWithCard(store, calls, 'Second');
    expect(lastReply(store).cards[0]?.draft).toBeUndefined();
    // A late tap from the conversation that was open before.
    expect(store.respondToCard(firstReply, 'travel-mode', road, 'By Road')).toBe(false);
    store.respondToCard(secondReply, 'travel-mode', road, 'By Road');
    store.open(firstId);
    expect(lastReply(store).cards[0]?.draft).toBe('air');
    store.send('Next');
    expect(calls.at(-1)!.request.context).toEqual({});
  });
});

describe('several conversations', () => {
  it('delivers a reply to its own conversation after switching', async () => {
    const { store, calls } = setup();
    store.send('First');
    const firstId = store.getState().activeId!;
    store.startNew();
    store.send('Second');
    calls[0]!.emit(say('Answer one'));
    calls[1]!.emit(say('Answer two'));
    await tick();
    expect(texts(store)).toEqual(['Second', 'Answer two']);
    store.open(firstId);
    expect(texts(store)).toEqual(['First', 'Answer one']);
  });

  it('keeps an unsent draft with its conversation', () => {
    const { store } = setup();
    store.send('First');
    const firstId = store.getState().activeId!;
    store.setDraft('follow-up');
    store.startNew();
    expect(store.getState().draft).toBe('');
    store.setDraft('something new');
    store.open(firstId);
    expect(store.getState().draft).toBe('follow-up');
    store.startNew();
    expect(store.getState().draft).toBe('something new');
  });

  it('lists the most recently used first', () => {
    const { store } = setup();
    store.send('First');
    const firstId = store.getState().activeId!;
    store.startNew();
    store.send('Second');
    store.open(firstId);
    store.stop();
    store.send('Again');
    expect(store.getState().conversations.map(({ title }) => title)).toEqual(['First', 'Second']);
  });

  it('ends every reply when disposed', () => {
    const { store, calls } = setup();
    store.send('First');
    store.startNew();
    store.send('Second');
    store.dispose();
    expect(calls.every(({ signal }) => signal.aborted)).toBe(true);
  });
});

describe('mock adapter', () => {
  const globals = globalThis as unknown as { __DEV__: boolean };
  const request = { conversationId: 'c', replyId: 'r', attempt: 1, text: 'Hi', context: {} };
  afterEach(() => {
    globals.__DEV__ = true;
    delete process.env.EXPO_PUBLIC_CHAT_MODE;
  });

  it('matches prompts by topic in any language, and free text by keyword', () => {
    expect(findMockReply({ text: 'എന്തെങ്കിലും', topic: 'group' }).cards?.[0]?.id).toBe(
      'pilgrim-group',
    );
    expect(findMockReply({ text: 'Can you plan my trip?' }).cards?.[0]?.id).toBe('travel-mode');
    expect(findMockReply({ text: 'xyz' }).text).toContain('sample reply');
  });

  it('is used only in a development build that asks for it', () => {
    expect(createConversationAdapter().isMock).toBe(false);
    process.env.EXPO_PUBLIC_CHAT_MODE = 'mock';
    expect(createConversationAdapter().isMock).toBe(true);
  });

  it('fails closed in a release build even when mock mode is set', async () => {
    process.env.EXPO_PUBLIC_CHAT_MODE = 'mock';
    globals.__DEV__ = false;
    const adapter = createConversationAdapter();
    const onEvent = jest.fn();
    expect(await adapter.reply(request, onEvent, new AbortController().signal)).toEqual({
      ok: false,
      reason: 'unavailable',
    });
    expect(onEvent).not.toHaveBeenCalled();
    expect(() => createMockConversationAdapter()).toThrow('release build');
  });
});

describe('mock scenarios', () => {
  const run = async (text: string, attempt = 1) => {
    const events: ReplyEvent[] = [];
    let result: ReplyResult | undefined;
    void createMockConversationAdapter()
      .reply(
        { conversationId: 'c', replyId: 'r', attempt, text, context: {} },
        (event) => events.push(event),
        new AbortController().signal,
      )
      .then((value) => (result = value));
    await tick(60_000);
    return { events, result };
  };

  it.each([
    ['/fail', 'failed', 0],
    ['/timeout', 'timeout', 0],
    ['/interrupt', 'interrupted', mockConversationConfig.chunksBeforeInterruption],
  ])('%s fails once, then succeeds', async (command, reason, pieces) => {
    const first = await run(command);
    expect(first.result).toEqual({ ok: false, reason });
    expect(first.events).toHaveLength(pieces);
    expect((await run(command, 2)).result).toEqual({ ok: true });
  });

  it('/reject fails every time, and /slow succeeds', async () => {
    expect((await run('/reject')).result).toEqual({ ok: false, reason: 'rejected' });
    expect((await run('/reject', 2)).result).toEqual({ ok: false, reason: 'rejected' });
    expect((await run('/slow')).result).toEqual({ ok: true });
    expect(Object.keys(mockScenarios)).toHaveLength(5);
  });
});

describe('fontLanguageFor', () => {
  it.each([
    ['Swamiye', 'en'],
    ['സ്വാമിയേ ശരണം', 'ml'],
    ['Plan சபரிமலை', 'ta'],
    ['शरणम्', 'hi'],
    ['ಶರಣಂ', 'kn'],
    ['శరణం', 'te'],
  ])('reads %s as %s', (text, language) => {
    expect(fontLanguageFor(text)).toBe(language);
  });
});
