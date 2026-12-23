/**
 * AttachmentViewer
 *
 * Renders an attachment row in transaction history.
 * - Images: tappable thumbnail → full-screen modal viewer
 * - PDFs: tappable row → opens via system share/viewer
 * - Missing file: shows "Attachment unavailable" — never crashes
 */

import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Modal,
  Image,
  Dimensions,
  Alert,
  ScrollView,
} from 'react-native';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { Feather } from '@expo/vector-icons';
import { Colors, Spacing, Typography, Radius } from '../../theme';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────

interface AttachmentViewerProps {
  uri: string;
  name: string;
  type: 'image' | 'pdf';
  size?: number;
}

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────

function humanFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

async function fileExists(uri: string): Promise<boolean> {
  try {
    const info = await FileSystem.getInfoAsync(uri);
    return info.exists;
  } catch {
    return false;
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Full-screen image modal
// ─────────────────────────────────────────────────────────────────────────────

function ImageModal({
  uri,
  name,
  visible,
  onClose,
}: {
  uri: string;
  name: string;
  visible: boolean;
  onClose: () => void;
}) {
  const insets = useSafeAreaInsets();

  const handleShare = useCallback(async () => {
    try {
      const canShare = await Sharing.isAvailableAsync();
      if (!canShare) {
        Alert.alert('Sharing not available', 'Sharing is not supported on this device.');
        return;
      }
      await Sharing.shareAsync(uri, { dialogTitle: name });
    } catch {
      Alert.alert('Error', 'Could not share image.');
    }
  }, [uri, name]);

  return (
    <Modal
      visible={visible}
      transparent={false}
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View style={[imageStyles.screen, { paddingTop: insets.top }]}>
        {/* Header */}
        <View style={imageStyles.header}>
          <TouchableOpacity
            onPress={onClose}
            style={imageStyles.headerBtn}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            accessibilityLabel="Close image viewer"
          >
            <Feather name="x" size={22} color={Colors.textPrimary} />
          </TouchableOpacity>
          <Text style={imageStyles.headerTitle} numberOfLines={1}>{name}</Text>
          <TouchableOpacity
            onPress={handleShare}
            style={imageStyles.headerBtn}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            accessibilityLabel="Share image"
          >
            <Feather name="share-2" size={20} color={Colors.textPrimary} />
          </TouchableOpacity>
        </View>

        {/* Image */}
        <ScrollView
          contentContainerStyle={imageStyles.imageContainer}
          maximumZoomScale={4}
          minimumZoomScale={1}
          showsVerticalScrollIndicator={false}
          showsHorizontalScrollIndicator={false}
          bouncesZoom
        >
          <Image
            source={{ uri }}
            style={imageStyles.image}
            resizeMode="contain"
          />
        </ScrollView>
      </View>
    </Modal>
  );
}

const imageStyles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#000',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
    gap: Spacing.md,
  },
  headerBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    flex: 1,
    ...Typography.secondary,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
  imageContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  image: {
    width: SCREEN_WIDTH,
    height: SCREEN_HEIGHT * 0.8,
  },
});

// ─────────────────────────────────────────────────────────────────────────────
// Main AttachmentViewer
// ─────────────────────────────────────────────────────────────────────────────

export function AttachmentViewer({ uri, name, type, size = 0 }: AttachmentViewerProps) {
  const [imageModalVisible, setImageModalVisible] = useState(false);
  const [fileAvailable, setFileAvailable] = useState<boolean | null>(null);
  const [checking, setChecking] = useState(false);

  const checkAndOpen = useCallback(async () => {
    if (checking) return;
    setChecking(true);
    try {
      const exists = await fileExists(uri);
      setFileAvailable(exists);

      if (!exists) return; // renders unavailable state below

      if (type === 'image') {
        setImageModalVisible(true);
      } else {
        // PDF — open via system share sheet (device PDF viewer picks it up)
        const canShare = await Sharing.isAvailableAsync();
        if (!canShare) {
          Alert.alert('Cannot Open', 'No PDF viewer available on this device.');
          return;
        }
        await Sharing.shareAsync(uri, {
          mimeType: 'application/pdf',
          dialogTitle: name,
          UTI: 'com.adobe.pdf',
        });
      }
    } catch {
      setFileAvailable(false);
    } finally {
      setChecking(false);
    }
  }, [uri, name, type, checking]);

  return (
    <View style={styles.container}>
      <Text style={styles.sectionLabel}>PROOF / ATTACHMENT</Text>

      {/* File unavailable */}
      {fileAvailable === false ? (
        <View style={styles.unavailableRow}>
          <Feather name="alert-circle" size={16} color={Colors.textSubtle} />
          <View style={{ flex: 1 }}>
            <Text style={styles.unavailableText}>Attachment unavailable</Text>
            <Text style={styles.unavailableSub} numberOfLines={1}>{name}</Text>
          </View>
        </View>
      ) : (
        <TouchableOpacity
          style={styles.fileRow}
          onPress={checkAndOpen}
          activeOpacity={0.75}
          disabled={checking}
          accessibilityLabel={`View attachment ${name}`}
          accessibilityRole="button"
        >
          {/* Thumbnail / icon */}
          {type === 'image' ? (
            <Image
              source={{ uri }}
              style={styles.imageThumb}
              resizeMode="cover"
            />
          ) : (
            <View style={styles.pdfThumb}>
              <Feather name="file-text" size={20} color={Colors.textSecondary} />
            </View>
          )}

          {/* Info */}
          <View style={styles.fileInfo}>
            <Text style={styles.fileName} numberOfLines={1}>{name}</Text>
            <Text style={styles.fileMeta}>
              {type === 'image' ? 'Image' : 'PDF'}
              {size > 0 ? ` · ${humanFileSize(size)}` : ''}
              {checking ? ' · Checking…' : ''}
            </Text>
          </View>

          <View style={styles.viewBtn}>
            <Text style={styles.viewBtnText}>View</Text>
            <Feather name="chevron-right" size={14} color={Colors.textMuted} />
          </View>
        </TouchableOpacity>
      )}

      {/* Full-screen image viewer */}
      <ImageModal
        uri={uri}
        name={name}
        visible={imageModalVisible}
        onClose={() => setImageModalVisible(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: Spacing.xs },
  sectionLabel: {
    ...Typography.micro,
    color: Colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    fontWeight: '600',
  },
  fileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceElevated,
    borderRadius: Radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.border,
    padding: Spacing.sm,
    gap: Spacing.md,
    minHeight: 52,
  },
  imageThumb: {
    width: 48,
    height: 48,
    borderRadius: Radius.sm,
    backgroundColor: Colors.surface,
  },
  pdfThumb: {
    width: 48,
    height: 48,
    borderRadius: Radius.sm,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.border,
  },
  fileInfo: { flex: 1, gap: 3 },
  fileName: {
    ...Typography.secondary,
    color: Colors.textPrimary,
    fontWeight: '500',
  },
  fileMeta: { ...Typography.caption, color: Colors.textMuted },
  viewBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingLeft: Spacing.sm,
  },
  viewBtnText: { ...Typography.caption, color: Colors.textMuted },
  unavailableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    backgroundColor: Colors.surfaceElevated,
    borderRadius: Radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.border,
    padding: Spacing.md,
    minHeight: 52,
  },
  unavailableText: { ...Typography.secondary, color: Colors.textSubtle },
  unavailableSub: { ...Typography.caption, color: Colors.textSubtle, marginTop: 2 },
});
