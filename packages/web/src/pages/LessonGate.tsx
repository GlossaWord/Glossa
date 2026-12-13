import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Loading } from "../components/Loading";
import { api, ApiError, type Mode } from "../api";
import { getInFlightQuizSave, submitQuizAttempt, type QuizSaveOutcome } from "../api/quizSave";
import { clearPendingQuiz, readPendingQuiz, readSession } from "../api/session";
import { useAuth } from "../auth";
import { useAsync } from "../hooks/useAsync";
import { usePrefs } from "../prefs";
import { Button } from "../components/Button";
import { Icon } from "../components/Icon";
import { LoadError } from "../components/LoadError";
import { QuizResult, type Outcome } from "../components/QuizResult";
import { QuizRun } from "../components/QuizRun";
import { Screen } from "../components/Screen";

function LessonGateView({ email, token, mode, num }: { email: string; token: string | null; mode: Mode; num: number }) {
  const { t } = usePrefs();
  const go = useNavigate();
  const mountedRef = useRef(true);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const [restored, setRestored] = useState<{ outcome: Outcome; attemptId: string; pending?: Promise<QuizSaveOutcome> } | null>(() => {
    const p = readPendingQuiz(email, mode, num);
    if (!p) return null;
    // Keep the promise that decided ownership: the registry entry may be gone before the effect subscribes.
    const pending = getInFlightQuizSave(email, mode, num);
    return { outcome: { kind: "completed", hearts: p.hearts, next: null, saveFailed: !pending }, attemptId: p.attemptId, pending };
  });

  useEffect(() => {
    const active = restored?.pending;
    if (!restored || restored.outcome.kind !== "completed" || !active) return;
    let live = true;
    const hearts = restored.outcome.hearts;
    const attemptId = restored.attemptId;
    void active.then((res) => {
      if (!live) return;
      if (res.ok) setRestored({ outcome: { kind: "completed", hearts, next: res.next, saveFailed: false }, attemptId });
      else setRestored({ outcome: { kind: "completed", hearts, next: null, saveFailed: true, saveRejected: res.rejected }, attemptId });
    });
    return () => {
      live = false;
    };
  }, [email, mode, num, restored]);

  const { state, retry } = useAsync(() => api.quiz(mode, num), [mode, num]);
  const name = (md: Mode, k: number) => `${t(md)} ${k}`;
  const back = `/quiz?mode=${mode}`;

  if (restored && restored.outcome.kind === "completed") {
    const hearts = restored.outcome.hearts;
    const attemptId = restored.attemptId;
    return (
      <QuizResult
        outcome={restored.outcome}
        mode={mode}
        number={num}
        onRetry={() => {
          clearPendingQuiz(email, mode, num, attemptId);
          setRestored(null);
          retry(); // a fresh proof, not the one preloaded while the result was shown
        }}
        onResave={async () => {
          const liveSession = readSession();
          if (liveSession.email.toLowerCase() !== email.toLowerCase() || liveSession.token !== token) {
            setRestored(null);
            return;
          }
          const latest = readPendingQuiz(email, mode, num);
          if (!latest || latest.attemptId !== attemptId) {
            setRestored(null);
            return;
          }
          const res = await submitQuizAttempt({
            email,
            token,
            mode,
            number: num,
            hearts,
            attemptId,
            serverAttempt: latest.serverAttempt,
            ownsNavigation: () => mountedRef.current,
          });
          if (!mountedRef.current) return;
          if (res.ok) {
            setRestored({ outcome: { kind: "completed", hearts, next: res.next, saveFailed: false }, attemptId });
          } else {
            setRestored({ outcome: { kind: "completed", hearts, next: null, saveFailed: true, saveRejected: res.rejected }, attemptId });
          }
        }}
      />
    );
  }

  if (state.status === "ok") return <QuizRun key={`${mode}-${num}-${state.data.attempt}`} lesson={state.data.lesson} questions={state.data.questions} serverAttempt={state.data.attempt} onReload={retry} />;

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

// /quiz/:mode/:n — loads the quiz; a locked lesson (403) shows the locked message instead.
export default function LessonGate() {
  const { email, token } = useAuth();
  const { mode: m, n } = useParams();
  const mode: Mode = m === "hard" ? "hard" : "easy";
  const num = Number(n);
  return <LessonGateView key={`${email.toLowerCase()}:${mode}:${num}`} email={email} token={token} mode={mode} num={num} />;
}
