import { useNavigate } from "react-router-dom";
import { api } from "../api";
import { useAsync } from "../hooks/useAsync";
import { usePrefs } from "../prefs";
import { Button } from "../components/Button";
import { Icon } from "../components/Icon";
import { LessonRow } from "../components/LessonRow";
import { LoadError } from "../components/LoadError";
import { Screen } from "../components/Screen";
import { SkeletonRows } from "../components/Skeleton";
import { useWordsLabel } from "./QuizLessons";

export default function PracticeLessons() {
  const { t } = usePrefs();
  const go = useNavigate();
  const words = useWordsLabel();
  const { state, retry } = useAsync(() => api.practiceLessons(), []);
  return (
    <Screen title={t("practiceLessons")} wide>
      {state.status === "loading" && <SkeletonRows />}
      {state.status === "error" && <LoadError onRetry={retry} />}
      {state.status === "ok" && state.data.length === 0 && (
        <div className="mx-auto flex max-w-sm flex-col items-center gap-3 py-12 text-center">
          <span className="text-accent"><Icon name="quill" size={48} /></span>
          <h2 className="text-xl font-bold text-label">{t("practiceEmptyTitle")}</h2>
          <p className="text-text-muted">{t("practiceEmptyBody")}</p>
          <Button variant="primary" onClick={() => go("/quiz")} className="w-full">{t("goToQuiz")}</Button>
        </div>
      )}
      {state.status === "ok" && state.data.length > 0 && (
        <>
          <p className="mb-3 text-center text-text-muted">{t("practiceIntro")}</p>
          <ul className="flex flex-col gap-3 lg:grid lg:grid-cols-4 lg:gap-4">
            {state.data.map((l) => (
              <li key={l.number}>
                <LessonRow
                  to={`/practice/${l.number}`}
                  number={l.number}
                  title={`${t("easy")} ${l.number}`}
                  meta={words(l.wordCount)}
                  state={l.completed ? "done" : "open"}
                  hearts={l.bestHearts}
                />
              </li>
            ))}
          </ul>
        </>
      )}
    </Screen>
  );
}
