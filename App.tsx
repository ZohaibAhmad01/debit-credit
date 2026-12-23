import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, StatusBar, AppState, type AppStateStatus } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { initializeDatabase } from './src/db/database';
import { getSettings, getAllCurrencies } from './src/db/queries/settings';
import { useAppStore } from './src/store/appStore';
import RootNavigator from './src/navigation/RootNavigator';
import LockScreen from './src/screens/Lock/LockScreen';
import { Colors } from './src/theme';
import { isPinEnabled, getAutoLockTimeout } from './src/utils/security';

// ─────────────────────────────────────────────────────────────────────────────
// Boot / error screen
// ─────────────────────────────────────────────────────────────────────────────

function BootScreen({ error }: { error?: string }) {
  return (
    <View style={bootStyles.screen}>
      <StatusBar barStyle="light-content" />
      {error ? (
        <>
          <Text style={bootStyles.errorIcon}>!</Text>
          <Text style={bootStyles.errorTitle}>Failed to start</Text>
          <Text style={bootStyles.errorMsg}>{error}</Text>
        </>
      ) : (
        <>
          <Text style={bootStyles.appName}>DEBIT & CREDIT</Text>
          <Text style={bootStyles.tagline}>Know what they owe. Know what you owe.</Text>
        </>
      )}
    </View>
  );
}

const bootStyles = StyleSheet.create({
  screen: {
    flex: 1, backgroundColor: Colors.background,
    alignItems: 'center', justifyContent: 'center', padding: 32, gap: 8,
  },
  appName: { fontSize: 22, fontWeight: '700', color: Colors.textPrimary, letterSpacing: 3 },
  tagline: { fontSize: 14, color: Colors.textMuted, textAlign: 'center', marginTop: 4 },
  errorIcon: { fontSize: 28, color: Colors.negative },
  errorTitle: { fontSize: 18, fontWeight: '600', color: Colors.textPrimary },
  errorMsg: { fontSize: 14, color: Colors.textMuted, textAlign: 'center' },
});

// ─────────────────────────────────────────────────────────────────────────────
// Root App
// Handles boot sequence → lock check → navigator
// ─────────────────────────────────────────────────────────────────────────────

export default function App() {
  const [bootError, setBootError] = useState<string | null>(null);
  const { isDbReady, setDbReady, setSettings, setCurrencies } = useAppStore();

  // Lock state — separate from navigation so it overlays everything
  const [locked, setLocked] = useState(false);
  const [lockChecked, setLockChecked] = useState(false);

  // Track when the app goes to background to enforce auto-lock
  const backgroundedAt = React.useRef<number | null>(null);

  // ── Boot ──────────────────────────────────────────────────────────────────
  useEffect(() => {
    async function boot() {
      try {
        await initializeDatabase();
        const [settings, currencies] = await Promise.all([
          getSettings(),
          getAllCurrencies(),
        ]);
        setSettings(settings);
        setCurrencies(currencies);
        setDbReady(true);

        // Check if PIN is enabled — lock immediately if so
        const pinEnabled = await isPinEnabled();
        if (pinEnabled) setLocked(true);
        setLockChecked(true);
      } catch (e) {
        setBootError(e instanceof Error ? e.message : 'Unknown startup error');
        setLockChecked(true);
      }
    }
    boot();
  }, [setDbReady, setSettings, setCurrencies]);

  // ── Auto-lock on background ───────────────────────────────────────────────
  useEffect(() => {
    const sub = AppState.addEventListener('change', async (next: AppStateStatus) => {
      if (next === 'background' || next === 'inactive') {
        backgroundedAt.current = Date.now();
      } else if (next === 'active' && backgroundedAt.current !== null) {
        const elapsed = (Date.now() - backgroundedAt.current) / 1000;
        backgroundedAt.current = null;
        const pinEnabled = await isPinEnabled();
        if (!pinEnabled) return;
        const timeout = await getAutoLockTimeout();
        if (timeout === -1) return; // "Never"
        if (elapsed >= timeout) setLocked(true);
      }
    });
    return () => sub.remove();
  }, []);

  const handleUnlocked = useCallback(() => setLocked(false), []);

  // ── Render ────────────────────────────────────────────────────────────────
  const isBooting = !isDbReady || !lockChecked;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <StatusBar barStyle="light-content" />
        {bootError ? (
          <BootScreen error={bootError} />
        ) : isBooting ? (
          <BootScreen />
        ) : locked ? (
          <LockScreen onUnlocked={handleUnlocked} />
        ) : (
          <RootNavigator />
        )}
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
