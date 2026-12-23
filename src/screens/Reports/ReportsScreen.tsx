import React, { useCallback, useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  RefreshControl,
  Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Feather } from '@expo/vector-icons';
import {
  startOfMonth, endOfMonth, startOfYear, endOfYear,
  subMonths, format, differenceInDays,
} from 'date-fns';
import { Colors, Spacing, Typography, Radius } from '../../theme';
import { useOverallBalance } from '../../hooks/useTransactions';
import { useContactsWithBalance } from '../../hooks/useContacts';
import { useAutoRefresh } from '../../hooks/useAutoRefresh';
import { LoadingState } from '../../components/ui/Feedback';
import { SecondaryButton } from '../../components/ui/Buttons';
import { MonthlyBarChart, type BarChartDataPoint } from '../../components/ui/BarChart';
import { generateOverallReport } from '../../utils/pdf';
import {
  getBalancesForPeriod,
  getMonthlyTrend,
  type PeriodBalanceRow,
  type MonthlyRow,
} from '../../db/queries/transactions';
import { formatDueDate } from '../../utils/dates';
import { useAppStore } from '../../store/appStore';
import type { CurrencyBalance, ContactWithBalance } from '../../db/types';
import type { RootNavProp } from '../../navigation/types';

// ─────────────────────────────────────────────────────────────────────────────
// Period definitions
// ─────────────────────────────────────────────────────────────────────────────

type PeriodKey = 'this_month' | 'last_month' | 'this_year' | 'all_time';

const PERIODS: Array<{ key: PeriodKey; label: string }> = [
  { key: 'this_month',  label: 'This Month' },
  { key: 'last_month',  label: 'Last Month' },
  { key: 'this_year',   label: 'This Year' },
  { key: 'all_time',    label: 'All Time' },
];

function getPeriodDates(key: PeriodKey): { start: Date; end: Date } {
  const now = new Date();
  switch (key) {
    case 'this_month':  return { start: startOfMonth(now), end: endOfMonth(now) };
    case 'last_month': {
      const last = subMonths(now, 1);
      return { start: startOfMonth(last), end: endOfMonth(last) };
    }
    case 'this_year':   return { start: startOfYear(now), end: endOfYear(now) };
    case 'all_time':    return { start: new Date('2000-01-01'), end: new Date('2099-12-31') };
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Overdue aging buckets
// ─────────────────────────────────────────────────────────────────────────────

function getAgingBucket(dueDate: Date | null): '0-30' | '31-60' | '60+' | 'none' {
  if (!dueDate) return 'none';
  const days = differenceInDays(new Date(), dueDate);
  if (days <= 0) return 'none';
  if (days <= 30) return '0-30';
  if (days <= 60) return '31-60';
  return '60+';
}

// ─────────────────────────────────────────────────────────────────────────────
// Sub-components
// ─────────────────────────────────────────────────────────────────────────────

function StatCard({
  label, amount, symbol, dec, positive,
}: { label: string; amount: number; symbol: string; dec: number; positive: boolean }) {
  const fmt = amount.toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec });
  return (
    <View style={styles.statCard}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={[styles.statAmount, { color: positive ? Colors.positive : Colors.negative }]}>
        {symbol} {fmt}
      </Text>
    </View>
  );
}

function SectionTitle({ title }: { title: string }) {
  return <Text style={styles.sectionTitle}>{title}</Text>;
}

function Divider() {
  return <View style={styles.divider} />;
}

// ─────────────────────────────────────────────────────────────────────────────
// Reports Screen
// ─────────────────────────────────────────────────────────────────────────────

