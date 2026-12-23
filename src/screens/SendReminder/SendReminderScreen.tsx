import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  TextInput,
  Alert,
  Linking,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import { Feather } from '@expo/vector-icons';
import { Colors, Spacing, Typography, Radius } from '../../theme';
import { ObsidianButton, SecondaryButton } from '../../components/ui/Buttons';
import { LoadingState } from '../../components/ui/Feedback';
import { getContactById } from '../../db/queries/contacts';
import { getContactBalances } from '../../db/queries/transactions';
import { getSettings } from '../../db/queries/settings';
import { getAllCurrencies } from '../../db/queries/settings';
import { formatDate, formatDueDate } from '../../utils/dates';
import { useAppStore } from '../../store/appStore';
import * as Haptics from '../../utils/haptics';
import type { RootNavProp } from '../../navigation/types';
import type { RouteProp } from '@react-navigation/native';
import type { RootStackParamList } from '../../navigation/types';
import type { Contact, Currency } from '../../db/types';
import type { BalanceRow } from '../../db/queries/transactions';

type SendReminderRouteProp = RouteProp<RootStackParamList, 'SendReminder'>;

// ─────────────────────────────────────────────────────────────────────────────
// Message builder
// ─────────────────────────────────────────────────────────────────────────────

interface BalanceLine {
  currency: Currency;
  receivable: number;
  payable: number;
}

function buildDefaultMessage(
  contact: Contact,
  balances: BalanceLine[],
  senderName: string
): string {
  const lines: string[] = [];
  lines.push(`Hi ${contact.name.split(' ')[0]},`);
  lines.push('');

  const receivables = balances.filter((b) => b.receivable > 0);
  const payables = balances.filter((b) => b.payable > 0);

  if (receivables.length > 0) {
    lines.push("Just a friendly reminder — you have the following outstanding balance with me:");
    lines.push('');
    for (const b of receivables) {
      const fmt = b.receivable.toLocaleString('en-US', {
        minimumFractionDigits: b.currency.decimalPlaces,
        maximumFractionDigits: b.currency.decimalPlaces,
      });
      lines.push(`  ${b.currency.code} ${fmt}`);
    }
  } else if (payables.length > 0) {
    lines.push("Just a note — I have the following outstanding balance with you:");
    lines.push('');
    for (const b of payables) {
      const fmt = b.payable.toLocaleString('en-US', {
        minimumFractionDigits: b.currency.decimalPlaces,
        maximumFractionDigits: b.currency.decimalPlaces,
      });
      lines.push(`  ${b.currency.code} ${fmt}`);
    }
  }

  lines.push('');
  lines.push('Please let me know when you\'re able to settle this.');
  lines.push('');
  lines.push(`Thanks,`);
  lines.push(senderName);

  return lines.join('\n');
}

// ─────────────────────────────────────────────────────────────────────────────
// Screen
// ─────────────────────────────────────────────────────────────────────────────

