import React from 'react';
import {
  View,
  Text,
  Modal,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Colors, Typography, Spacing, Radius } from '../../theme';
import { ObsidianButton, SecondaryButton } from './Buttons';

// ─────────────────────────────────────────────────────────────────────────────
// EmptyState
// ─────────────────────────────────────────────────────────────────────────────

interface EmptyStateProps {
  glyph?: string;
  iconName?: React.ComponentProps<typeof Feather>['name'];
  title: string;
  subtitle?: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({
  glyph,
  iconName = 'inbox',
  title,
  subtitle,
  actionLabel,
  onAction,
}: EmptyStateProps) {
  return (
    <View style={styles.emptyContainer}>
      {glyph ? (
        <Text style={styles.emptyGlyph}>{glyph}</Text>
      ) : (
        <Feather name={iconName} size={36} color={Colors.textSubtle} style={styles.emptyIcon} />
      )}
      <Text style={styles.emptyTitle}>{title}</Text>
      {subtitle && <Text style={styles.emptySubtitle}>{subtitle}</Text>}
      {actionLabel && onAction && (
        <ObsidianButton
          label={actionLabel}
          onPress={onAction}
          style={styles.emptyAction}
        />
      )}
    </View>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// LoadingState
// ─────────────────────────────────────────────────────────────────────────────

export function LoadingState({ message }: { message?: string }) {
  return (
    <View style={styles.loadingContainer}>
      <ActivityIndicator color={Colors.textSecondary} size="small" />
      {message && <Text style={styles.loadingText}>{message}</Text>}
    </View>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// ConfirmationModal — always require explicit confirmation for destructive acts
// ─────────────────────────────────────────────────────────────────────────────

interface ConfirmationModalProps {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmationModal({
  visible,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive = false,
  onConfirm,
  onCancel,
}: ConfirmationModalProps) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContainer}>
          <Text style={styles.modalTitle}>{title}</Text>
          <Text style={styles.modalMessage}>{message}</Text>
          <View style={styles.modalActions}>
            <SecondaryButton
              label={cancelLabel}
              onPress={onCancel}
              style={styles.modalCancel}
            />
            <ObsidianButton
              label={confirmLabel}
              onPress={onConfirm}
              destructive={destructive}
              style={styles.modalConfirm}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// ScreenHeader — consistent header for stack screens
// ─────────────────────────────────────────────────────────────────────────────

interface ScreenHeaderProps {
  title: string;
  onBack?: () => void;
  rightAction?: { label: string; onPress: () => void };
}

export function ScreenHeader({ title, onBack, rightAction }: ScreenHeaderProps) {
  return (
    <View style={styles.header}>
      <TouchableOpacity
        onPress={onBack}
        style={styles.headerBack}
        hitSlop={{ top: 8, bottom: 8, left: 8, right: 16 }}
      >
        <Text style={styles.headerBackArrow}>←</Text>
      </TouchableOpacity>
      <Text style={styles.headerTitle} numberOfLines={1}>{title}</Text>
      {rightAction ? (
        <TouchableOpacity
          onPress={rightAction.onPress}
          style={styles.headerRight}
          hitSlop={{ top: 8, bottom: 8, left: 16, right: 8 }}
        >
          <Text style={styles.headerRightLabel}>{rightAction.label}</Text>
        </TouchableOpacity>
      ) : (
        <View style={styles.headerRight} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  // EmptyState
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xxxl,
    gap: Spacing.md,
  },
  emptyGlyph: {
    fontSize: 36,
    color: Colors.textSubtle,
    marginBottom: Spacing.sm,
  },
  emptyIcon: {
    marginBottom: Spacing.sm,
  },
  emptyTitle: {
    ...Typography.section,
    color: Colors.textPrimary,
    textAlign: 'center',
  },
  emptySubtitle: {
    ...Typography.secondary,
    color: Colors.textMuted,
    textAlign: 'center',
    lineHeight: 22,
  },
  emptyAction: {
    marginTop: Spacing.base,
    minWidth: 180,
  },
  // LoadingState
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.md,
    padding: Spacing.xxxl,
  },
  loadingText: {
    ...Typography.secondary,
    color: Colors.textMuted,
  },
  // ConfirmationModal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xl,
  },
  modalContainer: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.xl,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.border,
    padding: Spacing.xl,
    width: '100%',
    gap: Spacing.base,
  },
  modalTitle: {
    ...Typography.section,
    color: Colors.textPrimary,
  },
  modalMessage: {
    ...Typography.body,
    color: Colors.textSecondary,
    lineHeight: 24,
  },
  modalActions: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginTop: Spacing.sm,
  },
  modalCancel: {
    flex: 1,
  },
  modalConfirm: {
    flex: 1,
  },
  // ScreenHeader
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.screen,
    paddingVertical: Spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.border,
  },
  headerBack: {
    width: 40,
  },
  headerBackArrow: {
    fontSize: 22,
    color: Colors.textPrimary,
  },
  headerTitle: {
    flex: 1,
    ...Typography.section,
    color: Colors.textPrimary,
    textAlign: 'center',
  },
  headerRight: {
    width: 40,
    alignItems: 'flex-end',
  },
  headerRightLabel: {
    ...Typography.body,
    color: Colors.textSecondary,
  },
});
