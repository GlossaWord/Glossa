import type { ReactNode } from "react";

type Opt<T extends string> = { value: T; label: string; className?: string; icon?: ReactNode };

export function Segmented<T extends string>({ value, options, onChange }: { value: T; options: Opt<T>[]; onChange: (v: T) => void }) {
  return (
    <div role="tablist" className="grid auto-cols-fr grid-flow-col gap-1 rounded-md border-[1.5px] border-border bg-card p-1">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="tab"
          aria-selected={o.value === value}
          onClick={() => onChange(o.value)}
          className={`inline-flex min-h-11 items-center justify-center gap-1 rounded-[10px] font-semibold ${o.value === value ? "bg-accent-fill text-on-accent" : "text-label"} ${o.className ?? ""}`}
        >
          {o.icon}
          {o.label}
        </button>
      ))}
    </div>
  );
}
