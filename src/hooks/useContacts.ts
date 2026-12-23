import { useState, useEffect, useCallback } from 'react';
import {
  getAllContacts,
  createContact,
  updateContact,
  archiveContact,
  searchContacts,
  getContactsWithBalanceSummary,
  type ContactBalanceSummaryRow,
} from '../db/queries/contacts';
import { computeCurrencyBalance } from '../utils/calculations';
import type {
  Contact,
  ContactCategory,
  ContactWithBalance,
  CurrencyBalance,
} from '../db/types';
import { useAppStore } from '../store/appStore';

// ─────────────────────────────────────────────────────────────────────────────
// useContacts — list of all contacts (no balance data)
// ─────────────────────────────────────────────────────────────────────────────

export function useContacts() {
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const isDbReady = useAppStore((s) => s.isDbReady);

  const load = useCallback(async () => {
    if (!isDbReady) return;
    try {
      setLoading(true);
      const data = await getAllContacts();
      setContacts(data);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load contacts');
    } finally {
      setLoading(false);
    }
  }, [isDbReady]);

  useEffect(() => { load(); }, [load]);

  const addContact = useCallback(async (data: {
    name: string;
    phone?: string | null;
    email?: string | null;
    category?: ContactCategory;
    notes?: string | null;
  }): Promise<Contact> => {
    const contact = await createContact(data);
    await load();
    return contact;
  }, [load]);

  const editContact = useCallback(async (
    id: string,
    data: Partial<{
      name: string;
      phone: string | null;
      email: string | null;
      category: ContactCategory;
      notes: string | null;
    }>
  ): Promise<Contact> => {
    const contact = await updateContact(id, data);
    await load();
    return contact;
  }, [load]);

  const archive = useCallback(async (id: string): Promise<void> => {
    await archiveContact(id);
    await load();
  }, [load]);

  const search = useCallback(async (query: string): Promise<Contact[]> => {
    if (!query.trim()) return contacts;
    return searchContacts(query);
  }, [contacts]);

  return { contacts, loading, error, reload: load, addContact, editContact, archive, search };
}

// ─────────────────────────────────────────────────────────────────────────────
// useContactsWithBalance — contacts enriched with financial summary
// Used on the Home screen and People screen
// ─────────────────────────────────────────────────────────────────────────────

export function useContactsWithBalance() {
  const [contactsWithBalance, setContactsWithBalance] = useState<ContactWithBalance[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { isDbReady, currencies } = useAppStore();

  const load = useCallback(async () => {
    if (!isDbReady || currencies.length === 0) return;
    try {
      setLoading(true);
      const rows = await getContactsWithBalanceSummary();

      // Group rows by contact_id and assemble CurrencyBalance objects
      const contactMap = new Map<string, ContactWithBalance>();

      for (const row of rows) {
        if (!contactMap.has(row.contact_id)) {
          contactMap.set(row.contact_id, {
            id: row.contact_id,
            name: row.contact_name,
            phone: row.contact_phone,
            email: null,
            category: row.contact_category,
            notes: null,
            createdAt: new Date(),
            updatedAt: new Date(),
            archived: row.contact_archived === 1,
            balances: [],
            hasOverdue: false,
            earliestDueDate: null,
          });
        }

        const contact = contactMap.get(row.contact_id)!;
        const currency = currencies.find((c) => c.id === row.currency_id);
        if (!currency) continue;

        const balance = computeCurrencyBalance(
          {
            currency_id: row.currency_id,
            currency_code: row.currency_code,
            currency_name: currency.name,
            currency_symbol: row.currency_symbol,
            currency_decimal_places: row.currency_decimal_places,
            total_receivable: row.total_receivable,
            total_payment_received: row.total_payment_received,
            total_payable: row.total_payable,
            total_payment_made: row.total_payment_made,
          },
          currency
        );

        contact.balances.push(balance);

        // Check overdue
        if (row.earliest_due_date) {
          const dueDate = new Date(row.earliest_due_date);
          if (dueDate < new Date()) {
            contact.hasOverdue = true;
          }
          if (
            !contact.earliestDueDate ||
            dueDate < contact.earliestDueDate
          ) {
            contact.earliestDueDate = dueDate;
          }
        }
      }

      setContactsWithBalance(Array.from(contactMap.values()));
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load contacts');
    } finally {
      setLoading(false);
    }
  }, [isDbReady, currencies]);

  useEffect(() => { load(); }, [load]);

  return { contactsWithBalance, loading, error, reload: load };
}
