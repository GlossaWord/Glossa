import { api } from "../api";
import { useAsync } from "../hooks/useAsync";
import { usePrefs } from "../prefs";
import { LessonRow } from "../components/LessonRow";
import { LoadError } from "../components/LoadError";
import { Screen } from "../components/Screen";
import { SkeletonRows } from "../components/Skeleton";
import { useWordsLabel } from "./QuizLessons";

export default function VocabSets() {
  const { t } = usePrefs();
  const words = useWordsLabel();
  const { state, retry } = useAsync(() => api.vocabularySets(), []);
  return (
    <Screen title={t("vocabSets")} wide>
      {state.status === "loading" && <SkeletonRows />}
      {state.status === "error" && <LoadError onRetry={retry} />}
      {state.status === "ok" && (
        <>
          <div className="mx-auto max-w-[40rem]">
            <LessonRow to="/vocabulary/own" number={0} title={t("ownWords")} meta={t("ownSetsCount", { n: state.data.ownSets })} />
          </div>
          <hr className="mx-auto my-5 max-w-[40rem] border-border" />
          <h2 className="mb-3 text-center text-lg font-semibold text-label">{t("c1Sets")}</h2>
          <ul className="flex flex-col gap-3 lg:grid lg:grid-cols-4 lg:gap-4">
            {state.data.sets.map((s) => (
              <li key={s.id}>
                <LessonRow to={`/vocabulary/sets/${s.id}`} number={s.number} title={`${t("set")} ${s.number}`} meta={words(s.wordCount)} />
              </li>
            ))}
          </ul>
        </>
      )}
    </Screen>
  );
}
