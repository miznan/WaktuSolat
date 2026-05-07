'use client';
import { useEffect, useState } from 'react';
import { LocationHeader } from '../components/LocationHeader.js';
import { DayTabs } from '../components/DayTabs.js';
import { DateStrip } from '../components/DateStrip.js';
import { NextPrayerHero } from '../components/NextPrayerHero.js';
import { PrayerList } from '../components/PrayerList.js';
import { ErrorBanner } from '../components/ErrorBanner.js';
import { useLocation } from '../hooks/useLocation.js';
import { usePrayerTimes } from '../hooks/usePrayerTimes.js';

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
