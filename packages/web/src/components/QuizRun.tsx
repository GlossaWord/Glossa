import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { type Lesson, type Question } from "../api";
import { submitQuizAttempt } from "../api/quizSave";
import { clearPendingQuiz } from "../api/session";
import { useAuth } from "../auth";
import { usePrefs } from "../prefs";
import { Hearts } from "./Hearts";
import { Icon } from "./Icon";
import { QuizResult, type Outcome } from "./QuizResult";

const SECONDS = 20;

// One attempt at a lesson: 3 hearts, 20 s per word. A wrong word is disabled and shows its own definition;
// the timer keeps running. Nothing is saved until the lesson is completed.
export function QuizRun({ lesson, questions, serverAttempt, onReload }: { lesson: Lesson; questions: Question[]; serverAttempt: string; onReload: () => void }) {
  const { t } = usePrefs();
  const { email, token } = useAuth();
  const mountedRef = useRef(true);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);
  const go = useNavigate();
  const [attempt, setAttempt] = useState(0);
  const [index, setIndex] = useState(0);
  const [hearts, setHearts] = useState(3);
  const [wrong, setWrong] = useState<string[]>([]);
  const [left, setLeft] = useState(SECONDS);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const deadline = useRef(0);
  const q = questions[index];

  const startWord = useCallback(() => {
    setLeft(SECONDS);
  }, []);

  // Timer: derived from a deadline so a slow tab cannot stretch the 20 s.
  useEffect(() => {
    if (outcome) return;
    deadline.current = Date.now() + SECONDS * 1000;
    const id = setInterval(() => {
      const ms = deadline.current - Date.now();
      if (ms <= 0) {
        clearInterval(id);
        setLeft(0);
        setOutcome({ kind: "timeout" });
      } else setLeft(ms / 1000);
    }, 100);
    return () => clearInterval(id);
  }, [outcome, index, attempt]);

  const attemptIdRef = useRef("");

  async function save(h: number, existingAttemptId?: string) {
    const attemptId =
      existingAttemptId ??
      (crypto.randomUUID?.() ??
        Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => b.toString(16).padStart(2, "0")).join(""));
    attemptIdRef.current = attemptId;
    const res = await submitQuizAttempt({
      email,
      token,
      mode: lesson.mode,
      number: lesson.number,
      hearts: h,
      attemptId,
      serverAttempt,
      ownsNavigation: () => mountedRef.current,
    });
    if (!mountedRef.current) return;
    if (res.ok) {
      setOutcome({ kind: "completed", hearts: h, next: res.next, saveFailed: false });
    } else {
      setOutcome({ kind: "completed", hearts: h, next: null, saveFailed: true, saveRejected: res.rejected });
    }
  }

  function pick(word: string) {
    if (outcome || wrong.includes(word)) return;
    if (word === q.word) {
      if (index + 1 === questions.length) {
        setOutcome({ kind: "completed", hearts, next: null, saveFailed: false });
        void save(hearts);
      } else {
        setIndex(index + 1);
        setWrong([]);
        startWord();
      }
      return;
    }
    setWrong([...wrong, word]);
    const h = hearts - 1;
    setHearts(h);
    if (h === 0) setOutcome({ kind: "hearts" });
  }

  function retry() {
    clearPendingQuiz(email, lesson.mode, lesson.number, attemptIdRef.current || undefined);
    attemptIdRef.current = "";
    setAttempt((a) => a + 1);
    setIndex(0);
    setHearts(3);
    setWrong([]);
    setOutcome(null);
    startWord();
  }

  if (outcome)
    return (
      <QuizResult
        outcome={outcome}
        mode={lesson.mode}
        number={lesson.number}
        // A rejected proof cannot be reused: a fresh run needs a freshly loaded quiz.
        onRetry={outcome.kind === "completed" && outcome.saveRejected ? onReload : retry}
        onResave={() => outcome.kind === "completed" && void save(outcome.hearts, attemptIdRef.current || undefined)}
      />
    );

  const seconds = Math.ceil(left);
  return (
    <div className="flex min-h-screen flex-col">
    <div className="pt-4 lg:border-b-[1.5px] lg:border-border lg:pt-0">
      <header className="mx-auto grid w-full max-w-[90rem] grid-cols-[3rem_1fr_auto] items-center gap-2 px-4 lg:h-[4.75rem] lg:px-8">
        <button
          type="button"
          aria-label={t("leaveQuiz")}
          onClick={() => go(`/quiz?mode=${lesson.mode}`)}
          className="flex size-12 items-center justify-center rounded-md border-[1.5px] border-border bg-card text-label [@media(hover:hover)]:hover:bg-card-hover"
        >
          <Icon name="close" />
        </button>
        <h1 className="text-center text-xl font-semibold text-label">{`${t(lesson.mode)} ${lesson.number}`}</h1>
        <Hearts n={hearts} size={32} onBg />
      </header>
    </div>
    <main className="mx-auto flex w-full max-w-[47.5rem] flex-1 flex-col gap-4 px-4 pb-6 pt-4">

      <div className="flex items-center gap-3">
        <div
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={SECONDS}
          aria-valuenow={seconds}
          className="h-3 flex-1 overflow-hidden rounded-full border border-border bg-card"
        >
          <div className="h-full rounded-full bg-accent-on-card" style={{ width: `${(left / SECONDS) * 100}%` }} />
        </div>
        <span className="w-12 text-right text-base font-semibold text-label tabular-nums">{t("secondsShort", { n: seconds })}</span>
      </div>

      <section className="flex min-h-[12.5rem] items-center rounded-lg border-[1.5px] border-border bg-card px-6 py-7 text-[1.625rem] font-semibold leading-[2.125rem] text-text lg:text-[1.875rem] lg:leading-10">
        {q.definition}
      </section>

      <div className="flex items-center justify-between gap-3">
        <span className="inline-flex min-h-12 min-w-0 items-center rounded-full border-2 border-accent-on-card px-5 py-1.5 text-xl font-bold text-accent-on-card [overflow-wrap:anywhere]">
          {t("synPrefix")} {q.synonym}
        </span>
        <span className="shrink-0 whitespace-nowrap text-base text-text-muted">{t("wordOf", { i: index + 1, n: questions.length })}</span>
      </div>

      <p role="status" className="min-h-6 text-sm font-medium text-text">
        {wrong.length > 0 && (
          <span className="inline-flex items-center gap-1.5"><Icon name="alert" size={16} />{t("wrongStatus")}</span>
        )}
      </p>

      <div className="mt-auto grid grid-cols-2 gap-3 lg:mt-0">
        {q.options.map((o) => {
          const bad = wrong.includes(o.word);
          return (
            <button
              key={o.word}
              type="button"
              disabled={bad}
              aria-label={bad ? t("wrongLabel", { word: o.word, definition: o.definition }) : undefined}
              onClick={() => pick(o.word)}
              className={
                bad
                  ? "flex min-h-[8.5rem] flex-col items-center justify-between gap-1 rounded-md bg-mistake p-3 text-on-mistake lg:min-h-32"
                  : "min-h-[8.5rem] rounded-md border-[1.5px] border-border bg-card px-2 text-2xl font-bold text-label shadow-raised-card transition-[transform,box-shadow] duration-[80ms] active:translate-y-[3px] active:shadow-pressed-card lg:min-h-32 [@media(hover:hover)]:hover:bg-card-hover"
              }
            >
              {bad ? (
                <>
                  <span className="text-xs leading-4">{o.definition}</span>
                  <span className="inline-flex items-center gap-1 text-lg font-bold"><Icon name="close" size={18} />{o.word}</span>
                </>
              ) : (
                o.word
              )}
            </button>
          );
        })}
      </div>
    </main>
    </div>
  );
}
