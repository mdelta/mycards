import { BackupError } from '../model/backup-error';
import type { Card, Tag } from '../model/card';

import type { BackupContent } from './backup-document';
import { BACKUP_FORMAT, BACKUP_VERSION, parseBackupDocument } from './backup-document';
import { barcodeValueOf } from './barcode-value';

/** QR code text of a shared card (F-22, ADR-0026), specified in docs/formats/mycards-shared-card.md. */
export const SHARE_FORMAT = 'mycards-card';
export const SHARE_VERSION = 1;

/** Card fields a QR code carries; photos, ids and the sender's own settings stay behind. */
const SHARED_FIELDS = [
  'storeName',
  'cardId',
  'barcodeValue',
  'barcodeType',
  'note',
  'validFrom',
  'expiry',
  'balance',
  'balanceType',
  'color',
  'icon',
  'homepageUrl',
  'shopSearchTerm',
] as const;

/** The card as sent: without the sender's own settings and dates (ADR-0026). */
export function sharedCardOf(card: Card, now: string): Card {
  const { lastUsedAt: _lastUsedAt, ...shared } = card;
  return {
    ...shared,
    favorite: false,
    archived: false,
    showOnLockScreen: false,
    sortOrder: 0,
    createdAt: now,
    updatedAt: now,
  };
}

/** Compact JSON with only ASCII characters, so QR readers don't depend on its character set. */
export function shareText(card: Card, tags: readonly Tag[]): string {
  const shared: Record<string, unknown> = {};
  for (const field of SHARED_FIELDS) {
    if (card[field] !== undefined) {
      shared[field] = card[field];
    }
  }
  const names = tags.filter((tag) => card.tagIds.includes(tag.id)).map((tag) => tag.name);
  if (names.length) {
    shared['tags'] = names;
  }
  if (card.websites.length) {
    shared['websites'] = card.websites;
  }
  const json = JSON.stringify({ format: SHARE_FORMAT, version: SHARE_VERSION, card: shared });
  return json.replace(/[\u0080-\uffff]/g, (char) => `\\u${char.charCodeAt(0).toString(16).padStart(4, '0')}`);
}

/**
 * Reads a scanned QR text. `undefined` if it isn't a shared card (an ordinary barcode); rejects
 * with a `BackupError` if it is one but invalid or from a newer version.
 */
export function parseShareText(text: string, now: string, newId: () => string): BackupContent | undefined {
  let document: unknown;
  try {
    document = JSON.parse(text);
  } catch {
    return undefined;
  }
  if (!isRecord(document) || document['format'] !== SHARE_FORMAT) {
    return undefined;
  }
  const version = document['version'];
  if (!Number.isInteger(version) || !isRecord(document['card'])) {
    throw new BackupError('invalidContent');
  }
  if ((version as number) > SHARE_VERSION) {
    throw new BackupError('newerVersion');
  }
  const source = document['card'];
  const names = source['tags'] ?? [];
  if (!Array.isArray(names) || names.some((name) => typeof name !== 'string')) {
    throw new BackupError('invalidContent');
  }
  const tags = (names as string[]).map((name) => ({ id: newId(), name }));
  const card: Record<string, unknown> = {
    id: newId(),
    favorite: false,
    archived: false,
    showOnLockScreen: false,
    createdAt: now,
    updatedAt: now,
    tagIds: tags.map((tag) => tag.id),
    websites: source['websites'] ?? [],
    photos: [],
  };
  for (const field of SHARED_FIELDS) {
    if (source[field] !== undefined) {
      card[field] = source[field];
    }
  }
  // The export format's validation covers every field and its rules.
  const content = parseBackupDocument(
    JSON.stringify({ format: BACKUP_FORMAT, version: BACKUP_VERSION, tags, cards: [card] }),
  );
  return { ...content, shared: true };
}

/** A stored card with the same card ID and barcode value, whatever its store name (ADR-0026). */
export function findSameCard(stored: readonly Card[], card: Card): Card | undefined {
  return stored.find((other) => other.cardId === card.cardId && barcodeValueOf(other) === barcodeValueOf(card));
}

/** "Replace" keeps the receiver's own settings, and its photos if the share has none (ADR-0026). */
export function replaceWithShared(existing: Card, shared: Card, now: string): Card {
  const { lastUsedAt: _lastUsedAt, ...details } = shared;
  return {
    ...details,
    id: existing.id,
    favorite: existing.favorite,
    archived: existing.archived,
    showOnLockScreen: existing.showOnLockScreen,
    sortOrder: existing.sortOrder,
    photos: shared.photos.length ? shared.photos : existing.photos,
    createdAt: existing.createdAt,
    updatedAt: now,
    ...(existing.lastUsedAt === undefined ? {} : { lastUsedAt: existing.lastUsedAt }),
  };
}

/** File name with the letters and digits of the store name, e.g. `mycards-card-Bakery.zip`. */
export function shareFileName(card: Card): string {
  const name = card.storeName.normalize('NFKD').replace(/[^A-Za-z0-9]/g, '') || 'card';
  return `mycards-card-${name}.zip`;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
