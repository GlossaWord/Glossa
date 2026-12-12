import type { ReactNode } from "react";
import { Icon } from "./Icon";

// Status is icon + words, never colour alone.
export function Banner({ title, children, info }: { title: string; children?: ReactNode; info?: boolean }) {
  return (
    <div role={info ? "status" : "alert"} className={`flex gap-3 rounded-md border-[1.5px] bg-card p-3 text-text ${info ? "border-border" : "border-error-on-card"}`}>
      <span className={`mt-0.5 ${info ? "text-label" : "text-error-on-card"}`}><Icon name={info ? "clock" : "alert"} /></span>
      <div>
        <p className="font-bold">{title}</p>
        {children && <p className="text-sm">{children}</p>}
      </div>
    </div>
  );
}
