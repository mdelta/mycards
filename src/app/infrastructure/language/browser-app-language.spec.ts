import { BrowserAppLanguage } from './browser-app-language';

describe('BrowserAppLanguage', () => {
  const store = new Map<string, string>();
  const preferences = {
    get: async ({ key }: { key: string }) => ({ value: store.get(key) ?? null }),
    set: async ({ key, value }: { key: string; value: string }) => void store.set(key, value),
  };

  beforeEach(() => store.clear());

  it('uses the browser languages for the system default', async () => {
    const language = new BrowserAppLanguage(preferences, { languages: ['de-DE', 'en'] });

    expect(await language.get()).toEqual({ choice: 'system', system: ['de-DE', 'en'] });
  });

  it('keeps the choice with the other settings', async () => {
    const language = new BrowserAppLanguage(preferences, { languages: [] });

    await language.set('de');
    expect((await language.get()).choice).toBe('de');

    store.set('language', 'xx');
    expect((await language.get()).choice).toBe('system');
  });
});
