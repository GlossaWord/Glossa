import { useId, type InputHTMLAttributes } from "react";
import { Icon } from "./Icon";

type Props = InputHTMLAttributes<HTMLInputElement> & { label: string; error?: string };

export function TextField({ label, error, className = "", ...rest }: Props) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-sm font-medium text-text-muted">{label}</label>
      <input
        id={id}
        aria-invalid={!!error}
        aria-describedby={error ? `${id}-e` : undefined}
        className={`h-[3.25rem] rounded-sm border-[1.5px] bg-card px-3.5 text-text placeholder:text-text-muted placeholder:opacity-100 focus:border-2 focus:border-focus focus:outline-none ${error ? "border-error-on-card" : "border-accent-on-card"} ${className}`}
        {...rest}
      />
      {error && (
        <p id={`${id}-e`} className="flex items-center gap-1.5 text-sm font-medium text-error">
          <Icon name="alert" size={16} />
          {error}
        </p>
      )}
    </div>
  );
}
