'use client';
import { useEffect, useState } from 'react';
import { LocationHeader } from '../components/LocationHeader';
import { DayTabs } from '../components/DayTabs';
import { DateStrip } from '../components/DateStrip';
import { NextPrayerHero } from '../components/NextPrayerHero';
import { PrayerList } from '../components/PrayerList';
import { ErrorBanner } from '../components/ErrorBanner';
import { useLocation } from '../hooks/useLocation';
import { usePrayerTimes } from '../hooks/usePrayerTimes';
import { usePrayerMonth } from '../hooks/usePrayerMonth';
import { SunArcCard } from '../components/SunArcCard';
import { HijriInfoCard } from '../components/HijriInfoCard';

export default function HomePage() {
  const loc = useLocation();
  const [now, setNow] = useState(() => new Date());
  const [dayOffset, setDayOffset] = useState(0);
  const pt = usePrayerTimes(loc.zone.zone, dayOffset);
  const month = usePrayerMonth(loc.zone.zone);

  const selectedDate = new Date();
  selectedDate.setDate(selectedDate.getDate() + dayOffset);

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const today = new Date();

  return (
    <div className="lg:grid lg:grid-cols-[3fr_2fr] lg:gap-0">
      {/* Left column — main content */}
      <div>
        <LocationHeader
          zone={loc.zone}
          date={now}
          onZoneChange={loc.setZone}
        />
        <DayTabs selected={dayOffset} onChange={setDayOffset} />
        <DateStrip date={selectedDate} />
        {pt.times && dayOffset === 0 && <NextPrayerHero times={pt.times} now={now} />}
        <PrayerList times={pt.times} now={now} dayOffset={dayOffset} />
        {loc.error && (
          <div className="mx-5 mt-4">
            <ErrorBanner message={loc.error} onRetry={loc.detectLocation} />
          </div>
        )}
        {pt.error && (
          <div className="mx-5 mt-4">
            <ErrorBanner message={pt.error} onRetry={pt.refresh} />
          </div>
        )}
      </div>

      {/* Right column — desktop only month calendar + info cards */}
      <aside className="hidden border-l border-border lg:block">
        <div className="sticky top-0 max-h-screen space-y-4 overflow-y-auto p-6">
          <div>
            <p className="mb-1 text-[10px] uppercase tracking-widest text-muted">
              {today.toLocaleString('en-MY', { month: 'long', year: 'numeric' })}
            </p>
            {month.days.length > 0 && (
              <div className="mb-1 flex items-center gap-3 px-3 pb-0.5 text-[9px] uppercase tracking-widest text-muted">
                <span className="w-6 text-right">Day</span>
                <span className="w-6">&nbsp;</span>
                <span className="ml-auto">Fajr</span>
                <span>Maghrib</span>
              </div>
            )}
          {month.days.length > 0 ? (
            <div className="space-y-0.5">
              {month.days.map(day => {
                const dayNum = parseInt(day.date.split('-')[2], 10);
                const isToday = dayNum === today.getDate();
                const offset = dayNum - today.getDate();
                const isSelected = offset === dayOffset;
                return (
                  <button
                    key={day.date}
                    onClick={() => setDayOffset(offset)}
                    className={`flex w-full items-center gap-3 rounded px-3 py-2 text-left text-[12px] transition-colors ${
                      isSelected
                        ? 'bg-[rgba(160,122,42,0.1)] text-gold dark:bg-[rgba(212,168,83,0.1)]'
                        : isToday
                        ? 'text-text font-medium'
                        : 'text-muted hover:bg-bg2 hover:text-text'
                    }`}
                  >
                    <span className="w-6 text-right tabular-nums">{dayNum}</span>
                    <span className="text-[10px] uppercase tracking-wider">
                      {new Date(day.date + 'T00:00:00').toLocaleString('en-MY', { weekday: 'short' })}
                    </span>
                    <span className="ml-auto tabular-nums text-[11px]">{day.fajr ?? '--'}</span>
                    <span className="tabular-nums text-[11px]">{day.maghrib ?? '--'}</span>
                  </button>
                );
              })}
            </div>
          ) : (
            <p className="text-sm text-muted">Loading calendar…</p>
          )}
          </div>
          {pt.times && <SunArcCard times={pt.times} now={now} />}
          <HijriInfoCard date={now} />
        </div>
      </aside>
    </div>
  );
}
