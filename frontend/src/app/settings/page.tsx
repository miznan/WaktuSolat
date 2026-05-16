'use client';
import { useState } from 'react';
import { clearCache } from '../../lib/cache';
import { useTheme } from '../../lib/theme';
import { useLocation } from '../../hooks/useLocation';
import { useT } from '../../lib/locale';

export default function SettingsPage() {
  const [cleared, setCleared] = useState(false);
  const [detecting, setDetecting] = useState(false);
  const { theme, setTheme } = useTheme();
  const { zone, resetZone, detectLocation } = useLocation();
  const { t, locale, setLocale } = useT();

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
    <div className="h-full overflow-y-auto">
      <div className="relative z-[1] px-5 py-4">
        <div className="space-y-4">
          <h1 className="text-2xl font-bold text-text">{t.nav.settings}</h1>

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

          <section className="rounded border border-border bg-bg2 p-4">
            <h2 className="font-medium text-text">{t.settings.location}</h2>
            <p className="mt-1 text-sm text-muted">
              <span className="text-gold font-medium">{zone.zone}</span> — {zone.location}
            </p>
            <div className="mt-3 flex gap-2 flex-wrap">
              <button
                onClick={handleAutoDetect}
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
          </section>

          <section className="rounded border border-border bg-bg2 p-4">
            <h2 className="font-medium text-text">{t.settings.cache}</h2>
            <p className="mt-1 text-sm text-muted">{/* description via label if added */}</p>
            <button
              onClick={handleClear}
              className="mt-3 rounded border border-gold-dim px-3 py-2 text-sm font-medium text-gold hover:border-gold transition-colors"
            >
              {cleared ? '✓' : t.settings.clearCache}
            </button>
          </section>
        </div>
      </div>
    </div>
  );
}
