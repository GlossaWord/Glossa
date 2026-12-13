import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { clearExpiryRecovery, clearSession, parseSession, readSession, readSessionRaw, saveExpiryRecovery, SESSION_CHANGE_EVENT, SESSION_KEY, withSessionLock, writeSession } from "./api/session";

type Auth = { signedIn: boolean; token: string | null; email: string; signIn: (token: string, email: string) => Promise<boolean>; signOut: () => void };
const Ctx = createContext<Auth | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState(() => readSession());
  const sessionRef = useRef(session);
  // A session adopted at load supersedes any expiry recorded earlier in this tab.
  useEffect(() => {
    if (readSession().token) clearExpiryRecovery();
  }, []);

  useEffect(() => {
    sessionRef.current = session;
  }, [session]);

  useEffect(() => {
    const reconcile = () => {
      const prev = sessionRef.current;
      const next = readSession();
      if (next.token === prev.token && next.email === prev.email) return;
      // Only record recovery for the account whose expiry this tombstone is; it may belong to a later session.
      if (prev.token && !next.token && next.reason === "expired" && next.expiredEmail === prev.email) {
        saveExpiryRecovery(prev.email);
      } else if (next.token) {
        clearExpiryRecovery(); // a live replacement session supersedes any recorded expiry
      }
      sessionRef.current = next;
      setSession(next);
    };
    const sync = (e: StorageEvent) => {
      if (e.key === null || e.key === SESSION_KEY) {
        reconcile();
      }
    };
    window.addEventListener("storage", sync);
    window.addEventListener(SESSION_CHANGE_EVENT, reconcile);
    reconcile();
    return () => {
      window.removeEventListener("storage", sync);
      window.removeEventListener(SESSION_CHANGE_EVENT, reconcile);
    };
  }, []);

  const signIn = async (t: string, e: string): Promise<boolean> => {
    const beforeRaw = readSessionRaw();
    const before = parseSession(beforeRaw);
    const beforeLogout = before.reason === "logout" ? beforeRaw : null;
    let abortedByLogout = false;
    await withSessionLock(() => {
      const curRaw = readSessionRaw();
      const cur = parseSession(curRaw);
      if (
        (cur.reason === "logout" && curRaw !== beforeLogout) ||
        (before.token !== null && cur.token === null && cur.reason !== "expired")
      ) {
        abortedByLogout = true;
        return;
      }
      writeSession(t, e);
    });
    if (abortedByLogout) {
      const latest = readSession();
      sessionRef.current = latest;
      setSession(latest);
      return false;
    }
    const next = { token: t, email: e };
    sessionRef.current = next;
    setSession(next);
    return true;
  };
  const signOut = () => {
    clearExpiryRecovery();
    // Synchronous: the credential is gone before the UI says signed out, even if the tab closes now.
    clearSession("logout");
    const next = { token: null, email: "", reason: "logout" as const };
    sessionRef.current = next;
    setSession(next);
  };
  return <Ctx.Provider value={{ signedIn: !!session.token, token: session.token, email: session.email, signIn, signOut }}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useAuth outside AuthProvider");
  return v;
}
