import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { getDb } from '../db/database';
import { formatDate, formatDateFull } from './dates';
import type {
  Contact,
  Currency,
  TransactionType,
} from '../db/types';

// ─────────────────────────────────────────────────────────────────────────────
// Shared HTML shell — Obsidian aesthetic in print form
// ─────────────────────────────────────────────────────────────────────────────

function htmlShell(title: string, body: string): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${title}</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    font-family: -apple-system, 'Helvetica Neue', Arial, sans-serif;
    font-size: 13px;
    color: #1a1a1a;
    background: #ffffff;
    padding: 36px 40px;
    line-height: 1.5;
  }
  .header {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    margin-bottom: 32px;
    padding-bottom: 20px;
    border-bottom: 2px solid #1a1a1a;
  }
  .app-name {
    font-size: 18px;
    font-weight: 700;
    letter-spacing: 2px;
    text-transform: uppercase;
  }
  .app-tagline {
    font-size: 11px;
    color: #71717a;
    margin-top: 3px;
  }
  .doc-meta { text-align: right; }
  .doc-title { font-size: 15px; font-weight: 600; }
  .doc-date { font-size: 11px; color: #71717a; margin-top: 3px; }

  .section { margin-bottom: 28px; }
  .section-title {
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 1.2px;
    text-transform: uppercase;
    color: #71717a;
    margin-bottom: 10px;
    padding-bottom: 6px;
    border-bottom: 1px solid #e4e4e7;
  }

  .info-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8px 24px;
  }
  .info-row { display: flex; gap: 8px; }
  .info-label { color: #71717a; min-width: 90px; }
  .info-value { font-weight: 500; }

  .balance-box {
    background: #f4f4f5;
    border-radius: 10px;
    padding: 18px 20px;
    margin-bottom: 24px;
  }
  .balance-direction {
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 0.8px;
    text-transform: uppercase;
    color: #71717a;
    margin-bottom: 4px;
  }
  .balance-amount {
    font-size: 28px;
    font-weight: 700;
    letter-spacing: -0.5px;
  }
  .balance-amount.positive { color: #16a34a; }
  .balance-amount.negative { color: #dc2626; }
  .balance-stats {
    display: flex;
    gap: 24px;
    margin-top: 14px;
    padding-top: 14px;
    border-top: 1px solid #e4e4e7;
  }
  .balance-stat-label { font-size: 11px; color: #71717a; }
  .balance-stat-value { font-size: 14px; font-weight: 600; margin-top: 2px; }

  table {
    width: 100%;
    border-collapse: collapse;
    margin-top: 4px;
  }
  thead th {
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 0.8px;
    text-transform: uppercase;
    color: #71717a;
    text-align: left;
    padding: 8px 10px;
    border-bottom: 1px solid #e4e4e7;
  }
  thead th.right { text-align: right; }
  tbody tr { border-bottom: 1px solid #f4f4f5; }
  tbody tr:last-child { border-bottom: none; }
  tbody td {
    padding: 10px 10px;
    vertical-align: top;
  }
  .td-date { color: #71717a; white-space: nowrap; width: 80px; font-size: 12px; }
  .td-desc { }
  .td-type {
    font-size: 10px;
    font-weight: 600;
    letter-spacing: 0.4px;
    text-transform: uppercase;
    color: #71717a;
    margin-top: 2px;
  }
  .td-amount { text-align: right; white-space: nowrap; font-weight: 600; font-variant-numeric: tabular-nums; }
  .td-amount.debit  { color: #dc2626; }
  .td-amount.credit { color: #16a34a; }

  .summary-table { width: 100%; margin-top: 8px; }
  .summary-row {
    display: flex;
    justify-content: space-between;
    padding: 8px 0;
    border-bottom: 1px solid #f4f4f5;
  }
  .summary-row:last-child { border-bottom: none; font-weight: 700; font-size: 14px; }
  .summary-label { color: #52525b; }
  .summary-value { font-weight: 600; font-variant-numeric: tabular-nums; }

  .status-pill {
    display: inline-block;
    padding: 4px 12px;
    border-radius: 100px;
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 0.6px;
    text-transform: uppercase;
    margin-top: 12px;
  }
  .status-outstanding { background: #fef3c7; color: #92400e; }
  .status-settled     { background: #dcfce7; color: #14532d; }
  .status-overpaid    { background: #dbeafe; color: #1e3a8a; }

  .footer {
    margin-top: 40px;
    padding-top: 16px;
    border-top: 1px solid #e4e4e7;
    display: flex;
    justify-content: space-between;
    font-size: 10px;
    color: #a1a1aa;
  }
  @media print {
    body { padding: 20px; }
  }
</style>
</head>
<body>
  <div class="header">
    <div>
      <div class="app-name">Debit &amp; Credit</div>
      <div class="app-tagline">Know what they owe. Know what you owe.</div>
    </div>
    <div class="doc-meta">
      <div class="doc-title">${title}</div>
      <div class="doc-date">Generated ${formatDateFull(new Date())}</div>
    </div>
  </div>
  ${body}
  <div class="footer">
    <span>Debit &amp; Credit — Local-First Financial Ledger</span>
    <span>Generated ${new Date().toLocaleString()}</span>
  </div>
</body>
</html>`;
}

// ─────────────────────────────────────────────────────────────────────────────
// Transaction label helpers
// ─────────────────────────────────────────────────────────────────────────────

function txLabel(type: TransactionType): string {
  switch (type) {
    case 'RECEIVABLE':       return 'Receivable';
    case 'PAYMENT_RECEIVED': return 'Payment Received';
    case 'PAYABLE':          return 'Payable';
    case 'PAYMENT_MADE':     return 'Payment Made';
  }
}

function txAmountClass(type: TransactionType): string {
  return type === 'RECEIVABLE' || type === 'PAYMENT_MADE' ? 'debit' : 'credit';
}

function txSign(type: TransactionType): string {
  return type === 'RECEIVABLE' || type === 'PAYMENT_MADE' ? '+' : '−';
}

// ─────────────────────────────────────────────────────────────────────────────
// generateContactStatement
// ─────────────────────────────────────────────────────────────────────────────

interface StatementRow {
  id: string;
  transaction_type: TransactionType;
  amount: number;
  description: string | null;
  transaction_date: string;
  currency_symbol: string;
  currency_decimal_places: number;
}

export async function generateContactStatement(
  contactId: string,
  currencyId: string
): Promise<void> {
  const db = getDb();

  // Load contact
  const contact = await db.getFirstAsync<{
    name: string; phone: string | null; category: string;
  }>('SELECT name, phone, category FROM contacts WHERE id = ?;', [contactId]);

  if (!contact) throw new Error('Contact not found');

  // Load currency
  const currency = await db.getFirstAsync<{
    code: string; symbol: string; name: string; decimal_places: number;
  }>('SELECT code, symbol, name, decimal_places FROM currencies WHERE id = ?;', [currencyId]);

  if (!currency) throw new Error('Currency not found');

  // Load transactions
  const rows = await db.getAllAsync<StatementRow>(
    `SELECT t.id, t.transaction_type, t.amount, t.description, t.transaction_date,
            cu.symbol AS currency_symbol, cu.decimal_places AS currency_decimal_places
     FROM transactions t
     JOIN currencies cu ON cu.id = t.currency_id
     WHERE t.contact_id = ? AND t.currency_id = ? AND t.is_deleted = 0
     ORDER BY t.transaction_date ASC, t.created_at ASC;`,
    [contactId, currencyId]
  );

  const dec = currency.decimal_places;
  const sym = currency.symbol;
  const fmt = (n: number) =>
    n.toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec });

  // Calculate totals
  let totalReceivable = 0;
  let totalPaymentReceived = 0;
  let totalPayable = 0;
  let totalPaymentMade = 0;

  for (const row of rows) {
    if (row.transaction_type === 'RECEIVABLE')       totalReceivable += row.amount;
    if (row.transaction_type === 'PAYMENT_RECEIVED') totalPaymentReceived += row.amount;
    if (row.transaction_type === 'PAYABLE')          totalPayable += row.amount;
    if (row.transaction_type === 'PAYMENT_MADE')     totalPaymentMade += row.amount;
  }

  const receivable = totalReceivable - totalPaymentReceived;
  const payable = totalPayable - totalPaymentMade;
  const net = receivable - payable;

  const isReceivable = receivable >= payable;
  const netAmount = isReceivable ? receivable : payable;
  const direction = isReceivable ? 'YOU WILL RECEIVE' : 'YOU WILL PAY';

  let status: 'OUTSTANDING' | 'SETTLED' | 'OVERPAID' = 'OUTSTANDING';
  if (netAmount === 0) status = 'SETTLED';
  if (totalPaymentReceived > totalReceivable || totalPaymentMade > totalPayable)
    status = 'OVERPAID';

  const statusClass =
    status === 'SETTLED' ? 'status-settled' :
    status === 'OVERPAID' ? 'status-overpaid' : 'status-outstanding';

  // Build transaction rows
  const txRows = rows.map((row) => {
    const date = new Date(row.transaction_date);
    const amtClass = txAmountClass(row.transaction_type);
    const sign = txSign(row.transaction_type);
    return `
      <tr>
        <td class="td-date">${formatDate(date)}</td>
        <td>
          <div>${row.description ?? txLabel(row.transaction_type)}</div>
          <div class="td-type">${txLabel(row.transaction_type)}</div>
        </td>
        <td class="td-amount ${amtClass}">${sign}${sym} ${fmt(row.amount)}</td>
      </tr>`;
  }).join('');

  const body = `
    <div class="section">
      <div class="section-title">Account Details</div>
      <div class="info-grid">
        <div class="info-row">
          <span class="info-label">Person</span>
          <span class="info-value">${contact.name}</span>
        </div>
        ${contact.phone ? `
        <div class="info-row">
          <span class="info-label">Phone</span>
          <span class="info-value">${contact.phone}</span>
        </div>` : ''}
        <div class="info-row">
          <span class="info-label">Category</span>
          <span class="info-value">${contact.category}</span>
        </div>
        <div class="info-row">
          <span class="info-label">Currency</span>
          <span class="info-value">${currency.code} — ${currency.name}</span>
        </div>
      </div>
    </div>

    <div class="balance-box">
      <div class="balance-direction">${direction}</div>
      <div class="balance-amount ${isReceivable ? 'positive' : 'negative'}">
        ${sym} ${fmt(netAmount)}
      </div>
      <div class="balance-stats">
        <div>
          <div class="balance-stat-label">Total Lent / Owed</div>
          <div class="balance-stat-value">${sym} ${fmt(totalReceivable + totalPayable)}</div>
        </div>
        <div>
          <div class="balance-stat-label">Total Paid</div>
          <div class="balance-stat-value">${sym} ${fmt(totalPaymentReceived + totalPaymentMade)}</div>
        </div>
        <div>
          <div class="balance-stat-label">Remaining</div>
          <div class="balance-stat-value">${sym} ${fmt(netAmount)}</div>
        </div>
      </div>
      <span class="status-pill ${statusClass}">${status}</span>
    </div>

    <div class="section">
      <div class="section-title">Transaction History</div>
      ${rows.length === 0 ? '<p style="color:#71717a">No transactions recorded.</p>' : `
      <table>
        <thead>
          <tr>
            <th>Date</th>
            <th>Description</th>
            <th class="right">Amount</th>
          </tr>
        </thead>
        <tbody>${txRows}</tbody>
      </table>`}
    </div>

    <div class="section">
      <div class="section-title">Summary</div>
      <div class="summary-table">
        <div class="summary-row">
          <span class="summary-label">Total Given (Receivable)</span>
          <span class="summary-value">${sym} ${fmt(totalReceivable)}</span>
        </div>
        <div class="summary-row">
          <span class="summary-label">Payments Received</span>
          <span class="summary-value">${sym} ${fmt(totalPaymentReceived)}</span>
        </div>
        <div class="summary-row">
          <span class="summary-label">Total Borrowed (Payable)</span>
          <span class="summary-value">${sym} ${fmt(totalPayable)}</span>
        </div>
        <div class="summary-row">
          <span class="summary-label">Payments Made</span>
          <span class="summary-value">${sym} ${fmt(totalPaymentMade)}</span>
        </div>
        <div class="summary-row">
          <span class="summary-label">Net Balance</span>
          <span class="summary-value" style="color:${net >= 0 ? '#16a34a' : '#dc2626'}">
            ${net >= 0 ? '+' : '−'}${sym} ${fmt(Math.abs(net))}
          </span>
        </div>
      </div>
    </div>`;

  const html = htmlShell(`Account Statement — ${contact.name}`, body);

  const { uri } = await Print.printToFileAsync({ html, base64: false });

  const canShare = await Sharing.isAvailableAsync();
  if (canShare) {
    await Sharing.shareAsync(uri, {
      mimeType: 'application/pdf',
      dialogTitle: `Statement — ${contact.name}`,
      UTI: 'com.adobe.pdf',
    });
  } else {
    throw new Error('Sharing is not available on this device');
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// generateOverallReport — summary across all contacts
// ─────────────────────────────────────────────────────────────────────────────

interface OverallRow {
  contact_name: string;
  currency_code: string;
  currency_symbol: string;
  currency_decimal_places: number;
  total_receivable: number;
  total_payment_received: number;
  total_payable: number;
  total_payment_made: number;
}

export async function generateOverallReport(): Promise<void> {
  const db = getDb();

  const rows = await db.getAllAsync<OverallRow>(`
    SELECT
      c.name AS contact_name,
      cu.code AS currency_code,
      cu.symbol AS currency_symbol,
      cu.decimal_places AS currency_decimal_places,
      COALESCE(SUM(CASE WHEN t.transaction_type = 'RECEIVABLE'       THEN t.amount ELSE 0 END), 0) AS total_receivable,
      COALESCE(SUM(CASE WHEN t.transaction_type = 'PAYMENT_RECEIVED' THEN t.amount ELSE 0 END), 0) AS total_payment_received,
      COALESCE(SUM(CASE WHEN t.transaction_type = 'PAYABLE'          THEN t.amount ELSE 0 END), 0) AS total_payable,
      COALESCE(SUM(CASE WHEN t.transaction_type = 'PAYMENT_MADE'     THEN t.amount ELSE 0 END), 0) AS total_payment_made
    FROM contacts c
    JOIN transactions t  ON t.contact_id = c.id AND t.is_deleted = 0
    JOIN currencies cu   ON cu.id = t.currency_id
    WHERE c.archived = 0
    GROUP BY c.id, cu.id
    ORDER BY cu.is_default DESC, cu.code ASC, c.name COLLATE NOCASE ASC;
  `);

  // Group by currency for the totals header
  const currencyTotals = new Map<string, {
    symbol: string; dec: number;
    totalRec: number; totalRecPaid: number;
    totalPay: number; totalPayMade: number;
  }>();

  for (const r of rows) {
    const existing = currencyTotals.get(r.currency_code) ?? {
      symbol: r.currency_symbol,
      dec: r.currency_decimal_places,
      totalRec: 0, totalRecPaid: 0,
      totalPay: 0, totalPayMade: 0,
    };
    existing.totalRec     += r.total_receivable;
    existing.totalRecPaid += r.total_payment_received;
    existing.totalPay     += r.total_payable;
    existing.totalPayMade += r.total_payment_made;
    currencyTotals.set(r.currency_code, existing);
  }

  // Summary cards HTML
  const summaryCards = Array.from(currencyTotals.entries()).map(([code, t]) => {
    const fmt = (n: number) =>
      n.toLocaleString('en-US', { minimumFractionDigits: t.dec, maximumFractionDigits: t.dec });
    const receivable = t.totalRec - t.totalRecPaid;
    const payable = t.totalPay - t.totalPayMade;
    const net = receivable - payable;
    return `
      <div class="balance-box" style="margin-bottom:16px">
        <div class="balance-direction">${code} NET CASHFLOW</div>
        <div class="balance-amount ${net >= 0 ? 'positive' : 'negative'}">
          ${net >= 0 ? '+' : '−'}${t.symbol} ${fmt(Math.abs(net))}
        </div>
        <div class="balance-stats">
          <div>
            <div class="balance-stat-label">Receivable</div>
            <div class="balance-stat-value" style="color:#16a34a">${t.symbol} ${fmt(receivable)}</div>
          </div>
          <div>
            <div class="balance-stat-label">Payable</div>
            <div class="balance-stat-value" style="color:#dc2626">${t.symbol} ${fmt(payable)}</div>
          </div>
        </div>
      </div>`;
  }).join('');

  // Contact detail rows
  const contactRows = rows.map((r) => {
    const dec = r.currency_decimal_places;
    const sym = r.currency_symbol;
    const fmt = (n: number) =>
      n.toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec });
    const receivable = r.total_receivable - r.total_payment_received;
    const payable    = r.total_payable    - r.total_payment_made;
    const net = receivable - payable;
    const isRec = net >= 0;
    return `
      <tr>
        <td>${r.contact_name}</td>
        <td>${r.currency_code}</td>
        <td style="text-align:right;color:#16a34a;font-variant-numeric:tabular-nums">
          ${sym} ${fmt(r.total_receivable)}
        </td>
        <td style="text-align:right;color:#dc2626;font-variant-numeric:tabular-nums">
          ${sym} ${fmt(r.total_payable)}
        </td>
        <td style="text-align:right;font-weight:600;font-variant-numeric:tabular-nums;color:${isRec ? '#16a34a' : '#dc2626'}">
          ${isRec ? '+' : '−'}${sym} ${fmt(Math.abs(net))}
        </td>
      </tr>`;
  }).join('');

  const body = `
    <div class="section">
      <div class="section-title">Net Cashflow by Currency</div>
      ${summaryCards}
    </div>
    <div class="section">
      <div class="section-title">All Accounts</div>
      <table>
        <thead>
          <tr>
            <th>Person</th>
            <th>Currency</th>
            <th class="right">Receivable</th>
            <th class="right">Payable</th>
            <th class="right">Net Balance</th>
          </tr>
        </thead>
        <tbody>${contactRows || '<tr><td colspan="5" style="color:#71717a;padding:16px">No transactions recorded.</td></tr>'}</tbody>
      </table>
    </div>`;

  const html = htmlShell('Overall Financial Report', body);
  const { uri } = await Print.printToFileAsync({ html, base64: false });

  const canShare = await Sharing.isAvailableAsync();
  if (canShare) {
    await Sharing.shareAsync(uri, {
      mimeType: 'application/pdf',
      dialogTitle: 'Overall Financial Report',
      UTI: 'com.adobe.pdf',
    });
  } else {
    throw new Error('Sharing is not available on this device');
  }
}
