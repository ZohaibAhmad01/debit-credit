// ─────────────────────────────────────────────────────────────────────────────
// Domain Types
// These types represent the exact shape of data in SQLite.
// All application code works with these types — never raw SQL rows.
// ─────────────────────────────────────────────────────────────────────────────

export type ContactCategory = 'PERSONAL' | 'BUSINESS' | 'FAMILY' | 'OTHER';

export type TransactionType =
  | 'RECEIVABLE'       // User gave money → contact owes user
  | 'PAYMENT_RECEIVED' // Contact paid user → reduces receivable
  | 'PAYABLE'          // Contact gave money → user owes contact
  | 'PAYMENT_MADE';    // User paid contact → reduces payable

export type ThemeMode = 'light' | 'dark' | 'system';

// ── Database Row Types (exact SQLite column mapping) ─────────────────────────

export interface ContactRow {
  id: string;
  name: string;
  phone: string | null;
  email: string | null;
  category: ContactCategory;
  notes: string | null;
  created_at: string;
  updated_at: string;
  archived: 0 | 1;
}

export interface CurrencyRow {
  id: string;
  code: string;
  name: string;
  symbol: string;
  decimal_places: number;
  is_default: 0 | 1;
}

export interface TransactionRow {
  id: string;
  contact_id: string;
  currency_id: string;
  transaction_type: TransactionType;
  amount: number;
  description: string | null;
  transaction_date: string;
  due_date: string | null;
  created_at: string;
  updated_at: string;
  is_deleted: 0 | 1;
  // v2 attachment fields (nullable — existing rows have NULL)
  attachment_uri: string | null;
  attachment_name: string | null;
  attachment_type: string | null;
  attachment_size: number | null;
}

export interface SettingsRow {
  id: string;
  profile_name: string;
  default_currency_id: string;
  theme: ThemeMode;
  accent_color: string;
  first_launch_completed: 0 | 1;
  created_at: string;
  updated_at: string;
}

// ── Application Domain Types (richer, used in UI) ────────────────────────────

export interface Contact {
  id: string;
  name: string;
  phone: string | null;
  email: string | null;
  category: ContactCategory;
  notes: string | null;
  createdAt: Date;
  updatedAt: Date;
  archived: boolean;
}

export interface Currency {
  id: string;
  code: string;
  name: string;
  symbol: string;
  decimalPlaces: number;
  isDefault: boolean;
}

export interface Attachment {
  uri: string;
  name: string;
  type: 'image' | 'pdf';
  size: number;
}

export interface Transaction {
  id: string;
  contactId: string;
  currencyId: string;
  transactionType: TransactionType;
  amount: number;
  description: string | null;
  transactionDate: Date;
  dueDate: Date | null;
  createdAt: Date;
  updatedAt: Date;
  isDeleted: boolean;
  // v2
  attachment: Attachment | null;
}

export interface Settings {
  id: string;
  profileName: string;
  defaultCurrencyId: string;
  theme: ThemeMode;
  accentColor: string;
  firstLaunchCompleted: boolean;
  createdAt: Date;
  updatedAt: Date;
}

// ── Calculated/Derived Types ─────────────────────────────────────────────────

export interface CurrencyBalance {
  currency: Currency;
  receivable: number;       // Total owed TO user
  payable: number;          // Total owed BY user
  netBalance: number;       // receivable - payable (positive = net receivable)
  totalReceivable: number;  // Sum of all RECEIVABLE transactions
  totalPayable: number;     // Sum of all PAYABLE transactions
  totalPaidReceived: number; // Sum of all PAYMENT_RECEIVED
  totalPaidMade: number;    // Sum of all PAYMENT_MADE
  isOverpaid: boolean;      // Payments exceed original balance
}

export interface ContactBalance {
  contact: Contact;
  balances: CurrencyBalance[];
  hasOverdue: boolean;
  earliestDueDate: Date | null;
  // Convenience — primary currency balance for list display
  primaryBalance: CurrencyBalance | null;
}

export interface ContactWithBalance extends Contact {
  balances: CurrencyBalance[];
  hasOverdue: boolean;
  earliestDueDate: Date | null;
}

export interface TransactionWithDetails extends Transaction {
  contact: Contact;
  currency: Currency;
}

// ── Report Types ─────────────────────────────────────────────────────────────

export interface OverallSummary {
  totalReceivable: Record<string, number>;  // currencyCode → amount
  totalPayable: Record<string, number>;     // currencyCode → amount
  netByCurrency: Record<string, number>;    // currencyCode → net
  overdueContacts: ContactWithBalance[];
  topDebtors: ContactWithBalance[];         // People who owe user most
  topCreditors: ContactWithBalance[];       // People user owes most
}

export interface ContactStatement {
  contact: Contact;
  currency: Currency;
  periodStart: Date;
  periodEnd: Date;
  openingBalance: number;
  transactions: TransactionWithDetails[];
  totalGiven: number;
  totalReceived: number;
  closingBalance: number;
  status: 'OUTSTANDING' | 'SETTLED' | 'OVERPAID';
}

// ── Form Types ───────────────────────────────────────────────────────────────

export interface AddTransactionForm {
  contactId: string;
  transactionType: 'RECEIVABLE' | 'PAYABLE';
  amount: string;
  currencyId: string;
  description: string;
  transactionDate: Date;
  dueDate: Date | null;
}

export interface RecordPaymentForm {
  contactId: string;
  currencyId: string;
  amount: string;
  paymentDate: Date;
  note: string;
  paymentDirection: 'RECEIVED' | 'MADE'; // RECEIVED = they paid me, MADE = I paid them
}
