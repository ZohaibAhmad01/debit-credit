import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Vibration,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { Feather } from '@expo/vector-icons';
import { Colors, Spacing, Typography, Radius } from '../../theme';
import {
  verifyPin,
  authenticateWithBiometric,
  isBiometricEnabled,
  isBiometricAvailable,
} from '../../utils/security';
import * as Haptics from '../../utils/haptics';

const PIN_LENGTH = 6;

interface LockScreenProps {
  onUnlocked: () => void;
}

// ─────────────────────────────────────────────────────────────────────────────
// PIN dot indicator
// ─────────────────────────────────────────────────────────────────────────────

function PinDots({ filled, shaking }: { filled: number; shaking: boolean }) {
  const shakeX = useSharedValue(0);

  useEffect(() => {
    if (shaking) {
      shakeX.value = withSequence(
        withTiming(-12, { duration: 50 }),
        withTiming(12, { duration: 50 }),
        withTiming(-10, { duration: 50 }),
        withTiming(10, { duration: 50 }),
        withTiming(-6, { duration: 50 }),
        withTiming(0, { duration: 50 })
      );
    }
  }, [shaking, shakeX]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: shakeX.value }],
  }));

  return (
    <Animated.View style={[styles.dotsRow, animatedStyle]}>
      {Array.from({ length: PIN_LENGTH }).map((_, i) => (
        <View
          key={i}
          style={[styles.dot, i < filled ? styles.dotFilled : styles.dotEmpty]}
        />
      ))}
    </Animated.View>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Keypad
// ─────────────────────────────────────────────────────────────────────────────

const KEYS = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
  ['biometric', '0', 'delete'],
] as const;

type KeyValue = string;

interface KeypadProps {
  onKey: (key: KeyValue) => void;
  showBiometric: boolean;
}

function Keypad({ onKey, showBiometric }: KeypadProps) {
  return (
    <View style={styles.keypad}>
      {KEYS.map((row, ri) => (
        <View key={ri} style={styles.keyRow}>
          {row.map((key) => {
            if (key === 'biometric' && !showBiometric) {
              return <View key={key} style={styles.keyPlaceholder} />;
            }
            return (
              <TouchableOpacity
                key={key}
                style={styles.key}
                onPress={() => onKey(key)}
                activeOpacity={0.6}
                accessibilityLabel={
                  key === 'delete' ? 'Delete' :
                  key === 'biometric' ? 'Use biometric' :
                  key
                }
              >
                {key === 'delete' ? (
                  <Feather name="delete" size={22} color={Colors.textPrimary} />
                ) : key === 'biometric' ? (
                  <Feather name="cpu" size={22} color={Colors.textSecondary} />
                ) : (
                  <Text style={styles.keyText}>{key}</Text>
                )}
              </TouchableOpacity>
            );
          })}
        </View>
      ))}
    </View>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Lock Screen
// ─────────────────────────────────────────────────────────────────────────────

export default function LockScreen({ onUnlocked }: LockScreenProps) {
  const insets = useSafeAreaInsets();
  const [pin, setPin] = useState('');
  const [shaking, setShaking] = useState(false);
  const [attempts, setAttempts] = useState(0);
  const [showBiometric, setShowBiometric] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    // Try biometric automatically on mount
    (async () => {
      const bioEnabled = await isBiometricEnabled();
      const bioAvailable = await isBiometricAvailable();
      setShowBiometric(bioEnabled && bioAvailable);
      if (bioEnabled && bioAvailable) {
        await tryBiometric();
      }
    })();
  }, []);

  const tryBiometric = useCallback(async () => {
    const result = await authenticateWithBiometric('Unlock Debit & Credit');
    if (result.success) {
      await Haptics.success();
      onUnlocked();
    }
  }, [onUnlocked]);

  const handleWrongPin = useCallback(async () => {
    await Haptics.error();
    Vibration.vibrate(400);
    setShaking(true);
    setError(attempts >= 2 ? `${3 - attempts} attempts remaining` : 'Incorrect PIN');
    setAttempts((a) => a + 1);
    setPin('');
    setTimeout(() => setShaking(false), 400);
  }, [attempts]);

  const handleKey = useCallback(async (key: KeyValue) => {
    setError('');

    if (key === 'biometric') {
      await tryBiometric();
      return;
    }

    if (key === 'delete') {
      await Haptics.tapLight();
      setPin((p) => p.slice(0, -1));
      return;
    }

    await Haptics.tapLight();
    const newPin = pin + key;
    setPin(newPin);

    if (newPin.length === PIN_LENGTH) {
      const correct = await verifyPin(newPin);
      if (correct) {
        await Haptics.success();
        onUnlocked();
      } else {
        await handleWrongPin();
      }
    }
  }, [pin, tryBiometric, handleWrongPin, onUnlocked]);

  return (
    <View style={[styles.screen, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
      <View style={styles.topSection}>
        <View style={styles.logoMark}>
          <Text style={styles.logoText}>D&C</Text>
        </View>
        <Text style={styles.appName}>DEBIT & CREDIT</Text>
        <Text style={styles.prompt}>Enter your PIN</Text>
      </View>

      <PinDots filled={pin.length} shaking={shaking} />

      {error ? (
        <Text style={styles.errorText}>{error}</Text>
      ) : (
        <View style={{ height: 20 }} />
      )}

      <Keypad onKey={handleKey} showBiometric={showBiometric} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.background,
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: Spacing.xxl,
  },
  topSection: { alignItems: 'center', gap: Spacing.md },
  logoMark: {
    width: 64, height: 64, borderRadius: Radius.lg,
    backgroundColor: Colors.surfaceElevated,
    borderWidth: 1, borderColor: Colors.borderStrong,
    alignItems: 'center', justifyContent: 'center',
  },
  logoText: { ...Typography.secondary, color: Colors.textPrimary, fontWeight: '700', letterSpacing: 1 },
  appName: {
    ...Typography.caption, color: Colors.textMuted,
    letterSpacing: 2, fontWeight: '700', textTransform: 'uppercase',
  },
  prompt: { ...Typography.body, color: Colors.textSecondary, marginTop: Spacing.xs },
  // PIN dots
  dotsRow: { flexDirection: 'row', gap: Spacing.md },
  dot: { width: 14, height: 14, borderRadius: 7 },
  dotFilled: { backgroundColor: Colors.textPrimary },
  dotEmpty: {
    backgroundColor: 'transparent',
    borderWidth: 1.5,
    borderColor: Colors.borderStrong,
  },
  errorText: {
    ...Typography.caption, color: Colors.negative,
    textAlign: 'center',
  },
  // Keypad
  keypad: { width: '80%', gap: Spacing.sm },
  keyRow: { flexDirection: 'row', justifyContent: 'space-between' },
  key: {
    width: 72, height: 72, borderRadius: 36,
    backgroundColor: Colors.surface,
    borderWidth: StyleSheet.hairlineWidth, borderColor: Colors.border,
    alignItems: 'center', justifyContent: 'center',
  },
  keyPlaceholder: { width: 72, height: 72 },
  keyText: { fontSize: 24, fontWeight: '400', color: Colors.textPrimary },
});
