'use client';
import { useState } from 'react';
import { clearCache } from '../../lib/cache.js';

export default function SettingsPage() {
  const [cleared, setCleared] = useState(false);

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
