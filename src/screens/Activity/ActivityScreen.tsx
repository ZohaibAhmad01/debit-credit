import React, { useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Feather } from '@expo/vector-icons';
import { Colors, Spacing, Typography } from '../../theme';
import { useRecentActivity } from '../../hooks/useTransactions';
import { useAutoRefresh } from '../../hooks/useAutoRefresh';
import { TransactionRow } from '../../components/ui/TransactionRow';
import { AttachmentViewer } from '../../components/ui/AttachmentViewer';
import { EmptyState, LoadingState } from '../../components/ui/Feedback';
import { formatDate } from '../../utils/dates';
import type { TransactionDetailRow } from '../../db/queries/transactions';
import type { RootNavProp } from '../../navigation/types';

// Group transactions by date for section headers
function groupByDate(
  transactions: TransactionDetailRow[]
): Array<{ date: string; items: TransactionDetailRow[] }> {
  const map = new Map<string, TransactionDetailRow[]>();
  for (const tx of transactions) {
    const dateKey = formatDate(new Date(tx.transaction_date));
    const existing = map.get(dateKey);
    if (existing) {
      existing.push(tx);
    } else {
      map.set(dateKey, [tx]);
    }
  }
  return Array.from(map.entries()).map(([date, items]) => ({ date, items }));
}

type ListItem =
  | { type: 'header'; date: string; key: string }
  | { type: 'transaction'; tx: TransactionDetailRow; key: string };

export default function ActivityScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<RootNavProp>();
  const { transactions, loading, reload } = useRecentActivity(100);
  const [refreshing, setRefreshing] = React.useState(false);

  useAutoRefresh(reload, 3000);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await reload();
    setRefreshing(false);
  }, [reload]);

  const grouped = groupByDate(transactions);

  const listData: ListItem[] = grouped.flatMap(({ date, items }) => [
    { type: 'header' as const, date, key: `h-${date}` },
    ...items.map((tx) => ({ type: 'transaction' as const, tx, key: tx.id })),
  ]);

  const renderItem = useCallback(
    ({ item }: { item: ListItem }) => {
      if (item.type === 'header') {
        return (
          <View style={styles.dateHeader}>
            <Text style={styles.dateHeaderText}>{item.date}</Text>
          </View>
        );
      }
      const tx = item.tx;
      return (
        <View>
          <TransactionRow
            transaction={tx}
            showContact
            onPress={() =>
              navigation.navigate('PersonDetails', { contactId: tx.contact_id })
            }
          />
          {tx.attachment_uri && tx.attachment_name && tx.attachment_type && (
            <View style={styles.attachmentWrap}>
              <AttachmentViewer
                uri={tx.attachment_uri}
                name={tx.attachment_name}
                type={tx.attachment_type as 'image' | 'pdf'}
                size={tx.attachment_size ?? 0}
              />
            </View>
          )}
        </View>
      );
    },
    [navigation]
  );

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Text style={styles.title}>Activity</Text>
        <TouchableOpacity
          onPress={() => navigation.navigate('AddTransaction', {})}
          style={styles.addBtn}
          accessibilityLabel="Add transaction"
          accessibilityRole="button"
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Feather name="plus" size={20} color={Colors.textSecondary} />
        </TouchableOpacity>
      </View>

      {loading ? (
        <LoadingState message="Loading activity..." />
      ) : (
        <FlatList
          data={listData}
          keyExtractor={(item) => item.key}
          renderItem={renderItem}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={Colors.textMuted}
            />
          }
          ListEmptyComponent={
            <EmptyState
              iconName="activity"
              title="No activity yet"
              subtitle="Transactions you record will appear here."
              actionLabel="Add Transaction"
              onAction={() => navigation.navigate('AddTransaction', {})}
            />
          }
          showsVerticalScrollIndicator={false}
          contentContainerStyle={
            listData.length === 0
              ? { flex: 1 }
              : { paddingBottom: insets.bottom + Spacing.xl }
          }
        />
      )}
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
    paddingTop: Spacing.base,
    paddingBottom: Spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.border,
  },
  title: { ...Typography.heading, color: Colors.textPrimary },
  addBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dateHeader: {
    paddingHorizontal: Spacing.screen,
    paddingTop: Spacing.base,
    paddingBottom: Spacing.xs,
    backgroundColor: Colors.background,
  },
  dateHeaderText: {
    ...Typography.caption,
    color: Colors.textSubtle,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  attachmentWrap: {
    paddingHorizontal: Spacing.screen,
    paddingBottom: Spacing.md,
  },
});
