import type { ReactNode } from "react";
import { Icon } from "./Icon";

// Status is icon + words, never colour alone.
export function Banner({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div role="alert" className="flex gap-3 rounded-md border-[1.5px] border-error-on-card bg-card p-3 text-text">
      <span className="mt-0.5 text-error-on-card"><Icon name="alert" /></span>
      <div>
        <p className="font-bold">{title}</p>
        {children && <p className="text-sm">{children}</p>}
      </div>
    </div>
  );
}
