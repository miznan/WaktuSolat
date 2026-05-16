import { Ornament } from './Ornament';

export function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative flex-1 overflow-hidden" style={{ backgroundColor: 'var(--color-bg)' }}>
      <Ornament />
      <main className="relative z-[1] h-full">{children}</main>
    </div>
  );
}
