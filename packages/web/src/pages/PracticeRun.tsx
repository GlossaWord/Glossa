import { useEffect, useRef, useState } from "react";
import { Loading } from "../components/Loading";
import { useNavigate, useParams } from "react-router-dom";
import { api, ApiError, type PracticeWord, type SentenceResult } from "../api";
import { useAuth } from "../auth";
import { useAsync, useMountedScope } from "../hooks/useAsync";
import { sanitizeText } from "../lib";
import { usePrefs } from "../prefs";
import { Banner } from "../components/Banner";
import { Button } from "../components/Button";
import { LoadError } from "../components/LoadError";
import { Screen } from "../components/Screen";
import { Spinner } from "../components/Spinner";
import { Underlined, Verdict } from "../components/Underlined";
import { WordWheel } from "../components/WordWheel";

type Phase = "write" | "checking" | "results" | "failed";
const LIMIT_MS = 20000; // the app waits at most 20 s for the check

const MAX_DRAFT_LEN = 2000;
const draftKey = (email: string, lesson: number, id: number): string | null =>
  email && Number.isSafeInteger(lesson) && lesson > 0 && Number.isSafeInteger(id) && id > 0
    ? `practice:${email.toLowerCase()}:${lesson}:${id}`
    : null;
const loadDraft = (k: string | null): [string, string] => {
  if (!k) return ["", ""];
  try {
    const parsed: unknown = JSON.parse(sessionStorage.getItem(k) ?? "");
    return Array.isArray(parsed) && parsed.length === 2
      ? [sanitizeText(parsed[0]), sanitizeText(parsed[1])]
      : ["", ""];
  } catch {
    return ["", ""];
  }
};
const saveDraft = (k: string | null, pair: [string, string]): boolean => {
  if (!k) return true;
  try {
    sessionStorage.setItem(k, JSON.stringify([sanitizeText(pair[0]), sanitizeText(pair[1])]));
    return true;
  } catch {
    return false;
  }
};

