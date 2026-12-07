import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { api, type RemoteSettings } from "./api";
import { useAuth } from "./auth";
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

const FONT_FROM_API: Record<"sm" | "md" | "lg", FontSize> = {
  sm: "small",
  md: "medium",
  lg: "large",
};

const FONT_TO_API: Record<FontSize, "sm" | "md" | "lg"> = {
  small: "sm",
  medium: "md",
  large: "lg",
};

function stored<T extends string>(key: string, allowed: readonly T[], fallback: T): T {
  const v = localStorage.getItem(key);
  return allowed.includes(v as T) ? (v as T) : fallback;
}

export function PrefsProvider({ children }: { children: ReactNode }) {
  const { signedIn } = useAuth();
  const [theme, setThemeState] = useState<Theme>(() => stored("theme", ["dark-royal", "light-aqua"], "dark-royal"));
  const [fontSize, setFontSizeState] = useState<FontSize>(() => stored("fontSize", ["small", "medium", "large"], "medium"));
  const [heartColor, setHeartColorState] = useState<HeartColor>(() => stored("heartColor", ["red", "gold"], "red"));
  const [minimalism, setMinimalismState] = useState(() => localStorage.getItem("minimalism") === "1");
  // first visit follows the browser language
  const [lang, setLangState] = useState<Lang>(() => stored("lang", ["en", "uk"], navigator.language.toLowerCase().startsWith("uk") ? "uk" : "en"));

  useEffect(() => {
    if (!signedIn) return;
    let cancelled = false;
    api
      .settings()
      .then(({ settings }) => {
        if (cancelled) return;
        if (settings.theme === "dark-royal" || settings.theme === "light-aqua") {
          setThemeState(settings.theme);
        }
        if (settings.fontSize && settings.fontSize in FONT_FROM_API) {
          setFontSizeState(FONT_FROM_API[settings.fontSize]);
        }
        if (settings.heartColor === "red" || settings.heartColor === "gold") {
          setHeartColorState(settings.heartColor);
        }
        if (typeof settings.minimalism === "boolean") {
          setMinimalismState(settings.minimalism);
        }
        if (settings.language === "en" || settings.language === "uk") {
          setLangState(settings.language);
        }
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [signedIn]);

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

  const sync = (patch: RemoteSettings) => {
    if (signedIn) {
      void api.updateSettings(patch).catch(() => undefined);
    }
  };

  const setTheme = (v: Theme) => {
    setThemeState(v);
    sync({ theme: v });
  };
  const setFontSize = (v: FontSize) => {
    setFontSizeState(v);
    sync({ fontSize: FONT_TO_API[v] });
  };
  const setHeartColor = (v: HeartColor) => {
    setHeartColorState(v);
    sync({ heartColor: v });
  };
  const setMinimalism = (v: boolean) => {
    setMinimalismState(v);
    sync({ minimalism: v });
  };
  const setLang = (v: Lang) => {
    setLangState(v);
    sync({ language: v });
  };

  const t = (key: StringKey, vars?: Record<string, string | number>) =>
    strings[lang][key].replace(/\{(\w+)\}/g, (_, k) => String(vars?.[k] ?? ""));
  return <Ctx.Provider value={{ theme, setTheme, fontSize, setFontSize, heartColor, setHeartColor, minimalism, setMinimalism, lang, setLang, t }}>{children}</Ctx.Provider>;
}

export function usePrefs() {
  const v = useContext(Ctx);
  if (!v) throw new Error("usePrefs outside PrefsProvider");
  return v;
}
