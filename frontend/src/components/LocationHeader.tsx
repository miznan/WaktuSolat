'use client';
import { MapPin } from 'lucide-react';

interface Props {
  location: string;
  date: Date;
}

export function LocationHeader({ location, date }: Props) {
  const dateStr = new Intl.DateTimeFormat('en-MY', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  }).format(date);
  return (
    <header className="rounded-3xl bg-gradient-to-br from-blue-500 to-indigo-700 p-6 text-white shadow-lg">
      <div className="flex items-center gap-2 text-sm opacity-90">
        <MapPin className="h-4 w-4" />
        <span>{location}</span>
      </div>
      <div className="mt-2 text-2xl font-semibold">{dateStr}</div>
    </header>
  );
}
