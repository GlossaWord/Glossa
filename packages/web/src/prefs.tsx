import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { strings, type Lang, type StringKey } from "./i18n/strings";

export type Theme = "dark-royal" | "light-aqua";
export type FontSize = "small" | "medium" | "large";
export type HeartColor = "red" | "gold";

type Prefs = {
  theme: Theme;
  setTheme: (t: Theme) => void;
  fontSize: FontSize;
  setFontSize: (v: FontSize) => void;
  heartColor: HeartColor;
  setHeartColor: (v: HeartColor) => void;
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
  const [fontSize, setFontSize] = useState<FontSize>(() => stored("fontSize", ["small", "medium", "large"], "medium"));
  const [heartColor, setHeartColor] = useState<HeartColor>(() => stored("heartColor", ["red", "gold"], "red"));
  const [minimalism, setMinimalism] = useState(() => localStorage.getItem("minimalism") === "1");
  // first visit follows the browser language
  const [lang, setLang] = useState<Lang>(() => stored("lang", ["en", "uk"], navigator.language.toLowerCase().startsWith("uk") ? "uk" : "en"));

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("theme", theme);
  }, [theme]);
  useEffect(() => {
    document.documentElement.style.setProperty("--fs", String({ small: 0.875, medium: 1, large: 1.125 }[fontSize]));
    localStorage.setItem("fontSize", fontSize);
  }, [fontSize]);
  useEffect(() => { localStorage.setItem("heartColor", heartColor); }, [heartColor]);
  useEffect(() => {
    localStorage.setItem("minimalism", minimalism ? "1" : "0");
  }, [minimalism]);
  useEffect(() => {
    document.documentElement.lang = lang;
    localStorage.setItem("lang", lang);
  }, [lang]);

  const t = (key: StringKey, vars?: Record<string, string | number>) =>
    strings[lang][key].replace(/\{(\w+)\}/g, (_, k) => String(vars?.[k] ?? ""));
  return <Ctx.Provider value={{ theme, setTheme, fontSize, setFontSize, heartColor, setHeartColor, minimalism, setMinimalism, lang, setLang, t }}>{children}</Ctx.Provider>;
}

export function usePrefs() {
  const v = useContext(Ctx);
  if (!v) throw new Error("usePrefs outside PrefsProvider");
  return v;
}
