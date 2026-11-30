import type { SqlDatabase } from './sql-database';

export interface Migration {
  version: number;
  sql: string;
  /** Data step after `sql`, in the same transaction, for logic SQLite can't express. */
  data?: (tx: SqlDatabase) => Promise<void>;
}

/** Schema history (ADR-0003, ADR-0016). Never edit a released migration; append a new one. */
export const MIGRATIONS: Migration[] = [
  {
    version: 1,
    sql: `
      CREATE TABLE card (
        id TEXT PRIMARY KEY NOT NULL,
        store_name TEXT NOT NULL,
        card_id TEXT NOT NULL,
        barcode_value TEXT,
        barcode_type TEXT,
        note TEXT,
        valid_from TEXT,
        expiry TEXT,
        balance REAL,
        balance_type TEXT,
        color TEXT,
        icon TEXT,
        favorite INTEGER NOT NULL DEFAULT 0,
        archived INTEGER NOT NULL DEFAULT 0,
        show_on_lock_screen INTEGER NOT NULL DEFAULT 0,
        homepage_url TEXT,
        shop_search_term TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        last_used_at TEXT
      );
      CREATE TABLE tag (
        id TEXT PRIMARY KEY NOT NULL,
        name TEXT NOT NULL UNIQUE
      );
      CREATE TABLE card_tag (
        card_id TEXT NOT NULL REFERENCES card (id) ON DELETE CASCADE,
        tag_id TEXT NOT NULL REFERENCES tag (id) ON DELETE CASCADE,
        PRIMARY KEY (card_id, tag_id)
      );
      CREATE TABLE website (
        id TEXT PRIMARY KEY NOT NULL,
        card_id TEXT NOT NULL REFERENCES card (id) ON DELETE CASCADE,
        label TEXT,
        url TEXT NOT NULL,
        position INTEGER NOT NULL DEFAULT 0
      );
      CREATE TABLE photo (
        id TEXT PRIMARY KEY NOT NULL,
        card_id TEXT NOT NULL REFERENCES card (id) ON DELETE CASCADE,
        role TEXT NOT NULL,
        file_ref TEXT NOT NULL
      );
    `,
  },
  {
    version: 2,
    sql: `ALTER TABLE photo ADD COLUMN position INTEGER NOT NULL DEFAULT 0;`,
  },
  {
    // Manual card order (ADR-0021); existing cards keep the previous order.
    version: 3,
    sql: `ALTER TABLE card ADD COLUMN sort_order INTEGER NOT NULL DEFAULT 0;`,
    data: initialSortOrder,
  },
];

/** Applies all migrations newer than the stored schema version, each in its own transaction. */
export async function migrate(db: SqlDatabase, migrations: Migration[] = MIGRATIONS): Promise<void> {
  await db.execute('CREATE TABLE IF NOT EXISTS schema_migration (version INTEGER PRIMARY KEY NOT NULL)');
  const [{ version }] = await db.query<{ version: number | null }>(
    'SELECT MAX(version) AS version FROM schema_migration',
  );
  const pending = migrations.filter((m) => m.version > (version ?? 0)).sort((a, b) => a.version - b.version);
  for (const migration of pending) {
    await db.transaction(async (tx) => {
      await tx.execute(migration.sql);
      await migration.data?.(tx);
      await tx.run('INSERT INTO schema_migration (version) VALUES (?)', [migration.version]);
    });
  }
}

/**
 * Numbers each group (favorites, other cards) in the order the list used before ADR-0021: by store
 * name with the app's locale-aware comparison. SQLite's `NOCASE` only folds ASCII, so it can't do this.
 */
async function initialSortOrder(tx: SqlDatabase): Promise<void> {
  const cards = await tx.query<{ id: string; store_name: string; favorite: number }>(
    'SELECT id, store_name, favorite FROM card ORDER BY rowid',
  );
  // Stable sort: equal names keep the table order, as the unordered list query returned them before.
  cards.sort((a, b) => a.store_name.localeCompare(b.store_name, undefined, { sensitivity: 'base' }));
  const next = [0, 0];
  for (const card of cards) {
    const group = card.favorite ? 1 : 0;
    await tx.run('UPDATE card SET sort_order = ? WHERE id = ?', [next[group]++, card.id]);
  }
}
