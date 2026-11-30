import { createTestDatabase } from '../../../testing/sql-js-database';

import { MIGRATIONS, migrate } from './migrations';

describe('migrate', () => {
  it('creates the full card model schema and records the version', async () => {
    const db = await createTestDatabase({ migrated: false });

    await migrate(db);

    const tables = await db.query<{ name: string }>(
      "SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name",
    );
    expect(tables.map((t) => t.name)).toEqual(['card', 'card_tag', 'photo', 'schema_migration', 'tag', 'website']);
    expect(await db.query('SELECT version FROM schema_migration')).toEqual(
      MIGRATIONS.map((m) => ({ version: m.version })),
    );
  });

  it('is idempotent and only applies newer migrations', async () => {
    const db = await createTestDatabase();
    const next = { version: MIGRATIONS.length + 1, sql: 'ALTER TABLE card ADD COLUMN extra TEXT' };

    await migrate(db, [...MIGRATIONS, next]);
    await migrate(db, [...MIGRATIONS, next]);

    const versions = await db.query<{ version: number }>('SELECT version FROM schema_migration ORDER BY version');
    expect(versions.map((v) => v.version)).toEqual([...MIGRATIONS.map((m) => m.version), next.version]);
  });

  it('rolls back a failing migration completely', async () => {
    const db = await createTestDatabase();
    const broken = {
      version: MIGRATIONS.length + 1,
      sql: 'CREATE TABLE extra (a TEXT); INSERT INTO missing VALUES (1);',
    };

    await expect(migrate(db, [...MIGRATIONS, broken])).rejects.toThrow();

    expect(await db.query("SELECT name FROM sqlite_master WHERE name = 'extra'")).toEqual([]);
    expect(await db.query('SELECT version FROM schema_migration')).toEqual(
      MIGRATIONS.map((m) => ({ version: m.version })),
    );
  });

  it('version 3 keeps the previous card order: favorites first, then by store name', async () => {
    const db = await createTestDatabase({ migrated: false });
    await migrate(
      db,
      MIGRATIONS.filter((m) => m.version < 3),
    );
    const insert =
      'INSERT INTO card (id, store_name, card_id, favorite, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)';
    for (const [id, name, favorite] of [
      ['1', 'beta', 0],
      ['2', 'Alpha', 0],
      ['3', 'Zeta', 1],
      ['4', 'gamma', 1],
      ['5', 'alpha', 0],
      ['6', 'Äpfel', 0],
      ['7', 'Bäcker', 0],
      ['9', 'Cafe', 1],
      ['8', 'Café', 1],
    ] as const) {
      await db.run(insert, [id, name, '1', favorite, 'now', 'now']);
    }

    await migrate(db);

    expect(await db.query('SELECT id, sort_order FROM card ORDER BY id')).toEqual([
      { id: '1', sort_order: 4 },
      { id: '2', sort_order: 0 },
      { id: '3', sort_order: 3 },
      { id: '4', sort_order: 2 },
      { id: '5', sort_order: 1 },
      { id: '6', sort_order: 2 },
      { id: '7', sort_order: 3 },
      { id: '8', sort_order: 1 },
      { id: '9', sort_order: 0 },
    ]);
  });
});
