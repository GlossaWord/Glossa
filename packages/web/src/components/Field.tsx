import { useId, type TextareaHTMLAttributes } from "react";
import { Icon } from "./Icon";

export function TextArea({ label, error, counter, className = "", ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement> & { label: string; error?: string; counter?: string }) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-sm font-medium text-text-muted">{label}</label>
      <textarea
        id={id}
        aria-invalid={!!error}
        className={`min-h-28 resize-none rounded-sm border-[1.5px] bg-card p-3 text-lg leading-7 text-text placeholder:text-text-muted placeholder:opacity-100 focus:border-2 focus:border-focus focus:outline-none ${error ? "border-error-on-card" : "border-accent-on-card"} ${className}`}
        {...rest}
      />
      <div className="flex justify-between gap-2 text-sm">
        {error ? <p className="flex items-center gap-1.5 font-medium text-error"><Icon name="alert" size={16} />{error}</p> : <span />}
        {counter && <span className="text-text-muted tabular-nums">{counter}</span>}
      </div>
    </div>
  );
}
