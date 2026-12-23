import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
  Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Feather } from '@expo/vector-icons';
import { Colors, Spacing, Typography, Radius } from '../../theme';
import { getAllContacts, unarchiveContact } from '../../db/queries/contacts';
import { Avatar } from '../../components/ui/ContactRow';
import { EmptyState, LoadingState } from '../../components/ui/Feedback';
import { FadeSlideIn } from '../../components/ui/Animated';
import * as Haptics from '../../utils/haptics';
import type { Contact } from '../../db/types';
import type { RootNavProp } from '../../navigation/types';

export default function ArchivedContactsScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<RootNavProp>();
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      // getAllContacts(true) fetches only archived ones
      const all = await getAllContacts(true);
      setContacts(all.filter((c) => c.archived));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, [load]);

  const handleUnarchive = useCallback(async (contact: Contact) => {
    Alert.alert(
      'Restore Contact',
      `Restore ${contact.name} to your active ledgers?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Restore',
          onPress: async () => {
            await unarchiveContact(contact.id);
            await Haptics.success();
            await load();
          },
        },
      ]
    );
  }, [load]);

  const renderItem = useCallback(({ item, index }: { item: Contact; index: number }) => (
    <FadeSlideIn delay={index * 40} duration={240}>
      <View style={styles.row}>
        <Avatar name={item.name} size={42} />
        <View style={styles.info}>
          <Text style={styles.name}>{item.name}</Text>
          <Text style={styles.sub}>
            {item.category.charAt(0) + item.category.slice(1).toLowerCase()}
            {item.phone ? ` · ${item.phone}` : ''}
          </Text>
          <Text style={styles.archivedDate}>
            Archived
          </Text>
        </View>
        <TouchableOpacity
          style={styles.restoreBtn}
          onPress={() => handleUnarchive(item)}
          activeOpacity={0.75}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          accessibilityLabel={`Restore ${item.name}`}
        >
          <Feather name="rotate-ccw" size={16} color={Colors.textSecondary} />
          <Text style={styles.restoreText}>Restore</Text>
        </TouchableOpacity>
      </View>
    </FadeSlideIn>
  ), [handleUnarchive]);

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.backBtn}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 16 }}
        >
          <Feather name="arrow-left" size={20} color={Colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.title}>Archived Contacts</Text>
        <View style={{ width: 44 }} />
      </View>

      {loading ? (
        <LoadingState message="Loading archived contacts…" />
      ) : (
        <FlatList
          data={contacts}
          keyExtractor={(c) => c.id}
          renderItem={renderItem}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={Colors.textMuted}
            />
          }
          ItemSeparatorComponent={() => <View style={styles.divider} />}
          ListEmptyComponent={
            <EmptyState
              iconName="archive"
              title="No archived contacts"
              subtitle="Contacts you archive will appear here. You can restore them at any time."
            />
          }
          contentContainerStyle={contacts.length === 0 ? { flex: 1 } : { paddingBottom: insets.bottom + Spacing.xl }}
          showsVerticalScrollIndicator={false}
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
    paddingHorizontal: Spacing.screen,
    paddingVertical: Spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.border,
  },
  backBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  title: { ...Typography.section, color: Colors.textPrimary, flex: 1, textAlign: 'center' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.screen,
    paddingVertical: Spacing.md,
    gap: Spacing.md,
  },
  info: { flex: 1, gap: 3 },
  name: { ...Typography.body, color: Colors.textSecondary, fontWeight: '500' },
  sub: { ...Typography.caption, color: Colors.textMuted },
  archivedDate: { ...Typography.micro, color: Colors.textSubtle, marginTop: 2 },
  restoreBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  restoreText: { ...Typography.caption, color: Colors.textSecondary, fontWeight: '500' },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: Colors.border,
    marginHorizontal: Spacing.screen,
  },
});
