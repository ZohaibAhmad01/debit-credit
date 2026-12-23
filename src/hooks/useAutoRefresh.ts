import { useEffect, useRef, useCallback } from 'react';
import { AppState } from 'react-native';

// ─────────────────────────────────────────────────────────────────────────────
// useAutoRefresh
//
// Calls `reload` on a fixed interval while the app is in the foreground.
// Guarantees:
//   • Never overlaps — if a reload is already running it is skipped.
//   • Pauses automatically when the app goes to background/inactive.
//   • Clears interval on unmount.
//   • Does NOT open a new database connection — callers provide their own
//     existing reload() from useContacts / useTransactions / etc.
//
// Usage:
//   const { reload } = useContactsWithBalance();
//   useAutoRefresh(reload, 3000);
// ─────────────────────────────────────────────────────────────────────────────

export function useAutoRefresh(
  reload: () => Promise<void>,
  intervalMs = 3000
): void {
  const inFlight = useRef(false);
  const appState = useRef<string | null | undefined>(AppState.currentState);

  const safeReload = useCallback(async () => {
    // Skip if already reloading or app is backgrounded
    if (inFlight.current || appState.current !== 'active') return;
    inFlight.current = true;
    try {
      await reload();
    } finally {
      inFlight.current = false;
    }
  }, [reload]);

  useEffect(() => {
    // Listen to app state so we pause when backgrounded
    const sub = AppState.addEventListener('change', (next) => {
      appState.current = next;
    });

    const interval = setInterval(safeReload, intervalMs);

    return () => {
      clearInterval(interval);
      sub.remove();
    };
  }, [safeReload, intervalMs]);
}
