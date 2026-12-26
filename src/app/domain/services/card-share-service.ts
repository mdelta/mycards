import { BackupError } from '../model/backup-error';
import type { Card } from '../model/card';
import type { ArchiveCodec } from '../ports/archive-codec';
import type { BinaryFile } from '../ports/backup-files';
import type { CardRepository } from '../ports/card-repository';
import type { Clock } from '../ports/clock';
import type { IdGenerator } from '../ports/id-generator';
import type { PhotoStore } from '../ports/photo-store';

import type { BackupContent } from './backup-document';
import { BACKUP_DOCUMENT_NAME, photoEntryName, serializeBackupDocument } from './backup-document';
import { nextSortOrder } from './card-order';
import { findSameCard, parseShareText, replaceWithShared, shareFileName, shareText, sharedCardOf } from './card-share';
import { pruneUnusedPhotos, writeImportedPhotos } from './photo-service';
import { mergeImportedTags } from './tag-merge';

export type ReceiveChoice = 'add' | 'replace';

/** Shares a single card as QR code text or file and receives it (F-22, ADR-0026). */
export class CardShareService {
  constructor(
    private readonly repository: CardRepository,
    private readonly archive: ArchiveCodec,
    private readonly clock: Clock,
    private readonly ids: IdGenerator,
    private readonly photos: PhotoStore,
  ) {}

  async qrText(card: Card): Promise<string> {
    return shareText(card, await this.repository.findAllTags());
  }

  /** A one-card MyCards file with the card's tags and photos, without password. */
  async createFile(card: Card): Promise<BinaryFile> {
    const files: BinaryFile[] = [];
    const photos = [];
    for (const photo of card.photos) {
      const data = await this.photos.read(photo.id);
      if (data) {
        photos.push(photo);
        files.push({ name: photoEntryName(photo.id), data });
      }
    }
    const tags = (await this.repository.findAllTags()).filter((tag) => card.tagIds.includes(tag.id));
    const now = this.clock.now();
    const json = serializeBackupDocument({ cards: [{ ...sharedCardOf(card, now), photos }], tags, shared: true }, now);
    const data = await this.archive.pack([
      { name: BACKUP_DOCUMENT_NAME, data: new TextEncoder().encode(json) },
      ...files,
    ]);
    return { name: shareFileName(card), data };
  }

  /** See `parseShareText`. */
  readText(text: string): BackupContent | undefined {
    return parseShareText(text, this.clock.now(), () => this.ids.newId());
  }

  /** The stored card the shared card would replace, if any. */
  async findSameCard(content: BackupContent): Promise<Card | undefined> {
    return findSameCard(await this.repository.findAll(), sharedCard(content));
  }

  /** Stores the shared card as a new card or in place of the same card; resolves to the stored card. */
  async receive(content: BackupContent, choice: ReceiveChoice): Promise<Card> {
    const newId = (): string => this.ids.newId();
    const withPhotos = await writeImportedPhotos(content, this.photos, newId);
    const { cards, tags } = mergeImportedTags(withPhotos, await this.repository.findAllTags(), newId);
    const stored = await this.repository.findAll();
    const shared = sharedCard({ cards });
    const existing = choice === 'replace' ? findSameCard(stored, shared) : undefined;
    const now = this.clock.now();
    const card = existing ? replaceWithShared(existing, shared, now) : this.asNewCard(shared, stored, now);
    await this.repository.saveAll([card], { tags });
    await pruneUnusedPhotos(this.repository, this.photos);
    return card;
  }

  private asNewCard(shared: Card, stored: readonly Card[], now: string): Card {
    const { lastUsedAt: _lastUsedAt, ...details } = shared;
    return {
      ...details,
      id: this.ids.newId(),
      favorite: false,
      archived: false,
      showOnLockScreen: false,
      sortOrder: nextSortOrder(stored, false),
      createdAt: now,
      updatedAt: now,
    };
  }
}

function sharedCard(content: Pick<BackupContent, 'cards'>): Card {
  if (content.cards.length !== 1) {
    throw new BackupError('invalidContent');
  }
  return content.cards[0];
}
