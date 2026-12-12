import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

type Auth = { signedIn: boolean; email: string; signIn: (token: string, email: string) => void; signOut: () => void };
const Ctx = createContext<Auth | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState(() => localStorage.getItem("token"));
  const [email, setEmail] = useState(() => localStorage.getItem("email") ?? "");
  useEffect(() => {
    const sync = (e: StorageEvent) => {
      if (e.key === null || e.key === "token" || e.key === "email") {
        setToken(localStorage.getItem("token"));
        setEmail(localStorage.getItem("email") ?? "");
      }
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);
  const signIn = (t: string, e: string) => {
    localStorage.setItem("token", t);
    localStorage.setItem("email", e);
    setToken(t);
    setEmail(e);
  };
  const signOut = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("email");
    setToken(null);
    setEmail("");
  };
  return <Ctx.Provider value={{ signedIn: !!token, email, signIn, signOut }}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useAuth outside AuthProvider");
  return v;
}
