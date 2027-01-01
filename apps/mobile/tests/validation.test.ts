import { searchCountries, toMobileE164 } from '@/features/authentication/phone';
import {
  normalizeName,
  validateName,
  validatePhone,
} from '@/features/authentication/validation';

describe('names', () => {
  it.each([
    'Sudha Nair',
    'O’Brien-Menon Jr.',
    'അയ്യപ്പൻ നായർ',
    'ஐயப்பன்',
    'श्रीकृष्ण',
    'ಶ್ರೀನಿವಾಸ',
    'వెంకటేశ్వర్లు',
    'ക്ഷ്\u200dമ',
  ])('accepts %s', (name) => {
    expect(validateName(name)).toBeNull();
  });

  it('requires a name', () => {
    expect(validateName('   ')).toBe('auth.error.nameRequired');
  });

  it.each(['Ravi123', 'a@b', '...', '-'])('rejects %s', (name) => {
    expect(validateName(name)).toBe('auth.error.nameInvalid');
  });

  it('trims and collapses whitespace', () => {
    expect(normalizeName('  Sudha   Nair ')).toBe('Sudha Nair');
  });
});

describe('mobile numbers', () => {
  it.each([
    ['9876543210', 'IN', '+919876543210'],
    ['098765 43210', 'IN', '+919876543210'],
    ['+91 98765 43210', 'IN', '+919876543210'],
    ['50 123 4567', 'AE', '+971501234567'],
    ['07400 123456', 'GB', '+447400123456'],
  ] as const)('converts %s (%s) to %s', (input, country, expected) => {
    expect(toMobileE164(input, country)).toBe(expected);
  });

  it.each([
    ['98765', 'IN'], // too short
    ['1234567890', 'IN'], // not a mobile prefix
    ['0484 2345678', 'IN'], // landline
    ['+971501234567', 'IN'], // another country's number
    ['9876543210', 'AE'], // valid in India only
  ] as const)('rejects %s for %s', (input, country) => {
    expect(validatePhone(input, country)).toBe('auth.error.phoneInvalid');
  });

  it('requires a number', () => {
    expect(validatePhone(' ', 'IN')).toBe('auth.error.phoneRequired');
  });
});

describe('country search', () => {
  const codes = (query: string) => searchCountries(query).map(({ code }) => code);

  it('matches by name, ignoring accents, and by dialing code', () => {
    expect(codes('emirates')).toEqual(['AE']);
    expect(codes('cote')).toContain('CI');
    expect(codes('+971')).toEqual(['AE']);
    expect(codes('971')).toEqual(['AE']);
    expect(codes('zzz')).toEqual([]);
  });
});
