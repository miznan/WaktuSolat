'use client';
import { ISLAMIC_EVENTS, daysUntilEvent, getHijriParts } from '../lib/hijri';
import { useT } from '../lib/locale';

const HIJRI_MONTHS = [
  { en: 'Muharram',         ar: 'محرم'         },
  { en: 'Safar',            ar: 'صفر'           },
  { en: "Rabi' al-Awwal",  ar: 'ربيع الأول'    },
  { en: "Rabi' al-Akhir",  ar: 'ربيع الآخر'    },
  { en: 'Jumada al-Awwal', ar: 'جمادى الأولى'  },
  { en: 'Jumada al-Akhir', ar: 'جمادى الآخرة'  },
  { en: 'Rajab',            ar: 'رجب'           },
  { en: "Sha'ban",          ar: 'شعبان'         },
  { en: 'Ramadan',          ar: 'رمضان'         },
  { en: 'Shawwal',          ar: 'شوال'          },
  { en: "Dhu al-Qi'dah",   ar: 'ذو القعدة'     },
  { en: 'Dhu al-Hijjah',   ar: 'ذو الحجة'      },
];

interface Props { date: Date }

export function HijriInfoCard({ date }: Props) {
  const { t } = useT();
  const { day, month, year } = getHijriParts(date);
  const monthData = HIJRI_MONTHS[month - 1] ?? { en: '', ar: '' };

  const upcoming = ISLAMIC_EVENTS
    .map(ev => ({ ...ev, days: daysUntilEvent(date, ev) }))
    .sort((a, b) => a.days - b.days)
    .slice(0, 3);

  return (
    <div className="rounded border border-border bg-bg2 p-4">
      <p className="mb-3 text-[10px] uppercase tracking-widest text-muted">{t.labels.hijriDate}</p>

      <div className="mb-4">
        <p className="text-3xl font-semibold tabular-nums text-gold">{day}</p>
        <p className="text-sm text-muted leading-tight">{monthData.en}</p>
        <p className="text-[13px] text-muted" dir="rtl" lang="ar">{monthData.ar}</p>
        <p className="text-xs text-muted mt-0.5">{year}H</p>
      </div>

      <div className="space-y-2.5 border-t border-border pt-3">
        <p className="text-[9px] uppercase tracking-widest text-muted">{t.labels.upcoming}</p>
        {upcoming.map(ev => {
          const evMonth = HIJRI_MONTHS[ev.month - 1];
          const hijriLabel = evMonth ? `${ev.day} ${evMonth.en}` : '';
          return (
            <div key={ev.name} className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[11px] text-text leading-tight">{t.events[ev.name] ?? ev.name}</p>
                {hijriLabel && (
                  <p className="text-[9px] text-muted">{hijriLabel}</p>
                )}
              </div>
              <span className="shrink-0 text-[10px] tabular-nums text-muted mt-0.5">
                {t.daysUntil(ev.days)}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
