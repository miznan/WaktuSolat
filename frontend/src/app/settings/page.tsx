'use client';
import { useState } from 'react';
import { clearCache } from '../../lib/cache';
import { prefetchMonths, getLastSync } from '../../lib/prefetch';
import { useTheme } from '../../lib/theme';
import { useLocation } from '../../lib/location';
import { useT } from '../../lib/locale';

function ToggleSwitch({
  checked,
  onChange,
  disabled,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <button
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative flex h-5 w-9 flex-none rounded-full transition-colors duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold disabled:opacity-50 ${
        checked ? 'bg-gold' : 'bg-border'
      }`}
    >
      <span
        className={`absolute top-0.5 h-4 w-4 rounded-full shadow-sm transition-transform duration-200 ${
          checked ? 'translate-x-[18px]' : 'translate-x-0.5'
        }`}
        style={{ backgroundColor: 'var(--color-bg)' }}
      />
    </button>
  );
}

export default function SettingsPage() {
  const [cleared, setCleared] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [lastSync, setLastSync] = useState<string | null>(() => getLastSync());
  const { theme, setTheme } = useTheme();
  const { zone, resetZone, detectLocation, autoLocation, setAutoLocation, detecting } = useLocation();
  const { t, locale, setLocale } = useT();

  const handleClear = () => {
    clearCache();
    setCleared(true);
    setTimeout(() => setCleared(false), 2000);
  };

  const handlePrefetch = async () => {
    setSyncing(true);
    await prefetchMonths(zone.zone);
    setLastSync(getLastSync());
    setSyncing(false);
  };

  const formatLastSync = (iso: string) =>
    new Date(iso).toLocaleString(locale === 'ms' ? 'ms-MY' : 'en-MY', {
      dateStyle: 'medium',
      timeStyle: 'short',
    });

  return (
    <div className="h-full overflow-y-auto">
      <div className="relative z-[1] px-5 py-4">
        <div className="space-y-4">
          <h1 className="text-2xl font-bold text-text">{t.nav.settings}</h1>

          {/* Appearance */}
          <section className="rounded border border-border bg-bg2 p-4">
            <h2 className="font-medium text-text">{t.settings.appearance}</h2>
            <div className="mt-3 flex gap-2">
              {(['light', 'dark'] as const).map(th => (
                <button
                  key={th}
                  onClick={() => setTheme(th)}
                  className={`rounded border px-4 py-2 text-sm font-medium transition-colors ${
                    theme === th
                      ? 'border-gold text-gold bg-[rgba(160,122,42,0.08)] dark:bg-[rgba(212,168,83,0.08)]'
                      : 'border-border text-muted hover:border-gold hover:text-gold'
                  }`}
                >
                  {th === 'light' ? `☀ ${t.settings.light}` : `☽ ${t.settings.dark}`}
                </button>
              ))}
            </div>
          </section>

          {/* Language */}
          <section className="rounded border border-border bg-bg2 p-4">
            <h2 className="font-medium text-text">{t.settings.language}</h2>
            <div className="mt-3 flex gap-2">
              {(['en', 'ms'] as const).map(l => (
                <button
                  key={l}
                  onClick={() => setLocale(l)}
                  className={`rounded border px-4 py-2 text-sm font-medium transition-colors ${
                    locale === l
                      ? 'border-gold text-gold bg-[rgba(160,122,42,0.08)] dark:bg-[rgba(212,168,83,0.08)]'
                      : 'border-border text-muted hover:border-gold hover:text-gold'
                  }`}
                >
                  {l === 'en' ? t.settings.english : t.settings.malay}
                </button>
              ))}
            </div>
          </section>

          {/* Location */}
          <section className="rounded border border-border bg-bg2 p-4 space-y-3">
            <h2 className="font-medium text-text">{t.settings.location}</h2>

            {/* Auto Location row */}
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-text">{t.labels.autoLocation}</p>
                <p className="text-xs text-muted mt-0.5">
                  {autoLocation
                    ? detecting ? 'Detecting GPS…' : `GPS · ${zone.zone}`
                    : `${zone.zone} — ${zone.location}`}
                </p>
              </div>
              <ToggleSwitch
                checked={autoLocation}
                onChange={setAutoLocation}
                disabled={detecting}
              />
            </div>

            {/* Manual controls — only when auto is off */}
            {!autoLocation && (
              <div className="flex gap-2 flex-wrap border-t border-border pt-3">
                <button
                  onClick={() => void detectLocation()}
                  disabled={detecting}
                  className="rounded border border-gold-dim px-3 py-2 text-sm font-medium text-gold hover:border-gold transition-colors disabled:opacity-50"
                >
                  {detecting ? '…' : t.settings.detectLocation}
                </button>
                <button
                  onClick={resetZone}
                  className="rounded border border-border px-3 py-2 text-sm font-medium text-muted hover:border-gold hover:text-gold transition-colors"
                >
                  {t.settings.resetZone}
                </button>
              </div>
            )}
          </section>

          {/* Cache */}
          <section className="rounded border border-border bg-bg2 p-4">
            <h2 className="font-medium text-text">{t.settings.cache}</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                onClick={() => void handlePrefetch()}
                disabled={syncing}
                className="rounded border border-gold-dim px-3 py-2 text-sm font-medium text-gold hover:border-gold transition-colors disabled:opacity-50"
              >
                {syncing ? '…' : t.settings.cacheOffline}
              </button>
              <button
                onClick={handleClear}
                className="rounded border border-border px-3 py-2 text-sm font-medium text-muted hover:border-gold hover:text-gold transition-colors"
              >
                {cleared ? '✓' : t.settings.clearCache}
              </button>
            </div>
            <p className="mt-2 text-xs text-muted">
              {lastSync
                ? `${t.settings.lastSynced}: ${formatLastSync(lastSync)}`
                : t.settings.neverSynced}
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
