import React from 'react';
import {
  TouchableOpacity,
  Text,
  StyleSheet,
  ActivityIndicator,
  type ViewStyle,
  type TextStyle,
} from 'react-native';
import { Colors, Typography, Radius, Spacing } from '../../theme';

// ─────────────────────────────────────────────────────────────────────────────
// Primary CTA Button — full width white fill
// ─────────────────────────────────────────────────────────────────────────────

interface ObsidianButtonProps {
  label: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  style?: ViewStyle;
  destructive?: boolean;
}

export function ObsidianButton({
  label,
  onPress,
  loading = false,
  disabled = false,
  style,
  destructive = false,
}: ObsidianButtonProps) {
  const isDisabled = disabled || loading;
  return (
    <TouchableOpacity
      style={[
        styles.primary,
        destructive && styles.primaryDestructive,
        isDisabled && styles.disabled,
        style,
      ]}
      onPress={onPress}
      disabled={isDisabled}
      activeOpacity={0.85}
    >
      {loading ? (
        <ActivityIndicator color={destructive ? Colors.white : Colors.black} size="small" />
      ) : (
        <Text style={[styles.primaryLabel, destructive && styles.primaryLabelDestructive]}>
          {label}
        </Text>
      )}
    </TouchableOpacity>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Secondary Button — bordered outline
// ─────────────────────────────────────────────────────────────────────────────

interface SecondaryButtonProps {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  style?: ViewStyle;
}

export function SecondaryButton({
  label,
  onPress,
  disabled = false,
  style,
}: SecondaryButtonProps) {
  return (
    <TouchableOpacity
      style={[styles.secondary, disabled && styles.disabled, style]}
      onPress={onPress}
      disabled={disabled}
      activeOpacity={0.7}
    >
      <Text style={styles.secondaryLabel}>{label}</Text>
    </TouchableOpacity>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Ghost Button — text only
// ─────────────────────────────────────────────────────────────────────────────

interface GhostButtonProps {
  label: string;
  onPress: () => void;
  style?: ViewStyle;
  labelStyle?: TextStyle;
}

export function GhostButton({ label, onPress, style, labelStyle }: GhostButtonProps) {
  return (
    <TouchableOpacity style={[styles.ghost, style]} onPress={onPress} activeOpacity={0.6}>
      <Text style={[styles.ghostLabel, labelStyle]}>{label}</Text>
    </TouchableOpacity>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Chip Button — compact pill
// ─────────────────────────────────────────────────────────────────────────────

interface ChipButtonProps {
  label: string;
  onPress: () => void;
  selected?: boolean;
  style?: ViewStyle;
}

export function ChipButton({ label, onPress, selected = false, style }: ChipButtonProps) {
  return (
    <TouchableOpacity
      style={[styles.chip, selected && styles.chipSelected, style]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <Text style={[styles.chipLabel, selected && styles.chipLabelSelected]}>
        {label}
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  primary: {
    backgroundColor: Colors.white,
    borderRadius: Radius.lg,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.xl,
  },
  primaryDestructive: {
    backgroundColor: Colors.negative,
  },
  primaryLabel: {
    ...Typography.body,
    fontWeight: '600',
    color: Colors.black,
  },
  primaryLabelDestructive: {
    color: Colors.white,
  },
  secondary: {
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.borderStrong,
    borderRadius: Radius.lg,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.xl,
    backgroundColor: Colors.surface,
  },
  secondaryLabel: {
    ...Typography.body,
    color: Colors.textPrimary,
  },
  ghost: {
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ghostLabel: {
    ...Typography.secondary,
    color: Colors.textSecondary,
  },
  chip: {
    paddingVertical: Spacing.xs + 2,
    paddingHorizontal: Spacing.md,
    borderRadius: Radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  chipSelected: {
    backgroundColor: Colors.textPrimary,
    borderColor: Colors.textPrimary,
  },
  chipLabel: {
    ...Typography.caption,
    color: Colors.textSecondary,
  },
  chipLabelSelected: {
    color: Colors.black,
    fontWeight: '600',
  },
  disabled: {
    opacity: 0.4,
  },
});
