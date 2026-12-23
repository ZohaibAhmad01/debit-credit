/**
 * Backup / Restore
 *
 * Export: Serialises all SQLite data to a JSON file and shares it.
 * Import: Reads a JSON backup, validates it, shows confirmation, then restores.
 *
 * Rules:
 * - Never uploads anything — local filesystem only
 * - Import always requires explicit user confirmation before overwriting data
 * - Validates schema version and required fields before touching the DB
 * - Uses a SQLite transaction for the restore so it's atomic
 */

import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import * as DocumentPicker from 'expo-document-picker';
import { getDb } from '../db/database';
import { formatDateISO } from './dates';

// ─────────────────────────────────────────────────────────────────────────────
// Backup schema
// ─────────────────────────────────────────────────────────────────────────────

export const BACKUP_VERSION = 1;

export interface BackupFile {
  version: number;
  appName: string;
  createdAt: string;
  contacts: ContactBackup[];
  currencies: CurrencyBackup[];
  transactions: TransactionBackup[];
  settings: SettingsBackup;
}

interface ContactBackup {
  id: string;
  name: string;
  phone: string | null;
  email: string | null;
  category: string;
  notes: string | null;
  created_at: string;
  updated_at: string;
  archived: number;
}

interface CurrencyBackup {
  id: string;
  code: string;
  name: string;
  symbol: string;
  decimal_places: number;
  is_default: number;
}

interface TransactionBackup {
  id: string;
  contact_id: string;
  currency_id: string;
  transaction_type: string;
  amount: number;
  description: string | null;
  transaction_date: string;
  due_date: string | null;
  created_at: string;
  updated_at: string;
  is_deleted: number;
  attachment_uri: string | null;
  attachment_name: string | null;
  attachment_type: string | null;
  attachment_size: number | null;
}

interface SettingsBackup {
  id: string;
  profile_name: string;
  default_currency_id: string;
  theme: string;
  accent_color: string;
  first_launch_completed: number;
  created_at: string;
  updated_at: string;
}

// ─────────────────────────────────────────────────────────────────────────────
// Export
// ─────────────────────────────────────────────────────────────────────────────

