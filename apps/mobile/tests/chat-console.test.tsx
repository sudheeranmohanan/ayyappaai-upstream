import { fireEvent, screen, testRouter, within } from 'expo-router/testing-library';
import { AccessibilityInfo, FlatList } from 'react-native';

import { en } from '@/i18n/locales/en';
import { ml } from '@/i18n/locales/ml';
import { mockAuthConfig } from '@/integrations/auth/mock/mock-auth-adapter';
import { mockConversationConfig } from '@/integrations/conversation/mock/mock-conversation-adapter';
import { findMockReply } from '@/integrations/conversation/mock/mock-replies';

import {
  advance,
  button,
  enterCode,
  open,
  press,
  setUpMockedApp,
  submitLogin,
  type,
} from './support/journey';

setUpMockedApp();

const WHOLE_REPLY_MS = 15_000;
const replyTo = (text: string) => findMockReply({ text }).text;
const showsReply = (text: string) => screen.getByLabelText(`AyyappaAI: ${replyTo(text)}`);
const list = () => screen.getByTestId('message-list');

async function openChat() {
  await open();
  await submitLogin();
  await enterCode(mockAuthConfig.code);
  expect(screen).toHavePathname('/chat');
}

async function send(text: string) {
  await type('Message', text);
  await press('Send');
}

describe('a new conversation', () => {
  it('greets the pilgrim, offers prompts and waits for them to begin', async () => {
    await openChat();
    expect(screen.getByText(en['welcome.greeting'])).toBeOnTheScreen();
    expect(screen.getByText(en['chat.welcome'])).toBeOnTheScreen();
    for (const topic of ['plan', 'about', 'group', 'prepare'] as const) {
      expect(button(en[`chat.prompt.${topic}`])).toBeEnabled();
    }
    expect(screen.getByText(en['chat.mockNotice'])).toBeOnTheScreen();
    await advance(WHOLE_REPLY_MS);
    expect(screen.queryByLabelText(/^You:/)).toBeNull();
  });

  it('cannot send an empty message', async () => {
    await openChat();
    expect(button('Send')).toBeDisabled();
    await type('Message', '  \n ');
    expect(button('Send')).toBeDisabled();
    await type('Message', 'ശബരിമല');
    expect(button('Send')).toBeEnabled();
  });
});

describe('a reply', () => {
  it('appears gradually after the message, and the conversation continues', async () => {
    const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility');
    await openChat();
    await send('xyz');
    expect(screen.getByLabelText('You: xyz')).toBeOnTheScreen();
    expect(screen.getByLabelText('Message')).toHaveDisplayValue('');
    expect(screen.getByLabelText(en['chat.responding'])).toBeOnTheScreen();
    expect(screen.queryByLabelText(/^AyyappaAI: /)).toBeNull();

    await advance(mockConversationConfig.firstChunkMs + 400);
    const partial: string = screen.getByLabelText(/^AyyappaAI: /).props.accessibilityLabel;
    expect(partial.length).toBeLessThan(replyTo('xyz').length);
    expect(`AyyappaAI: ${replyTo('xyz')}`.startsWith(partial)).toBe(true);
    expect(announce).not.toHaveBeenCalled();

    await advance(WHOLE_REPLY_MS);
    expect(showsReply('xyz')).toBeOnTheScreen();
    expect(screen.queryByLabelText(en['chat.responding'])).toBeNull();
    expect(announce.mock.calls).toEqual([[en['chat.replyReady']]]);

    await send('Second question');
    await advance(WHOLE_REPLY_MS);
    expect(screen.getAllByLabelText(/^You:/)).toHaveLength(2);
    expect(screen.getAllByLabelText(/^AyyappaAI: /)).toHaveLength(2);
  });

  it('can come from a suggested prompt, with a card whose action is not available', async () => {
    await openChat();
    await type('Message', 'half-typed');
    await press(en['chat.prompt.group']);
    expect(screen.getByLabelText(`You: ${en['chat.prompt.group']}`)).toBeOnTheScreen();
    expect(screen.getByLabelText('Message')).toHaveDisplayValue('half-typed');
    expect(button(en['chat.prompt.about'])).toBeDisabled();
    await advance(WHOLE_REPLY_MS);
    expect(screen.getByText('Pilgrim group')).toBeOnTheScreen();
    expect(button('Add pilgrims')).toBeDisabled();
    expect(screen.getByText(en['chat.notAvailable'])).toBeOnTheScreen();
  });

  it('can be stopped', async () => {
    await openChat();
    await send('xyz');
    await advance(mockConversationConfig.firstChunkMs + 400);
    await press('Stop response');
    const shown = screen.getByLabelText(/^AyyappaAI: /).props.accessibilityLabel;
    expect(screen.getByText(en['chat.stopped'])).toBeOnTheScreen();
    await advance(WHOLE_REPLY_MS);
    expect(screen.getByLabelText(/^AyyappaAI: /).props.accessibilityLabel).toBe(shown);
  });

  it.each([
    ['/fail', 'chat.error.failed'],
    ['/timeout', 'chat.error.timeout'],
    ['/interrupt', 'chat.error.interrupted'],
  ] as const)('recovers from a failure (%s)', async (command, error) => {
    await openChat();
    await send(command);
    await advance(WHOLE_REPLY_MS);
    expect(screen.getByText(en[error])).toBeOnTheScreen();
    expect(screen.getByLabelText(`You: ${command}`)).toBeOnTheScreen();
    await press('Try again');
    await advance(WHOLE_REPLY_MS);
    expect(screen.queryByText(en[error])).toBeNull();
    expect(showsReply(command)).toBeOnTheScreen();
    expect(screen.getAllByLabelText(/^You:/)).toHaveLength(1);
  });

  it('offers no retry when asking again would not help', async () => {
    await openChat();
    await send('/reject');
    await advance(WHOLE_REPLY_MS);
    expect(screen.getByText(en['chat.error.rejected'])).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Try again' })).toBeNull();
    expect(button('Send')).toBeDisabled();
    await type('Message', 'Something else');
    expect(button('Send')).toBeEnabled();
  });

  it('says so when no assistant is connected', async () => {
    delete process.env.EXPO_PUBLIC_CHAT_MODE;
    await openChat();
    expect(screen.queryByText(en['chat.mockNotice'])).toBeNull();
    await send('Hello');
    await advance(0);
    expect(screen.getByText(en['chat.error.unavailable'])).toBeOnTheScreen();
  });
});

