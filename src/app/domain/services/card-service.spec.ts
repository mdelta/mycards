import { aCard } from '../../../testing/card-builder';
import { InMemoryCardRepository } from '../../../testing/in-memory-card-repository';
import type { BarcodeRenderer } from '../ports/barcode-renderer';
import type { Clock } from '../ports/clock';
import type { IdGenerator } from '../ports/id-generator';

import { CardNotFoundError, CardService, InvalidCardError, InvalidCardOrderError } from './card-service';

describe('CardService', () => {
  const NOW = '2026-03-01T10:00:00.000Z';
  const clock: Clock = { now: () => NOW };
  let nextId: number;
  const ids: IdGenerator = { newId: () => `id-${++nextId}` };
  let repository: InMemoryCardRepository;
  let service: CardService;

  beforeEach(() => {
    nextId = 0;
    repository = new InMemoryCardRepository();
    service = new CardService(repository, clock, ids);
  });

  describe('list', () => {
    it('returns cards favorites first and filtered by the query', async () => {
      repository = new InMemoryCardRepository([
        aCard({ id: 'a', storeName: 'Beta' }),
        aCard({ id: 'b', storeName: 'Alpha' }),
        aCard({ id: 'c', storeName: 'Zeta', favorite: true }),
      ]);
      service = new CardService(repository, clock, ids);

      expect((await service.list()).map((c) => c.id)).toEqual(['c', 'b', 'a']);
      expect((await service.list('eta')).map((c) => c.id)).toEqual(['c', 'a']);
    });
  });

  describe('create', () => {
    it('stores a normalized card with id, defaults and timestamps', async () => {
      const card = await service.create({ storeName: ' Store ', cardId: '123', barcodeType: 'QR_CODE' });

      expect(card).toEqual({
        id: 'id-1',
        storeName: 'Store',
        cardId: '123',
        barcodeType: 'QR_CODE',
        favorite: false,
        archived: false,
        showOnLockScreen: false,
        sortOrder: 0,
        tagIds: [],
        websites: [],
        photos: [],
        createdAt: NOW,
        updatedAt: NOW,
      });
      expect(await repository.findById('id-1')).toEqual(card);
    });

    it('rejects an invalid draft without storing it', async () => {
      await expect(service.create({ storeName: '', cardId: '1' })).rejects.toEqual(
        new InvalidCardError(['storeNameRequired']),
      );
      expect(await repository.findAll()).toEqual([]);
    });
  });

  describe('experimental barcode types', () => {
    const renderer: BarcodeRenderer = {
      toSvg: vi.fn(async (_type, value: string) => {
        if (value === 'bad') {
          throw new Error('bwipp.bad');
        }
        return '<svg/>';
      }),
      toPng: vi.fn(),
    };

    beforeEach(() => {
      service = new CardService(repository, clock, ids, renderer);
    });

    it('stores a value the renderer can draw', async () => {
      const card = await service.create({
        storeName: 'Store',
        cardId: '1',
        barcodeValue: 'ok',
        barcodeType: 'GS1_128',
      });

      expect(renderer.toSvg).toHaveBeenCalledWith('GS1_128', 'ok');
      expect(await repository.findById(card.id)).toMatchObject({ barcodeType: 'GS1_128' });
    });

    it('rejects a value the renderer cannot draw', async () => {
      await expect(service.create({ storeName: 'Store', cardId: 'bad', barcodeType: 'GS1_128' })).rejects.toEqual(
        new InvalidCardError(['barcodeValueInvalid']),
      );
      expect(await repository.findAll()).toEqual([]);
    });

    it('does not draw recommended types, which have own rules', async () => {
      vi.mocked(renderer.toSvg).mockClear();

      await service.create({ storeName: 'Store', cardId: 'bad', barcodeType: 'QR_CODE' });

      expect(renderer.toSvg).not.toHaveBeenCalled();
    });
  });

  describe('update', () => {
    it('applies the draft, keeps other fields and refreshes updatedAt', async () => {
      const existing = aCard({ id: 'a', storeName: 'Old', note: 'keep?', color: '#ff0000', tagIds: ['t'] });
      await repository.save(existing);

      const updated = await service.update('a', { storeName: 'New', note: '' });

      expect(updated).toEqual({ ...existing, storeName: 'New', note: undefined, updatedAt: NOW });
      expect(await repository.findById('a')).toEqual(updated);
    });

    it('validates the merged card', async () => {
      await repository.save(aCard({ id: 'a' }));

      await expect(service.update('a', { cardId: ' ' })).rejects.toEqual(new InvalidCardError(['cardIdRequired']));
    });

    it('fails for an unknown card', async () => {
      await expect(service.update('missing', { storeName: 'X' })).rejects.toEqual(new CardNotFoundError('missing'));
    });
  });

  it('gets and deletes a card', async () => {
    await repository.save(aCard({ id: 'a' }));

    expect((await service.get('a'))?.id).toBe('a');
    await service.delete('a');
    expect(await service.get('a')).toBeUndefined();
  });

  it('records the last use without validating or touching updatedAt', async () => {
    await repository.save(aCard({ id: 'a', cardId: 'not-an-ean', barcodeType: 'EAN_13' }));

    await service.markUsed('a');
    await service.markUsed('missing');

    expect(await repository.findById('a')).toMatchObject({
      lastUsedAt: NOW,
      updatedAt: '2026-01-01T00:00:00.000Z',
    });
    expect(await repository.findAll()).toHaveLength(1);
  });

  describe('tags', () => {
    it('lists tags sorted by name', async () => {
      repository = new InMemoryCardRepository(
        [aCard({ id: 'a', tagIds: ['t1', 't2'] })],
        [
          { id: 't1', name: 'Zoo' },
          { id: 't2', name: 'Apple' },
        ],
      );
      service = new CardService(repository, clock, ids);

      expect((await service.listTags()).map((tag) => tag.name)).toEqual(['Apple', 'Zoo']);
    });

    it('creates a new tag with a trimmed name', async () => {
      const tag = await service.ensureTag('  Food ');

      expect(tag.name).toBe('Food');
      expect(await repository.findAllTags()).toEqual([tag]);
    });

    it('returns an existing tag with the same name, ignoring case', async () => {
      const tag = await service.ensureTag('Food');

      expect(await service.ensureTag('FOOD')).toEqual(tag);
      expect(await repository.findAllTags()).toHaveLength(1);
    });

    it('rejects a blank tag name', async () => {
      await expect(service.ensureTag('  ')).rejects.toThrow();
    });

    it('filters the card list by tag', async () => {
      await repository.saveAll([aCard({ id: 'a', tagIds: ['t1'] }), aCard({ id: 'b' })], {
        tags: [{ id: 't1', name: 'Food' }],
      });

      expect((await service.list('', ['t1'])).map((card) => card.id)).toEqual(['a']);
    });
  });

  describe('manual order', () => {
    beforeEach(() => {
      repository = new InMemoryCardRepository([
        aCard({ id: 'a', storeName: 'A', sortOrder: 0 }),
        aCard({ id: 'b', storeName: 'B', sortOrder: 1 }),
        aCard({ id: 'f', storeName: 'F', sortOrder: 0, favorite: true }),
      ]);
      service = new CardService(repository, clock, ids);
    });

    const order = async (): Promise<string[]> => (await service.list()).map((c) => c.id);

    it('adds a new card at the end of its group', async () => {
      await service.create({ storeName: 'Aardvark', cardId: '1' });
      await service.create({ storeName: 'Aardvark', cardId: '2', favorite: true });

      expect(await order()).toEqual(['f', 'id-2', 'a', 'b', 'id-1']);
    });

    it('makes a card a favorite from the card screen, at the end of its new group', async () => {
      const card = await service.setFavorite('a', true);

      expect(card.favorite).toBe(true);
      expect((await service.list()).map((c) => c.id)[0]).toBe('f');
      expect((await service.list()).filter((c) => c.favorite).map((c) => c.id)).toEqual(['f', 'a']);
      expect(await service.setFavorite('a', true)).toEqual(card);
      await expect(service.setFavorite('missing', true)).rejects.toThrow();
    });

    it('moves a card to the end of its new group when it becomes or stops being a favorite', async () => {
      await service.update('a', { favorite: true });
      expect(await order()).toEqual(['f', 'a', 'b']);

      await service.update('f', { favorite: false });
      expect(await order()).toEqual(['a', 'b', 'f']);
    });

    it('keeps the position when other fields change', async () => {
      await service.update('a', { storeName: 'Zeta' });

      expect(await order()).toEqual(['f', 'a', 'b']);
    });

    it('stores a new order for one group without touching updatedAt', async () => {
      await service.create({ storeName: 'C', cardId: '1' });

      await service.reorder(['id-1', 'b', 'a']);

      expect(await order()).toEqual(['f', 'id-1', 'b', 'a']);
      expect((await repository.findById('a'))?.updatedAt).toBe(aCard().updatedAt);
    });

    it.each([
      ['mixed groups', ['a', 'f']],
      ['an incomplete group', ['a']],
      ['duplicates', ['a', 'a']],
      ['an unknown card', ['x', 'a']],
      ['no cards', []],
    ])('rejects an order with %s', async (_, value) => {
      await expect(service.reorder(value)).rejects.toBeInstanceOf(InvalidCardOrderError);
      expect(await order()).toEqual(['f', 'a', 'b']);
    });
  });
});
