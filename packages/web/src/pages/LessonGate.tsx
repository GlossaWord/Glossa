import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Loading } from "../components/Loading";
import { api, ApiError, type Mode } from "../api";
import { useAuth } from "../auth";
import { useAsync } from "../hooks/useAsync";
import { usePrefs } from "../prefs";
import { Button } from "../components/Button";
import { Icon } from "../components/Icon";
import { LoadError } from "../components/LoadError";
import { QuizResult, type Outcome } from "../components/QuizResult";
import { QuizRun } from "../components/QuizRun";
import { Screen } from "../components/Screen";

type PendingQuiz = { email: string; mode: Mode; number: number; hearts: number };
function readPending(email: string, mode: Mode, num: number): PendingQuiz | null {
  try {
    const raw = sessionStorage.getItem("pendingQuizResult");
    if (!raw) return null;
    const p = JSON.parse(raw) as Partial<PendingQuiz>;
    return p.email === email.toLowerCase() && p.mode === mode && p.number === num && typeof p.hearts === "number"
      ? (p as PendingQuiz)
      : null;
  } catch {
    return null;
  }
}

// /quiz/:mode/:n — loads the quiz; a locked lesson (403) shows the locked message instead.
export default function LessonGate() {
  const { t } = usePrefs();
  const { email } = useAuth();
  const go = useNavigate();
  const { mode: m, n } = useParams();
  const mode: Mode = m === "hard" ? "hard" : "easy";
  const num = Number(n);
  const [pending, setPending] = useState<Outcome | null>(() => {
    const p = readPending(email, mode, num);
    return p ? { kind: "completed", hearts: p.hearts, next: null, saveFailed: true } : null;
  });
  const { state, retry } = useAsync(() => api.quiz(mode, num), [mode, num]);
  const name = (md: Mode, k: number) => `${t(md)} ${k}`;
  const back = `/quiz?mode=${mode}`;

  if (pending && pending.kind === "completed") {
    const hearts = pending.hearts;
    return (
      <QuizResult
        outcome={pending}
        mode={mode}
        number={num}
        onRetry={() => {
          sessionStorage.removeItem("pendingQuizResult");
          setPending(null);
        }}
        onResave={async () => {
          try {
            const r = await api.submitResult(mode, num, hearts);
            sessionStorage.removeItem("pendingQuizResult");
            setPending({ kind: "completed", hearts, next: r.next, saveFailed: false });
          } catch {
            setPending({ kind: "completed", hearts, next: null, saveFailed: true });
          }
        }}
      />
    );
  }

  if (state.status === "ok") return <QuizRun key={`${mode}-${num}`} lesson={state.data.lesson} questions={state.data.questions} />;

  const locked = state.status === "error" && state.error instanceof ApiError && state.error.status === 403;
  return (
    <Screen title={name(mode, num)} back={back}>
      {state.status === "loading" && <Loading />}
      {state.status === "error" && !locked && <LoadError onRetry={retry} back={back} />}
      {locked && (
        <div className="mx-auto flex max-w-sm flex-col items-center gap-3 py-8 text-center">
          <span className="text-accent"><Icon name="lock" size={48} /></span>
          <h2 className="text-xl font-bold text-label">{t("lockedTitle")}</h2>
          <p className="text-text">{t("lockedRule", { prev: name(mode, num - 1), lesson: name(mode, num) })}</p>
          <Button variant="primary" className="w-full" onClick={() => go(`/quiz/${mode}/${num - 1}`)}>
            {t("goTo", { lesson: name(mode, num - 1) })}
          </Button>
          <Button className="w-full" onClick={() => go(back)}>{t("backToLessons")}</Button>
        </div>
      )}
    </Screen>
  );
}
