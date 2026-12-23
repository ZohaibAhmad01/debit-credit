import * as SQLite from 'expo-sqlite';
import { ALL_SCHEMA_STATEMENTS, SCHEMA_VERSION } from './schema';

// ─────────────────────────────────────────────────────────────────────────────
// Database singleton
// expo-sqlite v15+ uses openDatabaseSync for the standard sync API
// and openDatabaseAsync for async. We use the async variant throughout.
// ─────────────────────────────────────────────────────────────────────────────

let _db: SQLite.SQLiteDatabase | null = null;

export function getDb(): SQLite.SQLiteDatabase {
  if (!_db) {
    throw new Error(
      'Database not initialized. Call initializeDatabase() first.'
    );
  }
  return _db;
}

// ─────────────────────────────────────────────────────────────────────────────
// Initialization — called once at app startup before any screens render.
// ─────────────────────────────────────────────────────────────────────────────

export async function initializeDatabase(): Promise<void> {
  // expo-sqlite ~57.x — openDatabaseAsync is the correct async entry point
  _db = await SQLite.openDatabaseAsync('debitcredit.db');

  // Enable WAL mode for better read concurrency
  await _db.execAsync('PRAGMA journal_mode = WAL;');
  // Enforce foreign key constraints
  await _db.execAsync('PRAGMA foreign_keys = ON;');

  // Create all tables and indexes
  for (const statement of ALL_SCHEMA_STATEMENTS) {
    await _db.execAsync(statement);
  }

  await runMigrations(_db);
  await seedIfEmpty(_db);
}

// ─────────────────────────────────────────────────────────────────────────────
// Migrations — each version runs exactly once
// ─────────────────────────────────────────────────────────────────────────────

async function runMigrations(db: SQLite.SQLiteDatabase): Promise<void> {
  const versionRow = await db.getFirstAsync<{ version: number }>(
    'SELECT version FROM schema_version ORDER BY version DESC LIMIT 1;'
  );
  const currentVersion = versionRow?.version ?? 0;

  // v1 → v2: Add attachment columns to transactions.
  // Uses ALTER TABLE — never drops/recreates table, preserving all existing data.
  if (currentVersion < 2) {
    // SQLite doesn't support IF NOT EXISTS on ALTER TABLE, so we catch errors
    // for columns that already exist (idempotent).
    const addColumn = async (col: string, type: string) => {
      try {
        await db.execAsync(
          `ALTER TABLE transactions ADD COLUMN ${col} ${type};`
        );
      } catch {
        // Column already exists — safe to ignore
      }
    };
    await addColumn('attachment_uri',  'TEXT');
    await addColumn('attachment_name', 'TEXT');
    await addColumn('attachment_type', 'TEXT');
    await addColumn('attachment_size', 'INTEGER');

    await db.runAsync(
      'INSERT INTO schema_version (version, applied_at) VALUES (?, ?);',
      [2, new Date().toISOString()]
    );
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Seed — runs only on first launch
// ─────────────────────────────────────────────────────────────────────────────

async function seedIfEmpty(db: SQLite.SQLiteDatabase): Promise<void> {
  const result = await db.getFirstAsync<{ count: number }>(
    'SELECT COUNT(*) as count FROM currencies;'
  );
  if ((result?.count ?? 0) > 0) return;

  const currencies = [
    { id: 'cur_aed', code: 'AED', name: 'UAE Dirham',        symbol: 'AED', decimal_places: 2, is_default: 1 },
    { id: 'cur_usd', code: 'USD', name: 'US Dollar',         symbol: '$',   decimal_places: 2, is_default: 0 },
    { id: 'cur_pkr', code: 'PKR', name: 'Pakistani Rupee',   symbol: '₨',  decimal_places: 0, is_default: 0 },
    { id: 'cur_sar', code: 'SAR', name: 'Saudi Riyal',       symbol: 'SAR', decimal_places: 2, is_default: 0 },
    { id: 'cur_eur', code: 'EUR', name: 'Euro',              symbol: '€',   decimal_places: 2, is_default: 0 },
    { id: 'cur_gbp', code: 'GBP', name: 'British Pound',     symbol: '£',   decimal_places: 2, is_default: 0 },
  ];

  await db.withTransactionAsync(async () => {
    for (const c of currencies) {
      await db.runAsync(
        `INSERT INTO currencies (id, code, name, symbol, decimal_places, is_default)
         VALUES (?, ?, ?, ?, ?, ?);`,
        [c.id, c.code, c.name, c.symbol, c.decimal_places, c.is_default]
      );
    }
    const now = new Date().toISOString();
    await db.runAsync(
      `INSERT INTO settings
         (id, profile_name, default_currency_id, theme, accent_color,
          first_launch_completed, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?);`,
      ['settings_main', 'My Account', 'cur_aed', 'dark', '#FFFFFF', 0, now, now]
    );
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────

export function generateId(prefix: string): string {
  const timestamp = Date.now().toString(36);
  const random = Math.random().toString(36).substring(2, 7);
  return `${prefix}_${timestamp}${random}`;
}

export async function closeDatabase(): Promise<void> {
  if (_db) {
    await _db.closeAsync();
    _db = null;
  }
}
