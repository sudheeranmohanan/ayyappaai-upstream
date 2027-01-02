import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { act, cleanup, fireEvent, screen } from 'expo-router/testing-library';
import { Platform, StyleSheet } from 'react-native';

import { findResponseProblem, parseIsoDate, toIsoDate } from '@/features/conversation/card-rules';
import { splitIntoBlocks } from '@/features/conversation/message-blocks';
import { en } from '@/i18n/locales/en';
import { ml } from '@/i18n/locales/ml';
import { mockAuthConfig } from '@/integrations/auth/mock/mock-auth-adapter';
import type { Card } from '@/integrations/conversation/cards';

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

const REPLY_MS = 15_000;
const TRAVEL_DATE = new Date(2027, 0, 15);
const radio = (name: string) => screen.getByRole('radio', { name });
const userMessages = () => screen.queryAllByLabelText(/^You: /);

beforeEach(() => jest.setSystemTime(new Date(2027, 0, 2, 10)));

async function signIn(phone?: string) {
  await open();
  await submitLogin(phone);
  await enterCode(mockAuthConfig.code);
  await advance(0);
}

async function startPlan() {
  await press(en['chat.prompt.plan']);
  await advance(REPLY_MS);
}

async function chooseMode(name = 'By Road') {
  await fireEvent.press(radio(name));
  await press('Submit');
  await advance(REPLY_MS);
}

async function pickDate(date = TRAVEL_DATE) {
  await press('Proposed travel date');
  const calendar = screen.root!.queryAll((node) => node.type === 'DateTimePicker').at(-1)!;
  await fireEvent(calendar, 'valueChange', { nativeEvent: {} }, date);
}

async function reachReview() {
  await startPlan();
  await chooseMode();
  await pickDate();
  await press('Submit');
  await advance(REPLY_MS);
}

