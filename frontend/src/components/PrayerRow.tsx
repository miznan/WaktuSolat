import type { PrayerName } from '../types/index';
import { cn } from '../lib/cn';

interface Props {
  name: PrayerName;
  englishLabel: string;
  arabic: string;
  time: string | null;
  status: 'past' | 'active' | 'future';
  isLast?: boolean;
}

export function PrayerRow({ englishLabel, arabic, time, status, isLast }: Props) {
  return (
    <div
      className={cn(
        'relative flex items-center px-4 py-3.5 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold focus-visible:outline-offset-[-2px]',
        !isLast && 'border-b border-border',
        status === 'active' && 'bg-[rgba(212,168,83,0.05)]'
      )}
    >
      {status === 'active' && (
        <span className="absolute inset-y-0 left-0 w-0.5 bg-gold" />
      )}
      <span
        className={cn(
          'mr-3.5 h-1.5 w-1.5 flex-shrink-0 rounded-full',
          status === 'active' && 'bg-gold',
          status === 'past' && 'border border-muted bg-transparent',
          status === 'future' && 'bg-border'
        )}
      />
      <div className="flex-1">
        <span className={cn('text-sm font-medium', status === 'past' ? 'text-muted' : 'text-text')}>
          {englishLabel}
        </span>
        <span className="mt-0.5 block text-[10px] font-light text-muted">{arabic}</span>
      </div>
      <span
        className={cn(
          'tracking-wide text-[15px] font-medium tabular-nums',
          status === 'active' && 'text-gold',
          status === 'past' && 'text-muted',
          status === 'future' && 'text-text'
        )}
      >
        {time ?? '--:--'}
      </span>
      {status === 'active' && (
        <span className="ml-2 rounded-sm border border-gold-dim bg-[rgba(212,168,83,0.1)] px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-widest text-gold">
          Next
        </span>
      )}
    </div>
  );
}
