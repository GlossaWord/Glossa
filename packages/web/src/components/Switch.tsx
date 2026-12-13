import { usePrefs } from "../prefs";

// 48 x 28 switch with the On / Off word beside it, so the state never relies on colour.
export function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  const { t } = usePrefs();
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className="flex items-center gap-3"
    >
      <span className={`relative h-7 w-12 rounded-full border-2 transition-colors ${checked ? "border-accent-fill bg-accent-fill" : "border-border bg-bg"}`}>
        <span className={`absolute top-0.5 size-5 rounded-full transition-[left] duration-150 ${checked ? "left-[1.375rem] bg-on-accent" : "left-0.5 bg-text-muted"}`} />
      </span>
      <span className="w-10 text-left text-sm font-semibold text-text">{checked ? t("on") : t("off")}</span>
    </button>
  );
}
