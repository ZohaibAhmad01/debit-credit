/**
 * SkeletonLoader
 *
 * Animated shimmer placeholders shown while SQLite data is loading.
 * Uses react-native-reanimated for smooth 60fps animation.
 * Each skeleton shape matches the real layout it replaces exactly,
 * so there's no layout shift when data arrives.
 */

import React, { useEffect } from 'react';
import { View, StyleSheet, type ViewStyle } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  interpolate,
  Easing,
} from 'react-native-reanimated';
import { Colors, Spacing, Radius } from '../../theme';

// ─────────────────────────────────────────────────────────────────────────────
// Shimmer base — the animated gradient overlay
// ─────────────────────────────────────────────────────────────────────────────

function ShimmerBlock({ style }: { style?: ViewStyle }) {
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withRepeat(
      withTiming(1, {
        duration: 1200,
        easing: Easing.inOut(Easing.ease),
      }),
      -1, // repeat forever
      false
    );
  }, [progress]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: interpolate(progress.value, [0, 0.5, 1], [0.4, 0.85, 0.4]),
  }));

  return (
    <Animated.View
      style={[styles.shimmer, animatedStyle, style]}
      accessibilityLabel="Loading"
    />
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Skeleton shapes
// ─────────────────────────────────────────────────────────────────────────────

interface SkeletonProps {
  width?: number | string;
  height?: number;
  radius?: number;
  style?: ViewStyle;
}

export function SkeletonBlock({
  width = '100%',
  height = 16,
  radius = Radius.sm,
  style,
}: SkeletonProps) {
  return (
    <ShimmerBlock
      style={StyleSheet.flatten([{ width: width as number, height, borderRadius: radius }, style]) ?? undefined}
    />
  );
}

export function SkeletonCircle({ size = 44 }: { size?: number }) {
  return <ShimmerBlock style={{ width: size, height: size, borderRadius: size / 2 }} />;
}

// ─────────────────────────────────────────────────────────────────────────────
// Skeleton layouts that match real screen shapes
// ─────────────────────────────────────────────────────────────────────────────

/** Matches the shape of a contact row in Home/People */
export function ContactRowSkeleton() {
  return (
    <View style={skeletonStyles.contactRow}>
      <SkeletonCircle size={42} />
      <View style={skeletonStyles.contactInfo}>
        <SkeletonBlock width="55%" height={14} />
        <SkeletonBlock width="35%" height={11} style={{ marginTop: 5 }} />
      </View>
      <View style={skeletonStyles.contactRight}>
        <SkeletonBlock width={80} height={14} />
        <SkeletonBlock width={56} height={10} style={{ marginTop: 4 }} />
      </View>
    </View>
  );
}

/** Matches the balance card on Home */
export function BalanceCardSkeleton() {
  return (
    <View style={skeletonStyles.balanceCard}>
      <SkeletonBlock width="40%" height={10} />
      <SkeletonBlock width="65%" height={36} style={{ marginTop: 8 }} />
      <View style={skeletonStyles.balanceSubRow}>
        <View style={{ flex: 1, gap: 5 }}>
          <SkeletonBlock width="50%" height={9} />
          <SkeletonBlock width="70%" height={13} />
        </View>
        <View style={skeletonStyles.balanceDivider} />
        <View style={{ flex: 1, gap: 5 }}>
          <SkeletonBlock width="50%" height={9} />
          <SkeletonBlock width="70%" height={13} />
        </View>
      </View>
    </View>
  );
}

/** Matches a transaction row */
export function TransactionRowSkeleton() {
  return (
    <View style={skeletonStyles.txRow}>
      <View style={skeletonStyles.txDate}>
        <SkeletonBlock width={24} height={16} />
        <SkeletonBlock width={24} height={10} style={{ marginTop: 3 }} />
      </View>
      <View style={{ flex: 1, gap: 5 }}>
        <SkeletonBlock width="60%" height={13} />
        <SkeletonBlock width="35%" height={10} />
      </View>
      <SkeletonBlock width={70} height={13} />
    </View>
  );
}

/** Full home screen skeleton */
export function HomeScreenSkeleton() {
  return (
    <View style={skeletonStyles.screen}>
      <View style={skeletonStyles.cardSection}>
        <BalanceCardSkeleton />
      </View>
      {/* Action row */}
      <View style={skeletonStyles.actionRow}>
        {[0, 1, 2].map((i) => (
          <View key={i} style={skeletonStyles.actionBtn}>
            <SkeletonCircle size={24} />
            <SkeletonBlock width={48} height={10} style={{ marginTop: 6 }} />
          </View>
        ))}
      </View>
      {/* Contact rows */}
      {[0, 1, 2, 3].map((i) => (
        <ContactRowSkeleton key={i} />
      ))}
    </View>
  );
}

/** Person details screen skeleton */
export function PersonDetailsSkeleton() {
  return (
    <View style={skeletonStyles.screen}>
      {/* Profile */}
      <View style={skeletonStyles.profileRow}>
        <SkeletonCircle size={64} />
        <View style={{ flex: 1, gap: 8 }}>
          <SkeletonBlock width="60%" height={20} />
          <SkeletonBlock width="30%" height={12} />
        </View>
      </View>
      {/* Balance card */}
      <View style={{ paddingHorizontal: Spacing.screen }}>
        <View style={skeletonStyles.balanceCard}>
          <SkeletonBlock width="30%" height={9} />
          <SkeletonBlock width="55%" height={30} style={{ marginTop: 8 }} />
          <View style={skeletonStyles.balanceSubRow}>
            <SkeletonBlock width="40%" height={11} />
            <SkeletonBlock width="40%" height={11} />
          </View>
        </View>
      </View>
      {/* Transactions */}
      <View style={{ marginTop: Spacing.xl }}>
        {[0, 1, 2].map((i) => (
          <TransactionRowSkeleton key={i} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  shimmer: {
    backgroundColor: Colors.surfaceHigh,
  },
});

const skeletonStyles = StyleSheet.create({
  screen: { flex: 1 },
  cardSection: {
    paddingHorizontal: Spacing.screen,
    marginBottom: Spacing.base,
  },
  balanceCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.border,
    padding: Spacing.base,
    gap: 8,
  },
  balanceSubRow: {
    flexDirection: 'row',
    gap: Spacing.base,
    paddingTop: Spacing.md,
    marginTop: Spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Colors.border,
  },
  balanceDivider: {
    width: StyleSheet.hairlineWidth,
    backgroundColor: Colors.border,
    marginHorizontal: Spacing.sm,
  },
  actionRow: {
    flexDirection: 'row',
    paddingHorizontal: Spacing.screen,
    gap: Spacing.sm,
    marginBottom: Spacing.base,
  },
  actionBtn: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.border,
    paddingVertical: Spacing.md,
    alignItems: 'center',
  },
  contactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.screen,
    gap: Spacing.md,
  },
  contactInfo: { flex: 1 },
  contactRight: { alignItems: 'flex-end' },
  txRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.screen,
    gap: Spacing.md,
  },
  txDate: { width: 36, alignItems: 'center' },
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.base,
    paddingHorizontal: Spacing.screen,
    paddingVertical: Spacing.lg,
  },
});
