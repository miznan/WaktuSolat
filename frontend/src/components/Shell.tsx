import { Ornament } from './Ornament.js';

export function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative mx-auto flex min-h-screen max-w-[390px] flex-col overflow-hidden bg-bg">
      <Ornament />
      <main className="relative z-[1] flex-1 pb-20">{children}</main>
    </div>
  );
}
