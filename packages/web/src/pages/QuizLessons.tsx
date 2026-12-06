import { useEffect, useRef } from "react";
import { useSearchParams } from "react-router-dom";
import { api, type Lesson, type Mode } from "../api";
import { useAsync } from "../hooks/useAsync";
import { singularCount } from "../lib";
import { usePrefs } from "../prefs";
import { LessonRow } from "../components/LessonRow";
import { LoadError } from "../components/LoadError";
import { Screen } from "../components/Screen";
import { Segmented } from "../components/Segmented";
import { SkeletonRows } from "../components/Skeleton";

export function useWordsLabel() {
  const { t, lang } = usePrefs();
  return (n: number) => t(singularCount(lang, n) ? "word1" : "words", { n });
}

export default function QuizLessons() {
  const { t } = usePrefs();
  const words = useWordsLabel();
  const [params, setParams] = useSearchParams();
  const mode: Mode = params.get("mode") === "hard" ? "hard" : "easy";
  const { state, retry } = useAsync(() => api.lessons(mode), [mode]);
  const currentRef = useRef<HTMLLIElement>(null);
  const current = state.status === "ok" ? state.data.find((l) => l.unlocked && !l.completed) : undefined;

  useEffect(() => { currentRef.current?.scrollIntoView({ block: "center" }); }, [current?.number, mode]);

  const state_ = (l: Lesson) => (!l.unlocked ? "locked" : l.completed ? "done" : "open");

  return (
    <Screen title={t("quizLessons")} wide>
      <div className="sticky top-0 z-10 -mx-4 bg-bg px-4 pb-3">
        <div className="mx-auto max-w-md">
        <Segmented
          value={mode}
          onChange={(m) => setParams({ mode: m }, { replace: true })}
          options={[{ value: "easy", label: t("easy") }, { value: "hard", label: t("hard") }]}
        />
        </div>
      </div>
      {state.status === "loading" && <SkeletonRows />}
      {state.status === "error" && <LoadError onRetry={retry} />}
      {state.status === "ok" && (
        <ul className="flex flex-col gap-3 lg:grid lg:grid-cols-4 lg:gap-4">
          {state.data.map((l) => (
            <li key={l.number} ref={l === current ? currentRef : undefined}>
              <LessonRow
                to={`/quiz/${l.mode}/${l.number}`}
                number={l.number}
                title={`${t(l.mode)} ${l.number}`}
                meta={words(l.wordCount)}
                state={state_(l)}
                hearts={l.bestHearts}
                current={l === current}
              />
            </li>
          ))}
        </ul>
      )}
    </Screen>
  );
}
