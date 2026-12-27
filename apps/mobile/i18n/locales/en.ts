/** Source of truth for interface text. Every key must exist here. */
export const en = {
  'brand.name': 'AyyappaAI',
  'brand.tagline': 'The Pilgrim Companion',
  'welcome.greeting': 'Swamiye Saranam Ayyappa',
  'welcome.description':
    'Your intelligent companion for a peaceful and well-planned Sabarimala pilgrimage.',
  'welcome.getStarted': 'Get Started',
  'welcome.login': 'Login',
  'welcome.getStartedUnavailable': 'Registration isn’t available yet. It’s coming in the next version.',
  'welcome.loginUnavailable': 'Login isn’t available yet. It’s coming in the next version.',
  'language.selectorLabel': 'App language',
  'language.draftNotice': 'Draft translation, awaiting review.',
} as const;

export type TranslationKey = keyof typeof en;
export type Catalog = Partial<Record<TranslationKey, string>>;
