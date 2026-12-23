import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Platform,
  Modal,
} from 'react-native';
import DateTimePicker, {
  type DateTimePickerEvent,
} from '@react-native-community/datetimepicker';
import { Feather } from '@expo/vector-icons';
import { Colors, Spacing, Typography, Radius } from '../../theme';
import { formatDate } from '../../utils/dates';

// ─────────────────────────────────────────────────────────────────────────────
// DatePicker
//
// On Android: opens the native date picker dialog inline.
// On iOS: wraps in a modal with Done/Cancel buttons.
//
// Usage:
//   <DatePicker
//     label="TRANSACTION DATE"
//     value={date}
//     onChange={(d) => setDate(d)}
//     maximumDate={new Date()}   // optional
//     minimumDate={new Date('2000-01-01')}  // optional
//   />
// ─────────────────────────────────────────────────────────────────────────────

interface DatePickerProps {
  label?: string;
  value: Date;
  onChange: (date: Date) => void;
  minimumDate?: Date;
  maximumDate?: Date;
  optional?: boolean;
  /** If true, show a "Clear" button that sets value to null (requires nullable value) */
  clearable?: boolean;
  onClear?: () => void;
  placeholder?: string;
}

export function DatePicker({
  label,
  value,
  onChange,
  minimumDate,
  maximumDate,
  optional = false,
  clearable = false,
  onClear,
  placeholder,
}: DatePickerProps) {
  const [show, setShow] = useState(false);
  // iOS needs a temp value while the picker is open (commit only on Done)
  const [tempDate, setTempDate] = useState(value);

  const handleAndroidChange = (
    event: DateTimePickerEvent,
    selected?: Date
  ) => {
    // On Android the picker dismisses itself
    setShow(false);
    if (event.type === 'set' && selected) {
      onChange(selected);
    }
    // event.type === 'dismissed' → do nothing
  };

  const handleIOSChange = (
    _event: DateTimePickerEvent,
    selected?: Date
  ) => {
    if (selected) setTempDate(selected);
  };

  const handleIOSDone = () => {
    setShow(false);
    onChange(tempDate);
  };

  const handleIOSCancel = () => {
    setShow(false);
    setTempDate(value); // reset temp
  };

  const openPicker = () => {
    setTempDate(value);
    setShow(true);
  };

  return (
    <View style={styles.container}>
      {label && <Text style={styles.label}>{label}</Text>}

      <TouchableOpacity
        style={styles.trigger}
        onPress={openPicker}
        activeOpacity={0.75}
        accessibilityRole="button"
        accessibilityLabel={label ?? 'Select date'}
        accessibilityHint="Opens date picker"
      >
        <Feather name="calendar" size={16} color={Colors.textMuted} />
        <Text style={styles.triggerText}>
          {placeholder && !value
            ? placeholder
            : formatDate(value)}
        </Text>
        <View style={styles.triggerRight}>
          {optional && (
            <Text style={styles.optionalTag}>optional</Text>
          )}
          <Feather name="chevron-down" size={14} color={Colors.textSubtle} />
        </View>
      </TouchableOpacity>

      {clearable && onClear && (
        <TouchableOpacity
          style={styles.clearBtn}
          onPress={onClear}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Text style={styles.clearText}>Clear</Text>
        </TouchableOpacity>
      )}

      {/* Android: renders inline dialog, no wrapper needed */}
      {Platform.OS === 'android' && show && (
        <DateTimePicker
          value={value}
          mode="date"
          display="default"
          onChange={handleAndroidChange}
          minimumDate={minimumDate}
          maximumDate={maximumDate}
          themeVariant="dark"
        />
      )}

      {/* iOS: wrap in modal with Done/Cancel */}
      {Platform.OS === 'ios' && (
        <Modal
          visible={show}
          transparent
          animationType="slide"
          statusBarTranslucent
        >
          <View style={styles.iosOverlay}>
            <View style={styles.iosSheet}>
              <View style={styles.iosHeader}>
                <TouchableOpacity
                  onPress={handleIOSCancel}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  <Text style={styles.iosCancelBtn}>Cancel</Text>
                </TouchableOpacity>
                <Text style={styles.iosTitle}>{label ?? 'Select Date'}</Text>
                <TouchableOpacity
                  onPress={handleIOSDone}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  <Text style={styles.iosDoneBtn}>Done</Text>
                </TouchableOpacity>
              </View>
              <DateTimePicker
                value={tempDate}
                mode="date"
                display="spinner"
                onChange={handleIOSChange}
                minimumDate={minimumDate}
                maximumDate={maximumDate}
                themeVariant="dark"
                style={styles.iosPicker}
              />
            </View>
          </View>
        </Modal>
      )}
    </View>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// OptionalDatePicker — for due date fields that can be null
// ─────────────────────────────────────────────────────────────────────────────

interface OptionalDatePickerProps {
  label?: string;
  value: Date | null;
  onChange: (date: Date | null) => void;
  minimumDate?: Date;
}

export function OptionalDatePicker({
  label,
  value,
  onChange,
  minimumDate,
}: OptionalDatePickerProps) {
  const [show, setShow] = useState(false);
  const [tempDate, setTempDate] = useState<Date>(value ?? new Date());
  const today = new Date();

  const handleAndroidChange = (
    event: DateTimePickerEvent,
    selected?: Date
  ) => {
    setShow(false);
    if (event.type === 'set' && selected) {
      onChange(selected);
    }
  };

  const handleIOSChange = (_: DateTimePickerEvent, selected?: Date) => {
    if (selected) setTempDate(selected);
  };

  return (
    <View style={styles.container}>
      {label && <Text style={styles.label}>{label}</Text>}

      {value ? (
        <View style={styles.optionalRow}>
          <TouchableOpacity
            style={[styles.trigger, { flex: 1 }]}
            onPress={() => { setTempDate(value); setShow(true); }}
            activeOpacity={0.75}
            accessibilityRole="button"
            accessibilityLabel={label ?? 'Select due date'}
          >
            <Feather name="calendar" size={16} color={Colors.textMuted} />
            <Text style={styles.triggerText}>{formatDate(value)}</Text>
            <Feather name="chevron-down" size={14} color={Colors.textSubtle} />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.removeDateBtn}
            onPress={() => onChange(null)}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            accessibilityLabel="Remove due date"
          >
            <Feather name="x" size={16} color={Colors.textMuted} />
          </TouchableOpacity>
        </View>
      ) : (
        <TouchableOpacity
          style={styles.addDateBtn}
          onPress={() => { setTempDate(today); setShow(true); onChange(today); }}
          activeOpacity={0.75}
          accessibilityRole="button"
          accessibilityLabel="Set due date"
        >
          <Feather name="plus" size={14} color={Colors.textMuted} />
          <Text style={styles.addDateText}>Set due date</Text>
        </TouchableOpacity>
      )}

      {Platform.OS === 'android' && show && (
        <DateTimePicker
          value={tempDate}
          mode="date"
          display="default"
          onChange={handleAndroidChange}
          minimumDate={minimumDate ?? today}
          themeVariant="dark"
        />
      )}

      {Platform.OS === 'ios' && (
        <Modal visible={show} transparent animationType="slide" statusBarTranslucent>
          <View style={styles.iosOverlay}>
            <View style={styles.iosSheet}>
              <View style={styles.iosHeader}>
                <TouchableOpacity onPress={() => { setShow(false); onChange(null); }}>
                  <Text style={styles.iosCancelBtn}>Cancel</Text>
                </TouchableOpacity>
                <Text style={styles.iosTitle}>{label ?? 'Due Date'}</Text>
                <TouchableOpacity onPress={() => { setShow(false); onChange(tempDate); }}>
                  <Text style={styles.iosDoneBtn}>Done</Text>
                </TouchableOpacity>
              </View>
              <DateTimePicker
                value={tempDate}
                mode="date"
                display="spinner"
                onChange={handleIOSChange}
                minimumDate={minimumDate ?? today}
                themeVariant="dark"
                style={styles.iosPicker}
              />
            </View>
          </View>
        </Modal>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.xs,
  },
  label: {
    ...Typography.micro,
    color: Colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    fontWeight: '600',
  },
  trigger: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceElevated,
    borderRadius: Radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.border,
    paddingHorizontal: Spacing.md,
    height: 52,
    gap: Spacing.sm,
  },
  triggerText: {
    flex: 1,
    ...Typography.body,
    color: Colors.textPrimary,
  },
  triggerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  optionalTag: {
    ...Typography.micro,
    color: Colors.textSubtle,
    fontStyle: 'italic',
  },
  clearBtn: {
    alignSelf: 'flex-end',
    marginTop: 2,
  },
  clearText: {
    ...Typography.caption,
    color: Colors.textMuted,
  },
  // Optional date row
  optionalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  removeDateBtn: {
    width: 44,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.surfaceElevated,
    borderRadius: Radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.border,
  },
  addDateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.md,
    height: 52,
    backgroundColor: Colors.surfaceElevated,
    borderRadius: Radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.border,
    borderStyle: 'dashed',
  },
  addDateText: {
    ...Typography.body,
    color: Colors.textMuted,
  },
  // iOS modal
  iosOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
  },
  iosSheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.border,
    paddingBottom: 34,
  },
  iosHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.base,
    paddingVertical: Spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.border,
  },
  iosTitle: {
    ...Typography.section,
    color: Colors.textPrimary,
  },
  iosCancelBtn: {
    ...Typography.body,
    color: Colors.textSecondary,
    minWidth: 56,
  },
  iosDoneBtn: {
    ...Typography.body,
    color: Colors.textPrimary,
    fontWeight: '600',
    minWidth: 56,
    textAlign: 'right',
  },
  iosPicker: {
    backgroundColor: Colors.surface,
  },
});
