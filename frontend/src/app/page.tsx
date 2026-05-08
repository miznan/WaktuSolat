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

export default function HomePage() {
  const loc = useLocation();
  const pt = usePrayerTimes(loc.zone.zone);
  const [now, setNow] = useState(() => new Date());
  const [dayOffset, setDayOffset] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  return (
    <>
      <LocationHeader
        location={loc.zone.location}
        state={loc.zone.state}
        zone={loc.zone.zone}
        date={now}
        onDetectLocation={loc.detectLocation}
        detecting={loc.loading}
        isDefault={loc.isDefault}
      />
      <DayTabs selected={dayOffset} onChange={setDayOffset} />
      <DateStrip date={now} />
      {pt.times && <NextPrayerHero times={pt.times} now={now} />}
      <PrayerList times={pt.times} now={now} />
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
    </>
  );
}