export default function SendReminderScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<RootNavProp>();
  const route = useRoute<SendReminderRouteProp>();
  const { contactId } = route.params;
  const { currencies } = useAppStore();

  const [loading, setLoading] = useState(true);
  const [contact, setContact] = useState<Contact | null>(null);
  const [message, setMessage] = useState('');
  const [selectedChannel, setSelectedChannel] = useState<'whatsapp' | 'sms'>('whatsapp');

  useEffect(() => {
    (async () => {
      try {
        const [c, balanceRows, settings] = await Promise.all([
          getContactById(contactId),
          getContactBalances(contactId),
          getSettings(),
        ]);
        if (!c) { navigation.goBack(); return; }
        setContact(c);

        const balanceLines: BalanceLine[] = balanceRows.map((row) => ({
          currency: currencies.find((cu) => cu.id === row.currency_id) ?? {
            id: row.currency_id,
            code: row.currency_code,
            name: row.currency_name,
            symbol: row.currency_symbol,
            decimalPlaces: row.currency_decimal_places,
            isDefault: false,
          },
          receivable: row.total_receivable - row.total_payment_received,
          payable: row.total_payable - row.total_payment_made,
        })).filter((b) => b.receivable > 0 || b.payable > 0);

        const defaultMsg = buildDefaultMessage(c, balanceLines, settings.profileName);
        setMessage(defaultMsg);
      } finally {
        setLoading(false);
      }
    })();
  }, [contactId, currencies, navigation]);

  const handleSend = useCallback(async () => {
    if (!contact) return;
    await Haptics.tapHeavy();

    const encodedMsg = encodeURIComponent(message);
    const phone = contact.phone?.replace(/\s+/g, '').replace(/^\+/, '') ?? '';

    let url = '';
    if (selectedChannel === 'whatsapp') {
      url = phone
        ? `whatsapp://send?phone=${phone}&text=${encodedMsg}`
        : `whatsapp://send?text=${encodedMsg}`;
    } else {
      url = Platform.OS === 'ios'
        ? `sms:${phone}&body=${encodedMsg}`
        : `sms:${phone}?body=${encodedMsg}`;
    }

    const canOpen = await Linking.canOpenURL(url);
    if (!canOpen) {
      if (selectedChannel === 'whatsapp') {
        Alert.alert(
          'WhatsApp Not Installed',
          'WhatsApp is not installed on this device. Try SMS instead.',
          [
            { text: 'Use SMS', onPress: () => setSelectedChannel('sms') },
            { text: 'Cancel', style: 'cancel' },
          ]
        );
      } else {
        Alert.alert('Cannot Open SMS', 'Unable to open the SMS app on this device.');
      }
      return;
    }

    await Linking.openURL(url);
    await Haptics.success();
  }, [contact, message, selectedChannel]);

  const handleCopyMessage = useCallback(async () => {
    // Use clipboard if available — fallback to share
    try {
      const { setString } = await import('expo-clipboard').catch(() => ({ setString: null }));
      if (setString) {
        await setString(message);
        Alert.alert('Copied', 'Message copied to clipboard.');
      }
    } catch {
      Alert.alert('Message', message);
    }
  }, [message]);

  if (loading) return <LoadingState message="Building reminder…" />;
  if (!contact) return null;

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 16 }}
        >
          <Text style={styles.cancelBtn}>Cancel</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Send Reminder</Text>
        <View style={{ width: 60 }} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 48 }]}
      >
        {/* Recipient */}
        <View style={styles.recipientCard}>
          <View style={styles.recipientInfo}>
            <Text style={styles.recipientLabel}>TO</Text>
            <Text style={styles.recipientName}>{contact.name}</Text>
            {contact.phone && (
              <Text style={styles.recipientPhone}>{contact.phone}</Text>
            )}
          </View>
          {!contact.phone && (
            <View style={styles.noPhoneWarning}>
              <Feather name="alert-circle" size={14} color={Colors.warning} />
              <Text style={styles.noPhoneText}>No phone number saved</Text>
            </View>
          )}
        </View>

        {/* Channel selector */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>SEND VIA</Text>
          <View style={styles.channelRow}>
            {(['whatsapp', 'sms'] as const).map((ch) => (
              <TouchableOpacity
                key={ch}
                style={[
                  styles.channelBtn,
                  selectedChannel === ch && styles.channelBtnActive,
                ]}
                onPress={() => { setSelectedChannel(ch); Haptics.tapLight(); }}
                activeOpacity={0.75}
              >
                <Feather
                  name={ch === 'whatsapp' ? 'message-circle' : 'message-square'}
                  size={18}
                  color={selectedChannel === ch ? Colors.black : Colors.textMuted}
                />
                <Text style={[
                  styles.channelLabel,
                  selectedChannel === ch && styles.channelLabelActive,
                ]}>
                  {ch === 'whatsapp' ? 'WhatsApp' : 'SMS'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Message editor */}
        <View style={styles.section}>
          <View style={styles.messageLabelRow}>
            <Text style={styles.sectionLabel}>MESSAGE</Text>
            <TouchableOpacity
              onPress={() => {
                // Reset to default message
                if (contact) {
                  getContactBalances(contactId).then((rows) => {
                    const balances: BalanceLine[] = rows.map((row) => ({
                      currency: currencies.find((cu) => cu.id === row.currency_id) ?? {
                        id: row.currency_id, code: row.currency_code,
                        name: row.currency_name, symbol: row.currency_symbol,
                        decimalPlaces: row.currency_decimal_places, isDefault: false,
                      },
                      receivable: row.total_receivable - row.total_payment_received,
                      payable: row.total_payable - row.total_payment_made,
                    })).filter((b) => b.receivable > 0 || b.payable > 0);
                    getSettings().then((s) => setMessage(buildDefaultMessage(contact, balances, s.profileName)));
                  });
                }
              }}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Text style={styles.resetBtn}>Reset</Text>
            </TouchableOpacity>
          </View>
          <TextInput
            style={styles.messageInput}
            value={message}
            onChangeText={setMessage}
            multiline
            textAlignVertical="top"
            placeholderTextColor={Colors.textSubtle}
          />
          <Text style={styles.charCount}>{message.length} characters</Text>
        </View>

        {/* Actions */}
        <ObsidianButton
          label={`Send via ${selectedChannel === 'whatsapp' ? 'WhatsApp' : 'SMS'}`}
          onPress={handleSend}
          disabled={!message.trim()}
        />
        <SecondaryButton
          label="Copy Message"
          onPress={handleCopyMessage}
          style={styles.copyBtn}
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
  title: { ...Typography.section, color: Colors.textPrimary },
  content: { padding: Spacing.screen, gap: Spacing.lg },
  // Recipient
  recipientCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.border,
    padding: Spacing.base,
    gap: Spacing.sm,
  },
  recipientInfo: { gap: 3 },
  recipientLabel: {
    ...Typography.micro, color: Colors.textMuted,
    textTransform: 'uppercase', letterSpacing: 0.8, fontWeight: '600',
  },
  recipientName: { ...Typography.section, color: Colors.textPrimary },
  recipientPhone: { ...Typography.secondary, color: Colors.textMuted },
  noPhoneWarning: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing.xs,
    paddingTop: Spacing.xs,
  },
  noPhoneText: { ...Typography.caption, color: Colors.warning },
  // Sections
  section: { gap: Spacing.sm },
  sectionLabel: {
    ...Typography.micro, color: Colors.textMuted,
    textTransform: 'uppercase', letterSpacing: 0.8, fontWeight: '600',
  },
  // Channel
  channelRow: { flexDirection: 'row', gap: Spacing.sm },
  channelBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: Spacing.sm, paddingVertical: Spacing.md,
    backgroundColor: Colors.surface, borderRadius: Radius.md,
    borderWidth: StyleSheet.hairlineWidth, borderColor: Colors.border,
  },
  channelBtnActive: { backgroundColor: Colors.white, borderColor: Colors.white },
  channelLabel: { ...Typography.secondary, color: Colors.textMuted, fontWeight: '500' },
  channelLabelActive: { color: Colors.black, fontWeight: '600' },
  // Message
  messageLabelRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  resetBtn: { ...Typography.caption, color: Colors.textSecondary },
  messageInput: {
    backgroundColor: Colors.surfaceElevated,
    borderRadius: Radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.border,
    padding: Spacing.md,
    ...Typography.secondary,
    color: Colors.textPrimary,
    minHeight: 220,
    lineHeight: 22,
  },
  charCount: { ...Typography.micro, color: Colors.textSubtle, textAlign: 'right' },
  copyBtn: { marginTop: -Spacing.sm },
});
