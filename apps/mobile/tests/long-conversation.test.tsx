import { fireEvent, render, screen } from '@testing-library/react-native';
import { FlatList } from 'react-native';

import { MessageList } from '@/features/conversation/components/message-list';
import type { AssistantMessage, Message } from '@/features/conversation/conversation-store';
import { splitIntoBlocks } from '@/features/conversation/message-blocks';
import { FontProvider } from '@/hooks/font-context';
import { UiLanguageProvider } from '@/i18n/ui-language-context';

jest.mock('@/features/conversation/message-blocks', () => {
  const actual = jest.requireActual('@/features/conversation/message-blocks');
  return { splitIntoBlocks: jest.fn(actual.splitIntoBlocks) };
});

/** Called once each time a reply's text is drawn. */
const draws = jest.mocked(splitIntoBlocks);

/** Alternating messages. Every tenth reply has a card. */
function conversationOf(size: number): Message[] {
  return Array.from({ length: size }, (_, index): Message => {
    const id = `m-${index}`;
    return index % 2 === 0
      ? { id, role: 'user', text: `Question ${index}` }
      : {
          id,
          role: 'assistant',
          text: `Answer ${index}\n\n• One\n• Two`,
          status: 'completed',
          attempt: 1,
          cards:
            index % 20 === 9
              ? [{ card: { type: 'confirmation', id: 'c', title: `Card ${index}` } }]
              : [],
        };
  });
}

const actions = { onDraft: jest.fn(), onRespond: jest.fn() };
const doNothing = () => {};
const list = (messages: readonly Message[]) => (
  <UiLanguageProvider initialLanguage="en">
    <FontProvider onInitialFontsSettled={doNothing}>
      <MessageList
        messages={messages}
        responding
        onPrompt={doNothing}
        onRetry={doNothing}
        cardActions={actions}
      />
    </FontProvider>
  </UiLanguageProvider>
);

describe.each([50, 100, 200])('a conversation of %i messages', (size) => {
  it('draws only some of its rows at first', async () => {
    await render(list(conversationOf(size)));
    expect(screen.getAllByLabelText(/^(You|AyyappaAI): /).length).toBeLessThanOrEqual(20);
  });
});

it('draws only the streaming reply again when a piece arrives', async () => {
  // Eight rows are all on screen, so any extra drawing would be counted.
  const messages = conversationOf(8);
  const view = await render(list(messages));
  const last = messages.at(-1) as AssistantMessage;
  draws.mockClear();
  for (const piece of ['a', 'ab', 'abc']) {
    await view.rerender(list([...messages.slice(0, -1), { ...last, text: piece }]));
  }
  expect(draws.mock.calls.map(([text]) => text)).toEqual(['a', 'ab', 'abc']);
});

it('jumps to the latest message when opened, and animates only after that', async () => {
  const scroll = jest.spyOn(FlatList.prototype, 'scrollToOffset').mockImplementation(() => {});
  await render(list(conversationOf(8)));
  const view = screen.getByTestId('message-list');
  const layout = { nativeEvent: { layout: { x: 0, y: 0, width: 390, height: 600 } } };
  const animations = () => scroll.mock.calls.map(([options]) => options.animated);

  await fireEvent(view, 'contentSizeChange', 390, 1000);
  await fireEvent(view, 'contentSizeChange', 390, 2000);
  expect(animations()).toEqual([false, false]);

  const lastRow = screen.getByLabelText(/^AyyappaAI: Answer 7/).parent!.parent!;
  await fireEvent(lastRow, 'layout', layout);
  await fireEvent(view, 'contentSizeChange', 390, 2100);
  expect(animations()).toEqual([false, false, true]);
});
