import { useNavigate } from "react-router-dom";
import { Icon } from "../components/Icon";
import { PillButton } from "../components/PillButton";
import { usePrefs } from "../prefs";
import { useAuth } from "../auth";
import { useState } from "react";
import type { StringKey } from "../i18n/strings";

const modules: { to: string; icon: string; label: StringKey }[] = [
  { to: "/quiz", icon: "mortarboard", label: "quiz" },
  { to: "/vocabulary", icon: "book", label: "vocabulary" },
  { to: "/practice", icon: "quill", label: "practice" },
  { to: "/settings", icon: "settings", label: "settings" },
];

export default function Home() {
  const { t } = usePrefs();
  const go = useNavigate();
  const auth = useAuth();
  const [menu, setMenu] = useState(false);
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-[90rem] flex-col p-4 lg:px-8">
      <header className="flex items-center justify-between lg:-mx-8 lg:min-h-[4.75rem] lg:border-b-[1.5px] lg:border-border lg:px-8">
        <PillButton icon="help" onClick={() => go("/settings?tab=guide")}>{t("guide")}</PillButton>
        {auth.signedIn ? (
          <div className="relative">
            <button
              type="button"
              aria-label={auth.email}
              aria-expanded={menu}
              onClick={() => setMenu((v) => !v)}
              className="flex size-12 items-center justify-center rounded-full bg-accent-fill text-lg font-bold uppercase text-on-accent"
            >
              {auth.email.charAt(0) || "?"}
            </button>
            {menu && (
              <div className="absolute right-0 top-14 z-10 min-w-48 max-w-56 rounded-lg border-[1.5px] border-border bg-card p-2 shadow-panel">
                <p className="truncate px-2 pb-2 text-sm text-text-muted">{auth.email}</p>
                <PillButton icon="log-out" className="w-full" onClick={() => { auth.signOut(); setMenu(false); }}>{t("logOut")}</PillButton>
              </div>
            )}
          </div>
        ) : (
          <PillButton icon="person" onClick={() => go("/login")}>{t("logIn")}</PillButton>
        )}
      </header>
      <section className="flex flex-1 flex-col items-center gap-2 pt-14 text-center">
        <h1 className="font-display text-5xl font-extrabold text-accent lg:text-[4.5rem] lg:leading-[4.75rem]">Glossa</h1>
        <p className="text-text-muted lg:text-lg">{t("tagline")}</p>
        {!auth.signedIn && <p className="hidden text-sm text-text-muted lg:block">{t("loginHint")}</p>}
      </section>
      {!auth.signedIn && <p className="pb-4 text-center text-sm text-text-muted lg:hidden">{t("loginHint")}</p>}
      <nav className="grid grid-cols-1 gap-3 pb-2 lg:mx-auto lg:w-full lg:max-w-[68.75rem] lg:grid-cols-4 lg:gap-5 lg:pb-10">
        {modules.map((m) => (
          <button
            key={m.to}
            type="button"
            onClick={() => go(m.to)}
            className="flex min-h-[4.75rem] items-center justify-start gap-4 rounded-md px-5 lg:flex-col lg:justify-center lg:gap-1 lg:px-3 border-[1.5px] border-border bg-card text-xl font-semibold text-label shadow-raised-card transition-[transform,box-shadow] duration-[80ms] active:translate-y-[3px] active:shadow-pressed-card lg:min-h-32 [@media(hover:hover)]:hover:bg-card-hover"
          >
            <Icon name={m.icon} size={26} />
            {t(m.label)}
          </button>
        ))}
      </nav>
    </main>
  );
}
