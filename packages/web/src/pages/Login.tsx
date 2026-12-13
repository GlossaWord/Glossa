import { useState, type FormEvent } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { api, ApiError } from "../api";
import { clearExpiryRecovery, clearPendingQuizzesForEmail, safeReturnRoute } from "../api/session";
import { useAuth } from "../auth";
import { usePrefs } from "../prefs";
import { Banner } from "../components/Banner";
import { Button } from "../components/Button";
import { LoadError } from "../components/LoadError";
import { Spinner } from "../components/Spinner";
import { TextField } from "../components/TextField";

export default function Login() {
  const { t } = usePrefs();
  const auth = useAuth();
  const go = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [wrong, setWrong] = useState(false);
  const [offline, setOffline] = useState(false);
  const [{ expired, expiredEmail, returnTo }] = useState(() => {
    let v = false;
    let e = "";
    let r = "";
    try {
      v = sessionStorage.getItem("expired") === "1";
      e = sessionStorage.getItem("expiredEmail") ?? "";
      r = sessionStorage.getItem("returnTo") ?? "";
    } catch { /* storage unavailable: no recovery state */ }
    let safeRoute: string | null = null;
    if (r) {
      try {
        const parsed = new URL(r, window.location.origin);
        safeRoute = safeReturnRoute(parsed.pathname, parsed.search);
      } catch { safeRoute = null; }
    }
    return { expired: v, expiredEmail: e, returnTo: safeRoute };
  });
  const [empty, setEmpty] = useState({ email: false, password: false });

  if (auth.signedIn) return <Navigate to="/" replace />;

  async function submit(e?: FormEvent) {
    e?.preventDefault();
    const miss = { email: !email.trim(), password: !password };
    setEmpty(miss);
    if (miss.email || miss.password) return;
    setBusy(true);
    setWrong(false);
    setOffline(false);
    try {
      const trimmed = email.trim();
      const { token } = await api.login(trimmed, password);
      const sameUser = !!(expired && expiredEmail && trimmed.toLowerCase() === expiredEmail.toLowerCase());
      await auth.signIn(token, trimmed);
      clearExpiryRecovery();
      if (expired && !sameUser && expiredEmail) {
        clearPendingQuizzesForEmail(expiredEmail);
      }
      go(sameUser && returnTo ? returnTo : "/", { replace: true });
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) setWrong(true);
      else setOffline(true);
    } finally {
      setBusy(false);
    }
  }

  if (offline) return <main className="mx-auto max-w-[28.75rem] p-4"><LoadError onRetry={() => submit()} /></main>;

  return (
    <main className="mx-auto flex min-h-screen max-w-[28.75rem] flex-col gap-6 p-4 pt-12">
      <div className="text-center">
        <h1 className="font-display text-5xl font-extrabold text-accent">Glossa</h1>
        <p className="mt-1 text-text-muted">{t("authTagline")}</p>
      </div>
      <form onSubmit={submit} noValidate className="flex flex-col gap-4">
        {expired && !wrong && <Banner info title={t("sessionExpired")}>{t("sessionExpiredHint")}</Banner>}
        {wrong && <Banner title={t("wrongLogin")}>{t("wrongLoginHint")}</Banner>}
        <TextField label={t("email")} type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} error={empty.email ? t("fieldEmpty") : undefined} />
        <TextField label={t("password")} type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} error={empty.password ? t("fieldEmpty") : undefined} />
        <Button variant="primary" type="submit" disabled={busy} className="flex items-center justify-center gap-2">
          {busy && <Spinner />}
          {busy ? t("signingIn") : t("signIn")}
        </Button>
      </form>
      <p className="text-center text-text-muted">
        {t("noAccount")}{" "}
        <Link to="/register" className="font-semibold text-accent underline">{t("createOne")}</Link>
      </p>
    </main>
  );
}
