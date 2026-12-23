import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Switch,
  Alert,
  Vibration,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { Feather } from '@expo/vector-icons';
import { Colors, Spacing, Typography, Radius } from '../../theme';
import { ConfirmationModal } from '../../components/ui/Feedback';
import {
  setPin,
  removePin,
  isPinEnabled,
  isPinSet,
  isBiometricEnabled,
  isBiometricAvailable,
  setBiometricEnabled,
  getBiometricType,
  getAutoLockTimeout,
  setAutoLockTimeout,
  AUTO_LOCK_OPTIONS,
} from '../../utils/security';
import * as Haptics from '../../utils/haptics';
import type { RootNavProp } from '../../navigation/types';

const PIN_LENGTH = 6;

type SetupStep = 'menu' | 'enter_new' | 'confirm_new' | 'enter_current';

// ─────────────────────────────────────────────────────────────────────────────
// Shared PIN pad component
// ─────────────────────────────────────────────────────────────────────────────

const KEYS = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
  ['', '0', 'delete'],
] as const;

function PinPad({
  pin,
  onKey,
  title,
  subtitle,
  error,
}: {
  pin: string;
  onKey: (k: string) => void;
  title: string;
  subtitle?: string;
  error?: string;
}) {
  const shakeX = useSharedValue(0);

  useEffect(() => {
    if (error) {
      shakeX.value = withSequence(
        withTiming(-10, { duration: 45 }),
        withTiming(10, { duration: 45 }),
        withTiming(-8, { duration: 45 }),
        withTiming(8, { duration: 45 }),
        withTiming(0, { duration: 45 })
      );
    }
  }, [error, shakeX]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: shakeX.value }],
  }));

  return (
    <View style={padStyles.container}>
      <Text style={padStyles.title}>{title}</Text>
      {subtitle && <Text style={padStyles.subtitle}>{subtitle}</Text>}

      <Animated.View style={[padStyles.dotsRow, animStyle]}>
        {Array.from({ length: PIN_LENGTH }).map((_, i) => (
          <View
            key={i}
            style={[padStyles.dot, i < pin.length ? padStyles.dotFilled : padStyles.dotEmpty]}
          />
        ))}
      </Animated.View>

      {error ? (
        <Text style={padStyles.errorText}>{error}</Text>
      ) : (
        <View style={{ height: 18 }} />
      )}

      <View style={padStyles.keypad}>
        {KEYS.map((row, ri) => (
          <View key={ri} style={padStyles.keyRow}>
            {row.map((key, ki) => (
              key === '' ? (
                <View key={ki} style={padStyles.keyPlaceholder} />
              ) : (
                <TouchableOpacity
                  key={ki}
                  style={padStyles.key}
                  onPress={() => onKey(key)}
                  activeOpacity={0.6}
                  accessibilityLabel={key === 'delete' ? 'Delete' : key}
                >
                  {key === 'delete' ? (
                    <Feather name="delete" size={20} color={Colors.textPrimary} />
                  ) : (
                    <Text style={padStyles.keyText}>{key}</Text>
                  )}
                </TouchableOpacity>
              )
            ))}
          </View>
        ))}
      </View>
    </View>
  );
}

const padStyles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: Spacing.lg },
  title: { ...Typography.section, color: Colors.textPrimary, textAlign: 'center' },
  subtitle: { ...Typography.secondary, color: Colors.textMuted, textAlign: 'center' },
  dotsRow: { flexDirection: 'row', gap: Spacing.md },
  dot: { width: 14, height: 14, borderRadius: 7 },
  dotFilled: { backgroundColor: Colors.textPrimary },
  dotEmpty: { backgroundColor: 'transparent', borderWidth: 1.5, borderColor: Colors.borderStrong },
  errorText: { ...Typography.caption, color: Colors.negative, textAlign: 'center' },
  keypad: { width: '75%', gap: Spacing.sm },
  keyRow: { flexDirection: 'row', justifyContent: 'space-between' },
  key: {
    width: 68, height: 68, borderRadius: 34,
    backgroundColor: Colors.surface,
    borderWidth: StyleSheet.hairlineWidth, borderColor: Colors.border,
    alignItems: 'center', justifyContent: 'center',
  },
  keyPlaceholder: { width: 68, height: 68 },
  keyText: { fontSize: 22, fontWeight: '400', color: Colors.textPrimary },
});

// ─────────────────────────────────────────────────────────────────────────────
// Main PinSetup Screen
// ─────────────────────────────────────────────────────────────────────────────

