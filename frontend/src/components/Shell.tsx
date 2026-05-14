import { Ornament } from './Ornament';

export function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative mx-auto flex min-h-screen w-full max-w-md flex-col bg-bg lg:max-w-6xl">
      <Ornament />
      <main className="relative z-[1] flex-1 pb-20 lg:pb-8">{children}</main>
    </div>
  );
}
