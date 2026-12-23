import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  FlatList,
  Modal,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import { Feather } from '@expo/vector-icons';
import { Colors, Spacing, Typography, Radius } from '../../theme';
import { ObsidianButton } from '../../components/ui/Buttons';
import { ObsidianInput, AmountInput } from '../../components/ui/Inputs';
import { SegmentedControl, Avatar } from '../../components/ui/ContactRow';
import { DatePicker, OptionalDatePicker } from '../../components/ui/DatePicker';
import { AttachmentPicker, type AttachmentFile } from '../../components/ui/AttachmentPicker';
import { useAppStore } from '../../store/appStore';
import { useContacts } from '../../hooks/useContacts';
import { useAddTransaction } from '../../hooks/useTransactions';
import { parseAmount } from '../../utils/calculations';
import * as Haptics from '../../utils/haptics';
import type { RootNavProp, AddTransactionRouteProp } from '../../navigation/types';
import type { TransactionType, Currency } from '../../db/types';

// ─────────────────────────────────────────────────────────────────────────────
// Currency picker modal
// ─────────────────────────────────────────────────────────────────────────────

function CurrencyPickerModal({
  visible,
  currencies,
  selectedId,
  onSelect,
  onClose,
}: {
  visible: boolean;
  currencies: Currency[];
  selectedId: string;
  onSelect: (currency: Currency) => void;
  onClose: () => void;
}) {
  return (
    <Modal visible={visible} transparent animationType="slide">
      <View style={styles.modalOverlay}>
        <View style={styles.modalSheet}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Select Currency</Text>
            <TouchableOpacity onPress={onClose} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <Text style={styles.modalClose}>Done</Text>
            </TouchableOpacity>
          </View>
          {currencies.map((c) => (
            <TouchableOpacity
              key={c.id}
              style={[styles.listItem, c.id === selectedId && styles.listItemSelected]}
              onPress={() => { onSelect(c); onClose(); }}
              activeOpacity={0.7}
            >
              <Text style={styles.currencyCode}>{c.code}</Text>
              <Text style={styles.currencyName}>{c.name}</Text>
              {c.id === selectedId && (
                <Feather name="check" size={16} color={Colors.positive} />
              )}
            </TouchableOpacity>
          ))}
        </View>
      </View>
    </Modal>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Contact picker modal
// ─────────────────────────────────────────────────────────────────────────────

function ContactPickerModal({
  visible,
  onSelect,
  onClose,
  onCreateNew,
}: {
  visible: boolean;
  onSelect: (contactId: string, name: string) => void;
  onClose: () => void;
  onCreateNew: () => void;
}) {
  const { contacts } = useContacts();
  return (
    <Modal visible={visible} transparent animationType="slide">
      <View style={styles.modalOverlay}>
        <View style={[styles.modalSheet, { maxHeight: '75%' }]}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Select Person</Text>
            <TouchableOpacity onPress={onClose} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <Text style={styles.modalClose}>Cancel</Text>
            </TouchableOpacity>
          </View>
          <TouchableOpacity
            style={styles.createNewBtn}
            onPress={() => { onClose(); onCreateNew(); }}
            activeOpacity={0.7}
          >
            <Feather name="user-plus" size={16} color={Colors.textSecondary} />
            <Text style={styles.createNewText}>Create New Person</Text>
          </TouchableOpacity>
          <FlatList
            data={contacts}
            keyExtractor={(c) => c.id}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={styles.listItem}
                onPress={() => { onSelect(item.id, item.name); onClose(); }}
                activeOpacity={0.7}
              >
                <Avatar name={item.name} size={36} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.contactName}>{item.name}</Text>
                  {item.phone && (
                    <Text style={styles.contactPhone}>{item.phone}</Text>
                  )}
                </View>
              </TouchableOpacity>
            )}
          />
        </View>
      </View>
    </Modal>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Add Transaction Screen
// ─────────────────────────────────────────────────────────────────────────────

export default function AddTransactionScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<RootNavProp>();
  const route = useRoute<AddTransactionRouteProp>();

  const { currencies, settings } = useAppStore();
  const defaultCurrencyId = settings?.defaultCurrencyId ?? currencies[0]?.id ?? '';
  const { addTransaction, submitting, error } = useAddTransaction();

  // Form state
  const [contactId, setContactId] = useState(route.params?.contactId ?? '');
  const [contactName, setContactName] = useState('');
  const [txType, setTxType] = useState<'RECEIVABLE' | 'PAYABLE'>('RECEIVABLE');
  const [amount, setAmount] = useState('');
  const [currencyId, setCurrencyId] = useState(
    route.params?.prefillCurrencyId ?? defaultCurrencyId
  );
  const [description, setDescription] = useState('');
  const [txDate, setTxDate] = useState(new Date());
  const [dueDate, setDueDate] = useState<Date | null>(null);
  const [attachment, setAttachment] = useState<AttachmentFile | null>(null);

  const [contactModalVisible, setContactModalVisible] = useState(false);
  const [currencyModalVisible, setCurrencyModalVisible] = useState(false);

  const selectedCurrency = currencies.find((c) => c.id === currencyId) ?? currencies[0];
  const parsedAmount = parseAmount(amount);
  const amountError = amount && parsedAmount === null ? 'Enter a valid amount' : null;
  const canSubmit = !!contactId && !!parsedAmount && !submitting;

  const handleSave = useCallback(async () => {
    if (!parsedAmount || !contactId) return;
    await Haptics.tapHeavy();
    const success = await addTransaction({
      contactId,
      currencyId,
      transactionType: txType,
      amount: parsedAmount,
      description: description.trim() || null,
      transactionDate: txDate,
      dueDate,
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
  }, [addTransaction, contactId, currencyId, txType, parsedAmount, description, txDate, dueDate, attachment, navigation]);

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 16 }}
        >
          <Text style={styles.cancelBtn}>Cancel</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Add Transaction</Text>
        <View style={{ width: 60 }} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 48 }]}
      >
        {/* Step 1 — Who */}
        <View style={styles.step}>
          <Text style={styles.stepLabel}>WHO</Text>
          <TouchableOpacity
            style={styles.contactSelector}
            onPress={() => setContactModalVisible(true)}
            activeOpacity={0.75}
            accessibilityLabel="Select person"
            accessibilityRole="button"
          >
            {contactId ? (
              <View style={styles.contactSelected}>
                <Avatar name={contactName} size={32} />
                <Text style={styles.contactSelectedName}>{contactName}</Text>
                <Feather name="chevron-down" size={14} color={Colors.textSubtle} style={{ marginLeft: 'auto' }} />
              </View>
            ) : (
              <View style={styles.contactSelected}>
                <Feather name="user" size={16} color={Colors.textSubtle} />
                <Text style={styles.contactPlaceholder}>Select person</Text>
                <Feather name="chevron-right" size={14} color={Colors.textSubtle} style={{ marginLeft: 'auto' }} />
              </View>
            )}
          </TouchableOpacity>
        </View>

        {/* Step 2 — What happened */}
        <View style={styles.step}>
          <Text style={styles.stepLabel}>WHAT HAPPENED</Text>
          <SegmentedControl
            options={[
              { label: 'You Will Receive', value: 'RECEIVABLE' },
              { label: 'You Will Pay', value: 'PAYABLE' },
            ]}
            selected={txType}
            onChange={(v) => setTxType(v as 'RECEIVABLE' | 'PAYABLE')}
          />
          <Text style={[
            styles.txTypeHint,
            txType === 'RECEIVABLE' ? { color: Colors.positive } : { color: Colors.negative },
          ]}>
            {txType === 'RECEIVABLE'
              ? `${contactName || 'This person'} will owe you`
              : `You will owe ${contactName || 'this person'}`}
          </Text>
        </View>

        {/* Step 3 — Amount */}
        <View style={styles.step}>
          <Text style={styles.stepLabel}>AMOUNT</Text>
          <AmountInput
            value={amount}
            onChangeText={setAmount}
            currencySymbol={selectedCurrency?.symbol ?? 'AED'}
            onCurrencyPress={() => setCurrencyModalVisible(true)}
            error={amountError ?? undefined}
          />
        </View>

        {/* Step 4 — Description */}
        <View style={styles.step}>
          <Text style={styles.stepLabel}>DESCRIPTION</Text>
          <ObsidianInput
            value={description}
            onChangeText={setDescription}
            placeholder="e.g. Office equipment, loan, rent..."
            returnKeyType="done"
          />
        </View>

        {/* Step 5 — Transaction date (changeable) */}
        <View style={styles.step}>
          <DatePicker
            label="TRANSACTION DATE"
            value={txDate}
            onChange={setTxDate}
            maximumDate={new Date()}
          />
        </View>

        {/* Step 6 — Due date (optional, changeable) */}
        <View style={styles.step}>
          <OptionalDatePicker
            label="DUE DATE (OPTIONAL)"
            value={dueDate}
            onChange={setDueDate}
            minimumDate={new Date()}
          />
        </View>

        {/* Step 7 — Proof / attachment (optional) */}
        <View style={styles.step}>
          <Text style={styles.stepLabel}>PROOF / ATTACHMENT</Text>
          <AttachmentPicker value={attachment} onChange={setAttachment} />
        </View>

        {error && <Text style={styles.formError}>{error}</Text>}

        <ObsidianButton
          label="Save Transaction"
          onPress={handleSave}
          loading={submitting}
          disabled={!canSubmit}
          style={styles.saveBtn}
        />
      </ScrollView>

      <ContactPickerModal
        visible={contactModalVisible}
        onSelect={(id, name) => { setContactId(id); setContactName(name); }}
        onClose={() => setContactModalVisible(false)}
        onCreateNew={() => navigation.navigate('AddContact', {})}
      />
      <CurrencyPickerModal
        visible={currencyModalVisible}
        currencies={currencies}
        selectedId={currencyId}
        onSelect={(c) => setCurrencyId(c.id)}
        onClose={() => setCurrencyModalVisible(false)}
      />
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
  title: { ...Typography.section, color: Colors.textPrimary },
  content: { padding: Spacing.screen, gap: Spacing.lg },
  step: { gap: Spacing.sm },
  stepLabel: {
    ...Typography.micro,
    color: Colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    fontWeight: '600',
  },
  contactSelector: {
    backgroundColor: Colors.surfaceElevated,
    borderRadius: Radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.border,
    paddingHorizontal: Spacing.md,
    height: 52,
    justifyContent: 'center',
  },
  contactSelected: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  contactSelectedName: {
    ...Typography.body,
    color: Colors.textPrimary,
    fontWeight: '500',
    flex: 1,
  },
  contactPlaceholder: {
    ...Typography.body,
    color: Colors.textSubtle,
    flex: 1,
  },
  txTypeHint: {
    ...Typography.caption,
    marginTop: 2,
  },
  formError: {
    ...Typography.caption,
    color: Colors.negative,
    textAlign: 'center',
  },
  saveBtn: { marginTop: Spacing.md },
  // Modals
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.65)',
    justifyContent: 'flex-end',
  },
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
  listItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingHorizontal: Spacing.base,
    paddingVertical: Spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.border,
    minHeight: 52,
  },
  listItemSelected: { backgroundColor: Colors.surfaceElevated },
  currencyCode: {
    ...Typography.body,
    color: Colors.textPrimary,
    fontWeight: '600',
    width: 48,
  },
  currencyName: { ...Typography.body, color: Colors.textSecondary, flex: 1 },
  createNewBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingHorizontal: Spacing.base,
    paddingVertical: Spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.border,
    minHeight: 52,
  },
  createNewText: {
    ...Typography.body,
    color: Colors.textSecondary,
    fontWeight: '500',
  },
  contactName: { ...Typography.body, color: Colors.textPrimary, fontWeight: '500' },
  contactPhone: { ...Typography.caption, color: Colors.textMuted },
});
