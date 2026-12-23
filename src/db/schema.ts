// ─────────────────────────────────────────────────────────────────────────────
// SQLite Schema
// All tables are created here. Migrations handle version upgrades.
// ─────────────────────────────────────────────────────────────────────────────

export const SCHEMA_VERSION = 2;

export const CREATE_CURRENCIES_TABLE = `
  CREATE TABLE IF NOT EXISTS currencies (
    id              TEXT PRIMARY KEY NOT NULL,
    code            TEXT NOT NULL UNIQUE,
    name            TEXT NOT NULL,
    symbol          TEXT NOT NULL,
    decimal_places  INTEGER NOT NULL DEFAULT 2,
    is_default      INTEGER NOT NULL DEFAULT 0
  );
`;

export const CREATE_CONTACTS_TABLE = `
  CREATE TABLE IF NOT EXISTS contacts (
    id          TEXT PRIMARY KEY NOT NULL,
    name        TEXT NOT NULL,
    phone       TEXT,
    email       TEXT,
    category    TEXT NOT NULL DEFAULT 'PERSONAL'
                  CHECK (category IN ('PERSONAL', 'BUSINESS', 'FAMILY', 'OTHER')),
    notes       TEXT,
    created_at  TEXT NOT NULL,
    updated_at  TEXT NOT NULL,
    archived    INTEGER NOT NULL DEFAULT 0
  );
`;

export const CREATE_TRANSACTIONS_TABLE = `
  CREATE TABLE IF NOT EXISTS transactions (
    id                TEXT PRIMARY KEY NOT NULL,
    contact_id        TEXT NOT NULL REFERENCES contacts(id),
    currency_id       TEXT NOT NULL REFERENCES currencies(id),
    transaction_type  TEXT NOT NULL
                        CHECK (transaction_type IN (
                          'RECEIVABLE',
                          'PAYMENT_RECEIVED',
                          'PAYABLE',
                          'PAYMENT_MADE'
                        )),
    amount            REAL NOT NULL CHECK (amount > 0),
    description       TEXT,
    transaction_date  TEXT NOT NULL,
    due_date          TEXT,
    created_at        TEXT NOT NULL,
    updated_at        TEXT NOT NULL,
    is_deleted        INTEGER NOT NULL DEFAULT 0
  );
`;

export const CREATE_SETTINGS_TABLE = `
  CREATE TABLE IF NOT EXISTS settings (
    id                      TEXT PRIMARY KEY NOT NULL,
    profile_name            TEXT NOT NULL DEFAULT 'My Account',
    default_currency_id     TEXT NOT NULL REFERENCES currencies(id),
    theme                   TEXT NOT NULL DEFAULT 'dark'
                              CHECK (theme IN ('light', 'dark', 'system')),
    accent_color            TEXT NOT NULL DEFAULT '#FFFFFF',
    first_launch_completed  INTEGER NOT NULL DEFAULT 0,
    created_at              TEXT NOT NULL,
    updated_at              TEXT NOT NULL
  );
`;

export const CREATE_SCHEMA_VERSION_TABLE = `
  CREATE TABLE IF NOT EXISTS schema_version (
    version     INTEGER NOT NULL,
    applied_at  TEXT NOT NULL
  );
`;

// ── Indexes for performance ───────────────────────────────────────────────────

export const CREATE_INDEXES = `
  CREATE INDEX IF NOT EXISTS idx_transactions_contact_id
    ON transactions(contact_id);
  CREATE INDEX IF NOT EXISTS idx_transactions_currency_id
    ON transactions(currency_id);
  CREATE INDEX IF NOT EXISTS idx_transactions_type
    ON transactions(transaction_type);
  CREATE INDEX IF NOT EXISTS idx_transactions_date
    ON transactions(transaction_date);
  CREATE INDEX IF NOT EXISTS idx_transactions_due_date
    ON transactions(due_date);
  CREATE INDEX IF NOT EXISTS idx_transactions_deleted
    ON transactions(is_deleted);
  CREATE INDEX IF NOT EXISTS idx_contacts_archived
    ON contacts(archived);
`;

export const ALL_SCHEMA_STATEMENTS = [
  CREATE_CURRENCIES_TABLE,
  CREATE_CONTACTS_TABLE,
  CREATE_TRANSACTIONS_TABLE,
  CREATE_SETTINGS_TABLE,
  CREATE_SCHEMA_VERSION_TABLE,
  CREATE_INDEXES,
];
