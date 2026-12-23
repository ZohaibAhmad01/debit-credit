import React, { memo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Colors, Typography, Spacing } from '../../theme';
import { formatDateShort } from '../../utils/dates';
import type { TransactionDetailRow } from '../../db/queries/transactions';
import type { TransactionType } from '../../db/types';

const TRANSACTION_LABELS: Record<TransactionType, string> = {
  RECEIVABLE: 'Receivable',
  PAYMENT_RECEIVED: 'Payment Received',
  PAYABLE: 'Payable',
  PAYMENT_MADE: 'Payment Made',
};

// Amount sign convention:
// RECEIVABLE → + (money coming in / owed to user)
// PAYMENT_RECEIVED → − (reduces receivable)
// PAYABLE → − (money going out / user owes)
// PAYMENT_MADE → + (reduces payable)

function getDisplaySign(type: TransactionType): '+' | '-' {
  return type === 'RECEIVABLE' || type === 'PAYMENT_MADE' ? '+' : '-';
}

function getAmountColor(type: TransactionType): string {
  return type === 'RECEIVABLE' || type === 'PAYMENT_MADE'
    ? Colors.positive
    : Colors.negative;
}

interface TransactionRowProps {
  transaction: TransactionDetailRow;
  onPress?: () => void;
  showContact?: boolean;
}

export const TransactionRow = memo(function TransactionRow({
  transaction,
  onPress,
  showContact = false,
}: TransactionRowProps) {
  const date = new Date(transaction.transaction_date);
  const sign = getDisplaySign(transaction.transaction_type);
  const color = getAmountColor(transaction.transaction_type);
  const formatted = transaction.amount.toLocaleString('en-US', {
    minimumFractionDigits: transaction.currency_decimal_places,
    maximumFractionDigits: transaction.currency_decimal_places,
  });
  const label = TRANSACTION_LABELS[transaction.transaction_type];

  const accessLabel = `${formatDateShort(date)}, ${transaction.description ?? label}, ${sign}${transaction.currency_symbol} ${formatted}`;

  return (
    <TouchableOpacity
      style={styles.row}
      onPress={onPress}
      activeOpacity={onPress ? 0.7 : 1}
      disabled={!onPress}
      accessibilityLabel={accessLabel}
      accessibilityRole={onPress ? 'button' : 'text'}
      accessibilityHint={onPress ? 'Tap to edit transaction' : undefined}
    >
      {/* Date column */}
      <View style={styles.dateCol}>
        <Text style={styles.dateDay}>{date.getDate()}</Text>
        <Text style={styles.dateMon}>
          {date.toLocaleDateString('en-US', { month: 'short' }).toUpperCase()}
        </Text>
      </View>

      {/* Description column */}
      <View style={styles.infoCol}>
        <Text style={styles.description} numberOfLines={1}>
          {transaction.description ?? label}
        </Text>
        <Text style={styles.typeLabel}>
          {showContact ? transaction.contact_name : label}
        </Text>
      </View>

      {/* Amount column */}
      <Text style={[styles.amount, { color }]}>
        {sign}{transaction.currency_symbol} {formatted}
      </Text>
    </TouchableOpacity>
  );
});

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.screen,
    gap: Spacing.md,
  },
  dateCol: {
    width: 36,
    alignItems: 'center',
  },
  dateDay: {
    ...Typography.body,
    fontWeight: '600',
    color: Colors.textPrimary,
    lineHeight: 20,
  },
  dateMon: {
    ...Typography.micro,
    color: Colors.textMuted,
    letterSpacing: 0.5,
  },
  infoCol: {
    flex: 1,
    gap: 2,
  },
  description: {
    ...Typography.secondary,
    color: Colors.textPrimary,
    fontWeight: '500',
  },
  typeLabel: {
    ...Typography.caption,
    color: Colors.textMuted,
  },
  amount: {
    ...Typography.secondary,
    fontWeight: '600',
  },
});
