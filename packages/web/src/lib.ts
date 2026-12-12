import type { Lang } from "./i18n/strings";

// "21 words" in English; Ukrainian "21 слово" (1, 21, 41 but not 11).
export function singularCount(lang: Lang, n: number) {
  return lang === "uk" ? n % 10 === 1 && n % 100 !== 11 : n === 1;
}

// Ukrainian plural forms: 1 день, 2-4 дні, 5+ днів (minutes: хвилину, хвилини, хвилин).
export function ukForm(n: number, one: string, few: string, many: string) {
  const m10 = n % 10, m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return one;
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few;
  return many;
}

export const fmtDate = (iso: string, lang: Lang) =>
  new Intl.DateTimeFormat(lang === "uk" ? "uk-UA" : "en-GB", { day: "numeric", month: "short" }).format(new Date(iso));

export const daysSince = (iso: string) => Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 86400000));

export function sanitizeText(v: unknown): string {
  if (typeof v !== "string") return "";
  let out = "";
  for (const ch of v) {
    const code = ch.charCodeAt(0);
    if (code === 9 || code === 10 || (code >= 32 && code !== 127)) out += ch;
  }
  return out;
}
