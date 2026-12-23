import { create } from 'zustand';
import type { Settings, Currency } from '../db/types';

// ─────────────────────────────────────────────────────────────────────────────
// App Store
// Global state shared across all screens.
// DB operations are in hooks — the store holds derived/cached UI state.
// ─────────────────────────────────────────────────────────────────────────────

interface AppState {
  // Initialization
  isDbReady: boolean;
  setDbReady: (ready: boolean) => void;

  // Settings (loaded once at startup)
  settings: Settings | null;
  setSettings: (settings: Settings) => void;
  updateSettings: (settings: Partial<Settings>) => void;

  // Currencies (loaded once at startup)
  currencies: Currency[];
  setCurrencies: (currencies: Currency[]) => void;

  // Selected currency for filter/display contexts
  selectedCurrencyId: string | null;
  setSelectedCurrencyId: (id: string | null) => void;

  // Loading/error state
  globalError: string | null;
  setGlobalError: (error: string | null) => void;
}

export const useAppStore = create<AppState>((set, get) => ({
  isDbReady: false,
  setDbReady: (ready) => set({ isDbReady: ready }),

  settings: null,
  setSettings: (settings) =>
    set({ settings, selectedCurrencyId: settings.defaultCurrencyId }),
  updateSettings: (partial) =>
    set((state) => ({
      settings: state.settings ? { ...state.settings, ...partial } : null,
    })),

  currencies: [],
  setCurrencies: (currencies) => set({ currencies }),

  selectedCurrencyId: null,
  setSelectedCurrencyId: (id) => set({ selectedCurrencyId: id }),

  globalError: null,
  setGlobalError: (error) => set({ globalError: error }),
}));

// ── Selectors ─────────────────────────────────────────────────────────────────

export function useDefaultCurrency(): Currency | null {
  const { currencies, settings } = useAppStore();
  if (!settings) return null;
  return currencies.find((c) => c.id === settings.defaultCurrencyId) ?? null;
}

export function useCurrencyById(id: string | null): Currency | null {
  const { currencies } = useAppStore();
  if (!id) return null;
  return currencies.find((c) => c.id === id) ?? null;
}
