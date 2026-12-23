/**
 * Haptics — centralized haptic feedback.
 *
 * All haptic calls go through this module so we can:
 *  - Silence them all in tests by mocking one file
 *  - Add platform guards in one place
 *  - Never crash if haptics are unavailable
 */

import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

const isSupported = Platform.OS === 'ios' || Platform.OS === 'android';

/** Light tap — button presses, selections */
export async function tapLight(): Promise<void> {
  if (!isSupported) return;
  try {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  } catch {
    // Haptics not available on this device — silent fail
  }
}

/** Medium tap — segmented control change, chip selection */
export async function tapMedium(): Promise<void> {
  if (!isSupported) return;
  try {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  } catch {}
}

/** Heavy tap — primary CTA, save actions */
export async function tapHeavy(): Promise<void> {
  if (!isSupported) return;
  try {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
  } catch {}
}

/** Success — transaction saved, payment recorded */
export async function success(): Promise<void> {
  if (!isSupported) return;
  try {
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  } catch {}
}

/** Warning — overpayment detected, overdue */
export async function warning(): Promise<void> {
  if (!isSupported) return;
  try {
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
  } catch {}
}

/** Error — validation failure, delete */
export async function error(): Promise<void> {
  if (!isSupported) return;
  try {
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
  } catch {}
}
