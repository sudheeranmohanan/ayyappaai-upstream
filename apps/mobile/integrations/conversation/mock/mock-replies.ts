import type { Card, CardInteraction } from '../cards';
import type { ConversationContext, PromptTopic, ReplyRequest } from '../conversation-adapter';

interface MockReply {
  text: string;
  cards?: readonly Card[];
}

const travelModeCard: Card = {
  type: 'selection',
  id: 'travel-mode',
  title: 'How will you be travelling?',
  options: [
    { id: 'road', label: 'By Road' },
    { id: 'train', label: 'By Train' },
    { id: 'air', label: 'By Air' },
  ],
};

const travelDateCard: Card = {
  type: 'input',
  id: 'travel-date',
  title: 'When are you planning to travel?',
  input: 'date',
  label: 'Proposed travel date',
};

const confirmationCard: Card = {
  type: 'confirmation',
  id: 'demo-confirmation',
  title: 'Confirm your selection',
  description: 'This is a demonstration. No trip is created and nothing is booked.',
};

// Sample text for development. General background only: nothing here is live,
// official or reviewed, and it must not ship as pilgrimage guidance.
const replies: Record<PromptTopic | 'other', MockReply> = {
  plan: {
    text:
      'I’d be glad to help you think through your pilgrimage.\n\n' +
      'I’ll ask two short questions to show how planning together will feel. This is a demonstration, so no trip is created.\n\n' +
      'Opening days and darshan booking rules change, so please confirm them with the official temple authorities before you travel.',
    cards: [travelModeCard],
  },
  about: {
    text:
      'Sabarimala is a hill shrine dedicated to Lord Ayyappa, in the forests of the Western Ghats in Pathanamthitta district, Kerala.\n\n' +
      'Many pilgrims observe a vratham, traditionally 41 days, and carry an irumudi kettu, a two-part bundle of offerings. The walk usually begins at Pamba, and the sacred eighteen steps lead up to the shrine.\n\n' +
      'The busiest time is the Mandala and Makaravilakku season, from about mid-November to mid-January.',
    cards: [
      {
        type: 'information',
        id: 'about-sabarimala',
        title: 'Sabarimala at a glance',
        details: [
          { label: 'District', value: 'Pathanamthitta, Kerala' },
          { label: 'Walk begins at', value: 'Pamba' },
          { label: 'Busiest season', value: 'Mid-November to mid-January' },
        ],
      },
    ],
  },
  group: {
    text:
      'Travelling as a group is easier when a few things are settled early:\n\n' +
      '• Choose one person to coordinate\n' +
      '• Keep a list of names and emergency contacts\n' +
      '• Note who needs a slower pace or extra help\n' +
      '• Agree on a meeting point in case anyone is separated\n\n' +
      'How many pilgrims are in your group?',
    cards: [
      {
        type: 'information',
        id: 'pilgrim-group',
        title: 'Pilgrim group',
        description: 'Keep everyone’s details together.',
        action: { id: 'add-pilgrims', label: 'Add pilgrims', available: false },
      },
    ],
  },
  prepare: {
    text:
      'Here are some things pilgrims often prepare:\n\n' +
      '• Practise walking, since the climb from Pamba is steep in places\n' +
      '• Speak to a doctor first if you have a heart, breathing or joint condition\n' +
      '• Carry your usual medicines, water and an identity document\n' +
      '• Ask your Guruswamy about the vratham and the irumudi kettu\n\n' +
      'Please check the official entry and booking guidelines before you leave.',
    cards: [
      {
        type: 'information',
        id: 'preparation',
        title: 'Pilgrimage Preparation',
        description: 'Helpful information about preparing for Sabarimala.',
        action: { id: 'learn-more', label: 'Learn More', available: true },
      },
    ],
  },
  other: {
    text:
      'Thank you for your message. This is a sample reply, because the real assistant isn’t connected yet.\n\n' +
      'For now, you can ask me about planning a pilgrimage, Sabarimala itself, organizing a group, or how to prepare.',
  },
};

/** A reply of about 20 seconds, for testing Stop and scrolling. */
const longReply: MockReply = {
  text: Array.from(
    { length: 15 },
    (_, index) =>
      `Part ${index + 1} of 15. This long sample reply gives you time to press Stop, to scroll up while it is still arriving, and to check that the screen stays where you left it.`,
  ).join('\n\n'),
};

const keywords: readonly [PromptTopic, RegExp][] = [
  ['group', /\b(group|family|pilgrims|friends)\b/i],
  ['prepare', /\b(prepare|preparation|know before|carry|pack|vratham)\b/i],
  ['plan', /\b(plan|trip|travel|visit|journey)\b/i],
  ['about', /\b(about|sabarimala|ayyappa|temple|history)\b/i],
];

/** "15 January 2027" for 2027-01-15. */
function describeDate(isoDate: string | undefined): string | null {
  const match = isoDate?.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) {
    return null;
  }
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
}

/** Fixed follow-ups to the sample cards. This is a script, not trip planning. */
function replyToCard(
  { cardId, response }: CardInteraction,
  context: ConversationContext,
): MockReply {
  const mode = context['travel-mode'];
  const date = describeDate(context['travel-date']);

  switch (cardId) {
    case 'travel-mode':
      return { text: `You’ve chosen to travel by ${mode}.`, cards: [travelDateCard] };
    case 'travel-date':
      return {
        text: `You’re planning to travel by ${mode} on ${date}.\n\nPlease check the details below.`,
        cards: [
          {
            type: 'review',
            id: 'demo-preferences',
            title: 'Your Pilgrimage Preferences',
            details: [
              { label: 'Travel mode', value: `By ${mode}` },
              { label: 'Travel date', value: date ?? '' },
              { label: 'Group size', value: '5 (example)' },
            ],
          },
        ],
      };
    case 'demo-preferences':
      return response.type === 'review' && response.decision === 'continue'
        ? { text: 'One last step.', cards: [confirmationCard] }
        : { text: 'Let’s go through it again.', cards: [travelModeCard] };
    case 'demo-confirmation':
      return response.type === 'confirmation' && response.decision === 'confirm'
        ? {
            text: `Your demo preferences were recorded on this device only: by ${mode}, on ${date}.\n\nNo trip was created and nothing was booked.`,
          }
        : { text: 'No problem. Let’s change it.', cards: [travelModeCard] };
    case 'preparation':
      return {
        text:
          'Some more to think about before you travel:\n\n' +
          '• Wear footwear you can remove easily, and carry a light cover for rain\n' +
          '• Keep emergency contacts on paper as well as on your phone\n' +
          '• Rest when you need to, and keep your group’s pace comfortable for everyone\n\n' +
          'This is sample information and has not been reviewed.',
      };
    default:
      return replies.other;
  }
}

export function findMockReply({
  text,
  topic,
  interaction,
  context = {},
}: Pick<ReplyRequest, 'text' | 'topic' | 'interaction'> &
  Partial<Pick<ReplyRequest, 'context'>>): MockReply {
  if (interaction) {
    return replyToCard(interaction, context);
  }
  if (text.trim() === '/long') {
    return longReply;
  }
  return replies[topic ?? keywords.find(([, pattern]) => pattern.test(text))?.[0] ?? 'other'];
}