describe('scrolling', () => {
  const VIEWPORT = 600;
  let scrollToOffset: jest.SpyInstance;
  beforeEach(() => {
    scrollToOffset = jest.spyOn(FlatList.prototype, 'scrollToOffset').mockImplementation(() => {});
  });

  const layoutList = (height = VIEWPORT) =>
    fireEvent(list(), 'layout', { nativeEvent: { layout: { x: 0, y: 0, width: 390, height } } });
  const grow = (height: number) => fireEvent(list(), 'contentSizeChange', 390, height);
  const scrollTo = (y: number, height: number) =>
    fireEvent.scroll(list(), {
      nativeEvent: {
        contentOffset: { x: 0, y },
        contentSize: { width: 390, height },
        layoutMeasurement: { width: 390, height: VIEWPORT },
      },
    });
  const jump = () => screen.queryByRole('button', { name: en['chat.jumpToLatest'] });

  it('leaves the greeting in place, even on a screen too short for it', async () => {
    await openChat();
    await layoutList();
    await grow(800);
    await layoutList(300);
    expect(scrollToOffset).not.toHaveBeenCalled();
    expect(jump()).toBeNull();
  });

  it('follows a reply, and only when a line is added', async () => {
    await openChat();
    await layoutList();
    await grow(500);
    await send('xyz');
    await grow(700);
    expect(scrollToOffset).toHaveBeenCalledTimes(1);
    expect(scrollToOffset).toHaveBeenLastCalledWith({ offset: 100, animated: true });
    await advance(WHOLE_REPLY_MS);
    expect(scrollToOffset).toHaveBeenCalledTimes(1);
    await grow(725);
    expect(scrollToOffset).toHaveBeenCalledTimes(2);
  });

  it('stops following when the user scrolls up, and jumps back on request', async () => {
    await openChat();
    await layoutList();
    await grow(500);
    await send('xyz');
    await grow(1000);
    await scrollTo(400, 1000);
    await scrollTo(200, 1000);
    scrollToOffset.mockClear();
    await grow(1100);
    await grow(1200);
    expect(scrollToOffset).not.toHaveBeenCalled();
    expect(jump()).toBeOnTheScreen();

    await press(en['chat.jumpToLatest']);
    expect(scrollToOffset).toHaveBeenCalledTimes(1);
    expect(jump()).toBeNull();
    await grow(1300);
    expect(scrollToOffset).toHaveBeenCalledTimes(2);
  });

  it('lets the user scroll up by just a little', async () => {
    await openChat();
    await layoutList();
    await grow(500);
    await send('xyz');
    await grow(1000);
    await scrollTo(400, 1000);
    await scrollTo(370, 1000);
    scrollToOffset.mockClear();
    await grow(1025);
    expect(scrollToOffset).not.toHaveBeenCalled();
    expect(jump()).toBeOnTheScreen();
  });

  it('follows again once the user returns to the end', async () => {
    await openChat();
    await layoutList();
    await grow(500);
    await send('xyz');
    await grow(1000);
    await scrollTo(400, 1000);
    await scrollTo(200, 1000);
    await grow(1100);
    await scrollTo(480, 1100);
    expect(jump()).toBeNull();
    scrollToOffset.mockClear();
    await grow(1200);
    expect(scrollToOffset).toHaveBeenCalledTimes(1);
  });

  it('does not call a card changing height new content', async () => {
    await openChat();
    await layoutList();
    await grow(500);
    await send('xyz');
    await advance(WHOLE_REPLY_MS);
    await grow(1000);
    await scrollTo(400, 1000);
    await scrollTo(200, 1000);
    scrollToOffset.mockClear();
    await grow(1040);
    expect(scrollToOffset).not.toHaveBeenCalled();
    expect(jump()).toBeNull();
  });

  it('is not put off by its own animated scrolling', async () => {
    await openChat();
    await layoutList();
    await grow(500);
    await send('xyz');
    await grow(1000);
    await scrollTo(100, 1000);
    await scrollTo(250, 1000);
    scrollToOffset.mockClear();
    await grow(1100);
    expect(scrollToOffset).toHaveBeenCalledTimes(1);
  });

  it('waits for the finger to lift before following', async () => {
    await openChat();
    await layoutList();
    await grow(500);
    await send('xyz');
    await grow(1000);
    await scrollTo(400, 1000);
    scrollToOffset.mockClear();
    await fireEvent(list(), 'scrollBeginDrag', { nativeEvent: {} });
    await grow(1100);
    expect(scrollToOffset).not.toHaveBeenCalled();
    await fireEvent(list(), 'scrollEndDrag', { nativeEvent: {} });
    expect(scrollToOffset).toHaveBeenCalledTimes(1);
  });

  it('keeps the latest message visible when the keyboard opens', async () => {
    await openChat();
    await layoutList();
    await grow(500);
    await send('xyz');
    await grow(1000);
    scrollToOffset.mockClear();
    await layoutList(300);
    expect(scrollToOffset).toHaveBeenCalledWith({ offset: 700, animated: false });
  });

  it('does not animate with reduced motion', async () => {
    jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
    await openChat();
    await layoutList();
    await grow(500);
    await send('xyz');
    await grow(1000);
    await grow(1100);
    expect(scrollToOffset).toHaveBeenCalledTimes(2);
    expect(scrollToOffset.mock.calls).toEqual([
      [{ offset: 400, animated: false }],
      [{ offset: 500, animated: false }],
    ]);
  });
});

