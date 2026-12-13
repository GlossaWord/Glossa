import { useState, type FormEvent } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { api, ApiError } from "../api";
import { SessionStorageError } from "../api/session";
import { useAuth } from "../auth";
import { usePrefs } from "../prefs";
import { Banner } from "../components/Banner";
import { Button } from "../components/Button";
import { LoadError } from "../components/LoadError";
import { Spinner } from "../components/Spinner";
import { TextField } from "../components/TextField";

const EMAIL_RE = /^(?:"(?:[^"\\\r\n]|\\[^\r\n])+"|[^\s@"]+)@(?:[^\s@.]+\.)+[^\s@.]+$/;

export default function Register() {
  const { t } = usePrefs();
  const auth = useAuth();
  const go = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [offline, setOffline] = useState(false);
  const [storageFailed, setStorageFailed] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});

  if (auth.signedIn) return <Navigate to="/" replace />;

  async function submit(e?: FormEvent) {
    e?.preventDefault();
    // Checked here first; the server checks the password rule again.
    const next: typeof errors = {};
    // Same counts as the server: code points for the minimum, UTF-8 bytes for the bcrypt limit.
    const len = [...password].length;
    const bytes = new TextEncoder().encode(password).length;
    if (!email.trim()) next.email = t("fieldEmpty");
    else if (!EMAIL_RE.test(email.trim())) next.email = t("emailInvalid");
    if (!password) next.password = t("fieldEmpty");
    else if (len < 8) next.password = t("passwordShort", { n: len });
    else if (bytes > 72) next.password = t("passwordLong", { n: bytes });
    setErrors(next);
    if (next.email || next.password) return;
    setBusy(true);
    setOffline(false);
    setStorageFailed(false);
    try {
      const { token } = await api.register(email.trim(), password);
      const signedIn = await auth.signIn(token, email.trim());
      if (!signedIn) return;
      go("/");
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) setErrors({ email: t("emailTaken") });
      else if (err instanceof ApiError && err.status === 400) setErrors({ password: new TextEncoder().encode(password).length > 72 ? t("passwordLong", { n: new TextEncoder().encode(password).length }) : t("passwordShort", { n: [...password].length }) });
      else if (err instanceof SessionStorageError) setStorageFailed(true); // account exists, but the browser would not keep the session
      else setOffline(true);
    } finally {
      setBusy(false);
    }
  }

  if (offline) return <main className="mx-auto max-w-[28.75rem] p-4"><LoadError onRetry={() => submit()} /></main>;

  return (
    <main className="mx-auto flex min-h-screen max-w-[28.75rem] flex-col justify-center gap-6 p-4">
      <h1 className="text-center text-3xl font-extrabold text-accent">{t("createAccount")}</h1>
      <form onSubmit={submit} noValidate className="flex flex-col gap-4">
        {storageFailed && <Banner title={t("storageFailed")}>{t("storageFailedRegisterHint")}</Banner>}
        <TextField label={t("email")} type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} error={errors.email} />
        <TextField label={t("passwordNew")} type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} error={errors.password} />
        <Button variant="primary" type="submit" disabled={busy} className="flex items-center justify-center gap-2">
          {busy && <Spinner />}
          {busy ? t("creating") : t("createAccount")}
        </Button>
      </form>
      <p className="text-center text-text-muted">
        {t("haveAccount")}{" "}
        <Link to="/login" className="font-semibold text-accent underline">{t("signIn")}</Link>
      </p>
    </main>
  );
}
