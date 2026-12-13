import { useEffect, useState, type FormEvent } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { api, ApiError } from "../api";
import { clearExpiryRecovery, clearPendingQuizzesForEmail, readExpiryRecovery, SessionStorageError } from "../api/session";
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
  const [storageFailed, setStorageFailed] = useState(false);
  const [{ expired, expiredEmail, returnTo }] = useState(() => {
    const rec = readExpiryRecovery();
    return { expired: !!rec, expiredEmail: rec?.email ?? "", returnTo: rec?.returnTo ?? null };
  });
  const [empty, setEmpty] = useState({ email: false, password: false });

  // Recovery is cleared only once the signed-in redirect has used it, so a remount cannot lose the route.
  useEffect(() => {
    if (auth.signedIn) clearExpiryRecovery();
  }, [auth.signedIn]);

  // After a same-account re-login this component can remount before submit() navigates; keep the recovery target.
  const sameAccount = expired && !!returnTo && expiredEmail.toLowerCase() === auth.email.toLowerCase();
  if (auth.signedIn) return <Navigate to={sameAccount && returnTo ? returnTo : "/"} replace />;

  async function submit(e?: FormEvent) {
    e?.preventDefault();
    const miss = { email: !email.trim(), password: !password };
    setEmpty(miss);
    if (miss.email || miss.password) return;
    setBusy(true);
    setWrong(false);
    setOffline(false);
    setStorageFailed(false);
    try {
      const trimmed = email.trim();
      const { token } = await api.login(trimmed, password);
      const sameUser = !!(expired && expiredEmail && trimmed.toLowerCase() === expiredEmail.toLowerCase());
      const signedIn = await auth.signIn(token, trimmed);
      if (!signedIn) return;
      if (expired && !sameUser && expiredEmail) {
        clearPendingQuizzesForEmail(expiredEmail);
      }
      go(sameUser && returnTo ? returnTo : "/", { replace: true });
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) setWrong(true);
      else if (err instanceof SessionStorageError) setStorageFailed(true); // credentials fine, browser would not keep them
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
        {storageFailed && <Banner title={t("storageFailed")}>{t("storageFailedHint")}</Banner>}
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
