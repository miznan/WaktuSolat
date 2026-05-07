export function Ornament() {
  return (
    <div className="pointer-events-none absolute -top-[60px] -right-[60px] z-0 h-[280px] w-[280px] opacity-[0.04]">
      <svg viewBox="0 0 280 280" fill="none" className="h-full w-full">
        <circle cx="140" cy="140" r="130" stroke="white" strokeWidth="1" />
        <circle cx="140" cy="140" r="100" stroke="white" strokeWidth="0.5" />
        <circle cx="140" cy="140" r="70" stroke="white" strokeWidth="0.5" />
        <polygon
          points="140,20 155,95 220,60 175,115 250,130 175,145 220,200 155,155 140,230 125,155 60,200 105,145 30,130 105,115 60,60 125,95"
          stroke="white" strokeWidth="0.8" fill="none"
        />
        <polygon
          points="140,60 150,110 190,85 165,120 210,130 165,140 190,175 150,150 140,200 130,150 90,175 115,140 70,130 115,120 90,85 130,110"
          stroke="white" strokeWidth="0.4" fill="none"
        />
        <line x1="140" y1="10" x2="140" y2="270" stroke="white" strokeWidth="0.3" />
        <line x1="10" y1="140" x2="270" y2="140" stroke="white" strokeWidth="0.3" />
        <line x1="47" y1="47" x2="233" y2="233" stroke="white" strokeWidth="0.3" />
        <line x1="233" y1="47" x2="47" y2="233" stroke="white" strokeWidth="0.3" />
      </svg>
    </div>
  );
}