export default function PinSetupScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<RootNavProp>();

  const [step, setStep] = useState<SetupStep>('menu');
  const [pin, setCurrentPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [pinError, setPinError] = useState('');

  // Settings state
  const [pinEnabled, setPinEnabled] = useState(false);
  const [biometricEnabled, setBioEnabled] = useState(false);
  const [biometricAvailable, setBioAvailable] = useState(false);
  const [biometricType, setBioType] = useState('Biometric');
  const [autoLockTimeout, setAutoLock] = useState(60);
  const [disableModalVisible, setDisableModalVisible] = useState(false);

  useEffect(() => {
    (async () => {
      const [pe, be, ba, bt, alt] = await Promise.all([
        isPinEnabled(),
        isBiometricEnabled(),
        isBiometricAvailable(),
        getBiometricType(),
        getAutoLockTimeout(),
      ]);
      setPinEnabled(pe);
      setBioEnabled(be);
      setBioAvailable(ba);
      setBioType(bt);
      setAutoLock(alt);
    })();
  }, []);

  // ── PIN pad key handler ───────────────────────────────────────────────────
  const handleKey = useCallback(async (key: string) => {
    setPinError('');
    if (key === 'delete') {
      await Haptics.tapLight();
      if (step === 'enter_new') setNewPin((p) => p.slice(0, -1));
      else if (step === 'confirm_new' || step === 'enter_current') setCurrentPin((p) => p.slice(0, -1));
      return;
    }

    await Haptics.tapLight();

    if (step === 'enter_new') {
      const next = newPin + key;
      setNewPin(next);
      if (next.length === PIN_LENGTH) {
        setCurrentPin('');
        setStep('confirm_new');
      }
      return;
    }

    if (step === 'confirm_new') {
      const next = pin + key;
      setCurrentPin(next);
      if (next.length === PIN_LENGTH) {
        if (next === newPin) {
          await setPin(next);
          setPinEnabled(true);
          await Haptics.success();
          setStep('menu');
          setNewPin('');
          setCurrentPin('');
        } else {
          await Haptics.error();
          Vibration.vibrate(300);
          setPinError('PINs do not match — try again');
          setCurrentPin('');
        }
      }
      return;
    }
  }, [step, newPin, pin]);

  const handleToggleBiometric = useCallback(async (val: boolean) => {
    await setBiometricEnabled(val);
    setBioEnabled(val);
    await Haptics.tapLight();
  }, []);

  const handleAutoLockChange = useCallback(async (val: number) => {
    await setAutoLockTimeout(val);
    setAutoLock(val);
    await Haptics.tapLight();
  }, []);

  const handleDisablePin = useCallback(async () => {
    await removePin();
    setPinEnabled(false);
    setBioEnabled(false);
    setDisableModalVisible(false);
    await Haptics.success();
  }, []);

  // ── PIN pad screens ───────────────────────────────────────────────────────
  if (step === 'enter_new') {
    return (
      <View style={[styles.screen, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => { setStep('menu'); setNewPin(''); setPinError(''); }}
        >
          <Feather name="arrow-left" size={20} color={Colors.textPrimary} />
        </TouchableOpacity>
        <PinPad
          pin={newPin}
          onKey={handleKey}
          title="Set New PIN"
          subtitle={`Choose a ${PIN_LENGTH}-digit PIN`}
          error={pinError}
        />
      </View>
    );
  }

  if (step === 'confirm_new') {
    return (
      <View style={[styles.screen, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => { setStep('enter_new'); setCurrentPin(''); setPinError(''); }}
        >
          <Feather name="arrow-left" size={20} color={Colors.textPrimary} />
        </TouchableOpacity>
        <PinPad
          pin={pin}
          onKey={handleKey}
          title="Confirm PIN"
          subtitle="Enter your PIN again to confirm"
          error={pinError}
        />
      </View>
    );
  }

  // ── Settings menu ─────────────────────────────────────────────────────────
  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.headerBackBtn}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 16 }}
        >
          <Feather name="arrow-left" size={20} color={Colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.title}>App Security</Text>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 48 }]}
      >
        {/* PIN toggle */}
        <Text style={styles.sectionLabel}>PIN LOCK</Text>
        <View style={styles.card}>
          <View style={styles.settingRow}>
            <View style={styles.settingInfo}>
              <Text style={styles.settingTitle}>App PIN</Text>
              <Text style={styles.settingDesc}>
                {pinEnabled ? `${PIN_LENGTH}-digit PIN enabled` : 'Lock the app with a PIN'}
              </Text>
            </View>
            <Switch
              value={pinEnabled}
              onValueChange={(val) => {
                if (val) {
                  setNewPin('');
                  setCurrentPin('');
                  setPinError('');
                  setStep('enter_new');
                } else {
                  setDisableModalVisible(true);
                }
              }}
              trackColor={{ false: Colors.surfaceHigh, true: Colors.textPrimary }}
              thumbColor={Colors.white}
            />
          </View>

          {pinEnabled && (
            <>
              <View style={styles.divider} />
              <TouchableOpacity
                style={styles.settingRow}
                onPress={() => { setNewPin(''); setCurrentPin(''); setPinError(''); setStep('enter_new'); }}
                activeOpacity={0.7}
              >
                <View style={styles.settingInfo}>
                  <Text style={styles.settingTitle}>Change PIN</Text>
                  <Text style={styles.settingDesc}>Update your {PIN_LENGTH}-digit PIN</Text>
                </View>
                <Feather name="chevron-right" size={16} color={Colors.textSubtle} />
              </TouchableOpacity>
            </>
          )}
        </View>

        {/* Biometric */}
        {pinEnabled && biometricAvailable && (
          <>
            <Text style={styles.sectionLabel}>BIOMETRIC</Text>
            <View style={styles.card}>
              <View style={styles.settingRow}>
                <View style={styles.settingInfo}>
                  <Text style={styles.settingTitle}>{biometricType}</Text>
                  <Text style={styles.settingDesc}>Unlock with {biometricType.toLowerCase()}</Text>
                </View>
                <Switch
                  value={biometricEnabled}
                  onValueChange={handleToggleBiometric}
                  trackColor={{ false: Colors.surfaceHigh, true: Colors.textPrimary }}
                  thumbColor={Colors.white}
                />
              </View>
            </View>
          </>
        )}

        {/* Auto-lock */}
        {pinEnabled && (
          <>
            <Text style={styles.sectionLabel}>AUTO-LOCK</Text>
            <View style={styles.card}>
              {AUTO_LOCK_OPTIONS.map((opt, idx) => (
                <React.Fragment key={opt.value}>
                  <TouchableOpacity
                    style={styles.settingRow}
                    onPress={() => handleAutoLockChange(opt.value)}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.settingTitle}>{opt.label}</Text>
                    {autoLockTimeout === opt.value && (
                      <Feather name="check" size={16} color={Colors.positive} />
                    )}
                  </TouchableOpacity>
                  {idx < AUTO_LOCK_OPTIONS.length - 1 && <View style={styles.divider} />}
                </React.Fragment>
              ))}
            </View>
          </>
        )}

        {!pinEnabled && (
          <View style={styles.infoBox}>
            <Feather name="shield" size={16} color={Colors.textSubtle} />
            <Text style={styles.infoText}>
              Enable a PIN to lock the app when you're not using it. Your financial data stays private.
            </Text>
          </View>
        )}
      </ScrollView>

      <ConfirmationModal
        visible={disableModalVisible}
        title="Disable PIN Lock"
        message="This will remove your PIN and disable biometric authentication. Anyone with access to your device can open the app."
        confirmLabel="Disable"
        cancelLabel="Keep PIN"
        destructive
        onConfirm={handleDisablePin}
        onCancel={() => setDisableModalVisible(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.background },
  header: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: Spacing.screen, paddingVertical: Spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: Colors.border,
  },
  headerBackBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  title: { ...Typography.section, color: Colors.textPrimary, flex: 1, textAlign: 'center' },
  backBtn: {
    position: 'absolute', top: Spacing.lg, left: Spacing.screen, zIndex: 10,
    width: 44, height: 44, alignItems: 'center', justifyContent: 'center',
  },
  content: { padding: Spacing.screen, gap: Spacing.sm },
  sectionLabel: {
    ...Typography.micro, color: Colors.textMuted,
    textTransform: 'uppercase', letterSpacing: 0.8, fontWeight: '600',
    marginTop: Spacing.md, marginBottom: Spacing.xs,
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.border,
    overflow: 'hidden',
  },
  settingRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: Spacing.base, paddingVertical: Spacing.md,
    minHeight: 56, gap: Spacing.md,
  },
  settingInfo: { flex: 1, gap: 3 },
  settingTitle: { ...Typography.body, color: Colors.textPrimary },
  settingDesc: { ...Typography.caption, color: Colors.textMuted },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: Colors.border, marginHorizontal: Spacing.base },
  infoBox: {
    flexDirection: 'row', gap: Spacing.md, alignItems: 'flex-start',
    backgroundColor: Colors.surface, borderRadius: Radius.md, padding: Spacing.base,
    borderWidth: StyleSheet.hairlineWidth, borderColor: Colors.border, marginTop: Spacing.md,
  },
  infoText: { ...Typography.secondary, color: Colors.textMuted, flex: 1, lineHeight: 22 },
});
