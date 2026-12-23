import React, { useState, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Feather } from '@expo/vector-icons';
import { Colors, Spacing, Typography, Radius } from '../../theme';
import { SegmentedControl, Avatar } from '../../components/ui/ContactRow';
import { ConfirmationModal } from '../../components/ui/Feedback';
import { ObsidianInput } from '../../components/ui/Inputs';
import { ObsidianButton } from '../../components/ui/Buttons';
import { useSettings } from '../../hooks/useSettings';
import { useAppStore } from '../../store/appStore';
import { getDb } from '../../db/database';
import {
  exportBackup,
  pickAndParseBackup,
  restoreBackup,
  getDatabaseSize,
  type BackupFile,
  type BackupSummary,
} from '../../utils/backup';
import { formatDate } from '../../utils/dates';
import type { ThemeMode } from '../../db/types';
import type { RootNavProp } from '../../navigation/types';

const THEME_OPTIONS: Array<{ label: string; value: ThemeMode }> = [
  { label: 'Light', value: 'light' },
  { label: 'Dark', value: 'dark' },
  { label: 'System', value: 'system' },
];

const ACCENT_OPTIONS = [
  '#FFFFFF',
  '#A1A1AA',
  '#71717A',
  '#52525B',
  '#3F3F46',
  '#27272A',
];

// ─────────────────────────────────────────────────────────────────────────────
// Settings row
// ─────────────────────────────────────────────────────────────────────────────

