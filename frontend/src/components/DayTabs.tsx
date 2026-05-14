'use client';

interface Props {
  selected: number;
  onChange: (offset: number) => void;
}

export function DayTabs({ selected, onChange }: Props) {
  const now = new Date();
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const day2 = new Date(now);
  day2.setDate(day2.getDate() + 2);
  const day3 = new Date(now);
  day3.setDate(day3.getDate() + 3);

  const tabs = [
    { offset: -1, label: 'Yesterday' },
    { offset: 0, label: 'Today' },
    { offset: 1, label: 'Tomorrow' },
    { offset: 2, label: `${day2.toLocaleDateString('en-US', { weekday: 'short' })} ${day2.getDate()}` },
    { offset: 3, label: `${day3.toLocaleDateString('en-US', { weekday: 'short' })} ${day3.getDate()}` },
  ];

  return (
    <div className="relative z-[1] flex gap-1 overflow-x-auto px-5 pt-3 scrollbar-hide">
      <style>{`
        .scrollbar-hide::-webkit-scrollbar { display: none; }
        .scrollbar-hide { -ms-overflow-style: none; scrollbar-width: none; }
      `}</style>
      {tabs.map(({ offset, label }) => (
        <button
          key={offset}
          onClick={() => onChange(offset)}
          className={`flex-shrink-0 rounded-sm border px-3.5 py-1 text-[11px] font-medium transition-all focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold ${
            selected === offset
              ? 'border-gold bg-[rgba(212,168,83,0.06)] text-gold'
              : 'border-border text-muted hover:border-[#333] hover:text-[#888]'
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
