'use client';
import { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, X } from 'lucide-react';
import { ZONES_BY_STATE, ORDERED_STATES, findZoneEntry } from '../lib/zones';
import type { MalaysianState } from '../lib/zones';
import type { ZoneResolution } from '../types/index';
import { useT } from '../lib/locale';

interface Props {
  zone: ZoneResolution;
  onChange: (z: ZoneResolution) => void;
}

export function ZonePicker({ zone, onChange }: Props) {
  const { t } = useT();
  const [open, setOpen] = useState(false);
  const [selectedState, setSelectedState] = useState<MalaysianState>(() => {
    const found = findZoneEntry(zone.zone);
    return found?.state ?? 'Wilayah Persekutuan';
  });
  const dialogRef = useRef<HTMLDivElement>(null);

  // Keep selectedState in sync if zone changes externally
  useEffect(() => {
    const found = findZoneEntry(zone.zone);
    if (found) setSelectedState(found.state);
  }, [zone.zone]);

  // Close on Escape
  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [open]);

  // Trap body scroll while open
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [open]);

  const zones = ZONES_BY_STATE[selectedState] ?? [];

  function pickZone(entry: { zone: string; location: string }) {
    onChange({ zone: entry.zone, state: selectedState, location: entry.location });
    setOpen(false);
  }

  const displayText = `${zone.state.replace('Wilayah Persekutuan', 'W.P.')} · ${zone.zone}`;

  return (
    <>
      {/* Chip trigger */}
      <button
        onClick={() => setOpen(true)}
        className="flex items-center gap-1 rounded border border-border px-2 py-1 text-[11px] text-muted transition-colors hover:border-gold hover:text-gold focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold"
        aria-label="Change prayer zone"
      >
        <span>{displayText}</span>
        <ChevronDown className="h-3 w-3 flex-shrink-0" />
      </button>

      {/* Modal — rendered via portal to escape stacking context */}
      {open && createPortal(
        <div
          className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/80 px-4 backdrop-blur-md"
          onClick={e => { if (e.target === e.currentTarget) setOpen(false); }}
          role="dialog"
          aria-modal="true"
          aria-label={t.labels.selectZone}
        >
          <div
            ref={dialogRef}
            className="w-full max-w-md rounded border border-border shadow-2xl lg:max-w-2xl"
            style={{ backgroundColor: 'var(--color-bg)' }}
          >
            {/* Header */}
            <div
              className="flex items-center justify-between border-b border-border px-4 py-3"
              style={{ backgroundColor: 'var(--color-bg)' }}
            >
              <p className="text-sm font-medium text-text">{t.labels.selectZone}</p>
              <button
                onClick={() => setOpen(false)}
                className="text-muted hover:text-text focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Two-column body */}
            <div className="flex" style={{ height: '420px', backgroundColor: 'var(--color-bg)' }}>
              {/* State list */}
              <div className="w-44 overflow-y-auto border-r border-border" style={{ backgroundColor: 'var(--color-bg)' }}>
                {ORDERED_STATES.map(state => (
                  <button
                    key={state}
                    onClick={() => setSelectedState(state)}
                    className={`w-full px-3 py-2.5 text-left text-[12px] transition-colors ${
                      selectedState === state
                        ? 'bg-[rgba(160,122,42,0.08)] text-gold dark:bg-[rgba(212,168,83,0.08)]'
                        : 'text-muted hover:bg-bg2 hover:text-text'
                    }`}
                  >
                    {state}
                  </button>
                ))}
              </div>

              {/* Zone list */}
              <div className="flex-1 overflow-y-auto" style={{ backgroundColor: 'var(--color-bg)' }}>
                {zones.map(entry => {
                  const isActive = zone.zone === entry.zone;
                  return (
                    <button
                      key={entry.zone}
                      onClick={() => pickZone(entry)}
                      className={`w-full border-b border-border px-3 py-3 text-left transition-colors last:border-b-0 ${
                        isActive
                          ? 'bg-[rgba(160,122,42,0.08)] dark:bg-[rgba(212,168,83,0.08)]'
                          : 'hover:bg-bg2'
                      }`}
                    >
                      <p className={`text-[12px] font-medium ${isActive ? 'text-gold' : 'text-text'}`}>
                        {entry.zone}
                      </p>
                      <p className="mt-0.5 text-[10px] leading-snug text-muted">{entry.location}</p>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}
    </>
  );
}