export default function ReportsScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<RootNavProp>();
  const { balances, loading: globalLoading, reload: reloadBalance } = useOverallBalance();
  const { contactsWithBalance, loading: contactsLoading, reload: reloadContacts } = useContactsWithBalance();
  const { currencies } = useAppStore();

  const [period, setPeriod] = useState<PeriodKey>('this_month');
  const [periodBalances, setPeriodBalances] = useState<PeriodBalanceRow[]>([]);
  const [monthlyTrend, setMonthlyTrend] = useState<MonthlyRow[]>([]);
  const [periodLoading, setPeriodLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [pdfLoading, setPdfLoading] = useState(false);

  const primaryCurrency = currencies.find((c) => c.isDefault) ?? currencies[0];

  // Load period-specific data
  const loadPeriodData = useCallback(async () => {
    if (!primaryCurrency) return;
    setPeriodLoading(true);
    try {
      const { start, end } = getPeriodDates(period);
      const [pb, trend] = await Promise.all([
        getBalancesForPeriod(start, end),
        getMonthlyTrend(primaryCurrency.id),
      ]);
      setPeriodBalances(pb);
      setMonthlyTrend(trend);
    } finally {
      setPeriodLoading(false);
    }
  }, [period, primaryCurrency]);

  useEffect(() => { loadPeriodData(); }, [loadPeriodData]);

  const reloadAll = useCallback(async () => {
    await Promise.all([reloadBalance(), reloadContacts(), loadPeriodData()]);
  }, [reloadBalance, reloadContacts, loadPeriodData]);

  useAutoRefresh(reloadAll, 3000);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await reloadAll();
    setRefreshing(false);
  }, [reloadAll]);

  // PDF export
  const handleExportPDF = useCallback(async () => {
    if (pdfLoading) return;
    try {
      setPdfLoading(true);
      await generateOverallReport();
    } catch (e) {
      const msg = e instanceof Error ? e.message : '';
      if (!msg.includes('cancel') && !msg.includes('dismissed')) {
        Alert.alert('Export Failed', msg || 'Could not generate PDF.');
      }
    } finally {
      setPdfLoading(false);
    }
  }, [pdfLoading]);

  // Chart data from monthly trend
  const chartData = useMemo((): BarChartDataPoint[] => {
    return monthlyTrend.map((row) => ({
      label: format(new Date(row.month + '-01'), 'MMM'),
      receivable: Math.max(row.receivable, 0),
      payable: Math.max(row.payable, 0),
    }));
  }, [monthlyTrend]);

  // Overdue aging
  const overdueContacts = contactsWithBalance.filter((c) => c.hasOverdue);
  const aging = useMemo(() => {
    const buckets: Record<'0-30' | '31-60' | '60+', ContactWithBalance[]> = {
      '0-30': [], '31-60': [], '60+': [],
    };
    for (const c of overdueContacts) {
      const bucket = getAgingBucket(c.earliestDueDate);
      if (bucket !== 'none') buckets[bucket].push(c);
    }
    return buckets;
  }, [overdueContacts]);

  // Top contacts
  const topContacts = [...contactsWithBalance]
    .filter((c) => c.balances.length > 0)
    .sort((a, b) => {
      const aNet = a.balances.reduce((s, bal) => s + bal.receivable - bal.payable, 0);
      const bNet = b.balances.reduce((s, bal) => s + bal.receivable - bal.payable, 0);
      return Math.abs(bNet) - Math.abs(aNet);
    })
    .slice(0, 5);

  const primaryPeriod = periodBalances[0];
  const primaryGlobal = balances[0];

  const loading = globalLoading || contactsLoading;

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Text style={styles.title}>Reports</Text>
        <TouchableOpacity
          onPress={handleExportPDF}
          disabled={pdfLoading}
          style={styles.exportIconBtn}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          accessibilityLabel="Export PDF"
        >
          <Feather
            name="download"
            size={20}
            color={pdfLoading ? Colors.textSubtle : Colors.textSecondary}
          />
        </TouchableOpacity>
      </View>

      {/* Period selector */}
      <View style={styles.periodRow}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.periodScroll}>
          {PERIODS.map((p) => (
            <TouchableOpacity
              key={p.key}
              style={[styles.periodChip, period === p.key && styles.periodChipActive]}
              onPress={() => setPeriod(p.key)}
              activeOpacity={0.75}
            >
              <Text style={[styles.periodLabel, period === p.key && styles.periodLabelActive]}>
                {p.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {loading ? (
        <LoadingState message="Calculating…" />
      ) : (
        <ScrollView
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.textMuted} />}
          contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + Spacing.xl }]}
        >
          {/* ── Period summary ─────────────────────────────────── */}
          <SectionTitle title={`${PERIODS.find((p) => p.key === period)?.label ?? ''} Summary`} />
          {periodLoading ? (
            <View style={styles.card}>
              <Text style={styles.emptyText}>Calculating…</Text>
            </View>
          ) : primaryPeriod ? (
            <View style={styles.card}>
              <View style={styles.statRow}>
                <StatCard
                  label="RECEIVABLE"
                  amount={primaryPeriod.total_receivable - primaryPeriod.total_payment_received}
                  symbol={primaryPeriod.currency_symbol}
                  dec={primaryPeriod.currency_decimal_places}
                  positive
                />
                <View style={styles.statDivider} />
                <StatCard
                  label="PAYABLE"
                  amount={primaryPeriod.total_payable - primaryPeriod.total_payment_made}
                  symbol={primaryPeriod.currency_symbol}
                  dec={primaryPeriod.currency_decimal_places}
                  positive={false}
                />
              </View>
            </View>
          ) : (
            <View style={styles.card}>
              <Text style={styles.emptyText}>No transactions in this period</Text>
            </View>
          )}

          {/* ── Net cashflow (all time) ────────────────────────── */}
          {primaryGlobal && (
            <>
              <SectionTitle title="Net Cashflow (All Time)" />
              <View style={styles.netCard}>
                <Text style={styles.netLabel}>
                  {primaryGlobal.currency.code}
                </Text>
                <Text style={[
                  styles.netAmount,
                  {
                    color: primaryGlobal.receivable >= primaryGlobal.payable
                      ? Colors.positive : Colors.negative,
                  },
                ]}>
                  {primaryGlobal.receivable >= primaryGlobal.payable ? '+' : '-'}
                  {primaryGlobal.currency.symbol}{' '}
                  {Math.abs(primaryGlobal.receivable - primaryGlobal.payable).toLocaleString('en-US', {
                    minimumFractionDigits: primaryGlobal.currency.decimalPlaces,
                    maximumFractionDigits: primaryGlobal.currency.decimalPlaces,
                  })}
                </Text>
                <View style={styles.netSubRow}>
                  <View style={styles.netSub}>
                    <Text style={styles.netSubLabel}>Receivable</Text>
                    <Text style={[styles.netSubAmount, { color: Colors.positive }]}>
                      {primaryGlobal.currency.symbol} {primaryGlobal.receivable.toLocaleString('en-US', {
                        minimumFractionDigits: primaryGlobal.currency.decimalPlaces,
                        maximumFractionDigits: primaryGlobal.currency.decimalPlaces,
                      })}
                    </Text>
                  </View>
                  <View style={styles.netSubDivider} />
                  <View style={styles.netSub}>
                    <Text style={styles.netSubLabel}>Payable</Text>
                    <Text style={[styles.netSubAmount, { color: Colors.negative }]}>
                      {primaryGlobal.currency.symbol} {primaryGlobal.payable.toLocaleString('en-US', {
                        minimumFractionDigits: primaryGlobal.currency.decimalPlaces,
                        maximumFractionDigits: primaryGlobal.currency.decimalPlaces,
                      })}
                    </Text>
                  </View>
                </View>
              </View>
            </>
          )}

          {/* ── 12-month trend chart ───────────────────────────── */}
          {chartData.length > 0 && (
            <>
              <SectionTitle title={`12-Month Trend · ${primaryCurrency?.code ?? ''}`} />
              <View style={styles.chartCard}>
                <MonthlyBarChart data={chartData} height={200} currencySymbol={primaryCurrency?.symbol} />
              </View>
            </>
          )}

          {/* ── Overdue aging ──────────────────────────────────── */}
          {overdueContacts.length > 0 && (
            <>
              <SectionTitle title="Overdue Aging" />
              <View style={styles.card}>
                {(['0-30', '31-60', '60+'] as const).map((bucket, idx) => {
                  const items = aging[bucket];
                  return (
                    <React.Fragment key={bucket}>
                      <View style={styles.agingRow}>
                        <View style={[styles.agingBadge, {
                          backgroundColor: bucket === '0-30' ? Colors.warningSubtle :
                            bucket === '31-60' ? Colors.negativeSubtle : Colors.negativeSubtle,
                        }]}>
                          <Text style={[styles.agingBadgeText, {
                            color: bucket === '0-30' ? Colors.warning : Colors.negative,
                          }]}>{bucket} days</Text>
                        </View>
                        <Text style={styles.agingCount}>
                          {items.length} {items.length === 1 ? 'contact' : 'contacts'}
                        </Text>
                        {items.length > 0 && (
                          <Text style={styles.agingNames} numberOfLines={1}>
                            {items.slice(0, 2).map((c) => c.name.split(' ')[0]).join(', ')}
                            {items.length > 2 ? ` +${items.length - 2}` : ''}
                          </Text>
                        )}
                      </View>
                      {idx < 2 && <Divider />}
                    </React.Fragment>
                  );
                })}
              </View>
            </>
          )}

          {/* ── Top contacts ───────────────────────────────────── */}
          {topContacts.length > 0 && (
            <>
              <SectionTitle title="Top Debtors & Creditors" />
              <View style={styles.card}>
                {topContacts.map((c, idx) => {
                  const b = c.balances[0];
                  if (!b) return null;
                  const net = b.receivable - b.payable;
                  const fmt = Math.abs(net).toLocaleString('en-US', {
                    minimumFractionDigits: b.currency.decimalPlaces,
                    maximumFractionDigits: b.currency.decimalPlaces,
                  });
                  return (
                    <React.Fragment key={c.id}>
                      <TouchableOpacity
                        style={styles.contactRow}
                        onPress={() => navigation.navigate('PersonDetails', { contactId: c.id })}
                        activeOpacity={0.7}
                      >
                        <View style={styles.contactInfo}>
                          <Text style={styles.contactName}>{c.name}</Text>
                          <Text style={styles.contactSub}>
                            {c.category.charAt(0) + c.category.slice(1).toLowerCase()}
                            {c.hasOverdue ? ' · Overdue' : ''}
                          </Text>
                        </View>
                        <Text style={[styles.contactAmount, { color: net >= 0 ? Colors.positive : Colors.negative }]}>
                          {net >= 0 ? '+' : '-'}{b.currency.symbol} {fmt}
                        </Text>
                        <Feather name="chevron-right" size={14} color={Colors.textSubtle} />
                      </TouchableOpacity>
                      {idx < topContacts.length - 1 && <Divider />}
                    </React.Fragment>
                  );
                })}
              </View>
            </>
          )}

          {/* ── Export ─────────────────────────────────────────── */}
          <SecondaryButton
            label={pdfLoading ? 'Generating PDF…' : 'Export Full PDF Report'}
            onPress={handleExportPDF}
            disabled={pdfLoading}
            style={styles.exportBtn}
          />
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.background },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: Spacing.screen,
    paddingTop: Spacing.base, paddingBottom: Spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: Colors.border,
  },
  title: { ...Typography.heading, color: Colors.textPrimary },
  exportIconBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  periodRow: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: Colors.border },
  periodScroll: { paddingHorizontal: Spacing.screen, paddingVertical: Spacing.sm, gap: Spacing.sm },
  periodChip: {
    paddingHorizontal: Spacing.md, paddingVertical: Spacing.xs + 2,
    borderRadius: Radius.pill, borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.border, backgroundColor: Colors.surface,
  },
  periodChipActive: { backgroundColor: Colors.textPrimary, borderColor: Colors.textPrimary },
  periodLabel: { ...Typography.caption, color: Colors.textMuted, fontWeight: '500' },
  periodLabelActive: { color: Colors.black, fontWeight: '700' },
  content: { padding: Spacing.screen, gap: Spacing.md },
  sectionTitle: {
    ...Typography.micro, color: Colors.textMuted,
    textTransform: 'uppercase', letterSpacing: 0.8, fontWeight: '600',
    marginTop: Spacing.sm,
  },
  card: {
    backgroundColor: Colors.surface, borderRadius: Radius.lg,
    borderWidth: StyleSheet.hairlineWidth, borderColor: Colors.border, overflow: 'hidden',
  },
  chartCard: {
    backgroundColor: Colors.surface, borderRadius: Radius.lg,
    borderWidth: StyleSheet.hairlineWidth, borderColor: Colors.border,
    padding: Spacing.base, alignItems: 'center',
  },
  statRow: { flexDirection: 'row', padding: Spacing.base },
  statCard: { flex: 1, gap: Spacing.xs },
  statLabel: { ...Typography.micro, color: Colors.textMuted, textTransform: 'uppercase', letterSpacing: 0.6 },
  statAmount: { ...Typography.amountSmall, fontWeight: '700' },
  statDivider: { width: StyleSheet.hairlineWidth, backgroundColor: Colors.border, marginHorizontal: Spacing.md },
  emptyText: { ...Typography.secondary, color: Colors.textSubtle, padding: Spacing.base, textAlign: 'center' },
  // Net card
  netCard: {
    backgroundColor: Colors.surface, borderRadius: Radius.lg,
    borderWidth: StyleSheet.hairlineWidth, borderColor: Colors.border,
    padding: Spacing.base, gap: Spacing.md,
  },
  netLabel: { ...Typography.micro, color: Colors.textMuted, textTransform: 'uppercase', letterSpacing: 0.8 },
  netAmount: { fontSize: 30, fontWeight: '700', letterSpacing: -0.5 },
  netSubRow: {
    flexDirection: 'row', borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Colors.border, paddingTop: Spacing.md,
  },
  netSub: { flex: 1, gap: 3 },
  netSubDivider: { width: StyleSheet.hairlineWidth, backgroundColor: Colors.border, marginHorizontal: Spacing.md },
  netSubLabel: { ...Typography.caption, color: Colors.textMuted },
  netSubAmount: { ...Typography.secondary, fontWeight: '600' },
  // Aging
  agingRow: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing.md,
    paddingHorizontal: Spacing.base, paddingVertical: Spacing.md,
  },
  agingBadge: { paddingHorizontal: Spacing.sm, paddingVertical: 3, borderRadius: Radius.sm },
  agingBadgeText: { ...Typography.micro, fontWeight: '700' },
  agingCount: { ...Typography.secondary, color: Colors.textSecondary, width: 80 },
  agingNames: { ...Typography.caption, color: Colors.textMuted, flex: 1 },
  // Contacts
  contactRow: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing.md,
    paddingHorizontal: Spacing.base, paddingVertical: Spacing.md, minHeight: 52,
  },
  contactInfo: { flex: 1, gap: 2 },
  contactName: { ...Typography.secondary, color: Colors.textPrimary, fontWeight: '500' },
  contactSub: { ...Typography.caption, color: Colors.textMuted },
  contactAmount: { ...Typography.secondary, fontWeight: '600' },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: Colors.border, marginHorizontal: Spacing.base },
  exportBtn: { marginTop: Spacing.sm },
});
