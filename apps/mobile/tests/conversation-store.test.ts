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
import { createMockConversationAdapter } from '@/integrations/conversation/mock/mock-conversation-adapter';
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
    calls[0]!.emit({ type: 'card', card: 'trip' });
    calls[0]!.settle({ ok: true });
    await tick();
    expect(lastReply(store)).toMatchObject({
      text: 'Swamiye Saranam',
      cards: ['trip'],
      status: 'complete',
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
    expect(lastReply(store)).toMatchObject({ text: 'Partial', status: 'stopped' });
    calls[0]!.emit(say(' late'));
    calls[0]!.settle({ ok: true });
    await tick();
    expect(lastReply(store)).toMatchObject({ text: 'Partial', status: 'stopped' });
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
    expect(calls[1]!.request).toEqual(calls[0]!.request);
    calls[1]!.emit(say('Better'));
    calls[1]!.settle({ ok: true });
    await tick();
    expect(texts(store)).toEqual(['Hi', 'Better']);
    expect(lastReply(store).id).toBe(id);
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
  const request = { conversationId: 'c', replyId: 'r', text: 'Hi' };
  afterEach(() => {
    globals.__DEV__ = true;
    delete process.env.EXPO_PUBLIC_CHAT_MODE;
  });

  it('matches prompts by topic in any language, and free text by keyword', () => {
    expect(findMockReply({ text: 'എന്തെങ്കിലും', topic: 'group' }).card).toBe('group');
    expect(findMockReply({ text: 'Can you plan my trip?' }).card).toBe('trip');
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
