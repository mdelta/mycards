import { resolveLanguage } from './settings';

describe('resolveLanguage', () => {
  it('uses the chosen language', () => {
    expect(resolveLanguage('de', ['en-US'])).toBe('de');
    expect(resolveLanguage('en', ['de-DE'])).toBe('en');
  });

  it('uses the first phone language MyCards has for the system default', () => {
    expect(resolveLanguage('system', ['de-AT', 'en-GB'])).toBe('de');
    expect(resolveLanguage('system', ['fr-FR', 'DE', 'en'])).toBe('de');
    expect(resolveLanguage('system', ['en-US', 'de-DE'])).toBe('en');
  });

  it('falls back to English', () => {
    expect(resolveLanguage('system', ['fr-FR', 'es'])).toBe('en');
    expect(resolveLanguage('system', [])).toBe('en');
  });
});