describe('the demonstration', () => {
  it('goes from selection to date, review and confirmation', async () => {
    await signIn();
    await reachReview();
    expect(screen.getByLabelText('You: By Road')).toBeOnTheScreen();
    expect(screen.getByLabelText('You: 15 January 2027')).toBeOnTheScreen();
    expect(
      screen.getByLabelText(/^AyyappaAI: You’re planning to travel by road on 15 January 2027/),
    ).toBeOnTheScreen();
    expect(screen.getByLabelText('Travel mode: By road')).toBeOnTheScreen();
    expect(screen.getByLabelText('Travel date: 15 January 2027')).toBeOnTheScreen();

    await press('Continue');
    await advance(REPLY_MS);
    await press('Confirm');
    expect(screen.getByText('You chose: Confirm')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Confirm' })).toBeNull();
    await advance(REPLY_MS);
    // The list has no measurements here, so it doesn't draw rows beyond the tenth.
    const { data } = screen.getByTestId('message-list').props;
    expect(data).toHaveLength(10);
    expect(data.at(-1)).toMatchObject({
      status: 'completed',
      text: expect.stringMatching(/recorded on this device only.*\n\nNo trip was created/s),
    });
  });

  it('starts the questions again from Edit, and uses the new answer', async () => {
    await signIn();
    await reachReview();
    await press('Edit');
    await advance(REPLY_MS);
    const trains = screen.getAllByRole('radio', { name: 'By Train' });
    expect(trains[0]).toBeDisabled();
    await fireEvent.press(trains.at(-1)!);
    await press('Submit');
    await advance(REPLY_MS);
    expect(screen.getByLabelText('AyyappaAI: You’ve chosen to travel by train.')).toBeOnTheScreen();
  });
});

describe('a selection card', () => {
  it('needs a choice, then shows it and can’t be changed', async () => {
    await signIn();
    await startPlan();
    await press('Submit');
    expect(screen.getByText(en['chat.card.error.optionRequired'])).toBeOnTheScreen();
    expect(userMessages()).toHaveLength(1);

    await fireEvent.press(radio('By Air'));
    expect(screen.queryByText(en['chat.card.error.optionRequired'])).toBeNull();
    expect(radio('By Air')).toBeChecked();
    expect(radio('By Road')).not.toBeChecked();
    await press('Submit');
    expect(radio('By Air')).toBeChecked();
    expect(radio('By Road')).toBeDisabled();
    expect(screen.getByText('You chose: By Air')).toBeOnTheScreen();
  });

  it('sends one answer for a double tap', async () => {
    await signIn();
    await startPlan();
    await fireEvent.press(radio('By Road'));
    const { onClick } = button('Submit').props;
    await act(async () => {
      onClick();
      onClick();
    });
    await advance(REPLY_MS);
    expect(userMessages()).toHaveLength(2);
  });

  it('expires when the pilgrim says something else instead', async () => {
    await signIn();
    await startPlan();
    await type('Message', 'xyz');
    await press('Send');
    expect(screen.getByText(en['chat.card.expired'])).toBeOnTheScreen();
    expect(button('Submit')).toBeDisabled();
  });

  it('has touch targets of at least 48', async () => {
    await signIn();
    await startPlan();
    expect(StyleSheet.flatten(radio('By Road').props.style).minHeight).toBeGreaterThanOrEqual(48);
  });
});

describe('a date card', () => {
  it('needs a date that has not passed', async () => {
    await signIn();
    await startPlan();
    await chooseMode();
    await press('Submit');
    expect(screen.getByText(en['chat.card.error.dateRequired'])).toBeOnTheScreen();
    await pickDate(new Date(2026, 11, 31));
    await press('Submit');
    expect(screen.getByText(en['chat.card.error.datePast'])).toBeOnTheScreen();
    expect(userMessages()).toHaveLength(2);
  });

  it('opens the Android calendar dialog', async () => {
    jest.replaceProperty(Platform, 'OS', 'android');
    await signIn();
    await startPlan();
    await chooseMode();
    await press('Proposed travel date');
    expect(DateTimePickerAndroid.open).toHaveBeenCalledWith(
      expect.objectContaining({ mode: 'date', minimumDate: expect.any(Date) }),
    );
  });
});

describe('an information card', () => {
  it('shows details, and its action continues the conversation', async () => {
    await signIn();
    await press(en['chat.prompt.about']);
    await advance(REPLY_MS);
    expect(screen.getByLabelText('Walk begins at: Pamba')).toBeOnTheScreen();
    await press(en['chat.prompt.prepare']);
    await advance(REPLY_MS);
    await press('Learn More');
    await advance(REPLY_MS);
    expect(screen.getByLabelText('You: Learn More')).toBeOnTheScreen();
    expect(screen.getByLabelText(/^AyyappaAI: Some more to think about/)).toBeOnTheScreen();
  });
});

describe('separate conversations and accounts', () => {
  it('keeps an unsubmitted choice with its own conversation', async () => {
    await signIn();
    await startPlan();
    await fireEvent.press(radio('By Train'));
    await press('Conversations');
    await press('New chat');
    await startPlan();
    expect(radio('By Train')).not.toBeChecked();
    await chooseMode('By Air');
    await press('Conversations');
    await fireEvent.press(screen.getAllByRole('button', { name: en['chat.prompt.plan'] }).at(-1)!);
    await advance(0);
    expect(radio('By Train')).toBeChecked();
    expect(button('Submit')).toBeEnabled();
  });

  it('survives a restart for the same account only', async () => {
    await signIn();
    await startPlan();
    await chooseMode();
    await type('Message', '/long');
    await press('Send');
    await advance(3000);
    await cleanup();

    await signIn();
    expect(screen.getByText(en['chat.error.interrupted'])).toBeOnTheScreen();
    expect(screen.getByText('You chose: By Road')).toBeOnTheScreen();
    await press('Conversations');
    expect(screen.getByText(en['chat.historyIncomplete'])).toBeOnTheScreen();
    await cleanup();

    await signIn('9123456780');
    expect(userMessages()).toHaveLength(0);
  });
});

it('uses the interface language for buttons and dates, and keeps the choice', async () => {
  await signIn();
  await startPlan();
  await fireEvent.press(radio('By Road'));
  await press('Options');
  await fireEvent.press(screen.getByRole('radio', { name: 'Malayalam' }));
  await advance(0);
  expect(radio('By Road')).toBeChecked();
  await press(ml['chat.card.submit']!);
  await advance(REPLY_MS);
  expect(
    screen.getByText(ml['chat.card.answer']!.replace('{answer}', 'By Road')),
  ).toBeOnTheScreen();
});

describe('card rules', () => {
  const date: Card = { type: 'input', id: 'd', title: 'When?', input: 'date', label: 'Date' };

  it('reads only real dates', () => {
    expect(toIsoDate(parseIsoDate('2028-02-29')!)).toBe('2028-02-29');
    for (const text of ['2027-02-29', '2027-2-1', 'tomorrow', '']) {
      expect(parseIsoDate(text)).toBeNull();
    }
  });

  it('accepts today', () => {
    expect(findResponseProblem(date, { type: 'input', value: '2027-01-02' })).toBeNull();
    expect(findResponseProblem(date, { type: 'input', value: '2027-01-01' })).toBe(
      'chat.card.error.datePast',
    );
  });

  it('refuses an action that is not available', () => {
    const card: Card = {
      type: 'information',
      id: 'i',
      title: 'i',
      action: { id: 'go', label: 'Go', available: false },
    };
    expect(findResponseProblem(card, { type: 'information', actionId: 'go' })).not.toBeNull();
  });
});

describe('splitIntoBlocks', () => {
  it('separates paragraphs and lists', () => {
    expect(splitIntoBlocks('One\nstill one\n\nList:\n• a\n- b\n\nTwo\n')).toEqual([
      { type: 'paragraph', text: 'One\nstill one' },
      { type: 'paragraph', text: 'List:' },
      { type: 'bullets', items: ['a', 'b'] },
      { type: 'paragraph', text: 'Two' },
    ]);
  });

  it('shows an unfinished bullet as it arrives', () => {
    expect(splitIntoBlocks('List:\n•')).toEqual([{ type: 'paragraph', text: 'List:\n•' }]);
  });
});
