import { getDb } from '../database';
import type { Settings, SettingsRow, Currency, CurrencyRow, ThemeMode } from '../types';

// ─────────────────────────────────────────────────────────────────────────────
// Row → Domain mapping
// ─────────────────────────────────────────────────────────────────────────────

function rowToSettings(row: SettingsRow): Settings {
  return {
    id: row.id,
    profileName: row.profile_name,
    defaultCurrencyId: row.default_currency_id,
    theme: row.theme,
    accentColor: row.accent_color,
    firstLaunchCompleted: row.first_launch_completed === 1,
    createdAt: new Date(row.created_at),
    updatedAt: new Date(row.updated_at),
  };
}

function rowToCurrency(row: CurrencyRow): Currency {
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    symbol: row.symbol,
    decimalPlaces: row.decimal_places,
    isDefault: row.is_default === 1,
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// Settings queries
// ─────────────────────────────────────────────────────────────────────────────

export async function getSettings(): Promise<Settings> {
  const db = getDb();
  const row = await db.getFirstAsync<SettingsRow>(
    'SELECT * FROM settings WHERE id = ?;',
    ['settings_main']
  );
  if (!row) throw new Error('Settings not found — database may not be initialized');
  return rowToSettings(row);
}

export async function updateSettings(
  data: Partial<{
    profileName: string;
    defaultCurrencyId: string;
    theme: ThemeMode;
    accentColor: string;
    firstLaunchCompleted: boolean;
  }>
): Promise<Settings> {
  const db = getDb();
  const now = new Date().toISOString();

  const fields: string[] = ['updated_at = ?'];
  const values: (string | number)[] = [now];

  if (data.profileName !== undefined)        { fields.push('profile_name = ?');            values.push(data.profileName); }
  if (data.defaultCurrencyId !== undefined)  { fields.push('default_currency_id = ?');     values.push(data.defaultCurrencyId); }
  if (data.theme !== undefined)              { fields.push('theme = ?');                    values.push(data.theme); }
  if (data.accentColor !== undefined)        { fields.push('accent_color = ?');             values.push(data.accentColor); }
  if (data.firstLaunchCompleted !== undefined) { fields.push('first_launch_completed = ?'); values.push(data.firstLaunchCompleted ? 1 : 0); }

  values.push('settings_main');

  await db.runAsync(
    `UPDATE settings SET ${fields.join(', ')} WHERE id = ?;`,
    values
  );

  return getSettings();
}

// ─────────────────────────────────────────────────────────────────────────────
// Currency queries
// ─────────────────────────────────────────────────────────────────────────────

export async function getAllCurrencies(): Promise<Currency[]> {
  const db = getDb();
  const rows = await db.getAllAsync<CurrencyRow>(
    'SELECT * FROM currencies ORDER BY is_default DESC, code ASC;'
  );
  return rows.map(rowToCurrency);
}

export async function getCurrencyById(id: string): Promise<Currency | null> {
  const db = getDb();
  const row = await db.getFirstAsync<CurrencyRow>(
    'SELECT * FROM currencies WHERE id = ?;',
    [id]
  );
  return row ? rowToCurrency(row) : null;
}

export async function getDefaultCurrency(): Promise<Currency> {
  const db = getDb();
  const row = await db.getFirstAsync<CurrencyRow>(
    'SELECT * FROM currencies WHERE is_default = 1 LIMIT 1;'
  );
  if (!row) throw new Error('No default currency found');
  return rowToCurrency(row);
}

export async function setDefaultCurrency(currencyId: string): Promise<void> {
  const db = getDb();
  await db.withTransactionAsync(async () => {
    await db.runAsync('UPDATE currencies SET is_default = 0;');
    await db.runAsync(
      'UPDATE currencies SET is_default = 1 WHERE id = ?;',
      [currencyId]
    );
    await db.runAsync(
      'UPDATE settings SET default_currency_id = ?, updated_at = ? WHERE id = ?;',
      [currencyId, new Date().toISOString(), 'settings_main']
    );
  });
}
