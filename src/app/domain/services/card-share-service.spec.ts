import { aCard } from '../../../testing/card-builder';
import { InMemoryCardRepository } from '../../../testing/in-memory-card-repository';
import { InMemoryPhotoStore } from '../../../testing/in-memory-photo-store';
import type { ArchiveCodec } from '../ports/archive-codec';
import type { BinaryFile } from '../ports/backup-files';

import type { BackupContent } from './backup-document';
import { BACKUP_DOCUMENT_NAME, parseBackupDocument } from './backup-document';
import { CardShareService } from './card-share-service';

class FakeArchiveCodec implements ArchiveCodec {
  packed: { entries: BinaryFile[]; password?: string } | undefined;

  async pack(entries: BinaryFile[], password?: string): Promise<Uint8Array> {
    this.packed = { entries, password };
    return new Uint8Array([1]);
  }

  async unpack(): Promise<BinaryFile[]> {
    return [];
  }
}

describe('CardShareService', () => {
  const now = '2026-12-26T12:00:00.000Z';
  let repository: InMemoryCardRepository;
  let photos: InMemoryPhotoStore;
  let archive: FakeArchiveCodec;
  let service: CardShareService;
  let counter: number;

  beforeEach(() => {
    counter = 0;
    repository = new InMemoryCardRepository(
      [
        aCard({ id: 'mine', storeName: 'My name', cardId: '42', favorite: true, sortOrder: 0, tagIds: ['t-own'] }),
        aCard({ id: 'other', storeName: 'Other', cardId: '7', sortOrder: 4 }),
      ],
      [{ id: 't-own', name: 'Food' }],
    );
    photos = new InMemoryPhotoStore();
    archive = new FakeArchiveCodec();
    service = new CardShareService(repository, archive, { now: () => now }, { newId: () => `n${++counter}` }, photos);
  });

  async function received(storeName = 'Shared'): Promise<BackupContent | undefined> {
    const card = aCard({ storeName, cardId: '42', note: 'From family', tagIds: ['t'] });
    return service.readText(await service.qrText(card));
  }

  it('creates a one-card file with tags and photos, marked as shared and without password', async () => {
    await photos.write('p1', new Uint8Array([5]));
    const card = aCard({ id: 'mine', favorite: true, tagIds: ['t-own'], photos: [{ id: 'p1', role: 'front' }] });

    const file = await service.createFile(card);

    expect(file.name).toBe('mycards-card-Store.zip');
    expect(archive.packed?.password).toBeUndefined();
    const [document, photo] = archive.packed!.entries;
    expect(document.name).toBe(BACKUP_DOCUMENT_NAME);
    expect(photo).toEqual({ name: 'photos/p1.jpg', data: new Uint8Array([5]) });
    const content = parseBackupDocument(new TextDecoder().decode(document.data));
    expect(content.shared).toBe(true);
    expect(content.tags).toEqual([{ id: 't-own', name: 'Food' }]);
    expect(content.cards[0]).toEqual(expect.objectContaining({ favorite: false, createdAt: now, updatedAt: now }));
  });

  it('finds the stored card with the same number', async () => {
    expect((await service.findSameCard((await received())!))?.id).toBe('mine');
  });

  it('adds a copy at the end of the other cards, with tags matched by name', async () => {
    const card = await service.receive((await received())!, 'add');

    expect(card).toEqual(
      expect.objectContaining({ storeName: 'Shared', favorite: false, sortOrder: 5, createdAt: now }),
    );
    expect(card.id).not.toBe('mine');
    const stored = await repository.findAll();
    expect(stored).toHaveLength(3);
    expect(stored.find((c) => c.id === card.id)?.tagIds).toEqual([]);
  });

  it('replaces the same card and keeps the own settings', async () => {
    const card = await service.receive((await received())!, 'replace');

    expect(card).toEqual(
      expect.objectContaining({ id: 'mine', storeName: 'Shared', note: 'From family', favorite: true, sortOrder: 0 }),
    );
    expect(await repository.findAll()).toHaveLength(2);
  });

  it('stores photos of a shared file under new ids if taken and deletes replaced photos', async () => {
    await photos.write('old', new Uint8Array([1]));
    await photos.write('p1', new Uint8Array([2]));
    await repository.save(aCard({ id: 'mine', cardId: '42', photos: [{ id: 'old', role: 'front' }] }));
    await repository.save(aCard({ id: 'x', cardId: '9', photos: [{ id: 'p1', role: 'front' }] }));
    const content = {
      cards: [aCard({ id: 'theirs', cardId: '42', photos: [{ id: 'p1', role: 'back' as const }] })],
      tags: [],
      photos: new Map([['p1', new Uint8Array([3])]]),
      shared: true,
    };

    const card = await service.receive(content, 'replace');

    expect(card.photos).toEqual([{ id: 'n1', role: 'back' }]);
    expect(await photos.read('n1')).toEqual(new Uint8Array([3]));
    expect(await photos.read('p1')).toEqual(new Uint8Array([2]));
    expect(await photos.read('old')).toBeUndefined();
  });
});
