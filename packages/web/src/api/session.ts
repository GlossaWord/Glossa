import type { Mode } from "./types";

export const SESSION_KEY = "session";
export const SESSION_CHANGE_EVENT = "glossa:session";

export function notifySessionChanged() {
  window.dispatchEvent(new Event(SESSION_CHANGE_EVENT));
}

// Thrown when the browser refuses to store the session, so callers can tell it from a network failure.
export class SessionStorageError extends Error {}

export type StoredSession = {
  token: string | null;
  email: string;
  reason?: "expired" | "logout";
  expiredEmail?: string; // which account an "expired" tombstone belongs to
};

export function readSessionRaw(): string | null {
  try {
    return localStorage.getItem(SESSION_KEY);
  } catch {
    return null;
  }
}

export function parseSession(raw: string | null): StoredSession {
  try {
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<StoredSession>;
      if (parsed && typeof parsed === "object") {
        return {
          token: typeof parsed.token === "string" && parsed.token ? parsed.token : null,
          email: typeof parsed.email === "string" ? parsed.email : "",
          reason: parsed.reason === "expired" || parsed.reason === "logout" ? parsed.reason : undefined,
          expiredEmail: typeof parsed.expiredEmail === "string" ? parsed.expiredEmail : undefined,
        };
      }
    }
    // Legacy token/email keys are deliberately not adopted: their owner cannot be verified, so a fresh sign-in is required.
    return { token: null, email: "" };
  } catch {
    return { token: null, email: "" };
  }
}

// One JSON record is the only source of truth, so token and owner can never come from different writes.
export function readSession(): StoredSession {
  return parseSession(readSessionRaw());
}

// Session changes from every tab run one at a time. Falls back to a plain call where Web Locks is missing.
export function withSessionLock<T>(fn: () => T): Promise<T> {
  return navigator.locks
    ? navigator.locks.request("glossa-session", fn)
    : Promise.resolve().then(fn);
}

// Throws when storage rejects the write, so callers never show a signed-in state that requests cannot use.
// Nothing is rolled back: the single write either happened or it did not, and other tabs' sessions stay untouched.
export function writeSession(token: string, email: string) {
  try {
    localStorage.setItem(SESSION_KEY, JSON.stringify({ token, email }));
  } catch {
    throw new SessionStorageError("session storage rejected the write");
  }
  try {
    localStorage.removeItem("token");
    localStorage.removeItem("email");
  } catch { /* ignore */ }
}

export function clearSession(reason: "expired" | "logout", expiredEmail = "") {
  try {
    const nonce =
      reason === "logout"
        ? (crypto.randomUUID?.() ??
          Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => b.toString(16).padStart(2, "0")).join(""))
        : undefined;
    localStorage.setItem(SESSION_KEY, JSON.stringify({ token: null, email: "", reason, expiredEmail, ...(nonce ? { nonce } : {}) }));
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

let memoryExpiry: { email: string; returnTo: string | null } | null = null;

// Expiry recovery is one record, so it is either complete or absent; Login never acts on half of it.
export function saveExpiryRecovery(email: string) {
  const returnTo = safeReturnRoute(window.location.pathname, window.location.search);
  // A later expiry seen from a non-returnable page (e.g. Login) must not erase the route recorded first.
  const prev = returnTo ? null : readExpiryRecovery();
  if (prev && prev.email === email) return;
  try {
    sessionStorage.setItem("expiry", JSON.stringify({ email, returnTo }));
    memoryExpiry = null;
  } catch {
    memoryExpiry = { email, returnTo };
    try { sessionStorage.removeItem("expiry"); } catch { /* ignore */ }
  }
}

export function readExpiryRecovery(): { email: string; returnTo: string | null } | null {
  if (memoryExpiry) return memoryExpiry;
  try {
    const raw = sessionStorage.getItem("expiry");
    if (!raw) return null;
    const p = JSON.parse(raw) as { email?: unknown; returnTo?: unknown };
    if (typeof p.email !== "string") return null;
    let returnTo: string | null = null;
    if (typeof p.returnTo === "string") {
      const u = new URL(p.returnTo, window.location.origin);
      returnTo = safeReturnRoute(u.pathname, u.search); // validated again on read
    }
    return { email: p.email, returnTo };
  } catch {
    return null;
  }
}

export function clearExpiryRecovery() {
  memoryExpiry = null;
  try {
    sessionStorage.removeItem("expiry");
  } catch { /* ignore storage errors */ }
}

export type PendingQuiz = { email: string; mode: Mode; number: number; hearts: number; attemptId: string; serverAttempt: string };

export function quizPendingKey(email: string, mode: Mode, num: number): string {
  return `pendingQuizResult:${email.toLowerCase()}:${mode}:${num}`;
}

// In-tab fallback when sessionStorage rejects writes so timed-out/failed saves stay recoverable in memory.
const memoryPending = new Map<string, PendingQuiz>();

export function hasMemoryPendingQuiz(): boolean {
  return memoryPending.size > 0;
}

export function writePendingQuiz(record: PendingQuiz): boolean {
  const key = quizPendingKey(record.email, record.mode, record.number);
  try {
    sessionStorage.setItem(key, JSON.stringify(record));
    memoryPending.delete(key);
    return true;
  } catch {
    // Newer in-memory record supersedes any older stored record for this lesson slot.
    memoryPending.set(key, record);
    try { sessionStorage.removeItem(key); } catch { /* ignore */ }
    return false;
  }
}

export function readPendingQuiz(email: string, mode: Mode, num: number): PendingQuiz | null {
  if (!email) return null;
  const key = quizPendingKey(email, mode, num);
  // Check memoryPending first so a newer failed-storage attempt is never shadowed by an older stored entry.
  const mem = memoryPending.get(key);
  if (mem && mem.email === email.toLowerCase() && mem.mode === mode && mem.number === num) {
    return mem;
  }
  try {
    const raw = sessionStorage.getItem(key);
    if (raw) {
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
      if (valid) return p as PendingQuiz;
      sessionStorage.removeItem(key);
    }
  } catch {
    try { sessionStorage.removeItem(key); } catch { /* ignore */ }
  }
  return null;
}

export function clearPendingQuiz(email: string, mode: Mode, num: number, attemptId?: string) {
  if (!email) return;
  const key = quizPendingKey(email, mode, num);
  if (attemptId) {
    const current = readPendingQuiz(email, mode, num);
    if (!current || current.attemptId !== attemptId) return;
  }
  memoryPending.delete(key);
  try {
    sessionStorage.removeItem(key);
  } catch { /* ignore storage errors */ }
}

export function clearPendingQuizzesForEmail(email: string) {
  if (!email) return;
  const prefix = `pendingQuizResult:${email.toLowerCase()}:`;
  for (const k of Array.from(memoryPending.keys())) {
    if (k.startsWith(prefix)) memoryPending.delete(k);
  }
  try {
    const toRemove: string[] = [];
    for (let i = 0; i < sessionStorage.length; i++) {
      const k = sessionStorage.key(i);
      if (k?.startsWith(prefix)) toRemove.push(k);
    }
    for (const k of toRemove) sessionStorage.removeItem(k);
  } catch { /* ignore storage errors */ }
}
