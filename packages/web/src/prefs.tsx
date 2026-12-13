import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { api, type RemoteSettings } from "./api";
import { withRequestContext } from "./api/http";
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

// Storage can throw (blocked, quota); preferences must degrade to in-memory only.
const lsGet = (key: string): string | null => {
  try { return localStorage.getItem(key); } catch { return null; }
};
const lsSet = (key: string, value: string) => {
  try { localStorage.setItem(key, value); } catch { /* ignore */ }
};

function stored<T extends string>(key: string, allowed: readonly T[], fallback: T): T {
  const v = lsGet(key);
  return allowed.includes(v as T) ? (v as T) : fallback;
}

const DEFAULT_THEME: Theme = "dark-royal";
const DEFAULT_FONT_SIZE: FontSize = "medium";
const DEFAULT_HEART_COLOR: HeartColor = "red";
const DEFAULT_MINIMALISM = false;
const browserLang = (): Lang => (navigator.language.toLowerCase().startsWith("uk") ? "uk" : "en");

export function PrefsProvider({ children }: { children: ReactNode }) {
  const { signedIn, token, email } = useAuth();
  const [theme, setThemeState] = useState<Theme>(() => stored("theme", ["dark-royal", "light-aqua"], DEFAULT_THEME));
  const [fontSize, setFontSizeState] = useState<FontSize>(() => stored("fontSize", ["small", "medium", "large"], DEFAULT_FONT_SIZE));
  const [heartColor, setHeartColorState] = useState<HeartColor>(() => stored("heartColor", ["red", "gold"], DEFAULT_HEART_COLOR));
  const [minimalism, setMinimalismState] = useState(() => lsGet("minimalism") === "1");
  // first visit follows the browser language
  const [lang, setLangState] = useState<Lang>(() => stored("lang", ["en", "uk"], browserLang()));

  // Preferences the user changed before the server answered must not be overwritten by it.
  const touched = useRef(new Set<string>());
  const prevAccount = useRef<string | null>(signedIn ? email.toLowerCase() : null);
  const account = signedIn && token ? email.toLowerCase() : "";
  const tokenRef = useRef(token);
  useEffect(() => {
    tokenRef.current = token;
  }, [token]);

  useEffect(() => {
    touched.current.clear();
    if (!account) return;
    const switchedAccount = prevAccount.current !== null && prevAccount.current !== account;
    prevAccount.current = account;
    if (switchedAccount) {
      setThemeState(DEFAULT_THEME);
      setFontSizeState(DEFAULT_FONT_SIZE);
      setHeartColorState(DEFAULT_HEART_COLOR);
      setMinimalismState(DEFAULT_MINIMALISM);
      setLangState(browserLang());
    }
    // Markers belong to one account's settings load; edits made while it is pending still win.
    const ac = new AbortController();
    let cancelled = false;
    withRequestContext({ signal: ac.signal, expectedToken: tokenRef.current }, () => api.settings())
      .then(({ settings }) => {
        if (cancelled) return;
        if (!touched.current.has("theme") && (settings.theme === "dark-royal" || settings.theme === "light-aqua")) {
          setThemeState(settings.theme);
        }
        if (!touched.current.has("fontSize") && settings.fontSize && settings.fontSize in FONT_FROM_API) {
          setFontSizeState(FONT_FROM_API[settings.fontSize]);
        }
        if (!touched.current.has("heartColor") && (settings.heartColor === "red" || settings.heartColor === "gold")) {
          setHeartColorState(settings.heartColor);
        }
        if (!touched.current.has("minimalism") && typeof settings.minimalism === "boolean") {
          setMinimalismState(settings.minimalism);
        }
        if (!touched.current.has("language") && (settings.language === "en" || settings.language === "uk")) {
          setLangState(settings.language);
        }
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
      ac.abort();
    };
  }, [account]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    lsSet("theme", theme);
  }, [theme]);
  useEffect(() => {
    document.documentElement.style.setProperty("--fs", String({ small: 0.875, medium: 1, large: 1.125 }[fontSize]));
    lsSet("fontSize", fontSize);
  }, [fontSize]);
  useEffect(() => { lsSet("heartColor", heartColor); }, [heartColor]);
  useEffect(() => {
    lsSet("minimalism", minimalism ? "1" : "0");
  }, [minimalism]);
  useEffect(() => {
    document.documentElement.lang = lang;
    lsSet("lang", lang);
  }, [lang]);

  const sync = (patch: RemoteSettings) => {
    if (signedIn && token) {
      void withRequestContext({ expectedToken: token }, () => api.updateSettings(patch)).catch(() => undefined);
    }
  };

  const setTheme = (v: Theme) => {
    touched.current.add("theme");
    setThemeState(v);
    sync({ theme: v });
  };
  const setFontSize = (v: FontSize) => {
    touched.current.add("fontSize");
    setFontSizeState(v);
    sync({ fontSize: FONT_TO_API[v] });
  };
  const setHeartColor = (v: HeartColor) => {
    touched.current.add("heartColor");
    setHeartColorState(v);
    sync({ heartColor: v });
  };
  const setMinimalism = (v: boolean) => {
    touched.current.add("minimalism");
    setMinimalismState(v);
    sync({ minimalism: v });
  };
  const setLang = (v: Lang) => {
    touched.current.add("language");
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
