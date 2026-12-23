/**
 * AttachmentPicker
 *
 * Lets the user attach a receipt image (JPG/PNG/WEBP) or PDF to a transaction.
 * - All files stay LOCAL on the device — nothing is uploaded.
 * - Only the file URI/metadata is stored in SQLite.
 * - The component is fully optional; transactions are valid without attachments.
 */

import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Image,
  Alert,
  ActivityIndicator,
  Platform,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import { Feather } from '@expo/vector-icons';
import { Colors, Spacing, Typography, Radius } from '../../theme';

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────

export interface AttachmentFile {
  uri: string;
  name: string;
  type: 'image' | 'pdf';
  size: number;
}

interface AttachmentPickerProps {
  value: AttachmentFile | null;
  onChange: (file: AttachmentFile | null) => void;
}

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────

function humanFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function filenameFromUri(uri: string): string {
  return uri.split('/').pop() ?? 'attachment';
}

// ─────────────────────────────────────────────────────────────────────────────
// Component
// ─────────────────────────────────────────────────────────────────────────────

export function AttachmentPicker({ value, onChange }: AttachmentPickerProps) {
  const [loading, setLoading] = useState(false);

  const pickImage = useCallback(async () => {
    // Request permissions first (required on iOS, recommended on Android 13+)
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert(
        'Permission Required',
        'Please allow access to your photo library to attach receipts.',
        [{ text: 'OK' }]
      );
      return;
    }

    try {
      setLoading(true);
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: false,
        quality: 0.85,
        allowsMultipleSelection: false,
      });

      if (result.canceled || result.assets.length === 0) return;

      const asset = result.assets[0];
      const file: AttachmentFile = {
        uri: asset.uri,
        name: asset.fileName ?? filenameFromUri(asset.uri),
        type: 'image',
        size: asset.fileSize ?? 0,
      };
      onChange(file);
    } catch (e) {
      Alert.alert('Error', 'Could not load image. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [onChange]);

  const takePhoto = useCallback(async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert(
        'Permission Required',
        'Please allow camera access to take receipt photos.',
        [{ text: 'OK' }]
      );
      return;
    }

    try {
      setLoading(true);
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: false,
        quality: 0.85,
      });

      if (result.canceled || result.assets.length === 0) return;

      const asset = result.assets[0];
      const file: AttachmentFile = {
        uri: asset.uri,
        name: asset.fileName ?? `photo_${Date.now()}.jpg`,
        type: 'image',
        size: asset.fileSize ?? 0,
      };
      onChange(file);
    } catch (e) {
      Alert.alert('Error', 'Could not take photo. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [onChange]);

  const pickDocument = useCallback(async () => {
    try {
      setLoading(true);
      const result = await DocumentPicker.getDocumentAsync({
        type: 'application/pdf',
        copyToCacheDirectory: true, // copies to app cache so it persists
        multiple: false,
      });

      if (result.canceled || result.assets.length === 0) return;

      const asset = result.assets[0];
      const file: AttachmentFile = {
        uri: asset.uri,
        name: asset.name,
        type: 'pdf',
        size: asset.size ?? 0,
      };
      onChange(file);
    } catch (e) {
      Alert.alert('Error', 'Could not attach PDF. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [onChange]);

  const handleAdd = useCallback(() => {
    Alert.alert('Attach Proof', 'Select attachment type:', [
      { text: 'Take Photo', onPress: takePhoto },
      { text: 'Choose from Gallery', onPress: pickImage },
      { text: 'Attach PDF', onPress: pickDocument },
      { text: 'Cancel', style: 'cancel' },
    ]);
  }, [takePhoto, pickImage, pickDocument]);

  const handleRemove = useCallback(() => {
    Alert.alert('Remove Attachment', 'Remove this attachment?', [
      { text: 'Remove', style: 'destructive', onPress: () => onChange(null) },
      { text: 'Cancel', style: 'cancel' },
    ]);
  }, [onChange]);

  // ── Empty state ────────────────────────────────────────────────────────────
  if (!value) {
    return (
      <View style={styles.container}>
        <TouchableOpacity
          style={styles.addBtn}
          onPress={handleAdd}
          activeOpacity={0.75}
          disabled={loading}
          accessibilityLabel="Add proof or attachment"
          accessibilityRole="button"
        >
          {loading ? (
            <ActivityIndicator color={Colors.textMuted} size="small" />
          ) : (
            <>
              <Feather name="paperclip" size={16} color={Colors.textMuted} />
              <Text style={styles.addBtnText}>Attach Proof (optional)</Text>
            </>
          )}
        </TouchableOpacity>
      </View>
    );
  }

  // ── File attached ──────────────────────────────────────────────────────────
  return (
    <View style={styles.container}>
      <View style={styles.previewCard}>
        {value.type === 'image' ? (
          <Image
            source={{ uri: value.uri }}
            style={styles.imageThumb}
            resizeMode="cover"
          />
        ) : (
          <View style={styles.pdfThumb}>
            <Feather name="file-text" size={22} color={Colors.textSecondary} />
          </View>
        )}

        <View style={styles.fileInfo}>
          <Text style={styles.fileName} numberOfLines={1}>
            {value.name}
          </Text>
          <Text style={styles.fileMeta}>
            {value.type === 'image' ? 'Image' : 'PDF'}
            {value.size > 0 ? ` · ${humanFileSize(value.size)}` : ''}
          </Text>
        </View>

        <TouchableOpacity
          onPress={handleRemove}
          style={styles.removeBtn}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          accessibilityLabel="Remove attachment"
        >
          <Feather name="x" size={16} color={Colors.textMuted} />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: Spacing.xs },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.md,
    height: 48,
    backgroundColor: Colors.surfaceElevated,
    borderRadius: Radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.border,
    borderStyle: 'dashed',
  },
  addBtnText: {
    ...Typography.secondary,
    color: Colors.textMuted,
  },
  previewCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceElevated,
    borderRadius: Radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.border,
    padding: Spacing.sm,
    gap: Spacing.md,
  },
  imageThumb: {
    width: 52,
    height: 52,
    borderRadius: Radius.sm,
    backgroundColor: Colors.surface,
  },
  pdfThumb: {
    width: 52,
    height: 52,
    borderRadius: Radius.sm,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.border,
  },
  fileInfo: {
    flex: 1,
    gap: 3,
  },
  fileName: {
    ...Typography.secondary,
    color: Colors.textPrimary,
    fontWeight: '500',
  },
  fileMeta: {
    ...Typography.caption,
    color: Colors.textMuted,
  },
  removeBtn: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
