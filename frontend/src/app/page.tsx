'use client';
import { LocationHeader } from '../components/LocationHeader';
import { PrayerCard } from '../components/PrayerCard';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { ErrorBanner } from '../components/ErrorBanner';
import { useLocation } from '../hooks/useLocation';
import { usePrayerTimes } from '../hooks/usePrayerTimes';
import type { PrayerName } from '../types/index';

const ORDER: PrayerName[] = ['imsak', 'fajr', 'syuruk', 'dhuhr', 'asr', 'maghrib', 'isha'];

export default function HomePage() {
  const loc = useLocation();
  const pt = usePrayerTimes(loc.zone?.zone ?? null);

  if (loc.error && !loc.zone) return <ErrorBanner message={loc.error} onRetry={loc.reload} />;
  if (!loc.zone) return <ErrorBanner message="Zone not resolved" onRetry={loc.reload} />;

  const isDefault = loc.zone.location.includes('(default)');

  return (
    <div className="space-y-4">
      <LocationHeader
        location={loc.zone.location}
        state={loc.zone.state}
        zone={loc.zone.zone}
        date={new Date()}
        onDetectLocation={loc.reload}
        detecting={loc.loading}
        isDefault={isDefault}
      />
      {pt.loading && <LoadingSpinner />}
      {pt.error && <ErrorBanner message={pt.error} onRetry={pt.refresh} />}
      {pt.times && (
        <div className="space-y-2">
          {ORDER.map((name, i) => (
            <PrayerCard key={name} name={name} time={pt.times![name]} index={i} />
          ))}
        </div>
      )}
    </div>
  );
}
