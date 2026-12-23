import React, { memo } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  type ViewStyle,
} from 'react-native';
import { Colors, Typography, Spacing, Radius } from '../../theme';
import { getInitials, getDueDaysText } from '../../utils/calculations';
import { InlineAmount } from './AmountDisplay';
import type { ContactWithBalance } from '../../db/types';
import { PressScale } from './Animated';

// ─────────────────────────────────────────────────────────────────────────────
// Avatar — initials circle
// ─────────────────────────────────────────────────────────────────────────────

interface AvatarProps {
  name: string;
  size?: number;
  style?: ViewStyle;
}

export function Avatar({ name, size = 44, style }: AvatarProps) {
  const initials = getInitials(name);
  return (
    <View
      style={[
        styles.avatar,
        { width: size, height: size, borderRadius: size / 2 },
        style,
      ]}
    >
      <Text style={[styles.avatarText, { fontSize: size * 0.36 }]}>
        {initials}
      </Text>
    </View>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// StatusBadge — overdue, due soon, balanced, etc.
// ─────────────────────────────────────────────────────────────────────────────

type BadgeVariant = 'overdue' | 'due_soon' | 'balanced' | 'overpaid' | 'pending';

interface StatusBadgeProps {
  variant: BadgeVariant;
  label?: string;
}

const BADGE_CONFIG: Record<BadgeVariant, { bg: string; text: string; defaultLabel: string }> = {
  overdue: { bg: Colors.negativeSubtle, text: Colors.negative, defaultLabel: 'Overdue' },
  due_soon: { bg: Colors.warningSubtle, text: Colors.warning, defaultLabel: 'Due Soon' },
  balanced: { bg: Colors.surfaceElevated, text: Colors.textMuted, defaultLabel: 'Settled' },
  overpaid: { bg: Colors.positiveSubtle, text: Colors.positive, defaultLabel: 'Overpaid' },
  pending: { bg: Colors.surfaceElevated, text: Colors.textSecondary, defaultLabel: 'Pending' },
};

export function StatusBadge({ variant, label }: StatusBadgeProps) {
  const config = BADGE_CONFIG[variant];
  return (
    <View style={[styles.badge, { backgroundColor: config.bg }]}>
      <Text style={[styles.badgeText, { color: config.text }]}>
        {label ?? config.defaultLabel}
      </Text>
    </View>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// ContactRow — compact list item for home & people screens
// ─────────────────────────────────────────────────────────────────────────────

interface ContactRowProps {
  contact: ContactWithBalance;
  onPress: () => void;
}

export const ContactRow = memo(function ContactRow({
  contact,
  onPress,
}: ContactRowProps) {
  const primaryBalance = contact.balances[0] ?? null;
  const netAmount = primaryBalance
    ? primaryBalance.receivable - primaryBalance.payable
    : 0;
  const dueText = getDueDaysText(contact.earliestDueDate);

  return (
    <PressScale
      onPress={onPress}
      accessibilityLabel={`${contact.name}, open ledger`}
      style={styles.contactRow}
    >
      <Avatar name={contact.name} size={42} />
      <View style={styles.contactInfo}>
        <Text style={styles.contactName} numberOfLines={1}>
          {contact.name}
        </Text>
        <Text style={styles.contactSub} numberOfLines={1}>
          {contact.category.charAt(0) + contact.category.slice(1).toLowerCase()}
          {dueText ? ` · ${dueText}` : ''}
        </Text>
      </View>
      <View style={styles.contactRight}>
        {primaryBalance ? (
          <>
            <InlineAmount
              amount={netAmount}
              currencySymbol={primaryBalance.currency.symbol}
              decimalPlaces={primaryBalance.currency.decimalPlaces}
            />
            {contact.hasOverdue && (
              <Text style={styles.overdueTag}>Overdue</Text>
            )}
          </>
        ) : (
          <Text style={styles.balancedText}>Balanced</Text>
        )}
      </View>
    </PressScale>
  );
});

// ─────────────────────────────────────────────────────────────────────────────
// SectionHeader
// ─────────────────────────────────────────────────────────────────────────────

interface SectionHeaderProps {
  title: string;
  action?: string;
  onAction?: () => void;
}

export function SectionHeader({ title, action, onAction }: SectionHeaderProps) {
  return (
    <View style={styles.sectionHeader}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {action && onAction && (
        <TouchableOpacity onPress={onAction} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
          <Text style={styles.sectionAction}>{action}</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// SegmentedControl
// ─────────────────────────────────────────────────────────────────────────────

interface SegmentedControlProps {
  options: Array<{ label: string; value: string }>;
  selected: string;
  onChange: (value: string) => void;
  style?: ViewStyle;
}

export function SegmentedControl({
  options,
  selected,
  onChange,
  style,
}: SegmentedControlProps) {
  return (
    <View style={[styles.segmentContainer, style]}>
      {options.map((opt) => {
        const isActive = opt.value === selected;
        return (
          <TouchableOpacity
            key={opt.value}
            style={[styles.segment, isActive && styles.segmentActive]}
            onPress={() => onChange(opt.value)}
            activeOpacity={0.7}
          >
            <Text style={[styles.segmentLabel, isActive && styles.segmentLabelActive]}>
              {opt.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Divider
// ─────────────────────────────────────────────────────────────────────────────

export function Divider({ style }: { style?: ViewStyle }) {
  return <View style={[styles.divider, style]} />;
}

const styles = StyleSheet.create({
  // Avatar
  avatar: {
    backgroundColor: Colors.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.border,
  },
  avatarText: {
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  // Badge
  badge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 3,
    borderRadius: Radius.sm,
  },
  badgeText: {
    ...Typography.micro,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  // ContactRow
  contactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.screen,
    gap: Spacing.md,
  },
  contactInfo: {
    flex: 1,
    gap: 3,
  },
  contactName: {
    ...Typography.body,
    color: Colors.textPrimary,
    fontWeight: '500',
  },
  contactSub: {
    ...Typography.caption,
    color: Colors.textMuted,
  },
  contactRight: {
    alignItems: 'flex-end',
    gap: 3,
  },
  overdueTag: {
    ...Typography.micro,
    color: Colors.negative,
  },
  balancedText: {
    ...Typography.caption,
    color: Colors.textSubtle,
  },
  // SectionHeader
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.screen,
    paddingVertical: Spacing.sm,
    marginTop: Spacing.sm,
  },
  sectionTitle: {
    ...Typography.caption,
    color: Colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    fontWeight: '600',
  },
  sectionAction: {
    ...Typography.caption,
    color: Colors.textSecondary,
  },
  // SegmentedControl
  segmentContainer: {
    flexDirection: 'row',
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.border,
    padding: 3,
  },
  segment: {
    flex: 1,
    paddingVertical: Spacing.sm,
    alignItems: 'center',
    borderRadius: Radius.sm,
  },
  segmentActive: {
    backgroundColor: Colors.surfaceHigh,
  },
  segmentLabel: {
    ...Typography.caption,
    color: Colors.textMuted,
    fontWeight: '500',
  },
  segmentLabelActive: {
    color: Colors.textPrimary,
    fontWeight: '600',
  },
  // Divider
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: Colors.border,
    marginHorizontal: Spacing.screen,
  },
});
