import { useNavigate, useParams } from "react-router-dom";
import { api, ApiError, type Mode } from "../api";
import { useAsync } from "../hooks/useAsync";
import { usePrefs } from "../prefs";
import { Button } from "../components/Button";
import { Icon } from "../components/Icon";
import { LoadError } from "../components/LoadError";
import { QuizRun } from "../components/QuizRun";
import { Screen } from "../components/Screen";

// /quiz/:mode/:n — loads the quiz; a locked lesson (403) shows the locked message instead.
export default function LessonGate() {
  const { t } = usePrefs();
  const go = useNavigate();
  const { mode: m, n } = useParams();
  const mode: Mode = m === "hard" ? "hard" : "easy";
  const num = Number(n);
  const { state, retry } = useAsync(() => api.quiz(mode, num), [mode, num]);
  const name = (md: Mode, k: number) => `${t(md)} ${k}`;
  const back = `/quiz?mode=${mode}`;

  if (state.status === "ok") return <QuizRun key={`${mode}-${num}`} lesson={state.data.lesson} questions={state.data.questions} />;

  const locked = state.status === "error" && state.error instanceof ApiError && state.error.status === 403;
  return (
    <Screen title={name(mode, num)} back={back}>
      {state.status === "loading" && <div aria-busy="true" className="mx-auto mt-4 h-52 max-w-xl rounded-lg border-[1.5px] border-border bg-card opacity-60" />}
      {state.status === "error" && !locked && <LoadError onRetry={retry} />}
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
