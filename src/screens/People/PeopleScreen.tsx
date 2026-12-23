import React, { useState, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Colors, Spacing, Typography, Radius } from '../../theme';
import { useContactsWithBalance } from '../../hooks/useContacts';
import { useAutoRefresh } from '../../hooks/useAutoRefresh';
import { ContactRow, Divider } from '../../components/ui/ContactRow';
import { SearchInput } from '../../components/ui/Inputs';
import { ChipButton } from '../../components/ui/Buttons';
import { EmptyState, LoadingState } from '../../components/ui/Feedback';
import type { RootNavProp } from '../../navigation/types';
import type { ContactWithBalance } from '../../db/types';

type FilterType = 'ALL' | 'OWE_ME' | 'I_OWE' | 'OVERDUE' | 'SETTLED';
type SortType = 'NAME' | 'BALANCE_HIGH' | 'NEWEST' | 'DUE_DATE';

const FILTERS: Array<{ label: string; value: FilterType }> = [
  { label: 'All', value: 'ALL' },
  { label: 'Owe Me', value: 'OWE_ME' },
  { label: 'I Owe', value: 'I_OWE' },
  { label: 'Overdue', value: 'OVERDUE' },
  { label: 'Settled', value: 'SETTLED' },
];

function applyFilter(
  contacts: ContactWithBalance[],
  filter: FilterType,
  query: string
): ContactWithBalance[] {
  let result = contacts;

  // Text search
  if (query.trim()) {
    const q = query.toLowerCase();
    result = result.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        (c.phone?.toLowerCase().includes(q) ?? false)
    );
  }

  // Balance filter
  switch (filter) {
    case 'OWE_ME':
      result = result.filter((c) =>
        c.balances.some((b) => b.receivable > b.payable)
      );
      break;
    case 'I_OWE':
      result = result.filter((c) =>
        c.balances.some((b) => b.payable > b.receivable)
      );
      break;
    case 'OVERDUE':
      result = result.filter((c) => c.hasOverdue);
      break;
    case 'SETTLED':
      result = result.filter((c) =>
        c.balances.every((b) => b.receivable === 0 && b.payable === 0)
      );
      break;
  }

  return result;
}

function applySort(contacts: ContactWithBalance[], sort: SortType): ContactWithBalance[] {
  const copy = [...contacts];
  switch (sort) {
    case 'NAME':
      return copy.sort((a, b) => a.name.localeCompare(b.name));
    case 'BALANCE_HIGH':
      return copy.sort((a, b) => {
        const aNet = a.balances.reduce((s, bal) => s + bal.receivable - bal.payable, 0);
        const bNet = b.balances.reduce((s, bal) => s + bal.receivable - bal.payable, 0);
        return Math.abs(bNet) - Math.abs(aNet);
      });
    case 'NEWEST':
      return copy.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    case 'DUE_DATE':
      return copy.sort((a, b) => {
        if (!a.earliestDueDate && !b.earliestDueDate) return 0;
        if (!a.earliestDueDate) return 1;
        if (!b.earliestDueDate) return -1;
        return a.earliestDueDate.getTime() - b.earliestDueDate.getTime();
      });
  }
}

export default function PeopleScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<RootNavProp>();
  const { contactsWithBalance, loading, reload } = useContactsWithBalance();

  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<FilterType>('ALL');
  const [sort, setSort] = useState<SortType>('NAME');
  const [refreshing, setRefreshing] = useState(false);

  const filtered = useMemo(
    () => applySort(applyFilter(contactsWithBalance, filter, query), sort),
    [contactsWithBalance, filter, query, sort]
  );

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

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>People</Text>
        <TouchableOpacity
          style={styles.addBtn}
          onPress={() => navigation.navigate('AddContact', {})}
          activeOpacity={0.7}
        >
          <Text style={styles.addBtnText}>+ Add</Text>
        </TouchableOpacity>
      </View>

      {/* Search */}
      <View style={styles.searchSection}>
        <SearchInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search people..."
        />
      </View>

      {/* Filter chips */}
      <View style={styles.filterRow}>
        <FlatList
          data={FILTERS}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterContent}
          keyExtractor={(item) => item.value}
          renderItem={({ item }) => (
            <ChipButton
              label={item.label}
              selected={filter === item.value}
              onPress={() => setFilter(item.value)}
            />
          )}
        />
      </View>

      {/* Sort row */}
      <View style={styles.sortRow}>
        <Text style={styles.sortLabel}>Sort:</Text>
        <TouchableOpacity onPress={() => setSort('NAME')} style={styles.sortBtn}>
          <Text style={[styles.sortBtnText, sort === 'NAME' && styles.sortBtnActive]}>
            Name
          </Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => setSort('BALANCE_HIGH')} style={styles.sortBtn}>
          <Text style={[styles.sortBtnText, sort === 'BALANCE_HIGH' && styles.sortBtnActive]}>
            Balance
          </Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => setSort('DUE_DATE')} style={styles.sortBtn}>
          <Text style={[styles.sortBtnText, sort === 'DUE_DATE' && styles.sortBtnActive]}>
            Due Date
          </Text>
        </TouchableOpacity>
        <Text style={styles.countLabel}>
          {filtered.length} {filtered.length === 1 ? 'person' : 'people'}
        </Text>
      </View>

      {/* Contact list */}
      {loading ? (
        <LoadingState message="Loading people..." />
      ) : (
        <FlatList
          data={filtered}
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
          ListEmptyComponent={
            <EmptyState
              iconName={query ? 'search' : 'users'}
              title={query ? 'No results' : 'No ledgers yet'}
              subtitle={
                query
                  ? `No people matching "${query}"`
                  : 'Add your first person to start tracking money.'
              }
              actionLabel={!query ? 'Add Person' : undefined}
              onAction={
                !query ? () => navigation.navigate('AddContact', {}) : undefined
              }
            />
          }
          showsVerticalScrollIndicator={false}
          contentContainerStyle={
            filtered.length === 0 ? { flex: 1 } : { paddingBottom: Spacing.xl }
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
  },
  title: { ...Typography.heading, color: Colors.textPrimary },
  addBtn: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs + 2,
    borderRadius: Radius.pill,
    backgroundColor: Colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.border,
  },
  addBtnText: { ...Typography.caption, color: Colors.textSecondary, fontWeight: '600' },
  searchSection: {
    paddingHorizontal: Spacing.screen,
    marginBottom: Spacing.sm,
  },
  filterRow: { marginBottom: Spacing.sm },
  filterContent: {
    paddingHorizontal: Spacing.screen,
    gap: Spacing.xs,
  },
  sortRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.screen,
    paddingVertical: Spacing.sm,
    gap: Spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.border,
    marginBottom: Spacing.xs,
  },
  sortLabel: { ...Typography.caption, color: Colors.textSubtle },
  sortBtn: { paddingVertical: 2 },
  sortBtnText: { ...Typography.caption, color: Colors.textMuted },
  sortBtnActive: { color: Colors.textPrimary, fontWeight: '600' },
  countLabel: {
    ...Typography.caption,
    color: Colors.textSubtle,
    marginLeft: 'auto',
  },
});