export async function exportBackup(): Promise<void> {
  const db = getDb();

  const [contacts, currencies, transactions, settingsRow] = await Promise.all([
    db.getAllAsync<ContactBackup>('SELECT * FROM contacts;'),
    db.getAllAsync<CurrencyBackup>('SELECT * FROM currencies;'),
    db.getAllAsync<TransactionBackup>('SELECT * FROM transactions;'),
    db.getFirstAsync<SettingsBackup>('SELECT * FROM settings WHERE id = ?;', ['settings_main']),
  ]);

  if (!settingsRow) throw new Error('Settings not found');

  const backup: BackupFile = {
    version: BACKUP_VERSION,
    appName: 'Debit & Credit',
    createdAt: new Date().toISOString(),
    contacts,
    currencies,
    transactions,
    settings: settingsRow,
  };

  const json = JSON.stringify(backup, null, 2);
  const filename = `debit-credit-backup-${formatDateISO(new Date())}.json`;
  const path = `${FileSystem.documentDirectory}${filename}`;

  await FileSystem.writeAsStringAsync(path, json, {
    encoding: FileSystem.EncodingType.UTF8,
  });

  const canShare = await Sharing.isAvailableAsync();
  if (!canShare) throw new Error('Sharing is not available on this device');

  await Sharing.shareAsync(path, {
    mimeType: 'application/json',
    dialogTitle: 'Save Backup',
    UTI: 'public.json',
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// Validation
// ─────────────────────────────────────────────────────────────────────────────

export interface BackupSummary {
  version: number;
  createdAt: string;
  contactCount: number;
  transactionCount: number;
  currencyCount: number;
  profileName: string;
}

function isValidBackup(data: unknown): data is BackupFile {
  if (typeof data !== 'object' || data === null) return false;
  const b = data as Record<string, unknown>;

  if (typeof b.version !== 'number') return false;
  if (b.appName !== 'Debit & Credit') return false;
  if (!Array.isArray(b.contacts)) return false;
  if (!Array.isArray(b.currencies)) return false;
  if (!Array.isArray(b.transactions)) return false;
  if (typeof b.settings !== 'object' || b.settings === null) return false;

  const s = b.settings as Record<string, unknown>;
  if (typeof s.profile_name !== 'string') return false;
  if (typeof s.default_currency_id !== 'string') return false;

  return true;
}

// ─────────────────────────────────────────────────────────────────────────────
// Pick and parse — returns summary for the confirmation dialog
// ─────────────────────────────────────────────────────────────────────────────

export async function pickAndParseBackup(): Promise<{
  backup: BackupFile;
  summary: BackupSummary;
} | null> {
  const result = await DocumentPicker.getDocumentAsync({
    type: 'application/json',
    copyToCacheDirectory: true,
    multiple: false,
  });

  if (result.canceled || result.assets.length === 0) return null;

  const asset = result.assets[0];
  const raw = await FileSystem.readAsStringAsync(asset.uri, {
    encoding: FileSystem.EncodingType.UTF8,
  });

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error('Selected file is not valid JSON.');
  }

  if (!isValidBackup(parsed)) {
    throw new Error(
      'This file does not appear to be a Debit & Credit backup.'
    );
  }

  const summary: BackupSummary = {
    version: parsed.version,
    createdAt: parsed.createdAt,
    contactCount: parsed.contacts.length,
    transactionCount: parsed.transactions.length,
    currencyCount: parsed.currencies.length,
    profileName: parsed.settings.profile_name,
  };

  return { backup: parsed, summary };
}

// ─────────────────────────────────────────────────────────────────────────────
// Restore — atomic SQLite transaction, only called after user confirms
// ─────────────────────────────────────────────────────────────────────────────

export async function restoreBackup(backup: BackupFile): Promise<void> {
  const db = getDb();

  await db.withTransactionAsync(async () => {
    // Clear existing data in dependency order (FK constraints)
    await db.execAsync('DELETE FROM transactions;');
    await db.execAsync('DELETE FROM contacts;');
    await db.execAsync('DELETE FROM currencies;');

    // Restore currencies first (transactions reference them)
    for (const c of backup.currencies) {
      await db.runAsync(
        `INSERT OR REPLACE INTO currencies
           (id, code, name, symbol, decimal_places, is_default)
         VALUES (?, ?, ?, ?, ?, ?);`,
        [c.id, c.code, c.name, c.symbol, c.decimal_places, c.is_default]
      );
    }

    // Restore contacts
    for (const c of backup.contacts) {
      await db.runAsync(
        `INSERT OR REPLACE INTO contacts
           (id, name, phone, email, category, notes, created_at, updated_at, archived)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?);`,
        [c.id, c.name, c.phone, c.email, c.category, c.notes,
         c.created_at, c.updated_at, c.archived]
      );
    }

    // Restore transactions (with attachment fields — nullable for old backups)
    for (const t of backup.transactions) {
      await db.runAsync(
        `INSERT OR REPLACE INTO transactions
           (id, contact_id, currency_id, transaction_type, amount, description,
            transaction_date, due_date, created_at, updated_at, is_deleted,
            attachment_uri, attachment_name, attachment_type, attachment_size)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
        [
          t.id, t.contact_id, t.currency_id, t.transaction_type, t.amount,
          t.description, t.transaction_date, t.due_date,
          t.created_at, t.updated_at, t.is_deleted,
          t.attachment_uri ?? null,
          t.attachment_name ?? null,
          t.attachment_type ?? null,
          t.attachment_size ?? null,
        ]
      );
    }

    // Restore settings
    const s = backup.settings;
    await db.runAsync(
      `INSERT OR REPLACE INTO settings
         (id, profile_name, default_currency_id, theme, accent_color,
          first_launch_completed, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?);`,
      [s.id, s.profile_name, s.default_currency_id, s.theme, s.accent_color,
       s.first_launch_completed, s.created_at, s.updated_at]
    );
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// Database size helper (for Settings display)
// ─────────────────────────────────────────────────────────────────────────────

export async function getDatabaseSize(): Promise<string> {
  try {
    const path = `${FileSystem.documentDirectory}SQLite/debitcredit.db`;
    const info = await FileSystem.getInfoAsync(path);
    if (!info.exists) return 'Unknown';
    const bytes = (info as { size?: number }).size ?? 0;
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  } catch {
    return 'Unknown';
  }
}
