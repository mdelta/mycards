import { aCard } from '../../../testing/card-builder';
import { BackupError } from '../model/backup-error';

import { findSameCard, parseShareText, replaceWithShared, shareFileName, shareText, sharedCardOf } from './card-share';

describe('card share', () => {
  const now = '2026-12-26T12:00:00.000Z';
  let counter: number;
  const newId = (): string => `id-${++counter}`;

  beforeEach(() => {
    counter = 0;
  });

  function reasonOf(work: () => unknown): string | undefined {
    try {
      work();
      return undefined;
    } catch (error) {
      return error instanceof BackupError ? error.reason : 'other';
    }
  }

  const full = aCard({
    id: 'secret-id',
    storeName: 'Bäckerei',
    cardId: '4006381333931',
    barcodeType: 'EAN_13',
    note: 'Family card',
    validFrom: '2026-01-01',
    expiry: '2027-01-01',
    balance: 12.5,
    balanceType: 'EUR',
    color: '#336699',
    icon: 'cafe',
    homepageUrl: 'https://example.com',
    shopSearchTerm: 'Bakery',
    websites: [{ label: 'Offers', url: 'https://example.com/offers' }],
    tagIds: ['t1'],
    favorite: true,
    archived: true,
    showOnLockScreen: true,
    sortOrder: 7,
    lastUsedAt: '2026-12-01T00:00:00.000Z',
    photos: [{ id: 'p1', role: 'front' }],
  });

  it('writes all details but no photos, ids or own settings, as ASCII-only JSON', () => {
    const text = shareText(full, [
      { id: 't1', name: 'Essen' },
      { id: 't2', name: 'Other' },
    ]);

    expect(/^[\x20-\x7e]+$/.test(text)).toBe(true);
    expect(JSON.parse(text)).toEqual({
      format: 'mycards-card',
      version: 1,
      card: {
        storeName: 'Bäckerei',
        cardId: '4006381333931',
        barcodeType: 'EAN_13',
        note: 'Family card',
        validFrom: '2026-01-01',
        expiry: '2027-01-01',
        balance: 12.5,
        balanceType: 'EUR',
        color: '#336699',
        icon: 'cafe',
        homepageUrl: 'https://example.com',
        shopSearchTerm: 'Bakery',
        tags: ['Essen'],
        websites: [{ label: 'Offers', url: 'https://example.com/offers' }],
      },
    });
  });

  it('reads its own text back as one shared card with new ids', () => {
    const content = parseShareText(shareText(full, [{ id: 't1', name: 'Essen' }]), now, newId);

    expect(content?.shared).toBe(true);
    expect(content?.tags).toEqual([{ id: 'id-1', name: 'Essen' }]);
    expect(content?.cards).toEqual([
      expect.objectContaining({
        id: 'id-2',
        storeName: 'Bäckerei',
        balance: 12.5,
        tagIds: ['id-1'],
        favorite: false,
        archived: false,
        showOnLockScreen: false,
        photos: [],
        createdAt: now,
      }),
    ]);
  });

  it('treats other QR texts as ordinary barcodes', () => {
    expect(parseShareText('https://example.com', now, newId)).toBeUndefined();
    expect(parseShareText('{"format":"other"}', now, newId)).toBeUndefined();
    expect(parseShareText('[1]', now, newId)).toBeUndefined();
  });

  it('rejects invalid shared cards and newer versions', () => {
    const card = { storeName: 'A', cardId: '1' };
    const text = (document: object): string => JSON.stringify({ format: 'mycards-card', ...document });
    expect(reasonOf(() => parseShareText(text({ version: 2, card }), now, newId))).toBe('newerVersion');
    expect(reasonOf(() => parseShareText(text({ card }), now, newId))).toBe('invalidContent');
    expect(reasonOf(() => parseShareText(text({ version: 1, card: { cardId: '1' } }), now, newId))).toBe(
      'invalidContent',
    );
    expect(
      reasonOf(() => parseShareText(text({ version: 1, card: { ...card, barcodeType: 'EAN_13' } }), now, newId)),
    ).toBe('invalidContent');
    expect(reasonOf(() => parseShareText(text({ version: 1, card: { ...card, tags: [1] } }), now, newId))).toBe(
      'invalidContent',
    );
  });

  it('ignores fields a QR text must not set', () => {
    const text = JSON.stringify({
      format: 'mycards-card',
      version: 1,
      card: { storeName: 'A', cardId: '1', id: 'x', favorite: true, photos: [{ id: 'p', role: 'front' }] },
    });
    const [card] = parseShareText(text, now, newId)!.cards;
    expect(card).toEqual(expect.objectContaining({ id: 'id-1', favorite: false, photos: [] }));
  });

  it('finds the same card by card ID and barcode value, whatever the store name', () => {
    const stored = [
      aCard({ id: 'a', cardId: '1', barcodeValue: 'X1' }),
      aCard({ id: 'b', storeName: 'Other name', cardId: '1' }),
    ];
    expect(findSameCard(stored, aCard({ storeName: 'Shared', cardId: '1' }))?.id).toBe('b');
    expect(findSameCard(stored, aCard({ cardId: '1', barcodeValue: 'X1' }))?.id).toBe('a');
    expect(findSameCard(stored, aCard({ cardId: '2' }))).toBeUndefined();
  });

  it('replaces a card but keeps the own settings, and the photos if the share has none', () => {
    const existing = aCard({
      id: 'mine',
      favorite: true,
      showOnLockScreen: true,
      sortOrder: 3,
      lastUsedAt: '2026-12-02T00:00:00.000Z',
      photos: [{ id: 'old', role: 'front' }],
    });
    const shared = aCard({ id: 'theirs', note: 'New note', tagIds: ['t'] });

    expect(replaceWithShared(existing, shared, now)).toEqual({
      ...shared,
      id: 'mine',
      favorite: true,
      showOnLockScreen: true,
      sortOrder: 3,
      lastUsedAt: '2026-12-02T00:00:00.000Z',
      photos: [{ id: 'old', role: 'front' }],
      createdAt: existing.createdAt,
      updatedAt: now,
    });
    const withPhoto = { ...shared, photos: [{ id: 'new', role: 'back' as const }] };
    expect(replaceWithShared(existing, withPhoto, now).photos).toEqual([{ id: 'new', role: 'back' }]);
  });

  it('strips the own settings for a shared file and names it after the store', () => {
    const { lastUsedAt: _lastUsedAt, ...rest } = full;
    expect(sharedCardOf(full, now)).toEqual({
      ...rest,
      favorite: false,
      archived: false,
      showOnLockScreen: false,
      sortOrder: 0,
      createdAt: now,
      updatedAt: now,
    });
    expect(shareFileName(full)).toBe('mycards-card-Backerei.zip');
    expect(shareFileName(aCard({ storeName: '日本' }))).toBe('mycards-card-card.zip');
  });
});