describe('history', () => {
  it('starts empty', async () => {
    await openChat();
    await press('Conversations');
    expect(screen.getByText(en['chat.historyEmpty'])).toBeOnTheScreen();
  });

  it('starts, lists and reopens conversations without mixing them', async () => {
    await openChat();
    await send('xyz first');
    await advance(WHOLE_REPLY_MS);
    await press('Conversations');
    await press('New chat');
    expect(screen.queryByLabelText(/^You:/)).toBeNull();
    expect(screen.getByTestId('chat-subtitle')).toHaveTextContent(en['brand.tagline']);

    await send('xyz second');
    await press('Conversations');
    expect(button('xyz second')).toBeSelected();
    expect(button('xyz first')).not.toBeSelected();
    await press('xyz first');
    expect(screen.getByLabelText('You: xyz first')).toBeOnTheScreen();
    expect(screen.queryByLabelText('You: xyz second')).toBeNull();
    expect(showsReply('xyz')).toBeOnTheScreen();
    expect(screen.getByTestId('chat-subtitle')).toHaveTextContent('xyz first');
  });

  it('is gone for the next person after logging out', async () => {
    await openChat();
    await send('private question');
    await press('Options');
    await press('Log out');
    expect(screen).toHavePathname('/');
    expect(testRouter.canGoBack()).toBe(false);

    await submitLogin('9123456780');
    await enterCode(mockAuthConfig.code);
    expect(screen.queryByText('private question')).toBeNull();
    await press('Conversations');
    expect(screen.getByText(en['chat.historyEmpty'])).toBeOnTheScreen();
  });
});

describe('attachments and language', () => {
  it('shows attachment types as not available', async () => {
    await openChat();
    await press('Add attachment');
    expect(screen.getByText(en['chat.attach.unavailable'])).toBeOnTheScreen();
    for (const name of ['Camera', 'Photo gallery', 'Document']) {
      expect(button(name)).toBeDisabled();
    }
  });

  it('changes the interface language and keeps the conversation', async () => {
    await openChat();
    await send('xyz');
    await press('Options');
    await fireEvent.press(screen.getByRole('radio', { name: 'Malayalam' }));
    await advance(0);
    expect(screen.getByText(ml['chat.welcome']!)).toBeOnTheScreen();
    expect(screen.getByText(en['language.draftNotice'])).toBeOnTheScreen();
    expect(within(list()).getByText('xyz')).toBeOnTheScreen();
  });
});
