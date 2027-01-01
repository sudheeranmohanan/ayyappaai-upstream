import type { CardKind, PromptTopic, ReplyRequest } from '../conversation-adapter';

interface MockReply {
  text: string;
  card?: CardKind;
}

// Sample text for development. General background only: nothing here is live,
// official or reviewed, and it must not ship as pilgrimage guidance.
const replies: Record<PromptTopic | 'other', MockReply> = {
  plan: {
    text:
      'I’d be glad to help you think through your pilgrimage.\n\n' +
      'A good plan usually starts with four things:\n' +
      '• When you hope to visit\n' +
      '• Where you’ll start from\n' +
      '• Who is travelling with you\n' +
      '• Any health or mobility needs\n\n' +
      'Opening days and darshan booking rules change, so please confirm them with the official temple authorities before you travel.\n\n' +
      'When are you thinking of going?',
    card: 'trip',
  },
  about: {
    text:
      'Sabarimala is a hill shrine dedicated to Lord Ayyappa, in the forests of the Western Ghats in Pathanamthitta district, Kerala.\n\n' +
      'Many pilgrims observe a vratham, traditionally 41 days, and carry an irumudi kettu, a two-part bundle of offerings. The walk usually begins at Pamba, and the sacred eighteen steps lead up to the shrine.\n\n' +
      'The busiest time is the Mandala and Makaravilakku season, from about mid-November to mid-January.',
    card: 'information',
  },
  group: {
    text:
      'Travelling as a group is easier when a few things are settled early:\n\n' +
      '• Choose one person to coordinate\n' +
      '• Keep a list of names and emergency contacts\n' +
      '• Note who needs a slower pace or extra help\n' +
      '• Agree on a meeting point in case anyone is separated\n\n' +
      'How many pilgrims are in your group?',
    card: 'group',
  },
  prepare: {
    text:
      'Here are some things pilgrims often prepare:\n\n' +
      '• Practise walking, since the climb from Pamba is steep in places\n' +
      '• Speak to a doctor first if you have a heart, breathing or joint condition\n' +
      '• Carry your usual medicines, water and an identity document\n' +
      '• Ask your Guruswamy about the vratham and the irumudi kettu\n\n' +
      'Please check the official entry and booking guidelines before you leave.',
    card: 'information',
  },
  other: {
    text:
      'Thank you for your message. This is a sample reply, because the real assistant isn’t connected yet.\n\n' +
      'For now, you can ask me about planning a pilgrimage, Sabarimala itself, organizing a group, or how to prepare.',
  },
};

const keywords: readonly [PromptTopic, RegExp][] = [
  ['group', /\b(group|family|pilgrims|friends)\b/i],
  ['prepare', /\b(prepare|preparation|know before|carry|pack|vratham)\b/i],
  ['plan', /\b(plan|trip|travel|visit|journey)\b/i],
  ['about', /\b(about|sabarimala|ayyappa|temple|history)\b/i],
];

export function findMockReply({ text, topic }: Pick<ReplyRequest, 'text' | 'topic'>): MockReply {
  return replies[topic ?? keywords.find(([, pattern]) => pattern.test(text))?.[0] ?? 'other'];
}
