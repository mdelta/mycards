import { formatBalance, formatDate, formatDateTime } from './local-format';

describe('local formats', () => {
  it('shows dates in the app language', () => {
    expect(formatDate('2026-12-31', 'de')).toBe('31.12.2026');
    expect(formatDate('2026-12-31', 'en')).toBe('12/31/2026');
    expect(formatDate('2026-01-05', 'de')).toBe('05.01.2026');
  });

  it('keeps values that are not plain dates', () => {
    expect(formatDate('31.12.2026', 'de')).toBe('31.12.2026');
  });

  it('shows balances with the decimal separator of the app language', () => {
    expect(formatBalance(12.5, 'EUR', 'de')).toBe('12,50 EUR');
    expect(formatBalance(12.5, 'EUR', 'en')).toBe('12.50 EUR');
    expect(formatBalance(1234.5, 'USD', 'de')).toBe('1.234,50 USD');
  });

  it('uses the decimal places of a currency code', () => {
    expect(formatBalance(500, 'JPY', 'en')).toBe('500 JPY');
    expect(formatBalance(3, 'EUR', 'en')).toBe('3.00 EUR');
  });

  it('shows other units as plain numbers', () => {
    expect(formatBalance(1500, 'points', 'de')).toBe('1.500 points');
    expect(formatBalance(2.5, 'Punkte', 'de')).toBe('2,5 Punkte');
    expect(formatBalance(12.5, 'ABC', 'en')).toBe('12.5 ABC');
    expect(formatBalance(7, undefined, 'en')).toBe('7');
  });

  it('never rounds a balance', () => {
    expect(formatBalance(0.0004, 'points', 'de')).toBe('0,0004 points');
    expect(formatBalance(12.345, 'EUR', 'de')).toBe('12,345 EUR');
  });

  it('shows a point in time in the app language', () => {
    expect(formatDateTime('2026-12-31T12:00:00Z', 'de')).toMatch(/^31\.12\.2026, \d{2}:\d{2}$/);
    expect(formatDateTime('2026-12-31T12:00:00Z', 'en')).toMatch(/^Dec 31, 2026, \d{1,2}:\d{2}\s?[AP]M$/);
    expect(formatDateTime('not a date', 'en')).toBe('not a date');
  });
});
