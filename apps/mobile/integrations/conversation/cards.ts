/**
 * Interactive cards inside replies, and the answers pilgrims give to them. Internal
 * presentation types, NOT an AyyappaAI Mobile SDK or Downstream API contract.
 *
 * Card text comes from the assistant, so it is in the conversation's language. Fixed
 * button labels such as Confirm come from the interface language instead.
 */
export interface CardDetail {
  label: string;
  value: string;
}

interface CardBase {
  /** Names what the card is about. Unique within its reply. */
  id: string;
  title: string;
  description?: string;
}

export interface InformationCard extends CardBase {
  type: 'information';
  details?: readonly CardDetail[];
  action?: { id: string; label: string; available: boolean };
}

export interface SelectionCard extends CardBase {
  type: 'selection';
  options: readonly { id: string; label: string }[];
}

/** Asks for one calendar date, today or later. */
export interface InputCard extends CardBase {
  type: 'input';
  input: 'date';
  label: string;
}

export interface ReviewCard extends CardBase {
  type: 'review';
  details: readonly CardDetail[];
}

export interface ConfirmationCard extends CardBase {
  type: 'confirmation';
}

export type Card = InformationCard | SelectionCard | InputCard | ReviewCard | ConfirmationCard;

export type CardResponse =
  | { type: 'information'; actionId: string }
  | { type: 'selection'; optionId: string }
  /** A date as YYYY-MM-DD. */
  | { type: 'input'; value: string }
  | { type: 'review'; decision: 'edit' | 'continue' }
  | { type: 'confirmation'; decision: 'confirm' | 'change' };

/** What the conversation layer sends when a pilgrim answers a card. */
export interface CardInteraction {
  /** The same answer always has the same ID, including when it is retried. */
  id: string;
  cardId: string;
  response: CardResponse;
}
