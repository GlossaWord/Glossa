import type { ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { Icon } from "./Icon";
import { usePrefs } from "../prefs";

// Page frame: back button, centred title, content column (640 on tablets, wide on desktop).
export function Screen({ title, back = "/", wide = false, right, children }: { title?: string; back?: string; wide?: boolean; right?: ReactNode; children: ReactNode }) {
  const go = useNavigate();
  const { t } = usePrefs();
  return (
    <div className="min-h-screen">
      <div className="relative z-40 lg:border-b-[1.5px] lg:border-border">
      <header className="mx-auto grid h-12 w-full max-w-[90rem] grid-cols-[3rem_1fr_3rem] items-center pt-0 mt-4 px-4 sm:mt-6 lg:mt-0 lg:h-[4.75rem] lg:px-8">
        <button
          type="button"
          aria-label={t("back")}
          onClick={() => go(back)}
          className="flex size-12 items-center justify-center rounded-md border-[1.5px] border-border bg-card text-label [@media(hover:hover)]:hover:bg-card-hover"
        >
          <Icon name="back" />
        </button>
        <h1 className="text-center text-xl font-semibold text-label">{title}</h1>
        <div className="flex justify-end">{right}</div>
      </header>
      </div>
      <main className={`mx-auto w-full px-4 pb-8 pt-4 ${wide ? "max-w-[69rem] lg:px-8" : "max-w-[40rem]"}`}>{children}</main>
    </div>
  );
}
