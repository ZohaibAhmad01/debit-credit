import { useState, useEffect, useCallback } from 'react';
import {
  createTransaction,
  recordPayment,
  getTransactionsWithDetails,
  getContactBalances,
  getOverallBalances,
  getRecentTransactions,
  softDeleteTransaction,
  type TransactionDetailRow,
  type BalanceRow,
} from '../db/queries/transactions';
import { computeCurrencyBalance } from '../utils/calculations';
import type {
  TransactionType,
  CurrencyBalance,
} from '../db/types';
import { useAppStore } from '../store/appStore';

// ─────────────────────────────────────────────────────────────────────────────
// useContactTransactions — all transactions for one contact
// ─────────────────────────────────────────────────────────────────────────────

export function useContactTransactions(
  contactId: string,
  currencyId?: string
) {
  const [transactions, setTransactions] = useState<TransactionDetailRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const isDbReady = useAppStore((s) => s.isDbReady);

  const load = useCallback(async () => {
    if (!isDbReady || !contactId) return;
    try {
      setLoading(true);
      const data = await getTransactionsWithDetails(contactId, currencyId);
      setTransactions(data);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load transactions');
    } finally {
      setLoading(false);
    }
  }, [isDbReady, contactId, currencyId]);

  useEffect(() => { load(); }, [load]);

  return { transactions, loading, error, reload: load };
}

// ─────────────────────────────────────────────────────────────────────────────
// useContactBalance — computed balances for one contact, all currencies
// ─────────────────────────────────────────────────────────────────────────────

export function useContactBalance(contactId: string) {
  const [balances, setBalances] = useState<CurrencyBalance[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { isDbReady, currencies } = useAppStore();

  const load = useCallback(async () => {
    if (!isDbReady || !contactId) return;
    try {
      setLoading(true);
      const rows = await getContactBalances(contactId);
      const computed: CurrencyBalance[] = rows.map((row) => {
        const currency = currencies.find((c) => c.id === row.currency_id) ?? {
          id: row.currency_id,
          code: row.currency_code,
          name: row.currency_name,
          symbol: row.currency_symbol,
          decimalPlaces: row.currency_decimal_places,
          isDefault: false,
        };
        return computeCurrencyBalance(row, currency);
      });
      setBalances(computed);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load balances');
    } finally {
      setLoading(false);
    }
  }, [isDbReady, contactId, currencies]);

  useEffect(() => { load(); }, [load]);

  return { balances, loading, error, reload: load };
}

// ─────────────────────────────────────────────────────────────────────────────
// useOverallBalance — dashboard totals across all contacts + currencies
// ─────────────────────────────────────────────────────────────────────────────

export function useOverallBalance() {
  const [balances, setBalances] = useState<CurrencyBalance[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { isDbReady, currencies } = useAppStore();

  const load = useCallback(async () => {
    if (!isDbReady) return;
    try {
      setLoading(true);
      const rows = await getOverallBalances();
      const computed: CurrencyBalance[] = rows.map((row) => {
        const currency = currencies.find((c) => c.id === row.currency_id) ?? {
          id: row.currency_id,
          code: row.currency_code,
          name: row.currency_code,
          symbol: row.currency_symbol,
          decimalPlaces: row.currency_decimal_places,
          isDefault: false,
        };
        // OverallBalanceRow doesn't have currency_name; add it for computeCurrencyBalance
        const balanceRow = { ...row, currency_name: row.currency_code };
        return computeCurrencyBalance(balanceRow, currency);
      });
      setBalances(computed);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load overall balance');
    } finally {
      setLoading(false);
    }
  }, [isDbReady, currencies]);

  useEffect(() => { load(); }, [load]);

  return { balances, loading, error, reload: load };
}

// ─────────────────────────────────────────────────────────────────────────────
// useRecentActivity — for the Activity tab
// ─────────────────────────────────────────────────────────────────────────────

export function useRecentActivity(limit = 50) {
  const [transactions, setTransactions] = useState<TransactionDetailRow[]>([]);
  const [loading, setLoading] = useState(true);
  const isDbReady = useAppStore((s) => s.isDbReady);

  const load = useCallback(async () => {
    if (!isDbReady) return;
    try {
      setLoading(true);
      const data = await getRecentTransactions(limit);
      setTransactions(data);
    } catch {
      // silent — activity feed is non-critical
    } finally {
      setLoading(false);
    }
  }, [isDbReady, limit]);

  useEffect(() => { load(); }, [load]);

  return { transactions, loading, reload: load };
}

// ─────────────────────────────────────────────────────────────────────────────
// useAddTransaction — form submission handler
// ─────────────────────────────────────────────────────────────────────────────

export function useAddTransaction() {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const addTransaction = useCallback(async (data: {
    contactId: string;
    currencyId: string;
    transactionType: TransactionType;
    amount: number;
    description?: string | null;
    transactionDate?: Date;
    dueDate?: Date | null;
    attachment?: { uri: string; name: string; type: 'image' | 'pdf'; size: number } | null;
  }): Promise<boolean> => {
    try {
      setSubmitting(true);
      setError(null);
      await createTransaction(data);
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to save transaction');
      return false;
    } finally {
      setSubmitting(false);
    }
  }, []);

  const addPayment = useCallback(async (data: {
    contactId: string;
    currencyId: string;
    amount: number;
    paymentDirection: 'RECEIVED' | 'MADE';
    paymentDate?: Date;
    note?: string | null;
    attachment?: { uri: string; name: string; type: 'image' | 'pdf'; size: number } | null;
  }): Promise<boolean> => {
    try {
      setSubmitting(true);
      setError(null);
      await recordPayment(data);
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to record payment');
      return false;
    } finally {
      setSubmitting(false);
    }
  }, []);

  const deleteTransaction = useCallback(async (id: string): Promise<boolean> => {
    try {
      await softDeleteTransaction(id);
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to delete transaction');
      return false;
    }
  }, []);

  return { addTransaction, addPayment, deleteTransaction, submitting, error };
}