function Run({ lesson, words }: { lesson: number; words: PracticeWord[] }) {
  const { t, lang, minimalism } = usePrefs();
  const { email, token } = useAuth();
  const scope = useMountedScope();
  const checkCtrl = useRef<AbortController | null>(null);
  useEffect(() => () => checkCtrl.current?.abort(), []);
  const go = useNavigate();
  const [index, setIndex] = useState(0);
  const [text, setText] = useState<[string, string]>(() => loadDraft(draftKey(email, lesson, words[0].id)));
  const [phase, setPhase] = useState<Phase>("write");
  const [results, setResults] = useState<[SentenceResult, SentenceResult] | null>(null);
  const [open, setOpen] = useState<number | null>(null); // Minimalism: which sentence shows its explanation
  const [saveFailed, setSaveFailed] = useState(false);
  const word = words[index];
  const title = `${t("practice")} · ${t("easy")} ${lesson}`;

  function updateSentence(i: number, value: string) {
    const cap = Math.max(MAX_DRAFT_LEN, text[i].length);
    const sanitized = sanitizeText(value).slice(0, cap);
    const next: [string, string] = i === 0 ? [sanitized, text[1]] : [text[0], sanitized];
    setText(next);
    setSaveFailed(!saveDraft(draftKey(email, lesson, word.id), next));
  }

  function pick(i: number) {
    setIndex(i);
    setText(loadDraft(draftKey(email, lesson, words[i].id)));
    setPhase("write");
    setResults(null);
    setOpen(null);
    setSaveFailed(false);
  }

  async function check() {
    checkCtrl.current?.abort();
    const ac = new AbortController();
    checkCtrl.current = ac;
    setPhase("checking");
    let timer: ReturnType<typeof setTimeout> | undefined;
    let timedOut = false;
    try {
      const limit = new Promise<never>((_, rej) => {
        timer = setTimeout(() => { timedOut = true; ac.abort(); rej(new ApiError(504)); }, LIMIT_MS);
      });
      const res = await Promise.race([scope(token, () => api.checkSentences(word.word, text, lang), ac.signal), limit]);
      if (ac.signal.aborted) return;
      setResults(res);
      setPhase("results");
    } catch {
      if (!ac.signal.aborted || timedOut) setPhase("failed"); // timeout, daily limit or offline: the drafts stay
    } finally {
      clearTimeout(timer);
      if (checkCtrl.current === ac) checkCtrl.current = null;
    }
  }

  const busy = phase === "checking";
  const ready = text[0].trim() && text[1].trim();
  const last = index === words.length - 1;

  return (
    <Screen title={title} back="/practice" wide>
      <div className="mx-auto max-w-[60rem]">
        <WordWheel words={words.map((w) => w.word)} index={index} onPick={pick} disabled={busy} />

        {phase === "results" && results ? (
          <div className="mt-4 flex min-h-[calc(100svh-12.5rem)] flex-col gap-4 lg:min-h-0">
            {!minimalism && <p className="text-center font-semibold text-accent">{t("writeTwo", { word: word.word })}</p>}
            <div className="grid gap-4 lg:grid-cols-2">
              {results.map((r, i) => (
                <section key={`${text[i]}-${r.message}`} className="rounded-lg border-[1.5px] border-border bg-card p-5 text-lg leading-7 text-text">
                  {minimalism ? (
                    <>
                      <button
                        type="button"
                        aria-expanded={open === i}
                        aria-label={`${t("showWhy")}: ${text[i]}`}
                        onClick={() => setOpen(open === i ? null : i)}
                        className="text-left"
                      >
                        <Underlined text={text[i]} result={r} />
                      </button>
                      {open === i && <Verdict result={r} />}
                    </>
                  ) : (
                    <>
                      <Underlined text={text[i]} result={r} />
                      <Verdict result={r} />
                    </>
                  )}
                </section>
              ))}
            </div>
            <div className="mx-auto mt-auto flex w-full max-w-md flex-col gap-3 lg:mt-1">
              <Button variant="primary" onClick={() => { setPhase("write"); setResults(null); setOpen(null); }}>{t("tryAgain")}</Button>
              <Button onClick={() => (last ? go("/practice") : pick(index + 1))}>{last ? t("backToLessons") : t("nextWord")}</Button>
            </div>
          </div>
        ) : (
          <div className="mt-4 flex min-h-[calc(100svh-12.5rem)] flex-col gap-4 lg:min-h-0">
            {!minimalism && <p className="text-center font-semibold text-accent">{t("writeTwo", { word: word.word })}</p>}
            {phase === "failed" && <Banner title={t("timeoutTitle")}>{t("timeoutBody")}</Banner>}
            <div className="grid gap-4 lg:grid-cols-2">
              {[0, 1].map((i) => (
                <label key={i} className="flex flex-col gap-1 text-sm font-semibold text-text-muted">
                  {t("sentenceN", { n: i + 1 })}
                  <textarea
                    readOnly={busy}
                    maxLength={MAX_DRAFT_LEN}
                    value={text[i]}
                    onChange={(e) => updateSentence(i, e.target.value)}
                    className="min-h-28 resize-none rounded-sm border-[1.5px] border-border bg-card p-3 text-lg font-normal leading-7 text-text focus:border-2 focus:border-focus focus:outline-none"
                  />
                  {text[i].length > MAX_DRAFT_LEN * 0.9 && (
                    <span className={`self-end text-xs font-normal tabular-nums ${text[i].length >= MAX_DRAFT_LEN ? "text-error" : "text-text-muted"}`}>
                      {text[i].length}/{MAX_DRAFT_LEN}
                    </span>
                  )}
                </label>
              ))}
            </div>
            {saveFailed && <p role="status" className="text-center text-sm text-error">{t("draftSaveFailed")}</p>}
            {busy ? (
              <p role="status" className="flex items-center justify-center gap-2 text-text-muted"><Spinner />{t("checkingLong")}</p>
            ) : null}
            <Button variant="primary" disabled={busy || !ready} onClick={check} className="mx-auto mt-auto w-full max-w-md lg:mt-0">
              {busy ? t("checkingBtn") : phase === "failed" ? t("checkAgain") : t("checkBtn")}
            </Button>
          </div>
        )}
      </div>
    </Screen>
  );
}

// /practice/:n — words of an Easy lesson that is available for practice; the lesson list sends here.
export default function PracticeRun() {
  const n = Number(useParams().n);
  const { state, retry } = useAsync(() => api.practiceWords(n), [n]);
  const { t } = usePrefs();
  const { email } = useAuth();
  if (state.status === "ok" && state.data.words.length === 0)
    return <Screen title={`${t("practice")} · ${t("easy")} ${n || ""}`} back="/practice"><p className="py-12 text-center text-text-muted">{t("emptySet")}</p></Screen>;
  if (state.status === "ok") return <Run key={`${email.toLowerCase()}-${n}`} lesson={n} words={state.data.words} />;
  const title = `${t("practice")} · ${t("easy")} ${n || ""}`;
  return (
    <Screen title={title} back="/practice">
      {state.status === "loading" && <Loading />}
      {state.status === "error" &&
        (state.error instanceof ApiError && (state.error.status === 403 || state.error.status === 404) ? (
          <p className="py-12 text-center text-text-muted">{t("lockedTitle")}</p>
        ) : (
          <LoadError onRetry={retry} back="/practice" />
        ))}
    </Screen>
  );
}
