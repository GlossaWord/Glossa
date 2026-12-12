import {
  ApiError,
  type Api,
  type Card,
  type Lesson,
  type Me,
  type Mode,
  type OwnSet,
  type OwnWordInput,
  type PracticeWord,
  type Question,
  type QuizResult,
  type RemoteSettings,
  type SentenceResult,
  type SettingsResponse,
  type SupportMessage,
  type Ticket,
  type VocabSet,
} from "./types";

const BASE = `${(import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, "") ?? ""}/api`;

const SETTINGS_TABS = new Map<string, string>([
  ["interface", "interface"],
  ["language", "language"],
  ["own-words", "own-words"],
  ["support", "support"],
  ["moderate", "moderate"],
  ["guide", "guide"],
]);

// Reconstructs only known in-app routes from literals and integers so no raw URL data enters sessionStorage.
export function safeReturnRoute(pathname: string, search: string): string | null {
  if (pathname === "/quiz") {
    const mode = new URLSearchParams(search).get("mode");
    return mode === "easy" ? "/quiz?mode=easy" : mode === "hard" ? "/quiz?mode=hard" : "/quiz";
  }
  const quizMatch = /^\/quiz\/(easy|hard)\/(\d+)$/.exec(pathname);
  if (quizMatch) {
    const n = Number(quizMatch[2]);
    return Number.isSafeInteger(n) && n > 0 ? `/quiz/${quizMatch[1] === "hard" ? "hard" : "easy"}/${n}` : null;
  }
  if (pathname === "/vocabulary") return "/vocabulary";
  if (pathname === "/vocabulary/own") return "/vocabulary/own";
  const ownMatch = /^\/vocabulary\/own\/(\d+)$/.exec(pathname);
  if (ownMatch) {
    const id = Number(ownMatch[1]);
    return Number.isSafeInteger(id) && id > 0 ? `/vocabulary/own/${id}` : null;
  }
  const setMatch = /^\/vocabulary\/sets\/(\d+)$/.exec(pathname);
  if (setMatch) {
    const id = Number(setMatch[1]);
    return Number.isSafeInteger(id) && id > 0 ? `/vocabulary/sets/${id}` : null;
  }
  if (pathname === "/practice") return "/practice";
  const practiceMatch = /^\/practice\/(\d+)$/.exec(pathname);
  if (practiceMatch) {
    const n = Number(practiceMatch[1]);
    return Number.isSafeInteger(n) && n > 0 ? `/practice/${n}` : null;
  }
  if (pathname === "/settings") {
    const tab = SETTINGS_TABS.get(new URLSearchParams(search).get("tab") ?? "");
    return tab ? `/settings?tab=${tab}` : "/settings";
  }
  return null;
}

let pendingSignal: AbortSignal | undefined;
export function setPendingSignal(signal: AbortSignal | undefined) {
  pendingSignal = signal;
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const signal = init.signal ?? pendingSignal;
  const token = localStorage.getItem("token");
  const headers = new Headers(init.headers);
  if (init.body !== undefined && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const res = await fetch(`${BASE}${path}`, { ...init, headers, signal });
  const text = await res.text();
  let data: unknown = undefined;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = { message: text };
    }
  }

  const current = localStorage.getItem("token");
  if (
    res.status === 401 &&
    !path.startsWith("/auth/") &&
    !signal?.aborted &&
    token !== null &&
    (current === null || current === token)
  ) {
    const expiredEmail = localStorage.getItem("email") ?? "";
    // Re-check right before clearing so a concurrent sign-in in another tab is never clobbered.
    if (localStorage.getItem("token") === token) {
      localStorage.removeItem("token");
      localStorage.removeItem("email");
    }
    if (expiredEmail) sessionStorage.setItem("expiredEmail", expiredEmail);
    const route = safeReturnRoute(window.location.pathname, window.location.search);
    if (route) sessionStorage.setItem("returnTo", route);
    sessionStorage.setItem("expired", "1");
    window.location.assign("/login");
  }

  if (!res.ok) {
    const payload =
      data && typeof data === "object" ? (data as Record<string, unknown>) : {};
    throw new ApiError(res.status, payload);
  }

  return data as T;
}

const json = (body: unknown): RequestInit => ({
  method: "POST",
  body: JSON.stringify(body),
});

export const httpApi: Api = {
  login: (email, password) =>
    request<{ token: string }>("/auth/login", json({ email, password })),

  register: (email, password) =>
    request<{ token: string }>("/auth/register", json({ email, password })),

  me: () => request<Me>("/me"),

  lessons: (mode: Mode) =>
    request<Lesson[]>(`/lessons?mode=${encodeURIComponent(mode)}`),

  lesson: (mode: Mode, number: number) =>
    request<Lesson>(`/lessons/${mode}/${number}`),

  quiz: (mode: Mode, number: number) =>
    request<{ lesson: Lesson; questions: Question[] }>(
      `/lessons/${mode}/${number}/quiz`,
    ),

  submitResult: (mode: Mode, number: number, hearts: number) =>
    request<QuizResult>(`/lessons/${mode}/${number}/result`, json({ hearts })),

  vocabularySets: () =>
    request<{ sets: VocabSet[]; ownSets: number }>("/vocabulary/sets"),

  vocabularySet: (id: number) =>
    request<{ number: number; cards: Card[] }>(`/vocabulary/sets/${id}`),

  practiceLessons: () => request<Lesson[]>("/practice/lessons"),

  practiceWords: (lesson: number) =>
    request<{ lesson: Lesson; words: PracticeWord[] }>(
      `/practice/lessons/${lesson}/words`,
    ),

  checkSentences: (word, sentences, lang) =>
    request<[SentenceResult, SentenceResult]>(
      "/practice/check",
      json({ word, sentences, lang }),
    ),

  sendSupport: (body: string) => request<void>("/support", json({ body })),

  supportMessages: () => request<SupportMessage[]>("/support/messages"),

  openTickets: () => request<Ticket[]>("/moderate/tickets"),

  answerTicket: (id: number, reply: string, isSpam: boolean) =>
    request<void>(
      `/moderate/tickets/${id}/answer`,
      json({ reply, isSpam }),
    ),

  ownSets: () => request<OwnSet[]>("/own-word-sets"),

  ownSet: (id: number) => request<OwnSet>(`/own-word-sets/${id}`),

  createOwnSet: (name: string) =>
    request<OwnSet>("/own-word-sets", json({ name })),

  renameOwnSet: (id: number, name: string) =>
    request<OwnSet>(`/own-word-sets/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ name }),
    }),

  deleteOwnSet: (id: number) =>
    request<void>(`/own-word-sets/${id}`, { method: "DELETE" }),

  saveOwnWord: (setId: number, input: OwnWordInput, wordId?: number) =>
    wordId !== undefined
      ? request<OwnSet>(`/own-word-sets/${setId}/words/${wordId}`, {
          method: "PATCH",
          body: JSON.stringify(input),
        })
      : request<OwnSet>(`/own-word-sets/${setId}/words`, json(input)),

  deleteOwnWord: (setId: number, wordId: number) =>
    request<OwnSet>(`/own-word-sets/${setId}/words/${wordId}`, {
      method: "DELETE",
    }),

  settings: () => request<SettingsResponse>("/settings"),

  updateSettings: (patch: RemoteSettings) =>
    request<RemoteSettings>("/settings", {
      method: "PATCH",
      body: JSON.stringify(patch),
    }),
};
