import type { AppLanguagePlugin } from './capacitor-app-language';
import { CapacitorAppLanguage } from './capacitor-app-language';

describe('CapacitorAppLanguage', () => {
  const plugin = (app: string, system = 'de-DE,en-US') => ({
    get: vi.fn(async () => ({ app, system })),
    set: vi.fn(async () => undefined),
  });

  it('reads the per-app language and the phone languages', async () => {
    expect(await new CapacitorAppLanguage(plugin('de-DE')).get()).toEqual({ choice: 'de', system: ['de-DE', 'en-US'] });
    expect((await new CapacitorAppLanguage(plugin('en')).get()).choice).toBe('en');
  });

  it('treats no per-app language or one MyCards lacks as the system default', async () => {
    expect((await new CapacitorAppLanguage(plugin('')).get()).choice).toBe('system');
    expect((await new CapacitorAppLanguage(plugin('fr-FR')).get()).choice).toBe('system');
    expect((await new CapacitorAppLanguage(plugin('', '')).get()).system).toEqual([]);
  });

  it('sets the per-app language, empty for the system default', async () => {
    const native: AppLanguagePlugin = plugin('');
    const language = new CapacitorAppLanguage(native);

    await language.set('de');
    await language.set('system');

    expect(native.set).toHaveBeenNthCalledWith(1, { app: 'de' });
    expect(native.set).toHaveBeenNthCalledWith(2, { app: '' });
  });
});
