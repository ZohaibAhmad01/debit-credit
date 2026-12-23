import { useCallback, useState } from 'react';
import { getSettings, updateSettings, getAllCurrencies } from '../db/queries/settings';
import { useAppStore } from '../store/appStore';
import type { ThemeMode } from '../db/types';

export function useSettings() {
  const [saving, setSaving] = useState(false);
  const { settings, setSettings, setCurrencies } = useAppStore();

  const reloadSettings = useCallback(async () => {
    const [s, currencies] = await Promise.all([
      getSettings(),
      getAllCurrencies(),
    ]);
    setSettings(s);
    setCurrencies(currencies);
  }, [setSettings, setCurrencies]);

  const saveSettings = useCallback(async (data: Partial<{
    profileName: string;
    defaultCurrencyId: string;
    theme: ThemeMode;
    accentColor: string;
  }>) => {
    try {
      setSaving(true);
      const updated = await updateSettings(data);
      setSettings(updated);
    } finally {
      setSaving(false);
    }
  }, [setSettings]);

  return { settings, saving, reloadSettings, saveSettings };
}
