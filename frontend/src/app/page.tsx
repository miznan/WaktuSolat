'use client';
import { useEffect, useState } from 'react';
import { LocationHeader } from '../components/LocationHeader';
import { DayTabs } from '../components/DayTabs';
import { DateStrip } from '../components/DateStrip';
import { NextPrayerHero } from '../components/NextPrayerHero';
import { PrayerList } from '../components/PrayerList';
import { ErrorBanner } from '../components/ErrorBanner';
import { useLocation } from '../lib/location';
import { usePrayerTimes } from '../hooks/usePrayerTimes';
import { usePrayerMonth } from '../hooks/usePrayerMonth';
import { useAutoPrefetch } from '../hooks/useAutoPrefetch';
import { useT } from '../lib/locale';

export default function HomePage() {
  const { zone, error: locError, detectLocation } = useLocation();
  const { t, locale } = useT();
  const [now, setNow] = useState(() => new Date());
  const [dayOffset, setDayOffset] = useState(0);
  const pt = usePrayerTimes(zone.zone, dayOffset);
  const month = usePrayerMonth(zone.zone);
  useAutoPrefetch(zone.zone);

  const selectedDate = new Date();
  selectedDate.setDate(selectedDate.getDate() + dayOffset);

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const today = new Date();
  const localeStr = locale === 'ms' ? 'ms-MY' : 'en-MY';
  const todayStr = today.toISOString().split('T')[0];

  return (
    <div className="h-full overflow-hidden lg:grid lg:grid-cols-[3fr_2fr]">
      {/* Left column — main content */}
      <div className="h-full overflow-y-auto">
        <LocationHeader date={now} isStale={pt.isStale} />
        <DayTabs selected={dayOffset} onChange={setDayOffset} />
        <DateStrip date={selectedDate} />
        {pt.times && dayOffset === 0 && <NextPrayerHero times={pt.times} now={now} />}
        <PrayerList times={pt.times} now={now} dayOffset={dayOffset} />
        {locError && (
          <div className="mx-5 mt-4">
            <ErrorBanner message={locError} onRetry={detectLocation} />
          </div>
        )}
        {pt.error && (
          <div className="mx-5 mt-4">
            <ErrorBanner message={pt.error} onRetry={pt.refresh} />
          </div>
        )}
      </div>

      {/* Right column — desktop month calendar */}
      <aside className="hidden border-l border-border lg:block lg:overflow-y-auto">
        <div className="px-3 py-4">
          <p className="mb-2 px-1 text-[10px] uppercase tracking-widest text-muted">
            {today.toLocaleString(localeStr, { month: 'long', year: 'numeric' })}
          </p>

          {/* Column headers */}
          {month.days.length > 0 && (
            <div className="mb-0.5 flex items-center px-1 pb-1 text-[9px] uppercase tracking-widest text-muted border-b border-border">
              <span className="w-6 text-right tabular-nums">{t.labels.day}</span>
              <span className="w-8 pl-1.5">&nbsp;</span>
              <span className="flex-1 text-right">{t.prayer.fajr}</span>
              <span className="flex-1 text-right">{t.prayer.dhuhr}</span>
              <span className="flex-1 text-right">{t.prayer.asr}</span>
              <span className="flex-1 text-right">{t.prayer.maghrib}</span>
              <span className="flex-1 text-right">{t.prayer.isha}</span>
            </div>
          )}

          {/* Calendar rows */}
          {month.days.length > 0 ? (
            <div>
              {month.days.map(day => {
                const dayNum = parseInt(day.date.split('-')[2], 10);
                const isPast = day.date < todayStr;
                const isToday = day.date === todayStr;
                const offset = dayNum - today.getDate();
                const isSelected = offset === dayOffset;

                return (
                  <button
                    key={day.date}
                    onClick={() => setDayOffset(offset)}
                    className={`flex w-full items-center rounded px-1 py-1.5 text-[10px] transition-colors ${
                      isSelected && isToday
                        ? 'bg-[rgba(160,122,42,0.1)] text-gold dark:bg-[rgba(212,168,83,0.1)]'
                        : isSelected
                        ? 'bg-[rgba(160,122,42,0.06)] text-gold dark:bg-[rgba(212,168,83,0.06)]'
                        : isToday
                        ? 'text-gold font-semibold'
                        : isPast
                        ? 'text-muted opacity-50 hover:opacity-75'
                        : 'font-medium text-text hover:bg-bg2'
                    }`}
                  >
                    <span className="w-6 text-right tabular-nums">{dayNum}</span>
                    <span className="w-8 pl-1.5 text-[9px] uppercase tracking-wider opacity-70">
                      {new Date(day.date + 'T00:00:00').toLocaleString(localeStr, { weekday: 'short' })}
                    </span>
                    <span className="flex-1 text-right tabular-nums">{day.fajr ?? '--'}</span>
                    <span className="flex-1 text-right tabular-nums">{day.dhuhr ?? '--'}</span>
                    <span className="flex-1 text-right tabular-nums">{day.asr ?? '--'}</span>
                    <span className="flex-1 text-right tabular-nums">{day.maghrib ?? '--'}</span>
                    <span className="flex-1 text-right tabular-nums">{day.isha ?? '--'}</span>
                  </button>
                );
              })}
            </div>
          ) : (
            <p className="px-1 text-sm text-muted">{t.labels.loading}</p>
          )}
        </div>
      </aside>
    </div>
  );
}
