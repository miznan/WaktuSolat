'use client';
import { useState } from 'react';
import { clearCache } from '../../lib/cache';
import { useTheme } from '../../lib/theme';
import { useLocation } from '../../hooks/useLocation';

export default function SettingsPage() {
  const [cleared, setCleared] = useState(false);
  const [detecting, setDetecting] = useState(false);
  const { theme, setTheme } = useTheme();
  const { zone, resetZone, detectLocation } = useLocation();

  const handleAutoDetect = async () => {
    setDetecting(true);
    await detectLocation();
    setDetecting(false);
  };

  const handleClear = () => {
    clearCache();
    setCleared(true);
    setTimeout(() => setCleared(false), 2000);
  };

  return (
    <div className="relative z-[1] px-5 py-4">
      <div className="space-y-4">
        <div>
          <h1 className="text-2xl font-bold text-text">Settings</h1>
        </div>

        <section className="rounded border border-border bg-bg2 p-4">
          <h2 className="font-medium text-text">Appearance</h2>
          <p className="mt-1 text-sm text-muted">Choose your preferred colour scheme.</p>
          <div className="mt-3 flex gap-2">
            {(['light', 'dark'] as const).map(t => (
              <button
                key={t}
                onClick={() => setTheme(t)}
                className={`rounded border px-4 py-2 text-sm font-medium capitalize transition-colors ${
                  theme === t
                    ? 'border-gold text-gold bg-[rgba(160,122,42,0.08)] dark:bg-[rgba(212,168,83,0.08)]'
                    : 'border-border text-muted hover:border-gold hover:text-gold'
                }`}
              >
                {t === 'light' ? '☀ Light' : '☽ Dark'}
              </button>
            ))}
          </div>
        </section>

        <section className="rounded border border-border bg-bg2 p-4">
          <h2 className="font-medium text-text">Location</h2>
          <p className="mt-1 text-sm text-muted">
            Current zone: <span className="text-gold font-medium">{zone.zone}</span> — {zone.location}
          </p>
          <div className="mt-3 flex gap-2 flex-wrap">
            <button
              onClick={handleAutoDetect}
              disabled={detecting}
              className="rounded border border-gold-dim px-3 py-2 text-sm font-medium text-gold hover:border-gold transition-colors disabled:opacity-50"
            >
              {detecting ? 'Detecting…' : 'Auto-detect my location'}
            </button>
            <button
              onClick={resetZone}
              className="rounded border border-border px-3 py-2 text-sm font-medium text-muted hover:border-gold hover:text-gold transition-colors"
            >
              Reset to default (WLY01)
            </button>
          </div>
        </section>

        <section className="rounded border border-border bg-bg2 p-4">
          <h2 className="font-medium text-text">Cache</h2>
          <p className="mt-1 text-sm text-muted">Clear all locally cached prayer times.</p>
          <button
            onClick={handleClear}
            className="mt-3 rounded border border-gold-dim px-3 py-2 text-sm font-medium text-gold hover:border-gold transition-colors"
          >
            {cleared ? 'Cleared' : 'Clear cache'}
          </button>
        </section>
      </div>
    </div>
  );
}
