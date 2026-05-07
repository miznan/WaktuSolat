import { formatHijri, formatGregorian } from '../lib/hijri.js';

export function DateStrip({ date }: { date: Date }) {
  return (
    <div className="relative z-[1] mx-5 mt-3 flex items-center justify-between rounded border border-border bg-bg2 px-3.5 py-2.5">
      <div className="text-xs text-muted">
        <strong className="font-medium text-text">{formatGregorian(date)}</strong>
      </div>
      <div className="text-right text-[11px] text-muted">{formatHijri(date)}</div>
    </div>
  );
}
