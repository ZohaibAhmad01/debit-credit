import React, { useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Colors, Spacing, Typography, Radius } from '../../theme';
import { useOverallBalance } from '../../hooks/useTransactions';
import { useContactsWithBalance } from '../../hooks/useContacts';
import { useAutoRefresh } from '../../hooks/useAutoRefresh';
import { useAppStore } from '../../store/appStore';
import { formatCurrency } from '../../utils/currency';
import { ContactRow } from '../../components/ui/ContactRow';
import { SectionHeader, Divider } from '../../components/ui/ContactRow';
import { EmptyState, LoadingState } from '../../components/ui/Feedback';
import { HomeScreenSkeleton, ContactRowSkeleton } from '../../components/ui/SkeletonLoader';
import { FadeSlideIn, FadeInView } from '../../components/ui/Animated';
import type { RootNavProp } from '../../navigation/types';
import type { ContactWithBalance } from '../../db/types';

// ─────────────────────────────────────────────────────────────────────────────
// Balance summary card
// ─────────────────────────────────────────────────────────────────────────────

function BalanceSummaryCard() {
  const { balances } = useOverallBalance();
  const { currencies } = useAppStore();

  // Show primary currency balance (first / default)
  const primary = balances[0] ?? null;
  const defaultCurrency = currencies.find((c) => c.isDefault) ?? currencies[0];

  const netAmount = primary ? primary.receivable - primary.payable : 0;
  const netSymbol = primary?.currency.symbol ?? defaultCurrency?.symbol ?? 'AED';
  const decimalPlaces = primary?.currency.decimalPlaces ?? 2;

  const netFormatted = Math.abs(netAmount).toLocaleString('en-US', {
    minimumFractionDigits: decimalPlaces,
    maximumFractionDigits: decimalPlaces,
  });

  const isPositive = netAmount >= 0;

  return (
    <View
      style={styles.balanceCard}
      accessible={true}
      accessibilityLabel={`Net cashflow balance: ${isPositive ? 'positive' : 'negative'} ${netSymbol} ${netFormatted}`}
      accessibilityRole="summary"
    >
      <Text style={styles.balanceLabel}>NET CASHFLOW BALANCE</Text>
      <Text
        style={[styles.balanceAmount, isPositive ? styles.amountPositive : styles.amountNegative]}
        accessibilityElementsHidden={true}
      >
        {isPositive ? '+' : '-'}{netSymbol} {netFormatted}
      </Text>

      {primary && (
        <View style={styles.balanceRow}>
          <View style={styles.balanceStat}>
            <Text style={styles.balanceStatLabel}>YOU WILL RECEIVE</Text>
            <Text
              style={styles.balanceStatAmount}
              accessibilityLabel={`You will receive ${primary.currency.symbol} ${primary.receivable.toLocaleString('en-US', { minimumFractionDigits: decimalPlaces, maximumFractionDigits: decimalPlaces })}`}
            >
              {primary.currency.symbol} {primary.receivable.toLocaleString('en-US', {
                minimumFractionDigits: decimalPlaces,
                maximumFractionDigits: decimalPlaces,
              })}
            </Text>
          </View>
          <View style={styles.balanceDivider} />
          <View style={styles.balanceStat}>
            <Text style={styles.balanceStatLabel}>YOU WILL PAY</Text>
            <Text
              style={[styles.balanceStatAmount, { color: primary.payable > 0 ? Colors.negative : Colors.textMuted }]}
              accessibilityLabel={`You will pay ${primary.currency.symbol} ${primary.payable.toLocaleString('en-US', { minimumFractionDigits: decimalPlaces, maximumFractionDigits: decimalPlaces })}`}
            >
              {primary.currency.symbol} {primary.payable.toLocaleString('en-US', {
                minimumFractionDigits: decimalPlaces,
                maximumFractionDigits: decimalPlaces,
              })}
            </Text>
          </View>
        </View>
      )}
    </View>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Action buttons row
// ─────────────────────────────────────────────────────────────────────────────

function ActionRow() {
  const navigation = useNavigation<RootNavProp>();
  return (
    <View style={styles.actionRow}>
      <TouchableOpacity
        style={styles.actionBtn}
        onPress={() => navigation.navigate('AddTransaction', {})}
        activeOpacity={0.75}
      >
        <Text style={styles.actionBtnIcon}>+</Text>
        <Text style={styles.actionBtnLabel}>Transaction</Text>
      </TouchableOpacity>
      <TouchableOpacity
        style={styles.actionBtn}
        onPress={() => navigation.navigate('AddContact', {})}
        activeOpacity={0.75}
      >
        <Text style={styles.actionBtnIcon}>◎</Text>
        <Text style={styles.actionBtnLabel}>Add Person</Text>
      </TouchableOpacity>
      <TouchableOpacity
        style={styles.actionBtn}
        onPress={() => navigation.navigate('Settings')}
        activeOpacity={0.75}
      >
        <Text style={styles.actionBtnIcon}>⚙</Text>
        <Text style={styles.actionBtnLabel}>Settings</Text>
      </TouchableOpacity>
    </View>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Main Home Screen
// ─────────────────────────────────────────────────────────────────────────────

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<RootNavProp>();
  const { settings } = useAppStore();
  const { contactsWithBalance, loading, reload } = useContactsWithBalance();

  const [refreshing, setRefreshing] = React.useState(false);

  // Auto-refresh every 3 s while foregrounded — reuses existing reload, no new DB connection
  useAutoRefresh(reload, 3000);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await reload();
    setRefreshing(false);
  }, [reload]);

  const renderContact = useCallback(
    ({ item }: { item: ContactWithBalance }) => (
      <ContactRow
        contact={item}
        onPress={() => navigation.navigate('PersonDetails', { contactId: item.id })}
      />
    ),
    [navigation]
  );

  const renderSeparator = useCallback(() => <Divider />, []);

  const firstName = (settings?.profileName ?? 'there').split(' ')[0];
  const hour = new Date().getHours();
  const greeting =
    hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>{greeting},</Text>
          <Text style={styles.name}>{firstName}</Text>
        </View>
        <TouchableOpacity
          style={styles.settingsBtn}
          onPress={() => navigation.navigate('Settings')}
          activeOpacity={0.7}
        >
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {firstName.charAt(0).toUpperCase()}
            </Text>
          </View>
        </TouchableOpacity>
      </View>

      <FlatList
        data={contactsWithBalance}
        keyExtractor={(item) => item.id}
        renderItem={renderContact}
        ItemSeparatorComponent={renderSeparator}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={Colors.textMuted}
          />
        }
        ListHeaderComponent={
          <View>
            <FadeSlideIn delay={0} duration={320}>
              <View style={styles.cardSection}>
                <BalanceSummaryCard />
              </View>
            </FadeSlideIn>
            <FadeSlideIn delay={80} duration={280}>
              <ActionRow />
            </FadeSlideIn>
            <FadeInView delay={140}>
              <SectionHeader
                title="People & Ledgers"
                action="View All"
                onAction={() => {/* navigate to People tab */}}
              />
            </FadeInView>
          </View>
        }
        ListEmptyComponent={
          loading ? (
            <HomeScreenSkeleton />
          ) : (
            <EmptyState
              iconName="users"
              title="No ledgers yet"
              subtitle="Add your first person to start tracking money."
              actionLabel="Add Person"
              onAction={() => navigation.navigate('AddContact', {})}
            />
          )
        }
        showsVerticalScrollIndicator={false}
        contentContainerStyle={
          contactsWithBalance.length === 0 ? { flex: 1 } : { paddingBottom: Spacing.xl }
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.screen,
    paddingTop: Spacing.base,
    paddingBottom: Spacing.md,
  },
  greeting: {
    ...Typography.secondary,
    color: Colors.textMuted,
  },
  name: {
    ...Typography.heading,
    color: Colors.textPrimary,
    marginTop: 1,
  },
  settingsBtn: {
    marginTop: 4,
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.surfaceElevated,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    ...Typography.caption,
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  // Balance card
  cardSection: {
    paddingHorizontal: Spacing.screen,
    marginBottom: Spacing.base,
  },
  balanceCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.border,
    padding: Spacing.base,
    gap: Spacing.md,
  },
  balanceLabel: {
    ...Typography.micro,
    color: Colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  balanceAmount: {
    fontSize: 32,
    fontWeight: '700',
    letterSpacing: -0.5,
    color: Colors.textPrimary,
  },
  amountPositive: {
    color: Colors.positive,
  },
  amountNegative: {
    color: Colors.negative,
  },
  balanceRow: {
    flexDirection: 'row',
    marginTop: Spacing.sm,
    paddingTop: Spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Colors.border,
  },
  balanceStat: {
    flex: 1,
    gap: 4,
  },
  balanceDivider: {
    width: StyleSheet.hairlineWidth,
    backgroundColor: Colors.border,
    marginHorizontal: Spacing.md,
  },
  balanceStatLabel: {
    ...Typography.micro,
    color: Colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  balanceStatAmount: {
    ...Typography.secondary,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  // Action row
  actionRow: {
    flexDirection: 'row',
    paddingHorizontal: Spacing.screen,
    gap: Spacing.sm,
    marginBottom: Spacing.base,
  },
  actionBtn: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.border,
    paddingVertical: Spacing.md,
    alignItems: 'center',
    gap: Spacing.xs,
  },
  actionBtnIcon: {
    fontSize: 18,
    color: Colors.textSecondary,
    lineHeight: 24,
  },
  actionBtnLabel: {
    ...Typography.caption,
    color: Colors.textMuted,
  },
});
