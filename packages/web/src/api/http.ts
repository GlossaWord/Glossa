import { clearSession, hasMemoryPendingQuiz, notifySessionChanged, readSession, saveExpiryRecovery, withSessionLock } from "./session";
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

export type RequestContext = {
  signal?: AbortSignal;
  expectedToken?: string | null;
  ownsNavigation?: () => boolean;
};

// shortcut: the context is a module-level slot read synchronously by request(), so a scoped callback must
// start its API call before its first await. Upgrade to an explicit per-call context argument if a caller
// ever needs to chain calls inside one scope.
let pendingContext: RequestContext | undefined;
export function setPendingContext(ctx: RequestContext | undefined) {
  pendingContext = ctx;
}

export function withRequestContext<T>(ctx: RequestContext, fn: () => Promise<T>): Promise<T> {
  const prev = pendingContext;
  pendingContext = ctx;
  try {
    return fn();
  } finally {
    pendingContext = prev;
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const ctx = pendingContext;
  const signal = init.signal ?? ctx?.signal;
  const expectedToken = ctx?.expectedToken;
  const ownsNavigation = ctx?.ownsNavigation;

  const session = readSession();
  const token = session.token;
  const capturedEmail = session.email;

  if (expectedToken !== undefined && token !== expectedToken) {
    throw new ApiError(401, { message: "Session changed" });
  }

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

  const currentSession = readSession();
  const current = currentSession.token;
  if (
    res.status === 401 &&
    !path.startsWith("/auth/") &&
    !signal?.aborted &&
    (ownsNavigation ? ownsNavigation() : true) &&
    token !== null &&
    currentSession.reason !== "logout" && // a late 401 after an explicit sign-out is not an expiry
    (current === null || current === token)
  ) {
    const expiredEmail = capturedEmail;
    // The checks and the clear run under the cross-tab session lock, and every condition is re-validated
    // there: the request may have been abandoned, or the session replaced or signed out, while waiting.
    // Skip automatic expiry when Web Locks are unavailable so check-and-clear cannot race a tab sign-in.
    if (navigator.locks) {
      void withSessionLock(() => {
        if (signal?.aborted || (ownsNavigation && !ownsNavigation())) return;
        const latest = readSession();
        // A cleared session counts as expiry only if it was cleared as such; an unknown reason (e.g. a failed
        // logout marker write) must not start recovery or later purge saved results.
        // A tombstone counts only for the account this request belonged to, not for a later session's expiry.
        if (latest.token === null ? latest.reason !== "expired" || latest.expiredEmail !== capturedEmail : latest.token !== token) return;
        if (latest.token === token) clearSession("expired", capturedEmail);
        saveExpiryRecovery(expiredEmail);
        // Keep recovery inside the SPA when an unsaved result exists only in memory (avoid page reload).
        if (hasMemoryPendingQuiz()) notifySessionChanged();
        else if (window.location.pathname !== "/login") window.location.assign("/login");
      });
    }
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
    request<{ lesson: Lesson; questions: Question[]; attempt: string }>(
      `/lessons/${mode}/${number}/quiz`,
    ),

  submitResult: (mode: Mode, number: number, hearts: number, attempt: string) =>
    request<QuizResult>(`/lessons/${mode}/${number}/result`, json({ hearts, attempt })),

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
