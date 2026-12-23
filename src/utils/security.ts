/**
 * Security module
 *
 * PIN is stored in expo-secure-store (hardware-backed on Android, Keychain on iOS).
 * Biometric auth uses expo-local-authentication.
 * Nothing security-related is stored in SQLite.
 */

import * as SecureStore from 'expo-secure-store';
import * as LocalAuthentication from 'expo-local-authentication';

const PIN_KEY = 'dc_app_pin';
const PIN_ENABLED_KEY = 'dc_pin_enabled';
const BIOMETRIC_ENABLED_KEY = 'dc_biometric_enabled';
const AUTO_LOCK_KEY = 'dc_auto_lock_timeout'; // seconds

// ─────────────────────────────────────────────────────────────────────────────
// PIN management
// ─────────────────────────────────────────────────────────────────────────────

export async function setPin(pin: string): Promise<void> {
  await SecureStore.setItemAsync(PIN_KEY, pin);
  await SecureStore.setItemAsync(PIN_ENABLED_KEY, '1');
}

export async function removePin(): Promise<void> {
  await SecureStore.deleteItemAsync(PIN_KEY);
  await SecureStore.setItemAsync(PIN_ENABLED_KEY, '0');
  await SecureStore.setItemAsync(BIOMETRIC_ENABLED_KEY, '0');
}

export async function verifyPin(input: string): Promise<boolean> {
  const stored = await SecureStore.getItemAsync(PIN_KEY);
  return stored === input;
}

export async function isPinEnabled(): Promise<boolean> {
  const val = await SecureStore.getItemAsync(PIN_ENABLED_KEY);
  return val === '1';
}

export async function isPinSet(): Promise<boolean> {
  const pin = await SecureStore.getItemAsync(PIN_KEY);
  return pin !== null && pin.length > 0;
}

// ─────────────────────────────────────────────────────────────────────────────
// Biometric settings
// ─────────────────────────────────────────────────────────────────────────────

export async function isBiometricEnabled(): Promise<boolean> {
  const val = await SecureStore.getItemAsync(BIOMETRIC_ENABLED_KEY);
  return val === '1';
}

export async function setBiometricEnabled(enabled: boolean): Promise<void> {
  await SecureStore.setItemAsync(BIOMETRIC_ENABLED_KEY, enabled ? '1' : '0');
}

export async function isBiometricAvailable(): Promise<boolean> {
  const compatible = await LocalAuthentication.hasHardwareAsync();
  if (!compatible) return false;
  const enrolled = await LocalAuthentication.isEnrolledAsync();
  return enrolled;
}

export async function getBiometricType(): Promise<string> {
  const types = await LocalAuthentication.supportedAuthenticationTypesAsync();
  if (types.includes(LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION)) {
    return 'Face ID';
  }
  if (types.includes(LocalAuthentication.AuthenticationType.FINGERPRINT)) {
    return 'Fingerprint';
  }
  return 'Biometric';
}

// ─────────────────────────────────────────────────────────────────────────────
// Auto-lock timeout
// ─────────────────────────────────────────────────────────────────────────────

export const AUTO_LOCK_OPTIONS = [
  { label: 'Immediately', value: 0 },
  { label: '30 seconds', value: 30 },
  { label: '1 minute', value: 60 },
  { label: '5 minutes', value: 300 },
  { label: 'Never', value: -1 },
] as const;

export async function getAutoLockTimeout(): Promise<number> {
  const val = await SecureStore.getItemAsync(AUTO_LOCK_KEY);
  return val !== null ? parseInt(val, 10) : 60; // default 1 minute
}

export async function setAutoLockTimeout(seconds: number): Promise<void> {
  await SecureStore.setItemAsync(AUTO_LOCK_KEY, String(seconds));
}

// ─────────────────────────────────────────────────────────────────────────────
// Authenticate — tries biometric first if enabled, falls back to PIN
// Returns true if authenticated successfully
// ─────────────────────────────────────────────────────────────────────────────

export async function authenticateWithBiometric(
  promptMessage = 'Unlock Debit & Credit'
): Promise<{ success: boolean; fallbackToPin: boolean }> {
  try {
    const result = await LocalAuthentication.authenticateAsync({
      promptMessage,
      fallbackLabel: 'Use PIN',
      cancelLabel: 'Cancel',
      disableDeviceFallback: false,
    });
    if (result.success) return { success: true, fallbackToPin: false };
    // User chose PIN fallback
    if ('error' in result && result.error === 'user_fallback') {
      return { success: false, fallbackToPin: true };
    }
    return { success: false, fallbackToPin: false };
  } catch {
    return { success: false, fallbackToPin: false };
  }
}
