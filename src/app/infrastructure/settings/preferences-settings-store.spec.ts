import { PreferencesSettingsStore } from './preferences-settings-store';

describe('PreferencesSettingsStore', () => {
  const values = new Map<string, string>();
  const preferences = {
    get: async ({ key }: { key: string }) => ({ value: values.get(key) ?? null }),
    set: async ({ key, value }: { key: string; value: string }) => {
      values.set(key, value);
    },
  };
  const store = new PreferencesSettingsStore(preferences);

  beforeEach(() => values.clear());

  it('defaults to the system theme', async () => {
    expect(await store.theme()).toBe('system');
  });

  it('keeps the chosen theme', async () => {
    await store.setTheme('dark');

    expect(await store.theme()).toBe('dark');
  });

  it('ignores an unknown stored value', async () => {
    values.set('theme', 'purple');

    expect(await store.theme()).toBe('system');
  });

  it('swipes between cards by default and keeps the choice', async () => {
    expect(await store.swipeBetweenCards()).toBe(true);

    await store.setSwipeBetweenCards(false);
    expect(await store.swipeBetweenCards()).toBe(false);

    await store.setSwipeBetweenCards(true);
    expect(await store.swipeBetweenCards()).toBe(true);
  });

  it('shows card photos in the card view by default and keeps the choice', async () => {
    expect(await store.cardPhotos()).toBe('inline');

    await store.setCardPhotos('button');
    expect(await store.cardPhotos()).toBe('button');

    await store.setCardPhotos('hidden');
    expect(await store.cardPhotos()).toBe('hidden');
  });

  it('filters by one tag by default and keeps the choice', async () => {
    expect(await store.tagFilterMode()).toBe('single');

    await store.setTagFilterMode('all');
    expect(await store.tagFilterMode()).toBe('all');

    await store.setTagFilterMode('single');
    expect(await store.tagFilterMode()).toBe('single');
  });

  it('remembers that the tour started', async () => {
    expect(await store.tourStarted()).toBe(false);

    await store.setTourStarted();
    expect(await store.tourStarted()).toBe(true);
  });

  it('keeps and clears the id of the tour sample card', async () => {
    expect(await store.tourSampleCard()).toBeUndefined();

    await store.setTourSampleCard('sample');
    expect(await store.tourSampleCard()).toBe('sample');

    await store.setTourSampleCard(undefined);
    expect(await store.tourSampleCard()).toBeUndefined();
  });
});
