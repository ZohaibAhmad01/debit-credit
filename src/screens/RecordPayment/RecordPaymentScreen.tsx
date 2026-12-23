import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import { Feather } from '@expo/vector-icons';
import { Colors, Spacing, Typography, Radius } from '../../theme';
import { ObsidianButton } from '../../components/ui/Buttons';
import { AmountInput, ObsidianInput } from '../../components/ui/Inputs';
import { DatePicker } from '../../components/ui/DatePicker';
import { AttachmentPicker, type AttachmentFile } from '../../components/ui/AttachmentPicker';
import { useAddTransaction } from '../../hooks/useTransactions';
import { useAppStore } from '../../store/appStore';
import { parseAmount } from '../../utils/calculations';
import * as Haptics from '../../utils/haptics';
import type { RootNavProp, RecordPaymentRouteProp } from '../../navigation/types';

export default function RecordPaymentScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<RootNavProp>();
  const route = useRoute<RecordPaymentRouteProp>();
  const { contactId, currencyId, direction, remainingBalance } = route.params;

  const { currencies } = useAppStore();
  const { addPayment, submitting, error } = useAddTransaction();

  const currency = currencies.find((c) => c.id === currencyId) ?? currencies[0];
  const dec = currency?.decimalPlaces ?? 2;
  const sym = currency?.symbol ?? 'AED';

  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [paymentDate, setPaymentDate] = useState(new Date());
  const [attachment, setAttachment] = useState<AttachmentFile | null>(null);

  const parsedAmount = parseAmount(amount);
  const amountError = amount && parsedAmount === null ? 'Enter a valid amount' : null;
  const canSubmit = !!parsedAmount && !submitting;
  const isOverpayment = parsedAmount !== null && parsedAmount > remainingBalance;
  const newBalance = parsedAmount ? Math.max(0, remainingBalance - parsedAmount) : null;

  // Fire warning haptic once when overpayment threshold is first crossed
  const wasOverpayment = React.useRef(false);
  React.useEffect(() => {
    if (isOverpayment && !wasOverpayment.current) {
      Haptics.warning();
      wasOverpayment.current = true;
    } else if (!isOverpayment) {
      wasOverpayment.current = false;
    }
  }, [isOverpayment]);

  const fmt = (n: number) =>
    n.toLocaleString('en-US', {
      minimumFractionDigits: dec,
      maximumFractionDigits: dec,
    });

  const handleSave = useCallback(async () => {
    if (!parsedAmount) return;
    await Haptics.tapHeavy();
    const success = await addPayment({
      contactId,
      currencyId,
      amount: parsedAmount,
      paymentDirection: direction,
      paymentDate,
      note: note.trim() || null,
      attachment: attachment
        ? { uri: attachment.uri, name: attachment.name, type: attachment.type, size: attachment.size }
        : null,
    });
    if (success) {
      await Haptics.success();
      navigation.goBack();
    } else {
      await Haptics.error();
    }
  }, [addPayment, contactId, currencyId, parsedAmount, direction, paymentDate, note, attachment, navigation]);

  const directionLabel =
    direction === 'RECEIVED' ? 'Record Payment Received' : 'Record Payment Made';
  const directionHint =
    direction === 'RECEIVED'
      ? 'They paid you — reduces what they owe you'
      : 'You paid them — reduces what you owe them';

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 16 }}
        >
          <Text style={styles.cancelBtn}>Cancel</Text>
        </TouchableOpacity>
        <Text style={styles.title} numberOfLines={1}>{directionLabel}</Text>
        <View style={{ width: 60 }} />
      </View>

      <ScrollView
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 48 }]}
      >
        {/* Current balance summary */}
        <View style={styles.summaryCard}>
          <View style={styles.summaryRow}>
            <Feather
              name={direction === 'RECEIVED' ? 'arrow-down-circle' : 'arrow-up-circle'}
              size={20}
              color={direction === 'RECEIVED' ? Colors.positive : Colors.negative}
            />
            <View style={{ flex: 1 }}>
              <Text style={styles.summaryLabel}>CURRENT REMAINING</Text>
              <Text style={styles.summaryAmount}>{sym} {fmt(remainingBalance)}</Text>
            </View>
          </View>
          <Text style={styles.summaryHint}>{directionHint}</Text>
        </View>

        {/* Amount */}
        <View style={styles.field}>
          <AmountInput
            label="AMOUNT PAID"
            value={amount}
            onChangeText={setAmount}
            currencySymbol={sym}
            error={amountError ?? undefined}
          />
        </View>

        {/* Quick fill */}
        <View style={styles.quickFill}>
          <Text style={styles.quickFillLabel}>Quick fill:</Text>
          <TouchableOpacity
            style={styles.quickBtn}
            onPress={() => setAmount(remainingBalance.toFixed(dec))}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Text style={styles.quickBtnText}>Full amount</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.quickBtn}
            onPress={() => setAmount((remainingBalance / 2).toFixed(dec))}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Text style={styles.quickBtnText}>Half</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.quickBtn}
            onPress={() => setAmount((remainingBalance / 4).toFixed(dec))}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Text style={styles.quickBtnText}>Quarter</Text>
          </TouchableOpacity>
        </View>

        {/* Overpayment warning */}
        {isOverpayment && (
          <View style={styles.overpaymentCard}>
            <Feather name="alert-triangle" size={16} color={Colors.warning} />
            <View style={{ flex: 1 }}>
              <Text style={styles.overpaymentTitle}>Overpayment</Text>
              <Text style={styles.overpaymentText}>
                Exceeds remaining by {sym} {fmt(parsedAmount! - remainingBalance)}.
                A credit balance will be recorded.
              </Text>
            </View>
          </View>
        )}

        {/* New balance preview */}
        {newBalance !== null && !isOverpayment && (
          <View style={styles.previewCard}>
            <Text style={styles.previewLabel}>New remaining balance</Text>
            <Text style={[
              styles.previewAmount,
              { color: newBalance === 0 ? Colors.positive : Colors.textPrimary },
            ]}>
              {sym} {fmt(newBalance)}
              {newBalance === 0 ? '  ✓ Settled' : ''}
            </Text>
          </View>
        )}

        {/* Payment date — now changeable */}
        <DatePicker
          label="PAYMENT DATE"
          value={paymentDate}
          onChange={setPaymentDate}
          maximumDate={new Date()}
        />

        {/* Note */}
        <View style={styles.field}>
          <ObsidianInput
            label="NOTE (OPTIONAL)"
            value={note}
            onChangeText={setNote}
            placeholder="e.g. Bank transfer, cash, cheque..."
            returnKeyType="done"
          />
        </View>

        {/* Proof attachment (optional) */}
        <AttachmentPicker value={attachment} onChange={setAttachment} />

        {error && <Text style={styles.formError}>{error}</Text>}

        <ObsidianButton
          label="Save Payment"
          onPress={handleSave}
          loading={submitting}
          disabled={!canSubmit}
          style={styles.saveBtn}
        />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.background },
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
  title: { flex: 1, ...Typography.section, color: Colors.textPrimary, textAlign: 'center' },
  content: { padding: Spacing.screen, gap: Spacing.lg },
  summaryCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.border,
    padding: Spacing.base,
    gap: Spacing.sm,
  },
  summaryRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  summaryLabel: {
    ...Typography.micro,
    color: Colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  summaryAmount: {
    fontSize: 26,
    fontWeight: '700',
    letterSpacing: -0.3,
    color: Colors.textPrimary,
    marginTop: 2,
  },
  summaryHint: { ...Typography.caption, color: Colors.textMuted },
  field: { gap: Spacing.xs },
  quickFill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    flexWrap: 'wrap',
    marginTop: -Spacing.sm,
  },
  quickFillLabel: { ...Typography.caption, color: Colors.textSubtle },
  quickBtn: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs + 2,
    backgroundColor: Colors.surfaceElevated,
    borderRadius: Radius.sm,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.border,
  },
  quickBtnText: { ...Typography.caption, color: Colors.textSecondary },
  overpaymentCard: {
    flexDirection: 'row',
    gap: Spacing.sm,
    backgroundColor: Colors.warningSubtle,
    borderRadius: Radius.md,
    padding: Spacing.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.warning,
    alignItems: 'flex-start',
  },
  overpaymentTitle: {
    ...Typography.secondary,
    color: Colors.warning,
    fontWeight: '600',
    marginBottom: 2,
  },
  overpaymentText: { ...Typography.caption, color: Colors.warning, lineHeight: 18 },
  previewCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: Colors.surfaceElevated,
    borderRadius: Radius.md,
    padding: Spacing.md,
  },
  previewLabel: { ...Typography.secondary, color: Colors.textMuted },
  previewAmount: { ...Typography.secondary, fontWeight: '600' },
  formError: { ...Typography.caption, color: Colors.negative, textAlign: 'center' },
  saveBtn: { marginTop: Spacing.sm },
});