function SettingsRow({
  icon,
  label,
  value,
  onPress,
  destructive = false,
  chevron = true,
}: {
  icon: React.ComponentProps<typeof Feather>['name'];
  label: string;
  value?: string;
  onPress?: () => void;
  destructive?: boolean;
  chevron?: boolean;
}) {
  return (
    <TouchableOpacity
      style={styles.row}
      onPress={onPress}
      activeOpacity={0.7}
      disabled={!onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      <View style={styles.rowIcon}>
        <Feather name={icon} size={16} color={destructive ? Colors.negative : Colors.textMuted} />
      </View>
      <Text style={[styles.rowLabel, destructive && { color: Colors.negative }]}>
        {label}
      </Text>
      <View style={styles.rowRight}>
        {value ? <Text style={styles.rowValue}>{value}</Text> : null}
        {chevron && onPress && (
          <Feather name="chevron-right" size={14} color={Colors.textSubtle} />
        )}
      </View>
    </TouchableOpacity>
  );
}

function SectionCard({ children }: { children: React.ReactNode }) {
  return <View style={styles.card}>{children}</View>;
}

function RowDivider() {
  return <View style={styles.rowDivider} />;
}

// ─────────────────────────────────────────────────────────────────────────────
// Settings Screen
// ─────────────────────────────────────────────────────────────────────────────

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<RootNavProp>();
  const { settings, saving, saveSettings } = useSettings();
  const { currencies } = useAppStore();

  const [clearDataVisible, setClearDataVisible] = useState(false);
  const [profileName, setProfileName] = useState(settings?.profileName ?? '');
  const [editingName, setEditingName] = useState(false);
  const [dbSize, setDbSize] = useState('');
  const [backupLoading, setBackupLoading] = useState(false);
  const [restoreLoading, setRestoreLoading] = useState(false);
  // Pending import data — shown in confirmation modal before committing
  const [pendingBackup, setPendingBackup] = useState<BackupFile | null>(null);
  const [pendingSummary, setPendingSummary] = useState<BackupSummary | null>(null);
  const [restoreModalVisible, setRestoreModalVisible] = useState(false);

  const defaultCurrency = currencies.find((c) => c.id === settings?.defaultCurrencyId);

  useEffect(() => {
    getDatabaseSize().then(setDbSize);
  }, []);

  const handleExportBackup = useCallback(async () => {
    if (backupLoading) return;
    try {
      setBackupLoading(true);
      await exportBackup();
    } catch (e) {
      const msg = e instanceof Error ? e.message : '';
      if (!msg.includes('cancel') && !msg.includes('dismissed')) {
        Alert.alert('Export Failed', msg || 'Could not export backup.');
      }
    } finally {
      setBackupLoading(false);
    }
  }, [backupLoading]);

  const handlePickImport = useCallback(async () => {
    if (restoreLoading) return;
    try {
      setRestoreLoading(true);
      const result = await pickAndParseBackup();
      if (!result) return; // cancelled
      setPendingBackup(result.backup);
      setPendingSummary(result.summary);
      setRestoreModalVisible(true);
    } catch (e) {
      Alert.alert(
        'Invalid Backup',
        e instanceof Error ? e.message : 'Could not read backup file.'
      );
    } finally {
      setRestoreLoading(false);
    }
  }, [restoreLoading]);

  const handleConfirmRestore = useCallback(async () => {
    if (!pendingBackup) return;
    setRestoreModalVisible(false);
    try {
      await restoreBackup(pendingBackup);
      getDatabaseSize().then(setDbSize);
      Alert.alert('Restored', 'Your data has been restored successfully.');
    } catch (e) {
      Alert.alert(
        'Restore Failed',
        e instanceof Error ? e.message : 'Could not restore backup.'
      );
    } finally {
      setPendingBackup(null);
      setPendingSummary(null);
    }
  }, [pendingBackup]);

  const handleThemeChange = useCallback(
    (value: string) => saveSettings({ theme: value as ThemeMode }),
    [saveSettings]
  );

  const handleAccentChange = useCallback(
    (color: string) => saveSettings({ accentColor: color }),
    [saveSettings]
  );

  const handleSaveName = useCallback(async () => {
    if (profileName.trim()) {
      await saveSettings({ profileName: profileName.trim() });
    }
    setEditingName(false);
  }, [saveSettings, profileName]);

  const handleClearData = useCallback(async () => {
    try {
      const db = getDb();
      await db.withTransactionAsync(async () => {
        await db.execAsync('DELETE FROM transactions;');
        await db.execAsync('DELETE FROM contacts;');
      });
      setClearDataVisible(false);
      Alert.alert('Done', 'All data has been cleared.');
    } catch {
      Alert.alert('Error', 'Failed to clear data.');
    }
  }, []);

  if (!settings) return null;

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 16 }}
          accessibilityLabel="Go back"
          style={styles.backBtn}
        >
          <Feather name="arrow-left" size={20} color={Colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.title}>Settings</Text>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 48 }]}
      >
        {/* Profile */}
        <Text style={styles.sectionLabel}>PROFILE</Text>
        <SectionCard>
          <View style={styles.profileRow}>
            <Avatar name={settings.profileName} size={48} />
            <View style={styles.profileInfo}>
              {editingName ? (
                <ObsidianInput
                  value={profileName}
                  onChangeText={setProfileName}
                  autoFocus
                  returnKeyType="done"
                  onSubmitEditing={handleSaveName}
                  onBlur={handleSaveName}
                />
              ) : (
                <>
                  <Text style={styles.profileName}>{settings.profileName}</Text>
                  <Text style={styles.profileSub}>
                    Default: {defaultCurrency?.code ?? 'AED'} · {defaultCurrency?.name ?? 'UAE Dirham'}
                  </Text>
                </>
              )}
            </View>
            <TouchableOpacity
              onPress={() => {
                if (editingName) {
                  handleSaveName();
                } else {
                  setProfileName(settings.profileName);
                  setEditingName(true);
                }
              }}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              accessibilityLabel="Edit profile name"
            >
              <Text style={styles.editBtn}>{editingName ? 'Done' : 'Edit'}</Text>
            </TouchableOpacity>
          </View>
        </SectionCard>

        {/* Appearance */}
        <Text style={styles.sectionLabel}>APPEARANCE & THEME</Text>
        <SectionCard>
          <View style={styles.themeSection}>
            <SegmentedControl
              options={THEME_OPTIONS}
              selected={settings.theme}
              onChange={handleThemeChange}
            />
          </View>
          <RowDivider />
          <View style={styles.accentSection}>
            <Text style={styles.accentLabel}>ACCENT COLOR</Text>
            <View style={styles.accentRow}>
              {ACCENT_OPTIONS.map((color) => (
                <TouchableOpacity
                  key={color}
                  style={[
                    styles.accentSwatch,
                    { backgroundColor: color, borderColor: color === '#FFFFFF' ? Colors.border : color },
                    settings.accentColor === color && styles.accentSwatchSelected,
                  ]}
                  onPress={() => handleAccentChange(color)}
                  accessibilityLabel={`Select accent color ${color}`}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: settings.accentColor === color }}
                >
                  {settings.accentColor === color && (
                    <Feather
                      name="check"
                      size={12}
                      color={color === '#FFFFFF' ? Colors.black : Colors.white}
                    />
                  )}
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </SectionCard>

        {/* Default Currency */}
        <Text style={styles.sectionLabel}>DEFAULT CURRENCY</Text>
        <SectionCard>
          {currencies.map((c, idx) => (
            <React.Fragment key={c.id}>
              <TouchableOpacity
                style={styles.row}
                onPress={() => saveSettings({ defaultCurrencyId: c.id })}
                activeOpacity={0.7}
                accessibilityRole="radio"
                accessibilityState={{ selected: c.id === settings.defaultCurrencyId }}
              >
                <Text style={styles.currencyCode}>{c.code}</Text>
                <Text style={styles.currencyName}>{c.name}</Text>
                {c.id === settings.defaultCurrencyId && (
                  <Feather name="check" size={16} color={Colors.positive} />
                )}
              </TouchableOpacity>
              {idx < currencies.length - 1 && <RowDivider />}
            </React.Fragment>
          ))}
        </SectionCard>

        {/* Data & Backup */}
        <Text style={styles.sectionLabel}>DATA & BACKUP</Text>
        <SectionCard>
          <SettingsRow
            icon="download"
            label={backupLoading ? 'Exporting…' : 'Export All Data'}
            onPress={handleExportBackup}
          />
          <RowDivider />
          <SettingsRow
            icon="upload"
            label={restoreLoading ? 'Reading file…' : 'Import Backup'}
            onPress={handlePickImport}
          />
          <RowDivider />
          <SettingsRow
            icon="database"
            label="Database Size"
            value={dbSize || 'Calculating…'}
            chevron={false}
          />
        </SectionCard>

        {/* Security */}
        <Text style={styles.sectionLabel}>SECURITY</Text>
        <SectionCard>
          <SettingsRow
            icon="shield"
            label="App PIN & Biometric"
            onPress={() => navigation.navigate('PinSetup')}
          />
        </SectionCard>

        {/* About */}
        <Text style={styles.sectionLabel}>ABOUT</Text>
        <SectionCard>
          <SettingsRow icon="info" label="Debit & Credit" value="v3.0.0 Pro" chevron={false} />
          <RowDivider />
          <SettingsRow icon="lock" label="All data stored locally" chevron={false} />
          <RowDivider />
          <SettingsRow
            icon="archive"
            label="Archived Contacts"
            onPress={() => navigation.navigate('ArchivedContacts')}
          />
        </SectionCard>

        {/* Danger Zone */}
        <Text style={[styles.sectionLabel, { color: Colors.negative }]}>DANGER ZONE</Text>
        <SectionCard>
          <SettingsRow
            icon="trash-2"
            label="Clear All Data"
            destructive
            onPress={() => setClearDataVisible(true)}
          />
        </SectionCard>
      </ScrollView>

      <ConfirmationModal
        visible={clearDataVisible}
        title="Clear All Data"
        message="This will permanently delete all contacts and transactions. This action cannot be undone."
        confirmLabel="Delete Everything"
        cancelLabel="Cancel"
        destructive
        onConfirm={handleClearData}
        onCancel={() => setClearDataVisible(false)}
      />

      <ConfirmationModal
        visible={restoreModalVisible}
        title="Restore Backup?"
        message={
          pendingSummary
            ? `This will replace ALL your current data with the backup from ${formatDate(new Date(pendingSummary.createdAt))}.\n\n• ${pendingSummary.contactCount} contacts\n• ${pendingSummary.transactionCount} transactions\n• Profile: ${pendingSummary.profileName}\n\nThis cannot be undone.`
            : 'Replace all current data with this backup? This cannot be undone.'
        }
        confirmLabel="Restore"
        cancelLabel="Cancel"
        destructive
        onConfirm={handleConfirmRestore}
        onCancel={() => {
          setRestoreModalVisible(false);
          setPendingBackup(null);
          setPendingSummary(null);
        }}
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
    gap: Spacing.md,
  },
  backBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  title: { ...Typography.heading, color: Colors.textPrimary },
  content: { padding: Spacing.screen, gap: Spacing.sm },
  sectionLabel: {
    ...Typography.micro,
    color: Colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    fontWeight: '600',
    marginTop: Spacing.md,
    marginBottom: Spacing.xs,
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.border,
    overflow: 'hidden',
  },
  rowDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: Colors.border,
    marginHorizontal: Spacing.base,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.base,
    paddingVertical: Spacing.md,
    minHeight: 44,
    gap: Spacing.md,
  },
  rowIcon: { width: 24, alignItems: 'center' },
  rowLabel: { ...Typography.body, color: Colors.textPrimary, flex: 1 },
  rowRight: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xs },
  rowValue: { ...Typography.secondary, color: Colors.textMuted },
  // Profile
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.base,
    gap: Spacing.md,
  },
  profileInfo: { flex: 1, gap: 3 },
  profileName: { ...Typography.body, color: Colors.textPrimary, fontWeight: '600' },
  profileSub: { ...Typography.caption, color: Colors.textMuted },
  editBtn: { ...Typography.secondary, color: Colors.textSecondary, fontWeight: '500' },
  // Appearance
  themeSection: { padding: Spacing.base },
  accentSection: { padding: Spacing.base, gap: Spacing.sm },
  accentLabel: {
    ...Typography.micro,
    color: Colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  accentRow: { flexDirection: 'row', gap: Spacing.sm, flexWrap: 'wrap' },
  accentSwatch: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  accentSwatchSelected: { borderWidth: 2 },
  // Currency
  currencyCode: { ...Typography.body, color: Colors.textPrimary, fontWeight: '600', width: 48 },
  currencyName: { ...Typography.body, color: Colors.textSecondary, flex: 1 },
});
