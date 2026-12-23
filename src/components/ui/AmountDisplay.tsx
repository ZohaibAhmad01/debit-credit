import React from 'react';
import { Text, StyleSheet, type TextStyle } from 'react-native';
import { Colors, Typography } from '../../theme';
import { formatCurrency } from '../../utils/currency';
import type { Currency } from '../../db/types';

interface AmountDisplayProps {
  amount: number;
  currency: Pick<Currency, 'symbol' | 'decimalPlaces'>;
  size?: 'large' | 'medium' | 'small';
  showSign?: boolean;
  // positive = green (receivable), negative = red (payable), neutral = white
  colorize?: boolean;
  style?: TextStyle;
}

export function AmountDisplay({
  amount,
  currency,
  size = 'medium',
  showSign = false,
  colorize = false,
  style,
}: AmountDisplayProps) {
  const formatted = formatCurrency(Math.abs(amount), currency);
  const sign = amount >= 0 ? '+' : '-';
  const displayText = showSign ? `${sign}${formatted}` : formatted;

  const colorStyle: TextStyle = colorize
    ? amount >= 0
      ? { color: Colors.positive }
      : { color: Colors.negative }
    : { color: Colors.textPrimary };

  const sizeStyle =
    size === 'large'
      ? styles.large
      : size === 'small'
      ? styles.small
      : styles.medium;

  // Screen reader: announce sign + full currency name + amount
  const signLabel = amount >= 0 ? 'positive' : 'negative';
  const accessibilityLabel = `${signLabel} ${currency.symbol} ${Math.abs(amount).toLocaleString('en-US', {
    minimumFractionDigits: currency.decimalPlaces,
    maximumFractionDigits: currency.decimalPlaces,
  })}`;

  return (
    <Text
      style={[sizeStyle, colorStyle, style]}
      numberOfLines={1}
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="text"
    >
      {displayText}
    </Text>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Compact inline amount — for list rows
// ─────────────────────────────────────────────────────────────────────────────

interface InlineAmountProps {
  amount: number;
  currencySymbol: string;
  decimalPlaces?: number;
  style?: TextStyle;
}

export function InlineAmount({
  amount,
  currencySymbol,
  decimalPlaces = 2,
  style,
}: InlineAmountProps) {
  const sign = amount >= 0 ? '+' : '-';
  const formatted = Math.abs(amount).toLocaleString('en-US', {
    minimumFractionDigits: decimalPlaces,
    maximumFractionDigits: decimalPlaces,
  });
  const color = amount >= 0 ? Colors.positive : Colors.negative;
  const signLabel = amount >= 0 ? 'receivable' : 'payable';

  return (
    <Text
      style={[styles.inline, { color }, style]}
      accessibilityLabel={`${signLabel} ${currencySymbol} ${formatted}`}
      accessibilityRole="text"
    >
      {sign}{currencySymbol} {formatted}
    </Text>
  );
}

const styles = StyleSheet.create({
  large: {
    ...Typography.amountLarge,
    color: Colors.textPrimary,
  },
  medium: {
    ...Typography.amount,
    color: Colors.textPrimary,
  },
  small: {
    ...Typography.amountSmall,
    color: Colors.textPrimary,
  },
  inline: {
    ...Typography.secondary,
    fontWeight: '600',
  },
});
