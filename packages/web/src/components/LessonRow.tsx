import { Link } from "react-router-dom";
import type { ReactNode } from "react";
import { Icon } from "./Icon";
import { Hearts } from "./Hearts";
import { usePrefs } from "../prefs";

type Props = {
  to: string;
  number: number;
  icon?: string; // replaces the number in the badge (own sets use their first letter)
  title: string;
  meta: string;
  state?: "open" | "done" | "locked";
  hearts?: number;
  current?: boolean;
  children?: ReactNode;
};

// One row for lessons and sets: number badge, title, word count, and a state word (never colour alone).
export function LessonRow({ to, number, icon, title, meta, state = "open", hearts = 0, current }: Props) {
  const { t } = usePrefs();
  const locked = state === "locked";
  return (
    <Link
      to={to}
      aria-current={current ? "step" : undefined}
      className={`flex min-h-[4.875rem] items-center gap-3 rounded-md border-[1.5px] px-3.5 py-2.5 lg:min-h-28 lg:flex-col lg:justify-center lg:text-center ${
        locked ? "border-border bg-disabled-bg text-disabled-text" : "border-border bg-card text-label [@media(hover:hover)]:hover:bg-card-hover"
      } ${current ? "outline-2 -outline-offset-2 outline-accent-on-card" : ""}`}
    >
      <span className="flex size-9 shrink-0 items-center justify-center rounded-full border-[1.5px] border-current text-sm font-semibold">{icon ?? (number === 0 ? <Icon name="sheet" size={18} /> : number)}</span>
      <span className="flex-1 lg:flex-none">
        <span className="block font-semibold">{title}</span>
        <span className={`block text-sm ${locked ? "" : "text-text-muted"}`}>{meta}</span>
      </span>
      <span className="flex flex-col items-end gap-0.5 text-sm font-semibold lg:items-center">
        {locked && (
          <span className="inline-flex items-center gap-1"><Icon name="lock" size={16} />{t("locked")}</span>
        )}
        {state === "done" && (
          <>
            <span className="inline-flex items-center gap-1 text-success-on-card"><Icon name="check" size={16} />{t("done")}</span>
            <Hearts n={hearts} />
          </>
        )}
        {state === "open" && current && <span className="text-accent-on-card">{t("start")}</span>}
      </span>
    </Link>
  );
}
