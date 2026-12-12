import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { api } from "../api";
import { useAsync } from "../hooks/useAsync";
import { useAuth } from "../auth";
import { usePrefs } from "../prefs";
import type { StringKey } from "../i18n/strings";
import { Icon } from "../components/Icon";
import { Screen } from "../components/Screen";
import { GuideTab } from "../components/settings/GuideTab";
import { InterfaceTab } from "../components/settings/InterfaceTab";
import { LanguageTab } from "../components/settings/LanguageTab";
import { ModerateTab } from "../components/settings/ModerateTab";
import { OwnWordsTab } from "../components/settings/OwnWordsTab";
import { SupportTab } from "../components/settings/SupportTab";

const TABS: { id: string; label: StringKey }[] = [
  { id: "interface", label: "tabInterface" },
  { id: "language", label: "tabLanguage" },
  { id: "own-words", label: "tabOwn" },
  { id: "support", label: "tabSupport" },
  { id: "moderate", label: "tabModerate" },
  { id: "guide", label: "tabGuide" },
];

function Menu({ items, current, onPick }: { items: typeof TABS; current: string; onPick: (id: string) => void }) {
  const { t } = usePrefs();
  return (
    <ul className="flex flex-col gap-1 rounded-lg border-[1.5px] border-border bg-card p-2 shadow-panel">
      {items.map((x) => (
        <li key={x.id}>
          <button
            type="button"
            onClick={() => onPick(x.id)}
            aria-current={x.id === current ? "page" : undefined}
            className={`min-h-12 w-full rounded-md px-3 text-left font-semibold ${x.id === current ? "bg-select-bg text-on-select outline-2 -outline-offset-2 outline-accent-on-card" : "text-label"}`}
          >
            {t(x.label)}
          </button>
        </li>
      ))}
    </ul>
  );
}

// Sections sit behind a menu icon on phones and tablets, and in a permanent panel on desktop.
export default function Settings() {
  const { t } = usePrefs();
  const { signedIn, email } = useAuth();
  const accountKey = email.toLowerCase();
  const [params, setParams] = useSearchParams();
  const me = useAsync(() => (signedIn ? api.me() : Promise.resolve({ email: "", isModerator: false })), [signedIn]);
  const moderator = me.state.status === "ok" && me.state.data.isModerator;
  const items = TABS.filter((x) => x.id !== "moderate" || moderator);
  const tab = items.find((x) => x.id === params.get("tab"))?.id ?? "interface";
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const pop = useRef<HTMLDivElement>(null);

  const pick = (id: string) => { setParams({ tab: id }, { replace: true }); setOpen(false); trigger.current?.focus(); };

  useEffect(() => {
    if (!open) return;
    pop.current?.querySelector<HTMLButtonElement>("[aria-current]")?.focus();
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); trigger.current?.focus(); } };
    const away = (e: PointerEvent) => { if (!pop.current?.contains(e.target as Node) && !trigger.current?.contains(e.target as Node)) setOpen(false); };
    window.addEventListener("keydown", key);
    window.addEventListener("pointerdown", away);
    return () => { window.removeEventListener("keydown", key); window.removeEventListener("pointerdown", away); };
  }, [open]);

  const menuButton = (
    <div className="relative lg:hidden">
      <button
        type="button"
        ref={trigger}
        aria-label={t("sections")}
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="flex size-12 items-center justify-center rounded-md border-[1.5px] border-border bg-card text-label"
      >
        <Icon name="menu" />
      </button>
      {open && <div ref={pop} className="absolute right-0 top-14 z-20 w-60"><Menu items={items} current={tab} onPick={pick} /></div>}
    </div>
  );

  const label = items.find((x) => x.id === tab)!.label;
  return (
    <Screen title={`${t("settingsTitle")} · ${t(label)}`} wide right={menuButton}>
      <div className="grid gap-8 lg:grid-cols-[1fr_13.75rem]">
        <div className="mx-auto w-full max-w-[40rem] lg:max-w-none">
          {tab === "interface" && <InterfaceTab />}
          {tab === "language" && <LanguageTab />}
          {tab === "own-words" && <OwnWordsTab key={accountKey} />}
          {tab === "support" && <SupportTab key={accountKey} />}
          {tab === "guide" && <GuideTab moderator={moderator} />}
          {tab === "moderate" && moderator && <ModerateTab key={accountKey} />}
        </div>
        <aside className="hidden lg:block"><Menu items={items} current={tab} onPick={pick} /></aside>
      </div>
    </Screen>
  );
}
