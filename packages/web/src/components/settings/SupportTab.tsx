import { useState } from "react";
import { Link } from "react-router-dom";
import { api, ApiError, LIMITS, type SupportMessage } from "../../api";
import { useAsync, useMountedScope } from "../../hooks/useAsync";
import { fmtDate, sanitizeText, ukForm } from "../../lib";
import { useAuth } from "../../auth";
import { usePrefs } from "../../prefs";
import { Banner } from "../Banner";
import { Button } from "../Button";
import { TextArea } from "../Field";
import { Icon } from "../Icon";
import { Spinner } from "../Spinner";

export function minutesWord(lang: "en" | "uk", n: number) {
  return lang === "uk" ? ukForm(n, "хвилину", "хвилини", "хвилин") : n === 1 ? "minute" : "minutes";
}

function Message({ m }: { m: SupportMessage }) {
  const { t, lang } = usePrefs();
  const done = m.status === "answered";
  return (
    <li className="rounded-md border-[1.5px] border-border bg-card p-3 text-text">
      <p className="text-sm text-text-muted">{fmtDate(m.createdAt, lang)}</p>
      <p className="mt-1">{m.body}</p>
      <p className={`mt-2 inline-flex items-center gap-1.5 text-sm font-semibold ${done ? "text-success-on-card" : "text-text-muted"}`}>
        <Icon name={done ? "check" : "clock"} size={16} />
        {done ? t("answered") : t("waitingAnswer")}
      </p>
      {done && m.reply && (
        <div className="mt-2 border-t border-border pt-2 text-sm">
          <p className="font-semibold text-text-muted">{t("developer")} · {fmtDate(m.repliedAt ?? m.createdAt, lang)}</p>
          <p className="mt-0.5">{m.reply}</p>
        </div>
      )}
    </li>
  );
}

export function SupportTab() {
  const { t, lang } = usePrefs();
  const { signedIn, token, email } = useAuth();
  const scope = useMountedScope();
  const draftKey = email ? `supportDraft:${email.toLowerCase()}` : null;
  const [text, setText] = useState(() => {
    if (!draftKey) return "";
    try {
      return sanitizeText(sessionStorage.getItem(draftKey)).slice(0, LIMITS.message);
    } catch {
      return "";
    }
  });
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<{ kind: "net" } | { kind: "wait"; n: number } | null>(null);
  const list = useAsync(() => (signedIn ? api.supportMessages() : Promise.resolve([])), [signedIn, sent]);

  if (!signedIn)
    return (
      <p className="text-text">
        {t("guestSupport")} <Link to="/login" className="font-semibold text-accent underline">{t("logIn")}</Link>
      </p>
    );

  function updateText(v: string) {
    setText(v);
    if (!draftKey) return;
    const clean = sanitizeText(v).slice(0, LIMITS.message);
    try {
      if (clean) sessionStorage.setItem(draftKey, clean);
      else sessionStorage.removeItem(draftKey);
    } catch { /* ignore storage quota errors */ }
  }

  async function send() {
    const sentText = text;
    const sentClean = sanitizeText(sentText).slice(0, LIMITS.message);
    setBusy(true);
    setError(null);
    try {
      await scope(token, () => api.sendSupport(sentText));
      setText("");
      if (draftKey) {
        try {
          if (sessionStorage.getItem(draftKey) === sentClean) {
            sessionStorage.removeItem(draftKey);
          }
        } catch { /* ignore storage errors */ }
      }
      setSent(true);
    } catch (e) {
      if (e instanceof ApiError && e.status === 429) setError({ kind: "wait", n: Number(e.data.minutesLeft) || 60 });
      else setError({ kind: "net" }); // the text is kept
    } finally {
      setBusy(false);
    }
  }

  const msgs = list.state.status === "ok" ? list.state.data : [];
  const waiting = msgs.filter((m) => m.status === "waiting");
  const answered = msgs.filter((m) => m.status === "answered");
  const limited = error?.kind === "wait";

  return (
    <div className="flex flex-col gap-6">
      {sent ? (
        <div role="status" className="rounded-md border-[1.5px] border-border bg-card p-4 text-text">
          <p className="flex items-center gap-2 font-bold text-label"><span className="text-success-on-card"><Icon name="check" /></span>{t("messageSent")}</p>
          <p className="mt-1 text-sm">{t("messageSentBody")}</p>
        </div>
      ) : (
        <form onSubmit={(e) => { e.preventDefault(); void send(); }} className="flex flex-col gap-3">
          <TextArea
            label={t("contactDev")}
            placeholder={t("supportPlaceholder")}
            value={text}
            maxLength={LIMITS.message}
            readOnly={busy}
            counter={`${text.length} / 10,000`}
            onChange={(e) => updateText(e.target.value)}
          />
          {error && (
            <div className="drop-in">
              {error.kind === "net" ? (
                <Banner title={t("notSent")}>{t("notSentBody")}</Banner>
              ) : (
                <Banner title={t("waitMinutes", { n: error.n, unit: minutesWord(lang, error.n) })}>{t("oneAnHour")}</Banner>
              )}
            </div>
          )}
          <Button variant="primary" type="submit" disabled={busy || limited || !text.trim()} className="flex items-center justify-center gap-2">
            {busy && <Spinner />}
            {busy ? t("sending") : limited ? t("sendIn", { n: error.n }) : t("sendMessage")}
          </Button>
        </form>
      )}

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-bold text-label">{t("yourQuestions")}</h2>
        {list.state.status === "ok" && msgs.length === 0 && <p className="text-text-muted">{t("noMessages")}</p>}
        {waiting.length > 0 && (
          <>
            <h3 className="text-sm font-semibold text-text-muted">{t("waitingAnswer")}</h3>
            <ul className="flex flex-col gap-3">{waiting.map((m) => <Message key={m.id} m={m} />)}</ul>
          </>
        )}
        {answered.length > 0 && (
          <>
            <h3 className="text-sm font-semibold text-text-muted">{t("answered")}</h3>
            <ul className="flex flex-col gap-3">{answered.map((m) => <Message key={m.id} m={m} />)}</ul>
          </>
        )}
      </section>
    </div>
  );
}
