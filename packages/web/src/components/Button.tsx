import type { ButtonHTMLAttributes, ReactNode } from "react";

type Props = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "card" | "primary"; children: ReactNode };

// Raised button: hard 4px edge, presses down 3px (80 ms). Hover only for mouse.
export function Button({ variant = "card", type = "button", className = "", children, ...rest }: Props) {
  const face =
    variant === "primary"
      ? "bg-accent-fill text-on-accent border-transparent shadow-raised active:bg-accent-fill-pressed [@media(hover:hover)]:hover:bg-accent-fill-hover"
      : "bg-card text-label border-border shadow-raised-card [@media(hover:hover)]:hover:bg-card-hover";
  return (
    <button
      // oxlint-disable-next-line react/button-has-type
      type={type}
      className={`min-h-14 rounded-md border-[1.5px] px-4 py-3 font-semibold transition-[transform,box-shadow] duration-[80ms] active:translate-y-[3px] disabled:bg-disabled-bg disabled:text-disabled-text disabled:shadow-none ${face} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}
