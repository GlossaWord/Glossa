import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { strings, type Lang, type StringKey } from "./i18n/strings";

export type Theme = "dark-royal" | "light-aqua";

type Prefs = {
  theme: Theme;
  setTheme: (t: Theme) => void;
  minimalism: boolean;
  setMinimalism: (v: boolean) => void;
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (key: StringKey, vars?: Record<string, string | number>) => string;
};

const Ctx = createContext<Prefs | null>(null);

function stored<T extends string>(key: string, allowed: readonly T[], fallback: T): T {
  const v = localStorage.getItem(key);
  return allowed.includes(v as T) ? (v as T) : fallback;
}

export function PrefsProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<Theme>(() => stored("theme", ["dark-royal", "light-aqua"], "dark-royal"));
  const [minimalism, setMinimalism] = useState(() => localStorage.getItem("minimalism") === "1");
  const [lang, setLang] = useState<Lang>(() => stored("lang", ["en", "uk"], "en"));

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("theme", theme);
  }, [theme]);
  useEffect(() => {
    localStorage.setItem("minimalism", minimalism ? "1" : "0");
  }, [minimalism]);
  useEffect(() => {
    document.documentElement.lang = lang;
    localStorage.setItem("lang", lang);
  }, [lang]);

  const t = (key: StringKey, vars?: Record<string, string | number>) =>
    strings[lang][key].replace(/\{(\w+)\}/g, (_, k) => String(vars?.[k] ?? ""));
  return <Ctx.Provider value={{ theme, setTheme, minimalism, setMinimalism, lang, setLang, t }}>{children}</Ctx.Provider>;
}

export function usePrefs() {
  const v = useContext(Ctx);
  if (!v) throw new Error("usePrefs outside PrefsProvider");
  return v;
}
