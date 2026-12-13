import type { Mode } from "./types";

export const SESSION_KEY = "session";

export type StoredSession = {
  token: string | null;
  email: string;
  reason?: "expired" | "logout";
};

export function readSession(): StoredSession {
  let legacyToken: string | null = null;
  let legacyEmail = "";
  try {
    legacyToken = localStorage.getItem("token") || null;
    legacyEmail = localStorage.getItem("email") ?? "";
    const raw = localStorage.getItem(SESSION_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<StoredSession>;
      if (parsed && typeof parsed === "object") {
        const compositeToken = typeof parsed.token === "string" && parsed.token ? parsed.token : null;
        const compositeEmail = typeof parsed.email === "string" ? parsed.email : "";
        const reason = parsed.reason === "expired" || parsed.reason === "logout" ? parsed.reason : undefined;
        // Reconcile if a legacy tab cleared or replaced the legacy token key.
        // The legacy email is trusted only when it was published for this exact token; otherwise the
        // owner is unknown, so account-scoped drafts and quiz results are never attributed to it.
        if (compositeToken !== legacyToken) {
          const owned = !!legacyToken && localStorage.getItem("emailToken") === legacyToken;
          return { token: legacyToken, email: owned ? legacyEmail : "", reason: legacyToken ? undefined : reason };
        }
        return { token: compositeToken, email: compositeEmail, reason };
      }
    }
  } catch { /* ignore malformed or unavailable storage */ }
  return { token: legacyToken, email: legacyEmail };
}

// Throws when storage rejects a write, so callers never show a signed-in state that requests cannot use.
export function writeSession(token: string, email: string) {
  try {
    localStorage.setItem(SESSION_KEY, JSON.stringify({ token, email }));
    // emailToken first: a reader that sees the new email must also see its owner.
    localStorage.setItem("emailToken", token);
    localStorage.setItem("email", email);
    localStorage.setItem("token", token);
  } catch (err) {
    try {
      for (const k of [SESSION_KEY, "email", "emailToken", "token"]) localStorage.removeItem(k);
    } catch { /* ignore */ }
    throw err;
  }
}

export function clearSession(reason: "expired" | "logout") {
  try {
    localStorage.setItem(SESSION_KEY, JSON.stringify({ token: null, email: "", reason }));
  } catch {
    // The tombstone is best-effort. Credential removal must still run.
    try { localStorage.removeItem(SESSION_KEY); } catch { /* ignore */ }
  }
  try {
    localStorage.removeItem("token");
    localStorage.removeItem("email");
    localStorage.removeItem("emailToken");
  } catch { /* ignore */ }
}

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

export function saveExpiryRecovery(email: string) {
  try {
    if (email) sessionStorage.setItem("expiredEmail", email);
    const route = safeReturnRoute(window.location.pathname, window.location.search);
    if (route) sessionStorage.setItem("returnTo", route);
    sessionStorage.setItem("expired", "1");
  } catch { /* ignore storage quota errors */ }
}

export function clearExpiryRecovery() {
  try {
    sessionStorage.removeItem("expired");
    sessionStorage.removeItem("expiredEmail");
    sessionStorage.removeItem("returnTo");
  } catch { /* ignore storage errors */ }
}

export type PendingQuiz = { email: string; mode: Mode; number: number; hearts: number; attemptId: string; serverAttempt: string };

export function quizPendingKey(email: string, mode: Mode, num: number): string {
  return `pendingQuizResult:${email.toLowerCase()}:${mode}:${num}`;
}

export function writePendingQuiz(record: PendingQuiz): boolean {
  try {
    sessionStorage.setItem(quizPendingKey(record.email, record.mode, record.number), JSON.stringify(record));
    return true;
  } catch {
    return false;
  }
}

export function readPendingQuiz(email: string, mode: Mode, num: number): PendingQuiz | null {
  if (!email) return null;
  const key = quizPendingKey(email, mode, num);
  try {
    const raw = sessionStorage.getItem(key);
    if (!raw) return null;
    const p = JSON.parse(raw) as Partial<PendingQuiz>;
    const valid =
      p.email === email.toLowerCase() &&
      p.mode === mode &&
      p.number === num &&
      typeof p.hearts === "number" &&
      Number.isInteger(p.hearts) &&
      p.hearts >= 1 &&
      p.hearts <= 3 &&
      typeof p.attemptId === "string" &&
      p.attemptId.length > 0 &&
      typeof p.serverAttempt === "string" &&
      p.serverAttempt.length > 0;
    if (!valid) {
      sessionStorage.removeItem(key);
      return null;
    }
    return p as PendingQuiz;
  } catch {
    try { sessionStorage.removeItem(key); } catch { /* ignore */ }
    return null;
  }
}

export function clearPendingQuiz(email: string, mode: Mode, num: number, attemptId?: string) {
  if (!email) return;
  const key = quizPendingKey(email, mode, num);
  try {
    if (attemptId) {
      const current = readPendingQuiz(email, mode, num);
      if (!current || current.attemptId !== attemptId) return;
    }
    sessionStorage.removeItem(key);
  } catch { /* ignore storage errors */ }
}

export function clearPendingQuizzesForEmail(email: string) {
  if (!email) return;
  const prefix = `pendingQuizResult:${email.toLowerCase()}:`;
  try {
    const toRemove: string[] = [];
    for (let i = 0; i < sessionStorage.length; i++) {
      const k = sessionStorage.key(i);
      if (k?.startsWith(prefix)) toRemove.push(k);
    }
    for (const k of toRemove) sessionStorage.removeItem(k);
  } catch { /* ignore storage errors */ }
}
