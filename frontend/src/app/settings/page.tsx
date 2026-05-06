'use client';
import { useState } from 'react';
import { clearCache } from '../../lib/cache';
import { getTheme, setTheme } from '../../lib/theme';

export default function SettingsPage() {
  const [cleared, setCleared] = useState(false);
  const [theme, setThemeState] = useState<'light' | 'dark'>(getTheme());

  const handleClear = () => {
    clearCache();
    setCleared(true);
    setTimeout(() => setCleared(false), 2000);
  };

  const toggleTheme = () => {
    const newTheme = theme === 'light' ? 'dark' : 'light';
    setTheme(newTheme);
    setThemeState(newTheme);
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Settings</h1>
      <section className="rounded-2xl border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900">
        <h2 className="font-semibold">Theme</h2>
        <p className="mt-1 text-sm text-neutral-500">Toggle dark mode.</p>
        <button
          onClick={toggleTheme}
          className="mt-3 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
        >
          {theme === 'light' ? 'Enable Dark Mode' : 'Enable Light Mode'}
        </button>
      </section>
      <section className="rounded-2xl border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900">
        <h2 className="font-semibold">Cache</h2>
        <p className="mt-1 text-sm text-neutral-500">Clear all locally cached prayer times.</p>
        <button
          onClick={handleClear}
          className="mt-3 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
        >
          {cleared ? 'Cleared' : 'Clear cache'}
        </button>
      </section>
    </div>
  );
}
