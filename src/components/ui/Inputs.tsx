import React, { useState, forwardRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  type TextInputInstance,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';
import { Colors, Typography, Spacing, Radius } from '../../theme';

// ─────────────────────────────────────────────────────────────────────────────
// ObsidianInput — labeled text field
// ─────────────────────────────────────────────────────────────────────────────

interface ObsidianInputProps extends TextInputProps {
  label?: string;
  error?: string;
  containerStyle?: ViewStyle;
  rightElement?: React.ReactNode;
}

export const ObsidianInput = forwardRef<TextInputInstance, ObsidianInputProps>(
  function ObsidianInput({ label, error, containerStyle, rightElement, style, ...props }, ref) {
    const [focused, setFocused] = useState(false);
    return (
      <View style={[styles.inputContainer, containerStyle]}>
        {label && <Text style={styles.inputLabel}>{label}</Text>}
        <View style={[styles.inputWrapper, focused && styles.inputWrapperFocused, error && styles.inputWrapperError]}>
          <TextInput
            ref={ref}
            style={[styles.input, style]}
            placeholderTextColor={Colors.textSubtle}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            {...props}
          />
          {rightElement}
        </View>
        {error && <Text style={styles.inputError}>{error}</Text>}
      </View>
    );
  }
);

// ─────────────────────────────────────────────────────────────────────────────
// AmountInput — numeric with currency prefix
// ─────────────────────────────────────────────────────────────────────────────

interface AmountInputProps {
  label?: string;
  value: string;
  onChangeText: (text: string) => void;
  currencySymbol: string;
  onCurrencyPress?: () => void;
  error?: string;
  containerStyle?: ViewStyle;
}

export function AmountInput({
  label,
  value,
  onChangeText,
  currencySymbol,
  onCurrencyPress,
  error,
  containerStyle,
}: AmountInputProps) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={[styles.inputContainer, containerStyle]}>
      {label && <Text style={styles.inputLabel}>{label}</Text>}
      <View style={[styles.inputWrapper, focused && styles.inputWrapperFocused, error && styles.inputWrapperError]}>
        <TouchableOpacity
          onPress={onCurrencyPress}
          style={styles.currencyBadge}
          disabled={!onCurrencyPress}
          activeOpacity={onCurrencyPress ? 0.7 : 1}
        >
          <Text style={styles.currencyBadgeText}>{currencySymbol}</Text>
          {onCurrencyPress && <Text style={styles.currencyChevron}>▾</Text>}
        </TouchableOpacity>
        <TextInput
          style={[styles.input, styles.amountInput]}
          value={value}
          onChangeText={onChangeText}
          keyboardType="decimal-pad"
          placeholder="0.00"
          placeholderTextColor={Colors.textSubtle}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
        />
      </View>
      {error && <Text style={styles.inputError}>{error}</Text>}
    </View>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// SearchInput — with clear button
// ─────────────────────────────────────────────────────────────────────────────

interface SearchInputProps {
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  containerStyle?: ViewStyle;
}

export function SearchInput({
  value,
  onChangeText,
  placeholder = 'Search...',
  containerStyle,
}: SearchInputProps) {
  return (
    <View style={[styles.searchWrapper, containerStyle]}>
      <Text style={styles.searchIcon}>⌕</Text>
      <TextInput
        style={styles.searchInput}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={Colors.textSubtle}
        returnKeyType="search"
        clearButtonMode="while-editing"
      />
      {value.length > 0 && (
        <TouchableOpacity
          onPress={() => onChangeText('')}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Text style={styles.clearIcon}>✕</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  inputContainer: {
    gap: Spacing.xs,
  },
  inputLabel: {
    ...Typography.micro,
    color: Colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceElevated,
    borderRadius: Radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.border,
    minHeight: 52,
    paddingHorizontal: Spacing.md,
    gap: Spacing.sm,
  },
  inputWrapperFocused: {
    borderColor: Colors.borderStrong,
  },
  inputWrapperError: {
    borderColor: Colors.negative,
  },
  input: {
    flex: 1,
    ...Typography.body,
    color: Colors.textPrimary,
    paddingVertical: Spacing.md,
  },
  inputError: {
    ...Typography.caption,
    color: Colors.negative,
  },
  // Amount input
  currencyBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingRight: Spacing.sm,
    borderRightWidth: StyleSheet.hairlineWidth,
    borderRightColor: Colors.border,
  },
  currencyBadgeText: {
    ...Typography.body,
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  currencyChevron: {
    color: Colors.textMuted,
    fontSize: 12,
  },
  amountInput: {
    ...Typography.amount,
    fontSize: 22,
    fontWeight: '600',
  },
  // Search
  searchWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.border,
    paddingHorizontal: Spacing.md,
    height: 44,
    gap: Spacing.sm,
  },
  searchIcon: {
    color: Colors.textMuted,
    fontSize: 18,
    transform: [{ scaleX: -1 }],
  },
  searchInput: {
    flex: 1,
    ...Typography.body,
    color: Colors.textPrimary,
  },
  clearIcon: {
    color: Colors.textMuted,
    fontSize: 14,
  },
});
