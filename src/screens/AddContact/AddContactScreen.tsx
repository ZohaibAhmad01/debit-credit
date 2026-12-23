import React, { useState, useRef, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  type TextInputInstance,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import { Feather } from '@expo/vector-icons';
import { Colors, Spacing, Typography, Radius } from '../../theme';
import { ObsidianButton } from '../../components/ui/Buttons';
import { ObsidianInput } from '../../components/ui/Inputs';
import { ChipButton } from '../../components/ui/Buttons';
import { useContacts } from '../../hooks/useContacts';
import type { ContactCategory } from '../../db/types';
import type { RootNavProp, AddContactRouteProp } from '../../navigation/types';

const CATEGORIES: Array<{ label: string; value: ContactCategory }> = [
  { label: 'Personal', value: 'PERSONAL' },
  { label: 'Business', value: 'BUSINESS' },
  { label: 'Family', value: 'FAMILY' },
  { label: 'Other', value: 'OTHER' },
];

export default function AddContactScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<RootNavProp>();
  const route = useRoute<AddContactRouteProp>();
  const { addContact } = useContacts();

  const [name, setName] = useState(route.params?.prefillName ?? '');
  const [phone, setPhone] = useState('');
  const [category, setCategory] = useState<ContactCategory>('PERSONAL');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<{ name?: string }>({});

  const phoneRef = useRef<TextInputInstance>(null);

  const validate = useCallback((): boolean => {
    const newErrors: { name?: string } = {};
    if (!name.trim()) newErrors.name = 'Name is required';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [name]);

  const handleSave = useCallback(async () => {
    if (!validate()) return;
    try {
      setSaving(true);
      const contact = await addContact({
        name: name.trim(),
        phone: phone.trim() || null,
        category,
        notes: notes.trim() || null,
      });
      // Go to person details after creating
      navigation.replace('PersonDetails', { contactId: contact.id });
    } catch (e) {
      setErrors({ name: e instanceof Error ? e.message : 'Failed to save' });
    } finally {
      setSaving(false);
    }
  }, [validate, addContact, name, phone, category, notes, navigation]);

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
            accessibilityLabel="Cancel"
            accessibilityRole="button"
          >
            <Text style={styles.cancelBtn}>Cancel</Text>
          </TouchableOpacity>
          <Text style={styles.title}>Add Person</Text>
          <TouchableOpacity
            onPress={handleSave}
            disabled={saving}
            hitSlop={{ top: 8, bottom: 8, left: 16, right: 8 }}
            accessibilityLabel="Save person"
            accessibilityRole="button"
          >
            <Text style={[styles.saveTopBtn, saving && { opacity: 0.4 }]}>Save</Text>
          </TouchableOpacity>
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 48 }]}
        >
          {/* Avatar preview */}
          <View style={styles.avatarSection}>
            <View style={styles.avatarCircle}>
              {name.trim() ? (
                <Text style={styles.avatarInitials}>
                  {name.trim().split(' ').map((p) => p[0]).join('').slice(0, 2).toUpperCase()}
                </Text>
              ) : (
                <Feather name="user" size={28} color={Colors.textSubtle} />
              )}
            </View>
          </View>

          {/* Full name */}
          <ObsidianInput
            label="FULL NAME"
            value={name}
            onChangeText={setName}
            placeholder="e.g. James Anderson"
            autoFocus
            autoCapitalize="words"
            returnKeyType="next"
            onSubmitEditing={() => phoneRef.current?.focus()}
            error={errors.name}
            containerStyle={styles.field}
            accessibilityLabel="Full name"
          />

          {/* Phone */}
          <ObsidianInput
            ref={phoneRef}
            label="PHONE NUMBER"
            value={phone}
            onChangeText={setPhone}
            placeholder="+971 50 123 4567"
            keyboardType="phone-pad"
            returnKeyType="done"
            containerStyle={styles.field}
            accessibilityLabel="Phone number"
          />

          {/* Category */}
          <View style={styles.field}>
            <Text style={styles.fieldLabel}>CATEGORY</Text>
            <View style={styles.chipRow}>
              {CATEGORIES.map((cat) => (
                <ChipButton
                  key={cat.value}
                  label={cat.label}
                  selected={category === cat.value}
                  onPress={() => setCategory(cat.value)}
                />
              ))}
            </View>
          </View>

          {/* Notes */}
          <ObsidianInput
            label="NOTES (OPTIONAL)"
            value={notes}
            onChangeText={setNotes}
            placeholder="Any additional info..."
            multiline
            numberOfLines={3}
            containerStyle={styles.field}
            style={styles.notesInput}
            accessibilityLabel="Notes"
          />

          <ObsidianButton
            label="Save & Create Ledger"
            onPress={handleSave}
            loading={saving}
            disabled={!name.trim()}
            style={styles.saveBtn}
          />
        </ScrollView>
      </View>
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
  cancelBtn: { ...Typography.body, color: Colors.textSecondary, minWidth: 56 },
  title: { ...Typography.section, color: Colors.textPrimary },
  saveTopBtn: { ...Typography.body, color: Colors.textPrimary, fontWeight: '600', minWidth: 56, textAlign: 'right' },
  content: { padding: Spacing.screen, gap: Spacing.lg },
  avatarSection: { alignItems: 'center', paddingVertical: Spacing.lg },
  avatarCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: Colors.surfaceElevated,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitials: {
    fontSize: 28,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  field: { gap: Spacing.xs },
  fieldLabel: {
    ...Typography.micro,
    color: Colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    fontWeight: '600',
  },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  notesInput: { minHeight: 80, textAlignVertical: 'top' },
  saveBtn: { marginTop: Spacing.md },
});
