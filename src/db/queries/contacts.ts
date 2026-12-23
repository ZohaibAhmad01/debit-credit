import { getDb, generateId } from '../database';
import type {
  Contact,
  ContactRow,
  ContactCategory,
  ContactWithBalance,
} from '../types';

// ─────────────────────────────────────────────────────────────────────────────
// Row → Domain mapping
// Convert raw SQLite rows to typed application objects
// ─────────────────────────────────────────────────────────────────────────────

function rowToContact(row: ContactRow): Contact {
  return {
    id: row.id,
    name: row.name,
    phone: row.phone,
    email: row.email,
    category: row.category,
    notes: row.notes,
    createdAt: new Date(row.created_at),
    updatedAt: new Date(row.updated_at),
    archived: row.archived === 1,
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// Queries
// ─────────────────────────────────────────────────────────────────────────────

export async function getAllContacts(
  includeArchived = false
): Promise<Contact[]> {
  const db = getDb();
  const rows = await db.getAllAsync<ContactRow>(
    `SELECT * FROM contacts
     WHERE archived = ${includeArchived ? '1 OR archived = 0' : '0'}
     ORDER BY name COLLATE NOCASE ASC;`
  );
  return rows.map(rowToContact);
}

export async function getContactById(id: string): Promise<Contact | null> {
  const db = getDb();
  const row = await db.getFirstAsync<ContactRow>(
    'SELECT * FROM contacts WHERE id = ?;',
    [id]
  );
  return row ? rowToContact(row) : null;
}

export async function searchContacts(
  query: string,
  includeArchived = false
): Promise<Contact[]> {
  const db = getDb();
  const searchTerm = `%${query.trim()}%`;
  const archivedClause = includeArchived ? '' : 'AND archived = 0';
  const rows = await db.getAllAsync<ContactRow>(
    `SELECT * FROM contacts
     WHERE (name LIKE ? OR phone LIKE ? OR email LIKE ?)
     ${archivedClause}
     ORDER BY name COLLATE NOCASE ASC;`,
    [searchTerm, searchTerm, searchTerm]
  );
  return rows.map(rowToContact);
}

export async function createContact(data: {
  name: string;
  phone?: string | null;
  email?: string | null;
  category?: ContactCategory;
  notes?: string | null;
}): Promise<Contact> {
  const db = getDb();
  const id = generateId('con');
  const now = new Date().toISOString();

  await db.runAsync(
    `INSERT INTO contacts (id, name, phone, email, category, notes, created_at, updated_at, archived)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0);`,
    [
      id,
      data.name.trim(),
      data.phone?.trim() ?? null,
      data.email?.trim() ?? null,
      data.category ?? 'PERSONAL',
      data.notes?.trim() ?? null,
      now,
      now,
    ]
  );

  const contact = await getContactById(id);
  if (!contact) throw new Error('Failed to create contact');
  return contact;
}

export async function updateContact(
  id: string,
  data: Partial<{
    name: string;
    phone: string | null;
    email: string | null;
    category: ContactCategory;
    notes: string | null;
  }>
): Promise<Contact> {
  const db = getDb();
  const now = new Date().toISOString();

  const fields: string[] = ['updated_at = ?'];
  const values: (string | null)[] = [now];

  if (data.name !== undefined) { fields.push('name = ?'); values.push(data.name.trim()); }
  if (data.phone !== undefined) { fields.push('phone = ?'); values.push(data.phone?.trim() ?? null); }
  if (data.email !== undefined) { fields.push('email = ?'); values.push(data.email?.trim() ?? null); }
  if (data.category !== undefined) { fields.push('category = ?'); values.push(data.category); }
  if (data.notes !== undefined) { fields.push('notes = ?'); values.push(data.notes?.trim() ?? null); }

  values.push(id);

  await db.runAsync(
    `UPDATE contacts SET ${fields.join(', ')} WHERE id = ?;`,
    values
  );

  const contact = await getContactById(id);
  if (!contact) throw new Error('Contact not found after update');
  return contact;
}

export async function archiveContact(id: string): Promise<void> {
  const db = getDb();
  await db.runAsync(
    'UPDATE contacts SET archived = 1, updated_at = ? WHERE id = ?;',
    [new Date().toISOString(), id]
  );
}

export async function unarchiveContact(id: string): Promise<void> {
  const db = getDb();
  await db.runAsync(
    'UPDATE contacts SET archived = 0, updated_at = ? WHERE id = ?;',
    [new Date().toISOString(), id]
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Contacts with balance summary (for list display)
// This query does all the heavy lifting in SQL — not in JavaScript.
// ─────────────────────────────────────────────────────────────────────────────

export interface ContactBalanceSummaryRow {
  contact_id: string;
  contact_name: string;
  contact_phone: string | null;
  contact_category: ContactCategory;
  contact_archived: 0 | 1;
  currency_id: string;
  currency_code: string;
  currency_symbol: string;
  currency_decimal_places: number;
  total_receivable: number;
  total_payment_received: number;
  total_payable: number;
  total_payment_made: number;
  earliest_due_date: string | null;
}

export async function getContactsWithBalanceSummary(): Promise<
  ContactBalanceSummaryRow[]
> {
  const db = getDb();
  return db.getAllAsync<ContactBalanceSummaryRow>(`
    SELECT
      c.id                  AS contact_id,
      c.name                AS contact_name,
      c.phone               AS contact_phone,
      c.category            AS contact_category,
      c.archived            AS contact_archived,
      cu.id                 AS currency_id,
      cu.code               AS currency_code,
      cu.symbol             AS currency_symbol,
      cu.decimal_places     AS currency_decimal_places,
      COALESCE(SUM(CASE WHEN t.transaction_type = 'RECEIVABLE'       THEN t.amount ELSE 0 END), 0) AS total_receivable,
      COALESCE(SUM(CASE WHEN t.transaction_type = 'PAYMENT_RECEIVED' THEN t.amount ELSE 0 END), 0) AS total_payment_received,
      COALESCE(SUM(CASE WHEN t.transaction_type = 'PAYABLE'          THEN t.amount ELSE 0 END), 0) AS total_payable,
      COALESCE(SUM(CASE WHEN t.transaction_type = 'PAYMENT_MADE'     THEN t.amount ELSE 0 END), 0) AS total_payment_made,
      MIN(CASE
        WHEN t.due_date IS NOT NULL
         AND t.transaction_type IN ('RECEIVABLE', 'PAYABLE')
        THEN t.due_date
      END) AS earliest_due_date
    FROM contacts c
    JOIN transactions t  ON t.contact_id = c.id AND t.is_deleted = 0
    JOIN currencies cu   ON cu.id = t.currency_id
    WHERE c.archived = 0
    GROUP BY c.id, cu.id
    ORDER BY c.name COLLATE NOCASE ASC;
  `);
}
