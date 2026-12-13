import type { ReactNode } from "react";
import { Icon } from "./Icon";

// Full-screen message: ring icon, title, hint, and the actions pinned to the bottom (thumb reach).
export function Notice({ icon, title, hint, children }: { icon: string; title: string; hint: string; children: ReactNode }) {
  return (
    <main role="alert" className="mx-auto flex min-h-screen w-full max-w-[40rem] flex-col items-center px-4 pb-6 pt-28 text-center">
      <span className="grid size-24 place-items-center rounded-full border-[3px] border-label text-label"><Icon name={icon} size={48} /></span>
      <h1 className="mt-3 text-[1.375rem] font-bold leading-7 text-accent">{title}</h1>
      <p className="mt-3 max-w-[17.5rem] text-text">{hint}</p>
      <div className="mt-auto flex w-full max-w-sm flex-col gap-3 pt-8">{children}</div>
    </main>
  );
}
