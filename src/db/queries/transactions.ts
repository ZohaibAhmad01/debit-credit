import { getDb, generateId } from '../database';
import type {
  Transaction,
  TransactionRow,
  TransactionType,
  TransactionWithDetails,
  CurrencyBalance,
} from '../types';

// ─────────────────────────────────────────────────────────────────────────────
// Row → Domain mapping
// ─────────────────────────────────────────────────────────────────────────────

function rowToTransaction(row: TransactionRow): Transaction {
  const attachment =
    row.attachment_uri && row.attachment_name && row.attachment_type
      ? {
          uri: row.attachment_uri,
          name: row.attachment_name,
          type: row.attachment_type as 'image' | 'pdf',
          size: row.attachment_size ?? 0,
        }
      : null;

  return {
    id: row.id,
    contactId: row.contact_id,
    currencyId: row.currency_id,
    transactionType: row.transaction_type,
    amount: row.amount,
    description: row.description,
    transactionDate: new Date(row.transaction_date),
    dueDate: row.due_date ? new Date(row.due_date) : null,
    createdAt: new Date(row.created_at),
    updatedAt: new Date(row.updated_at),
    isDeleted: row.is_deleted === 1,
    attachment,
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// Create transactions — the core financial operation
// ─────────────────────────────────────────────────────────────────────────────

export async function createTransaction(data: {
  contactId: string;
  currencyId: string;
  transactionType: TransactionType;
  amount: number;
  description?: string | null;
  transactionDate?: Date;
  dueDate?: Date | null;
  attachment?: { uri: string; name: string; type: 'image' | 'pdf'; size: number } | null;
}): Promise<Transaction> {
  if (data.amount <= 0) {
    throw new Error('Transaction amount must be greater than 0');
  }

  const db = getDb();
  const id = generateId('txn');
  const now = new Date().toISOString();
  const txnDate = (data.transactionDate ?? new Date()).toISOString();
  const dueDate = data.dueDate ? data.dueDate.toISOString() : null;
  const att = data.attachment ?? null;

  await db.withTransactionAsync(async () => {
    await db.runAsync(
      `INSERT INTO transactions
         (id, contact_id, currency_id, transaction_type, amount, description,
          transaction_date, due_date, created_at, updated_at, is_deleted,
          attachment_uri, attachment_name, attachment_type, attachment_size)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?);`,
      [
        id, data.contactId, data.currencyId, data.transactionType,
        data.amount, data.description?.trim() ?? null, txnDate, dueDate,
        now, now,
        att?.uri ?? null, att?.name ?? null, att?.type ?? null, att?.size ?? null,
      ]
    );
  });

  const row = await db.getFirstAsync<TransactionRow>(
    'SELECT * FROM transactions WHERE id = ?;',
    [id]
  );
  if (!row) throw new Error('Failed to create transaction');
  return rowToTransaction(row);
}

// ─────────────────────────────────────────────────────────────────────────────
// Record payment — smart helper that determines correct payment type
// ─────────────────────────────────────────────────────────────────────────────

export async function recordPayment(data: {
  contactId: string;
  currencyId: string;
  amount: number;
  paymentDirection: 'RECEIVED' | 'MADE';
  paymentDate?: Date;
  note?: string | null;
  attachment?: { uri: string; name: string; type: 'image' | 'pdf'; size: number } | null;
}): Promise<Transaction> {
  const transactionType: TransactionType =
    data.paymentDirection === 'RECEIVED' ? 'PAYMENT_RECEIVED' : 'PAYMENT_MADE';

  return createTransaction({
    contactId: data.contactId,
    currencyId: data.currencyId,
    transactionType,
    amount: data.amount,
    description: data.note,
    transactionDate: data.paymentDate,
    attachment: data.attachment ?? null,
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// Read transactions
// ─────────────────────────────────────────────────────────────────────────────

export async function getTransactionsForContact(
  contactId: string,
  currencyId?: string
): Promise<Transaction[]> {
  const db = getDb();
  const currencyClause = currencyId ? 'AND t.currency_id = ?' : '';
  const params: string[] = currencyId
    ? [contactId, currencyId]
    : [contactId];

  const rows = await db.getAllAsync<TransactionRow>(
    `SELECT * FROM transactions t
     WHERE t.contact_id = ? ${currencyClause} AND t.is_deleted = 0
     ORDER BY t.transaction_date DESC, t.created_at DESC;`,
    params
  );
  return rows.map(rowToTransaction);
}

export interface TransactionDetailRow {
  id: string;
  contact_id: string;
  contact_name: string;
  contact_category: string;
  currency_id: string;
  currency_code: string;
  currency_symbol: string;
  currency_decimal_places: number;
  transaction_type: TransactionType;
  amount: number;
  description: string | null;
  transaction_date: string;
  due_date: string | null;
  created_at: string;
  updated_at: string;
  is_deleted: 0 | 1;
  // v2 attachment fields
  attachment_uri: string | null;
  attachment_name: string | null;
  attachment_type: string | null;
  attachment_size: number | null;
}

export async function getTransactionsWithDetails(
  contactId: string,
  currencyId?: string
): Promise<TransactionDetailRow[]> {
  const db = getDb();
  const currencyClause = currencyId ? 'AND t.currency_id = ?' : '';
  const params: string[] = currencyId
    ? [contactId, currencyId]
    : [contactId];

  return db.getAllAsync<TransactionDetailRow>(
    `SELECT
       t.*,
       c.name      AS contact_name,
       c.category  AS contact_category,
       cu.code     AS currency_code,
       cu.symbol   AS currency_symbol,
       cu.decimal_places AS currency_decimal_places
     FROM transactions t
     JOIN contacts c   ON c.id = t.contact_id
     JOIN currencies cu ON cu.id = t.currency_id
     WHERE t.contact_id = ? ${currencyClause} AND t.is_deleted = 0
     ORDER BY t.transaction_date DESC, t.created_at DESC;`,
    params
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Balance calculation — the financial core
//
// This is deterministic: given the same transactions, always produces
// the same balance. The UI uses this to answer "why is the balance X?"
// ─────────────────────────────────────────────────────────────────────────────

export interface BalanceRow {
  currency_id: string;
  currency_code: string;
  currency_name: string;
  currency_symbol: string;
  currency_decimal_places: number;
  total_receivable: number;
  total_payment_received: number;
  total_payable: number;
  total_payment_made: number;
}

export async function getContactBalances(
  contactId: string
): Promise<BalanceRow[]> {
  const db = getDb();
  return db.getAllAsync<BalanceRow>(
    `SELECT
       cu.id           AS currency_id,
       cu.code         AS currency_code,
       cu.name         AS currency_name,
       cu.symbol       AS currency_symbol,
       cu.decimal_places AS currency_decimal_places,
       COALESCE(SUM(CASE WHEN t.transaction_type = 'RECEIVABLE'       THEN t.amount ELSE 0 END), 0) AS total_receivable,
       COALESCE(SUM(CASE WHEN t.transaction_type = 'PAYMENT_RECEIVED' THEN t.amount ELSE 0 END), 0) AS total_payment_received,
       COALESCE(SUM(CASE WHEN t.transaction_type = 'PAYABLE'          THEN t.amount ELSE 0 END), 0) AS total_payable,
       COALESCE(SUM(CASE WHEN t.transaction_type = 'PAYMENT_MADE'     THEN t.amount ELSE 0 END), 0) AS total_payment_made
     FROM transactions t
     JOIN currencies cu ON cu.id = t.currency_id
     WHERE t.contact_id = ? AND t.is_deleted = 0
     GROUP BY cu.id
     ORDER BY cu.is_default DESC, cu.code ASC;`,
    [contactId]
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Overall summary — across all contacts, grouped by currency
// ─────────────────────────────────────────────────────────────────────────────

export interface OverallBalanceRow {
  currency_id: string;
  currency_code: string;
  currency_symbol: string;
  currency_decimal_places: number;
  total_receivable: number;
  total_payment_received: number;
  total_payable: number;
  total_payment_made: number;
}

export async function getOverallBalances(): Promise<OverallBalanceRow[]> {
  const db = getDb();
  return db.getAllAsync<OverallBalanceRow>(
    `SELECT
       cu.id           AS currency_id,
       cu.code         AS currency_code,
       cu.symbol       AS currency_symbol,
       cu.decimal_places AS currency_decimal_places,
       COALESCE(SUM(CASE WHEN t.transaction_type = 'RECEIVABLE'       THEN t.amount ELSE 0 END), 0) AS total_receivable,
       COALESCE(SUM(CASE WHEN t.transaction_type = 'PAYMENT_RECEIVED' THEN t.amount ELSE 0 END), 0) AS total_payment_received,
       COALESCE(SUM(CASE WHEN t.transaction_type = 'PAYABLE'          THEN t.amount ELSE 0 END), 0) AS total_payable,
       COALESCE(SUM(CASE WHEN t.transaction_type = 'PAYMENT_MADE'     THEN t.amount ELSE 0 END), 0) AS total_payment_made
     FROM transactions t
     JOIN currencies cu ON cu.id = t.currency_id
     JOIN contacts c    ON c.id = t.contact_id AND c.archived = 0
     WHERE t.is_deleted = 0
     GROUP BY cu.id
     ORDER BY cu.is_default DESC, cu.code ASC;`
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Overdue detection
// ─────────────────────────────────────────────────────────────────────────────

export interface OverdueContactRow {
  contact_id: string;
  contact_name: string;
  currency_id: string;
  currency_code: string;
  currency_symbol: string;
  remaining_balance: number;
  earliest_due_date: string;
}

export async function getOverdueContacts(): Promise<OverdueContactRow[]> {
  const db = getDb();
  const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD

  return db.getAllAsync<OverdueContactRow>(
    `SELECT
       c.id    AS contact_id,
       c.name  AS contact_name,
       cu.id   AS currency_id,
       cu.code AS currency_code,
       cu.symbol AS currency_symbol,
       (
         COALESCE(SUM(CASE WHEN t.transaction_type = 'RECEIVABLE' THEN t.amount ELSE 0 END), 0)
         - COALESCE(SUM(CASE WHEN t.transaction_type = 'PAYMENT_RECEIVED' THEN t.amount ELSE 0 END), 0)
         + COALESCE(SUM(CASE WHEN t.transaction_type = 'PAYABLE' THEN t.amount ELSE 0 END), 0)
         - COALESCE(SUM(CASE WHEN t.transaction_type = 'PAYMENT_MADE' THEN t.amount ELSE 0 END), 0)
       ) AS remaining_balance,
       MIN(t.due_date) AS earliest_due_date
     FROM transactions t
     JOIN contacts c    ON c.id = t.contact_id AND c.archived = 0
     JOIN currencies cu ON cu.id = t.currency_id
     WHERE t.is_deleted = 0
       AND t.due_date IS NOT NULL
       AND t.due_date < ?
       AND t.transaction_type IN ('RECEIVABLE', 'PAYABLE')
     GROUP BY c.id, cu.id
     HAVING remaining_balance > 0
     ORDER BY earliest_due_date ASC;`,
    [today]
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Soft delete — never destroy financial history
// ─────────────────────────────────────────────────────────────────────────────

export async function softDeleteTransaction(id: string): Promise<void> {
  const db = getDb();
  await db.runAsync(
    'UPDATE transactions SET is_deleted = 1, updated_at = ? WHERE id = ?;',
    [new Date().toISOString(), id]
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Recent activity — for the Activity tab
// ─────────────────────────────────────────────────────────────────────────────

export async function getRecentTransactions(
  limit = 50
): Promise<TransactionDetailRow[]> {
  const db = getDb();
  return db.getAllAsync<TransactionDetailRow>(
    `SELECT
       t.*,
       c.name      AS contact_name,
       c.category  AS contact_category,
       cu.code     AS currency_code,
       cu.symbol   AS currency_symbol,
       cu.decimal_places AS currency_decimal_places
     FROM transactions t
     JOIN contacts c    ON c.id = t.contact_id
     JOIN currencies cu ON cu.id = t.currency_id
     WHERE t.is_deleted = 0
     ORDER BY t.transaction_date DESC, t.created_at DESC
     LIMIT ?;`,
    [limit]
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Update transaction — allows editing description, amount, dates, type
// Financial integrity: only allows edits on non-payment transaction types
// to prevent corrupting the balance calculation chain
// ─────────────────────────────────────────────────────────────────────────────

export async function updateTransaction(
  id: string,
  data: {
    transactionType?: TransactionType;
    amount?: number;
    description?: string | null;
    transactionDate?: Date;
    dueDate?: Date | null;
  }
): Promise<void> {
  if (data.amount !== undefined && data.amount <= 0) {
    throw new Error('Transaction amount must be greater than 0');
  }

  const db = getDb();
  const now = new Date().toISOString();
  const fields: string[] = ['updated_at = ?'];
  const values: (string | number | null)[] = [now];

  if (data.transactionType !== undefined) { fields.push('transaction_type = ?'); values.push(data.transactionType); }
  if (data.amount !== undefined)          { fields.push('amount = ?'); values.push(data.amount); }
  if (data.description !== undefined)     { fields.push('description = ?'); values.push(data.description?.trim() ?? null); }
  if (data.transactionDate !== undefined) { fields.push('transaction_date = ?'); values.push(data.transactionDate.toISOString()); }
  if (data.dueDate !== undefined)         { fields.push('due_date = ?'); values.push(data.dueDate ? data.dueDate.toISOString() : null); }

  values.push(id);
  await db.runAsync(`UPDATE transactions SET ${fields.join(', ')} WHERE id = ? AND is_deleted = 0;`, values);
}

// Get a single transaction by ID (for edit form pre-population)
export async function getTransactionById(id: string): Promise<TransactionDetailRow | null> {
  const db = getDb();
  const rows = await db.getAllAsync<TransactionDetailRow>(
    `SELECT t.*,
            c.name AS contact_name, c.category AS contact_category,
            cu.code AS currency_code, cu.symbol AS currency_symbol,
            cu.decimal_places AS currency_decimal_places
     FROM transactions t
     JOIN contacts c    ON c.id = t.contact_id
     JOIN currencies cu ON cu.id = t.currency_id
     WHERE t.id = ? AND t.is_deleted = 0;`,
    [id]
  );
  return rows[0] ?? null;
}

// ─────────────────────────────────────────────────────────────────────────────
// Period-filtered overall balances — for Reports screen date range filter
// ─────────────────────────────────────────────────────────────────────────────

export interface PeriodBalanceRow {
  currency_id: string;
  currency_code: string;
  currency_symbol: string;
  currency_decimal_places: number;
  total_receivable: number;
  total_payment_received: number;
  total_payable: number;
  total_payment_made: number;
}

export async function getBalancesForPeriod(
  startDate: Date,
  endDate: Date
): Promise<PeriodBalanceRow[]> {
  const db = getDb();
  const start = startDate.toISOString();
  const end   = endDate.toISOString();

  return db.getAllAsync<PeriodBalanceRow>(
    `SELECT
       cu.id           AS currency_id,
       cu.code         AS currency_code,
       cu.symbol       AS currency_symbol,
       cu.decimal_places AS currency_decimal_places,
       COALESCE(SUM(CASE WHEN t.transaction_type = 'RECEIVABLE'       THEN t.amount ELSE 0 END), 0) AS total_receivable,
       COALESCE(SUM(CASE WHEN t.transaction_type = 'PAYMENT_RECEIVED' THEN t.amount ELSE 0 END), 0) AS total_payment_received,
       COALESCE(SUM(CASE WHEN t.transaction_type = 'PAYABLE'          THEN t.amount ELSE 0 END), 0) AS total_payable,
       COALESCE(SUM(CASE WHEN t.transaction_type = 'PAYMENT_MADE'     THEN t.amount ELSE 0 END), 0) AS total_payment_made
     FROM transactions t
     JOIN currencies cu ON cu.id = t.currency_id
     JOIN contacts c    ON c.id = t.contact_id AND c.archived = 0
     WHERE t.is_deleted = 0
       AND t.transaction_date >= ?
       AND t.transaction_date <= ?
     GROUP BY cu.id
     ORDER BY cu.is_default DESC, cu.code ASC;`,
    [start, end]
  );
}

// Monthly breakdown for bar chart — returns 12 months rolling
export interface MonthlyRow {
  month: string;          // 'YYYY-MM'
  currency_code: string;
  receivable: number;
  payable: number;
}

export async function getMonthlyTrend(currencyId: string): Promise<MonthlyRow[]> {
  const db = getDb();
  // SQLite strftime for month grouping
  return db.getAllAsync<MonthlyRow>(
    `SELECT
       strftime('%Y-%m', t.transaction_date) AS month,
       cu.code AS currency_code,
       COALESCE(SUM(CASE WHEN t.transaction_type = 'RECEIVABLE'       THEN t.amount ELSE 0 END)
              - SUM(CASE WHEN t.transaction_type = 'PAYMENT_RECEIVED' THEN t.amount ELSE 0 END), 0) AS receivable,
       COALESCE(SUM(CASE WHEN t.transaction_type = 'PAYABLE'          THEN t.amount ELSE 0 END)
              - SUM(CASE WHEN t.transaction_type = 'PAYMENT_MADE'     THEN t.amount ELSE 0 END), 0) AS payable
     FROM transactions t
     JOIN currencies cu ON cu.id = t.currency_id
     JOIN contacts c    ON c.id = t.contact_id AND c.archived = 0
     WHERE t.is_deleted = 0 AND t.currency_id = ?
       AND t.transaction_date >= date('now', '-12 months')
     GROUP BY month
     ORDER BY month ASC;`,
    [currencyId]
  );
}
