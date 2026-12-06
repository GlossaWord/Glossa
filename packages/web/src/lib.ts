import type { Lang } from "./i18n/strings";

// "21 words" in English; Ukrainian "21 слово" (1, 21, 41 but not 11).
export function singularCount(lang: Lang, n: number) {
  return lang === "uk" ? n % 10 === 1 && n % 100 !== 11 : n === 1;
}
