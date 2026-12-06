import type { ButtonHTMLAttributes, ReactNode } from "react";
import { Icon } from "./Icon";

type Props = ButtonHTMLAttributes<HTMLButtonElement> & { icon: string; children: ReactNode };

export function PillButton({ icon, children, className = "", ...rest }: Props) {
  return (
    <button
      className={`inline-flex h-12 items-center gap-2 rounded-md border-[1.5px] border-border bg-card px-4 text-sm font-semibold text-label [@media(hover:hover)]:hover:bg-card-hover ${className}`}
      {...rest}
    >
      <Icon name={icon} size={18} />
      {children}
    </button>
  );
}
