import type { BalanceRow } from '../db/queries/transactions';
import type { CurrencyBalance, Currency } from '../db/types';

// ─────────────────────────────────────────────────────────────────────────────
// Core balance calculation
//
// Given raw SQL aggregates, compute the derived financial values.
// This function is pure — same input always produces same output.
// It can be unit tested without a database.
// ─────────────────────────────────────────────────────────────────────────────

export function computeCurrencyBalance(
  row: BalanceRow,
  currency: Currency
): CurrencyBalance {
  const receivable = row.total_receivable - row.total_payment_received;
  const payable = row.total_payable - row.total_payment_made;
  const netBalance = receivable - payable;

  // Overpayment: payments exceed original balance
  const isOverpaid =
    row.total_payment_received > row.total_receivable ||
    row.total_payment_made > row.total_payable;

  return {
    currency,
    receivable: Math.max(0, receivable),
    payable: Math.max(0, payable),
    netBalance,
    totalReceivable: row.total_receivable,
    totalPayable: row.total_payable,
    totalPaidReceived: row.total_payment_received,
    totalPaidMade: row.total_payment_made,
    isOverpaid,
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// Currency formatting
// ─────────────────────────────────────────────────────────────────────────────

export function formatAmount(
  amount: number,
  currency: Pick<Currency, 'symbol' | 'code' | 'decimalPlaces'>
): string {
  const formatted = Math.abs(amount).toLocaleString('en-US', {
    minimumFractionDigits: currency.decimalPlaces,
    maximumFractionDigits: currency.decimalPlaces,
  });
  return `${currency.symbol} ${formatted}`;
}

export function formatAmountWithSign(
  amount: number,
  currency: Pick<Currency, 'symbol' | 'code' | 'decimalPlaces'>
): string {
  const sign = amount >= 0 ? '+' : '-';
  const formatted = Math.abs(amount).toLocaleString('en-US', {
    minimumFractionDigits: currency.decimalPlaces,
    maximumFractionDigits: currency.decimalPlaces,
  });
  return `${sign}${currency.symbol} ${formatted}`;
}

// ─────────────────────────────────────────────────────────────────────────────
// Overdue detection
// ─────────────────────────────────────────────────────────────────────────────

export function isOverdue(dueDate: Date | null): boolean {
  if (!dueDate) return false;
  return dueDate < new Date();
}

export function getDueDaysText(dueDate: Date | null): string | null {
  if (!dueDate) return null;
  const now = new Date();
  const diff = dueDate.getTime() - now.getTime();
  const days = Math.ceil(diff / (1000 * 60 * 60 * 24));

  if (days < 0) return `Overdue ${Math.abs(days)} day${Math.abs(days) === 1 ? '' : 's'}`;
  if (days === 0) return 'Due today';
  if (days === 1) return 'Due tomorrow';
  return `Due in ${days} days`;
}

export function getDueStatus(
  dueDate: Date | null
): 'overdue' | 'due_today' | 'due_soon' | 'upcoming' | 'none' {
  if (!dueDate) return 'none';
  const now = new Date();
  const diff = dueDate.getTime() - now.getTime();
  const days = Math.ceil(diff / (1000 * 60 * 60 * 24));

  if (days < 0) return 'overdue';
  if (days === 0) return 'due_today';
  if (days <= 3) return 'due_soon';
  return 'upcoming';
}

// ─────────────────────────────────────────────────────────────────────────────
// Parse and validate amounts from user input
// ─────────────────────────────────────────────────────────────────────────────

export function parseAmount(input: string): number | null {
  const cleaned = input.replace(/[,\s]/g, '');
  const parsed = parseFloat(cleaned);
  if (isNaN(parsed) || parsed <= 0) return null;
  return parsed;
}

export function validateAmount(input: string): string | null {
  if (!input.trim()) return 'Amount is required';
  const amount = parseAmount(input);
  if (amount === null) return 'Enter a valid amount greater than 0';
  return null;
}

// ─────────────────────────────────────────────────────────────────────────────
// Initials generator for avatars
// ─────────────────────────────────────────────────────────────────────────────

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}
