import React, { useState, useCallback, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  RefreshControl,
  Alert,
  Modal,
  FlatList,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import { Colors, Spacing, Typography, Radius } from '../../theme';
import { useContactBalance, useContactTransactions } from '../../hooks/useTransactions';
import { useContacts } from '../../hooks/useContacts';
import { useAutoRefresh } from '../../hooks/useAutoRefresh';
import { Avatar, SegmentedControl } from '../../components/ui/ContactRow';
import { TransactionRow } from '../../components/ui/TransactionRow';
import { AttachmentViewer } from '../../components/ui/AttachmentViewer';
import { ObsidianButton, SecondaryButton, ChipButton } from '../../components/ui/Buttons';
import { generateContactStatement } from '../../utils/pdf';
import { FadeSlideIn } from '../../components/ui/Animated';
import { ConfirmationModal, LoadingState } from '../../components/ui/Feedback';
import { PersonDetailsSkeleton, TransactionRowSkeleton } from '../../components/ui/SkeletonLoader';
import { formatDueDate, isDateOverdue } from '../../utils/dates';
import { useAppStore } from '../../store/appStore';
import type { RootNavProp, PersonDetailsRouteProp } from '../../navigation/types';
import type { CurrencyBalance } from '../../db/types';

// ─────────────────────────────────────────────────────────────────────────────
// Balance card for one currency
// ─────────────────────────────────────────────────────────────────────────────

function CurrencyBalanceCard({
  balance,
  onRecordPayment,
}: {
  balance: CurrencyBalance;
  onRecordPayment: () => void;
}) {
  const sym = balance.currency.symbol;
  const dec = balance.currency.decimalPlaces;
  const isReceivable = balance.receivable >= balance.payable;
  const netAmount = isReceivable ? balance.receivable : balance.payable;
  const direction = isReceivable ? 'YOU WILL RECEIVE' : 'YOU WILL PAY';

  const fmt = (n: number) =>
    n.toLocaleString('en-US', {
      minimumFractionDigits: dec,
      maximumFractionDigits: dec,
    });

  const isSettled = balance.receivable === 0 && balance.payable === 0;

  const cardAccessibilityLabel = isSettled
    ? `${balance.currency.code} — Settled`
    : `${balance.currency.code} — ${direction} ${sym} ${fmt(netAmount)}${balance.isOverpaid ? ', overpaid' : ''}`;

  return (
    <View
      style={styles.currencyCard}
      accessible={true}
      accessibilityLabel={cardAccessibilityLabel}
      accessibilityRole="summary"
    >
      <View style={styles.currencyHeader}>
        <Text style={styles.currencyCode}>{balance.currency.code}</Text>
        {balance.isOverpaid && (
          <View style={styles.overpaidBadge}>
            <Text style={styles.overpaidText}>OVERPAID</Text>
          </View>
        )}
      </View>

      <Text style={styles.directionLabel}>{direction}</Text>

      <Text
        style={[
          styles.netAmount,
          isSettled
            ? { color: Colors.textMuted }
            : isReceivable
            ? { color: Colors.positive }
            : { color: Colors.negative },
        ]}
      >
        {sym} {fmt(netAmount)}
      </Text>

      {/* Breakdown */}
      {(balance.totalReceivable > 0 || balance.totalPayable > 0) && (
        <View style={styles.breakdown}>
          {balance.totalReceivable > 0 && (
            <>
              <View style={styles.breakdownRow}>
                <Text style={styles.breakdownLabel}>Original</Text>
                <Text style={styles.breakdownValue}>
                  {sym} {fmt(balance.totalReceivable)}
                </Text>
              </View>
              <View style={styles.breakdownRow}>
                <Text style={styles.breakdownLabel}>Paid</Text>
                <Text style={[styles.breakdownValue, { color: Colors.positive }]}>
                  {sym} {fmt(balance.totalPaidReceived)}
                </Text>
              </View>
              <View style={[styles.breakdownRow, styles.breakdownTotal]}>
                <Text style={styles.breakdownLabel}>Remaining</Text>
                <Text style={[styles.breakdownValue, { color: Colors.textPrimary, fontWeight: '600' }]}>
                  {sym} {fmt(balance.receivable)}
                </Text>
              </View>
            </>
          )}
          {balance.totalPayable > 0 && (
            <>
              <View style={styles.breakdownRow}>
                <Text style={styles.breakdownLabel}>You Owe</Text>
                <Text style={styles.breakdownValue}>
                  {sym} {fmt(balance.totalPayable)}
                </Text>
              </View>
              <View style={styles.breakdownRow}>
                <Text style={styles.breakdownLabel}>You Paid</Text>
                <Text style={[styles.breakdownValue, { color: Colors.positive }]}>
                  {sym} {fmt(balance.totalPaidMade)}
                </Text>
              </View>
              <View style={[styles.breakdownRow, styles.breakdownTotal]}>
                <Text style={styles.breakdownLabel}>Remaining</Text>
                <Text style={[styles.breakdownValue, { color: Colors.textPrimary, fontWeight: '600' }]}>
                  {sym} {fmt(balance.payable)}
                </Text>
              </View>
            </>
          )}
        </View>
      )}

      {!isSettled && (
        <TouchableOpacity style={styles.recordPaymentBtn} onPress={onRecordPayment} activeOpacity={0.75}>
          <Text style={styles.recordPaymentText}>Record Payment</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Person Details Screen
// ─────────────────────────────────────────────────────────────────────────────

export default function PersonDetailsScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<RootNavProp>();
  const route = useRoute<PersonDetailsRouteProp>();
  const { contactId } = route.params;

  const { contacts } = useContacts();
  const { balances, loading: balanceLoading, reload: reloadBalance } = useContactBalance(contactId);
  const { transactions, loading: txLoading, reload: reloadTx } = useContactTransactions(contactId);
  const { currencies } = useAppStore();

  const contact = contacts.find((c) => c.id === contactId) ?? null;

  const [archiveModalVisible, setArchiveModalVisible] = useState(false);
  const [pdfLoading, setPdfLoading] = useState(false);
  const [currencyModalVisible, setCurrencyModalVisible] = useState(false);
  const pdfInProgress = useRef(false);

  const handleExportStatement = useCallback(async () => {
    // If multiple currencies exist, let user pick which one
    if (balances.length > 1) {
      setCurrencyModalVisible(true);
      return;
    }
    // Single currency — export directly
    const currencyId = balances[0]?.currency.id;
    if (!currencyId) {
      Alert.alert('No Data', 'No transactions to export for this person.');
      return;
    }
    await doExportStatement(currencyId);
  }, [balances]);

  const doExportStatement = useCallback(async (currencyId: string) => {
    if (pdfInProgress.current) return;
    pdfInProgress.current = true;
    try {
      setPdfLoading(true);
      await generateContactStatement(contactId, currencyId);
    } catch (e) {
      const msg = e instanceof Error ? e.message : '';
      if (!msg.includes('cancel') && !msg.includes('dismissed')) {
        Alert.alert('Export Failed', msg || 'Could not generate PDF.');
      }
    } finally {
      setPdfLoading(false);
      pdfInProgress.current = false;
    }
  }, [contactId]);

  const reload = useCallback(async () => {
    await Promise.all([reloadBalance(), reloadTx()]);
  }, [reloadBalance, reloadTx]);

  useAutoRefresh(reload, 3000);

  if (!contact) {
    return <PersonDetailsSkeleton />;
  }

  const primaryBalance = balances[0] ?? null;

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 16 }}
        >
          <Text style={styles.backArrow}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={1}>{contact.name}</Text>
        <TouchableOpacity
          onPress={() => navigation.navigate('EditContact', { contactId })}
          hitSlop={{ top: 8, bottom: 8, left: 16, right: 8 }}
        >
          <Text style={styles.editBtn}>Edit</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: insets.bottom + Spacing.xl }}
        refreshControl={
          <RefreshControl
            refreshing={false}
            onRefresh={reload}
            tintColor={Colors.textMuted}
          />
        }
      >
        {/* Profile */}
        <View style={styles.profileSection}>
          <Avatar name={contact.name} size={64} />
          <View style={styles.profileInfo}>
            <Text style={styles.profileName}>{contact.name}</Text>
            <Text style={styles.profileCategory}>
              {contact.category.charAt(0) + contact.category.slice(1).toLowerCase()}
            </Text>
            {contact.phone && (
              <Text style={styles.profilePhone}>{contact.phone}</Text>
            )}
          </View>
        </View>

        {/* Balance cards per currency */}
        {balanceLoading ? (
          <View style={styles.balancesSection}>
            {[0, 1].map((i) => (
              <View key={i} style={styles.currencyCard}>
                <TransactionRowSkeleton />
              </View>
            ))}
          </View>
        ) : balances.length === 0 ? (
          <View style={styles.noBalanceSection}>
            <Text style={styles.noBalanceText}>No transactions yet</Text>
          </View>
        ) : (
          <View style={styles.balancesSection}>
            {balances.map((balance, idx) => (
              <FadeSlideIn key={balance.currency.id} delay={idx * 60} duration={280}>
                <CurrencyBalanceCard
                  balance={balance}
                  onRecordPayment={() =>
                    navigation.navigate('RecordPayment', {
                      contactId,
                      currencyId: balance.currency.id,
                      direction: balance.receivable >= balance.payable ? 'RECEIVED' : 'MADE',
                      remainingBalance:
                        balance.receivable >= balance.payable
                          ? balance.receivable
                          : balance.payable,
                    })
                  }
                />
              </FadeSlideIn>
            ))}
          </View>
        )}

        {/* Action buttons */}
        <View style={styles.actionsSection}>
          <ObsidianButton
            label="+ Add Transaction"
            onPress={() => navigation.navigate('AddTransaction', { contactId })}
          />
          <View style={styles.actionRow}>
            <SecondaryButton
              label="Send Reminder"
              onPress={() => navigation.navigate('SendReminder', { contactId })}
              style={styles.actionHalf}
            />
            <SecondaryButton
              label={pdfLoading ? 'Generating…' : 'Export Statement'}
              onPress={handleExportStatement}
              disabled={pdfLoading || balances.length === 0}
              style={styles.actionHalf}
            />
          </View>
          <SecondaryButton
            label="Archive Contact"
            onPress={() => setArchiveModalVisible(true)}
          />
        </View>

        {/* Currency picker for multi-currency PDF export */}
        <Modal
          visible={currencyModalVisible}
          transparent
          animationType="slide"
          statusBarTranslucent
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalSheet}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Export Statement</Text>
                <TouchableOpacity onPress={() => setCurrencyModalVisible(false)}>
                  <Text style={styles.modalClose}>Cancel</Text>
                </TouchableOpacity>
              </View>
              <Text style={styles.modalHint}>Select currency to export:</Text>
              {balances.map((b) => (
                <TouchableOpacity
                  key={b.currency.id}
                  style={styles.modalRow}
                  onPress={() => {
                    setCurrencyModalVisible(false);
                    doExportStatement(b.currency.id);
                  }}
                  activeOpacity={0.7}
                >
                  <Text style={styles.modalRowCode}>{b.currency.code}</Text>
                  <Text style={styles.modalRowName}>{b.currency.name}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </Modal>

        {/* Transaction history */}
        <View style={styles.historySection}>
          <Text style={styles.historyTitle}>Transaction History</Text>
          {txLoading ? (
            <LoadingState />
          ) : transactions.length === 0 ? (
            <Text style={styles.noTxText}>No transactions recorded</Text>
          ) : (
            transactions.map((tx, idx) => (
              <React.Fragment key={tx.id}>
                <TransactionRow
                  transaction={tx}
                  onPress={() => navigation.navigate('EditTransaction', { transactionId: tx.id })}
                />
                {/* Show attachment if present */}
                {tx.attachment_uri && tx.attachment_name && tx.attachment_type && (
                  <View style={styles.attachmentInHistory}>
                    <AttachmentViewer
                      uri={tx.attachment_uri}
                      name={tx.attachment_name}
                      type={tx.attachment_type as 'image' | 'pdf'}
                      size={tx.attachment_size ?? 0}
                    />
                  </View>
                )}
                {idx < transactions.length - 1 && (
                  <View style={styles.txDivider} />
                )}
              </React.Fragment>
            ))
          )}
        </View>
      </ScrollView>

      <ConfirmationModal
        visible={archiveModalVisible}
        title="Archive Person"
        message={`Archive ${contact.name}? They will no longer appear in your main lists but their data will be preserved.`}
        confirmLabel="Archive"
        onConfirm={() => {
          setArchiveModalVisible(false);
          navigation.goBack();
        }}
        onCancel={() => setArchiveModalVisible(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.screen,
    paddingVertical: Spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.border,
  },
  backArrow: { fontSize: 22, color: Colors.textPrimary, width: 40 },
  headerTitle: { flex: 1, ...Typography.section, color: Colors.textPrimary, textAlign: 'center' },
  editBtn: { ...Typography.body, color: Colors.textSecondary, width: 40, textAlign: 'right' },
  // Profile
  profileSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.base,
    paddingHorizontal: Spacing.screen,
    paddingVertical: Spacing.lg,
  },
  profileInfo: { flex: 1, gap: 3 },
  profileName: { ...Typography.heading, color: Colors.textPrimary },
  profileCategory: { ...Typography.secondary, color: Colors.textMuted },
  profilePhone: { ...Typography.caption, color: Colors.textSubtle },
  // Balances
  balancesSection: { paddingHorizontal: Spacing.screen, gap: Spacing.md },
  currencyCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.border,
    padding: Spacing.base,
    gap: Spacing.sm,
  },
  currencyHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  currencyCode: { ...Typography.label, color: Colors.textMuted, textTransform: 'uppercase', letterSpacing: 1 },
  overpaidBadge: {
    backgroundColor: Colors.positiveSubtle,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: Radius.sm,
  },
  overpaidText: { ...Typography.micro, color: Colors.positive, fontWeight: '700' },
  directionLabel: { ...Typography.micro, color: Colors.textMuted, textTransform: 'uppercase', letterSpacing: 0.6 },
  netAmount: { fontSize: 28, fontWeight: '700', letterSpacing: -0.3 },
  breakdown: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Colors.border,
    paddingTop: Spacing.md,
    gap: Spacing.xs,
  },
  breakdownRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  breakdownTotal: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Colors.border,
    paddingTop: Spacing.xs,
    marginTop: Spacing.xs,
  },
  breakdownLabel: { ...Typography.secondary, color: Colors.textMuted },
  breakdownValue: { ...Typography.secondary, color: Colors.textSecondary },
  recordPaymentBtn: {
    marginTop: Spacing.sm,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.borderStrong,
    borderRadius: Radius.md,
    paddingVertical: Spacing.sm + 2,
    alignItems: 'center',
  },
  recordPaymentText: { ...Typography.secondary, color: Colors.textPrimary, fontWeight: '600' },
  // No balance
  noBalanceSection: { padding: Spacing.xl, alignItems: 'center' },
  noBalanceText: { ...Typography.secondary, color: Colors.textMuted },
  // Actions
  actionsSection: { paddingHorizontal: Spacing.screen, paddingVertical: Spacing.lg, gap: Spacing.sm },
  actionRow: { flexDirection: 'row', gap: Spacing.sm },
  actionHalf: { flex: 1 },
  // Modal
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.65)', justifyContent: 'flex-end' },
  modalSheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.border,
    paddingBottom: 32,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: Spacing.base,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.border,
  },
  modalTitle: { ...Typography.section, color: Colors.textPrimary },
  modalClose: { ...Typography.body, color: Colors.textSecondary },
  modalHint: { ...Typography.caption, color: Colors.textMuted, paddingHorizontal: Spacing.base, paddingTop: Spacing.md, paddingBottom: Spacing.xs },
  modalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.base,
    paddingVertical: Spacing.md,
    gap: Spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.border,
    minHeight: 52,
  },
  modalRowCode: { ...Typography.body, color: Colors.textPrimary, fontWeight: '600', width: 48 },
  modalRowName: { ...Typography.body, color: Colors.textSecondary, flex: 1 },
  // History
  historySection: {
    paddingTop: Spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Colors.border,
  },
  historyTitle: {
    ...Typography.caption,
    color: Colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    paddingHorizontal: Spacing.screen,
    marginBottom: Spacing.sm,
    fontWeight: '600',
  },
  noTxText: { ...Typography.secondary, color: Colors.textMuted, paddingHorizontal: Spacing.screen },
  txDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: Colors.border,
    marginHorizontal: Spacing.screen,
  },
  attachmentInHistory: {
    paddingHorizontal: Spacing.screen,
    paddingBottom: Spacing.md,
  },
});
