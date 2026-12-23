import type { Currency } from '../db/types';

export function formatCurrency(
  amount: number,
  currency: Pick<Currency, 'symbol' | 'decimalPlaces'>
): string {
  const formatted = Math.abs(amount).toLocaleString('en-US', {
    minimumFractionDigits: currency.decimalPlaces,
    maximumFractionDigits: currency.decimalPlaces,
  });
  return `${currency.symbol} ${formatted}`;
}

export function formatCurrencyCompact(
  amount: number,
  currency: Pick<Currency, 'symbol' | 'decimalPlaces'>
): string {
  const abs = Math.abs(amount);
  let formatted: string;
  if (abs >= 1_000_000) {
    formatted = (abs / 1_000_000).toFixed(1) + 'M';
  } else if (abs >= 1_000) {
    formatted = (abs / 1_000).toFixed(1) + 'K';
  } else {
    formatted = abs.toLocaleString('en-US', {
      minimumFractionDigits: currency.decimalPlaces,
      maximumFractionDigits: currency.decimalPlaces,
    });
  }
  return `${currency.symbol} ${formatted}`;
}
