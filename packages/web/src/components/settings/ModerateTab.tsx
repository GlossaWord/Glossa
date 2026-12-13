import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { api, ApiError, type Ticket } from "../../api";
import { useAsync, useMountedScope } from "../../hooks/useAsync";
import { useAuth } from "../../auth";
import { useModalDialog } from "../../hooks/useModalDialog";
import { daysSince, fmtDate, ukForm } from "../../lib";
import { usePrefs } from "../../prefs";
import { Banner } from "../Banner";
import { Button } from "../Button";
import { TextArea } from "../Field";
import { Icon } from "../Icon";
import { LoadError } from "../LoadError";
import { Loading } from "../Loading";
import { Spinner } from "../Spinner";

function MobilePanel({ label, onClose, children }: { label: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useModalDialog(ref);
  return (
    <dialog
      ref={ref}
      aria-label={label}
      onCancel={(e) => { e.preventDefault(); onClose(); }}
      className="fixed inset-0 m-0 h-dvh max-h-none w-screen max-w-none overflow-y-auto border-0 bg-bg px-4 pb-6 pt-4 text-text"
    >
      {children}
    </dialog>
  );
}

// Moderators answer every question; spam is flagged, never declined. The answer goes back to the user at once.
export function ModerateTab() {
  const spamId = useId();
  const { t, lang } = usePrefs();
  const { token } = useAuth();
  const scope = useMountedScope();
  const [version, setVersion] = useState(0);
  const { state, retry } = useAsync(() => api.openTickets(), [version]);
  const [pickedId, setPickedId] = useState<number | null>(null);
  const [isDesktop, setIsDesktop] = useState(() => matchMedia("(min-width: 1024px)").matches);
  useEffect(() => {
    const mq = matchMedia("(min-width: 1024px)");
    const onChange = () => setIsDesktop(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);
  const [reply, setReply] = useState("");
  const drafts = useRef(new Map<number, string>());
  const [spam, setSpam] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(false);
  const [failedId, setFailedId] = useState<number | null>(null);

  const waiting = (iso: string) => {
    const d = daysSince(iso);
    const unit = lang === "uk" ? ukForm(d, "день", "дні", "днів") : d === 1 ? "day" : "days";
    return t("waitingDays", { n: d, unit });
  };

  if (state.status === "loading") return <Loading inline />;
  if (state.status === "error") return <LoadError inline onRetry={retry} />;
  const tickets = state.data;
  const picked: Ticket | undefined = tickets.find((x) => x.id === pickedId);

  // Replies are kept per ticket, so a failed send never loses the text it says it kept.
  const choose = (x: Ticket | null) => {
    if (pickedId !== null) drafts.current.set(pickedId, reply);
    setPickedId(x?.id ?? null);
    setReply(x ? drafts.current.get(x.id) ?? "" : "");
    setSpam(x?.isSpam ?? false);
  };

  async function send() {
    if (!picked) return;
    const sentId = picked.id;
    setBusy(true);
    setFailedId(null);
    try {
      await scope(token, () => api.answerTicket(picked.id, reply.trim(), spam));
    } catch (e) {
      if (!(e instanceof ApiError && e.status === 409)) { setBusy(false); setFailedId(picked.id); return; }
      setNotice(true); // someone else answered first: the row disappears with a notice
    }
    setBusy(false);
    choose(null);
    drafts.current.delete(sentId);
    setVersion((v) => v + 1);
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className={picked ? "hidden lg:block" : ""}>
        {notice && <div className="mb-3"><Banner title={t("alreadyAnswered")} /></div>}
        {tickets.length === 0 ? (
          <div className="mt-12 flex flex-col items-center gap-3 text-center">
            <span className="grid size-24 place-items-center rounded-full border-[3px] border-label text-label"><Icon name="check" size={48} /></span>
            <h2 className="text-[1.375rem] font-bold leading-7 text-accent">{t("allAnswered")}</h2>
            <p className="max-w-[17.5rem] text-text">{t("newQuestions")}</p>
          </div>
        ) : (
          <>
            <p className="mb-3 text-sm text-text-muted">{t("moderateIntro", { n: tickets.length })}</p>
            <ul className="flex flex-col gap-3">
              {tickets.map((x) => (
                <li key={x.id}>
                  <button
                    type="button"
                    onClick={() => choose(x)}
                    aria-current={x.id === pickedId}
                    className={`w-full rounded-md border-[1.5px] p-3 text-left ${x.id === pickedId ? "border-accent-on-card bg-select-bg text-on-select" : "border-border bg-card text-text"}`}
                  >
                    <span className="flex justify-between gap-2 text-sm">
                      <span>{fmtDate(x.createdAt, lang)} · {waiting(x.createdAt)}</span>
                      {x.isSpam && <span className="inline-flex items-center gap-1 font-semibold"><Icon name="alert" size={16} />{t("spam")}</span>}
                    </span>
                    <span className="mt-1 block">{x.body}</span>
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>

      {picked && (() => {
        const content = (
          <>
            <header className="mb-4 grid h-12 grid-cols-[3rem_1fr_auto] items-center gap-2 lg:hidden">
              <button type="button" aria-label={t("back")} onClick={() => choose(null)} className="flex size-12 items-center justify-center rounded-md border-[1.5px] border-border bg-card text-label">
                <Icon name="back" />
              </button>
              <h1 className="text-center text-xl font-semibold text-label">{t("question")}</h1>
              <span className="text-sm font-semibold text-text-muted">{waiting(picked.createdAt)}</span>
            </header>
            <form onSubmit={(e) => { e.preventDefault(); void send(); }} className="flex min-h-[calc(100svh-6rem)] flex-col gap-4 lg:min-h-0">
              <section className="flex flex-col gap-3 rounded-lg border-[1.5px] border-border bg-card p-5 text-text">
                <p className="hidden text-sm font-semibold text-text-muted lg:block">{t("question")} · {waiting(picked.createdAt)}</p>
                <p className="text-sm text-text-muted">{t("userN", { n: picked.userLabel })} · {fmtDate(picked.createdAt, lang)}</p>
                <p className="text-lg leading-[1.625rem]">{picked.body}</p>
                {picked.isSpam && <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-error-on-card"><Icon name="alert" size={16} />{t("spamMarked")}</p>}
              </section>
              <div className="flex min-h-14 items-center gap-3 rounded-md border-[1.5px] border-border bg-card px-4 py-2 text-label">
                <input
                  id={spamId}
                  type="checkbox"
                  checked={spam}
                  aria-describedby={`${spamId}-hint`}
                  onChange={(e) => setSpam(e.target.checked)}
                  className="size-6 accent-[var(--accent-on-card)]"
                />
                <div>
                  <label htmlFor={spamId} className="block font-semibold">{t("markSpam")}</label>
                  <p id={`${spamId}-hint`} className="block text-sm font-normal text-text-muted">{t("spamHint")}</p>
                </div>
              </div>
              {failedId === picked.id && <Banner title={t("notSent")}>{t("notSentBody")}</Banner>}
              <TextArea label={t("yourAnswer")} maxLength={10000} value={reply} readOnly={busy} onChange={(e) => setReply(e.target.value)} />
              <Button variant="primary" type="submit" disabled={busy || !reply.trim()} className="mt-auto flex items-center justify-center gap-2 lg:mt-0">
                {busy && <Spinner />}{t("sendAnswer")}
              </Button>
              <p className="text-center text-sm text-text-muted">{t("answerReturns")}</p>
            </form>
          </>
        );
        return isDesktop ? <div>{content}</div> : <MobilePanel label={t("question")} onClose={() => choose(null)}>{content}</MobilePanel>;
      })()}
    </div>
  );
}
