import React, { useState, useRef, useCallback, useEffect } from 'react';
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
import { Colors, Spacing, Typography } from '../../theme';
import { ObsidianButton } from '../../components/ui/Buttons';
import { ObsidianInput } from '../../components/ui/Inputs';
import { ChipButton } from '../../components/ui/Buttons';
import { LoadingState } from '../../components/ui/Feedback';
import { useContacts } from '../../hooks/useContacts';
import type { ContactCategory } from '../../db/types';
import type { RootNavProp, EditContactRouteProp } from '../../navigation/types';

const CATEGORIES: Array<{ label: string; value: ContactCategory }> = [
  { label: 'Personal', value: 'PERSONAL' },
  { label: 'Business', value: 'BUSINESS' },
  { label: 'Family', value: 'FAMILY' },
  { label: 'Other', value: 'OTHER' },
];

export default function EditContactScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<RootNavProp>();
  const route = useRoute<EditContactRouteProp>();
  const { contactId } = route.params;
  const { contacts, editContact } = useContacts();

  const contact = contacts.find((c) => c.id === contactId);

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [category, setCategory] = useState<ContactCategory>('PERSONAL');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<{ name?: string }>({});

  const phoneRef = useRef<TextInputInstance>(null);

  // Populate form when contact loads
  useEffect(() => {
    if (contact) {
      setName(contact.name);
      setPhone(contact.phone ?? '');
      setCategory(contact.category);
      setNotes(contact.notes ?? '');
    }
  }, [contact]);

  const handleSave = useCallback(async () => {
    if (!name.trim()) {
      setErrors({ name: 'Name is required' });
      return;
    }
    try {
      setSaving(true);
      await editContact(contactId, {
        name: name.trim(),
        phone: phone.trim() || null,
        category,
        notes: notes.trim() || null,
      });
      navigation.goBack();
    } catch (e) {
      setErrors({ name: e instanceof Error ? e.message : 'Failed to save' });
    } finally {
      setSaving(false);
    }
  }, [editContact, contactId, name, phone, category, notes, navigation]);

  if (!contact) return <LoadingState message="Loading..." />;

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={[styles.inner, { paddingTop: insets.top }]}>
        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 16 }}
            accessibilityLabel="Cancel"
          >
            <Text style={styles.cancelBtn}>Cancel</Text>
          </TouchableOpacity>
          <Text style={styles.title}>Edit Person</Text>
          <TouchableOpacity
            onPress={handleSave}
            disabled={saving}
            hitSlop={{ top: 8, bottom: 8, left: 16, right: 8 }}
            accessibilityLabel="Save"
          >
            <Text style={[styles.saveTopBtn, saving && { opacity: 0.4 }]}>Save</Text>
          </TouchableOpacity>
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 48 }]}
        >
          <ObsidianInput
            label="FULL NAME"
            value={name}
            onChangeText={setName}
            autoCapitalize="words"
            returnKeyType="next"
            onSubmitEditing={() => phoneRef.current?.focus()}
            error={errors.name}
            containerStyle={styles.field}
          />
          <ObsidianInput
            ref={phoneRef}
            label="PHONE NUMBER"
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
            returnKeyType="done"
            containerStyle={styles.field}
          />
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
          <ObsidianInput
            label="NOTES (OPTIONAL)"
            value={notes}
            onChangeText={setNotes}
            multiline
            numberOfLines={3}
            containerStyle={styles.field}
            style={styles.notesInput}
          />
          <ObsidianButton
            label="Save Changes"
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
