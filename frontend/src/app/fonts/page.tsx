'use client';

const FONTS = [
  {
    id: 'inter-cormorant',
    label: 'Inter + Cormorant Garamond',
    description: 'Clean modern sans (Inter) for UI text, classical serif (Cormorant) for large numerals. Editorial / spiritual feel.',
    bodyVar: '--font-inter',
    heroVar: '--font-cormorant',
  },
  {
    id: 'ibm-plex',
    label: 'IBM Plex Sans',
    description: 'Humanist, professional. Has a matching Arabic sibling (Plex Sans Arabic) — best fit if you want consistent Arabic rendering.',
    bodyVar: '--font-ibm-plex',
    heroVar: '--font-ibm-plex',
  },
  {
    id: 'geist',
    label: 'Geist Sans',
    description: 'Sharp, contemporary, on-trend. Vercel\'s own typeface. Very clean pairing with the gold accent.',
    bodyVar: '--font-geist',
    heroVar: '--font-geist',
  },
  {
    id: 'space-grotesk',
    label: 'Space Grotesk',
    description: 'Quirky modern sans with personality. More character than Inter — flatters the gold accent well.',
    bodyVar: '--font-space-grotesk',
    heroVar: '--font-space-grotesk',
  },
] as const;

const SAMPLE_TIMES = {
  fajr: '05:49',
  syuruk: '07:04',
  dhuhr: '13:08',
  asr: '16:31',
  maghrib: '19:22',
  isha: '20:33',
};

function FontSample({ font }: { font: typeof FONTS[number] }) {
  return (
    <section
      style={{ fontFamily: `var(${font.bodyVar}), sans-serif` }}
      className="rounded border border-border bg-bg2 overflow-hidden"
    >
      <div className="border-b border-border bg-bg px-5 py-3 flex items-center justify-between">
        <div>
          <p className="font-semibold text-text text-sm">{font.label}</p>
          <p className="text-muted text-[11px] mt-0.5">{font.description}</p>
        </div>
      </div>

      {/* Mini hero */}
      <div className="px-5 py-4 border-b border-border">
        <p className="text-[10px] uppercase tracking-widest text-muted mb-2">Next Prayer</p>
        <div className="flex items-end justify-between">
          <div>
            <p
              style={{ fontFamily: `var(${font.heroVar}), serif` }}
              className="text-[28px] font-bold leading-tight text-gold tracking-tight"
            >
              Asr
            </p>
            <p className="text-[10px] text-muted mt-0.5">العصر · Asar</p>
          </div>
          <div className="text-right">
            <p
              style={{ fontFamily: `var(${font.heroVar}), serif` }}
              className="text-[32px] font-bold leading-tight text-text tracking-tight tabular-nums"
            >
              {SAMPLE_TIMES.asr}
            </p>
            <p className="text-[11px] text-muted mt-1">
              in <span className="text-green font-medium">1h 23m</span>
            </p>
          </div>
        </div>
        <div className="mt-3 h-0.5 rounded-full bg-faint overflow-hidden">
          <div className="h-full w-[60%] bg-gradient-to-r from-gold-dim to-gold" />
        </div>
      </div>

      {/* Mini prayer list */}
      <div>
        {(Object.entries(SAMPLE_TIMES) as [string, string][]).map(([name, time], i, arr) => (
          <div
            key={name}
            className={`flex items-center px-5 py-2.5 ${i < arr.length - 1 ? 'border-b border-border' : ''} ${name === 'asr' ? 'bg-[rgba(160,122,42,0.06)]' : ''}`}
          >
            <span className={`mr-3 h-1.5 w-1.5 rounded-full flex-shrink-0 ${
              name === 'asr' ? 'bg-gold' :
              ['fajr', 'syuruk', 'dhuhr'].includes(name) ? 'border border-muted' : 'bg-border'
            }`} />
            <span className={`flex-1 text-sm capitalize ${['fajr', 'syuruk', 'dhuhr'].includes(name) ? 'text-muted' : 'text-text'} ${name === 'asr' ? 'font-medium' : ''}`}>
              {name.charAt(0).toUpperCase() + name.slice(1)}
            </span>
            <span className={`tabular-nums text-[14px] ${name === 'asr' ? 'text-gold font-medium' : ['fajr', 'syuruk', 'dhuhr'].includes(name) ? 'text-muted' : 'text-text'}`}>
              {time}
            </span>
            {name === 'asr' && (
              <span className="ml-2 text-[9px] font-bold uppercase tracking-widest border border-gold-dim bg-[rgba(160,122,42,0.1)] text-gold px-1.5 py-0.5 rounded-sm">
                Next
              </span>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}

export default function FontPreviewPage() {
  return (
    <div className="px-5 pb-24 pt-4">
      <h1 className="text-base font-semibold text-text mb-1">Font Preview</h1>
      <p className="text-[12px] text-muted mb-6">
        Pick the font you prefer, then tell me and I&apos;ll apply it and remove the rest.
      </p>
      <div className="flex flex-col gap-6">
        {FONTS.map(font => (
          <FontSample key={font.id} font={font} />
        ))}
      </div>
    </div>
  );
}
