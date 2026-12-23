import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import { Feather } from '@expo/vector-icons';
import { Colors, Spacing, Typography, Radius } from '../../theme';
import { ObsidianButton } from '../../components/ui/Buttons';
import { ObsidianInput, AmountInput } from '../../components/ui/Inputs';
import { SegmentedControl } from '../../components/ui/ContactRow';
import { DatePicker, OptionalDatePicker } from '../../components/ui/DatePicker';
import { ConfirmationModal, LoadingState } from '../../components/ui/Feedback';
import { getTransactionById, updateTransaction, softDeleteTransaction } from '../../db/queries/transactions';
import { parseAmount } from '../../utils/calculations';
import { useAppStore } from '../../store/appStore';
import * as Haptics from '../../utils/haptics';
import type { RootNavProp } from '../../navigation/types';
import type { RouteProp } from '@react-navigation/native';
import type { RootStackParamList } from '../../navigation/types';
import type { TransactionType } from '../../db/types';

type EditTransactionRouteProp = RouteProp<RootStackParamList, 'EditTransaction'>;

export default function EditTransactionScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<RootNavProp>();
  const route = useRoute<EditTransactionRouteProp>();
  const { transactionId } = route.params;
  const { currencies } = useAppStore();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);

  // Form state — pre-populated from DB
  const [contactName, setContactName] = useState('');
  const [txType, setTxType] = useState<'RECEIVABLE' | 'PAYABLE'>('RECEIVABLE');
  const [amount, setAmount] = useState('');
  const [currencySymbol, setCurrencySymbol] = useState('AED');
  const [currencyDecimalPlaces, setCurrencyDecimalPlaces] = useState(2);
  const [description, setDescription] = useState('');
  const [txDate, setTxDate] = useState(new Date());
  const [dueDate, setDueDate] = useState<Date | null>(null);
  const [isPaymentType, setIsPaymentType] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const tx = await getTransactionById(transactionId);
        if (!tx) { navigation.goBack(); return; }

        setContactName(tx.contact_name);
        setDescription(tx.description ?? '');
        setTxDate(new Date(tx.transaction_date));
        setDueDate(tx.due_date ? new Date(tx.due_date) : null);
        setCurrencySymbol(tx.currency_symbol);
        setCurrencyDecimalPlaces(tx.currency_decimal_places);
        setAmount(tx.amount.toFixed(tx.currency_decimal_places));

        const isPayment = tx.transaction_type === 'PAYMENT_RECEIVED' || tx.transaction_type === 'PAYMENT_MADE';
        setIsPaymentType(isPayment);

        if (!isPayment) {
          setTxType(tx.transaction_type as 'RECEIVABLE' | 'PAYABLE');
        }
      } finally {
        setLoading(false);
      }
    })();
  }, [transactionId, navigation]);

  const parsedAmount = parseAmount(amount);
  const amountError = amount && parsedAmount === null ? 'Enter a valid amount' : null;
  const canSave = !!parsedAmount && !saving;

  const handleSave = useCallback(async () => {
    if (!parsedAmount) return;
    await Haptics.tapHeavy();
    try {
      setSaving(true);
      await updateTransaction(transactionId, {
        transactionType: isPaymentType ? undefined : txType,
        amount: parsedAmount,
        description: description.trim() || null,
        transactionDate: txDate,
        dueDate: isPaymentType ? undefined : dueDate,
      });
      await Haptics.success();
      navigation.goBack();
    } catch (e) {
      await Haptics.error();
      Alert.alert('Save Failed', e instanceof Error ? e.message : 'Could not update transaction.');
    } finally {
      setSaving(false);
    }
  }, [parsedAmount, transactionId, isPaymentType, txType, description, txDate, dueDate, navigation]);

  const handleDelete = useCallback(async () => {
    setDeleteModalVisible(false);
    try {
      await softDeleteTransaction(transactionId);
      await Haptics.error();
      navigation.goBack();
    } catch {
      Alert.alert('Delete Failed', 'Could not delete this transaction.');
    }
  }, [transactionId, navigation]);

  if (loading) return <LoadingState message="Loading transaction…" />;

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={[styles.inner, { paddingTop: insets.top }]}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 16 }}
          >
            <Text style={styles.cancelBtn}>Cancel</Text>
          </TouchableOpacity>
          <Text style={styles.title}>Edit Transaction</Text>
          <TouchableOpacity
            onPress={() => setDeleteModalVisible(true)}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            accessibilityLabel="Delete transaction"
          >
            <Feather name="trash-2" size={18} color={Colors.negative} />
          </TouchableOpacity>
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 48 }]}
        >
          {/* Contact (read-only) */}
          <View style={styles.field}>
            <Text style={styles.fieldLabel}>PERSON</Text>
            <View style={styles.readOnlyField}>
              <Feather name="user" size={14} color={Colors.textMuted} />
              <Text style={styles.readOnlyText}>{contactName}</Text>
              <Text style={styles.readOnlyHint}>Read-only</Text>
            </View>
          </View>

          {/* Type (only for RECEIVABLE/PAYABLE — payments are fixed) */}
          {!isPaymentType && (
            <View style={styles.field}>
              <Text style={styles.fieldLabel}>TYPE</Text>
              <SegmentedControl
                options={[
                  { label: 'You Will Receive', value: 'RECEIVABLE' },
                  { label: 'You Will Pay', value: 'PAYABLE' },
                ]}
                selected={txType}
                onChange={(v) => setTxType(v as 'RECEIVABLE' | 'PAYABLE')}
              />
            </View>
          )}

          {/* Amount */}
          <View style={styles.field}>
            <AmountInput
              label="AMOUNT"
              value={amount}
              onChangeText={setAmount}
              currencySymbol={currencySymbol}
              error={amountError ?? undefined}
            />
          </View>

          {/* Description */}
          <View style={styles.field}>
            <ObsidianInput
              label="DESCRIPTION"
              value={description}
              onChangeText={setDescription}
              placeholder="What was this for?"
              returnKeyType="done"
            />
          </View>

          {/* Date */}
          <View style={styles.field}>
            <DatePicker
              label="TRANSACTION DATE"
              value={txDate}
              onChange={setTxDate}
              maximumDate={new Date()}
            />
          </View>

          {/* Due date (only for receivable/payable) */}
          {!isPaymentType && (
            <View style={styles.field}>
              <OptionalDatePicker
                label="DUE DATE (OPTIONAL)"
                value={dueDate}
                onChange={setDueDate}
              />
            </View>
          )}

          {/* Warning for payment edits */}
          {isPaymentType && (
            <View style={styles.infoBox}>
              <Feather name="info" size={14} color={Colors.textMuted} />
              <Text style={styles.infoText}>
                Payment type cannot be changed. Only the amount, description, and date are editable.
              </Text>
            </View>
          )}

          <ObsidianButton
            label="Save Changes"
            onPress={handleSave}
            loading={saving}
            disabled={!canSave}
            style={styles.saveBtn}
          />
        </ScrollView>
      </View>

      <ConfirmationModal
        visible={deleteModalVisible}
        title="Delete Transaction"
        message="This transaction will be removed from your ledger. The balance will be recalculated automatically."
        confirmLabel="Delete"
        cancelLabel="Cancel"
        destructive
        onConfirm={handleDelete}
        onCancel={() => setDeleteModalVisible(false)}
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.background },
  inner: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.screen,
    paddingVertical: Spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.border,
  },
  cancelBtn: { ...Typography.body, color: Colors.textSecondary, minWidth: 60 },
  title: { ...Typography.section, color: Colors.textPrimary },
  content: { padding: Spacing.screen, gap: Spacing.lg },
  field: { gap: Spacing.xs },
  fieldLabel: {
    ...Typography.micro,
    color: Colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    fontWeight: '600',
  },
  readOnlyField: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.border,
    paddingHorizontal: Spacing.md,
    height: 52,
  },
  readOnlyText: { ...Typography.body, color: Colors.textSecondary, flex: 1 },
  readOnlyHint: { ...Typography.caption, color: Colors.textSubtle },
  infoBox: {
    flexDirection: 'row',
    gap: Spacing.sm,
    alignItems: 'flex-start',
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    padding: Spacing.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.border,
  },
  infoText: { ...Typography.caption, color: Colors.textMuted, flex: 1, lineHeight: 18 },
  saveBtn: { marginTop: Spacing.sm },
});
