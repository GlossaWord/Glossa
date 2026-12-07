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

// /vocabulary/own — the user's own sets. Study only; sets are managed in Settings.
export default function OwnSets() {
  const { t } = usePrefs();
  const go = useNavigate();
  const { state, retry } = useAsync(() => api.ownSets(), []);
  const manage = () => go("/settings?tab=own-words");
  const plus = (
    <button type="button" aria-label={t("createSet")} onClick={manage} className="flex size-12 items-center justify-center rounded-md border-[1.5px] border-border bg-card text-label"><Icon name="plus" /></button>
  );
  return (
    <Screen title={t("ownWords")} back="/vocabulary" right={plus}>
      {state.status === "loading" && <SkeletonRows n={3} />}
      {state.status === "error" && <LoadError onRetry={retry} />}
      {state.status === "ok" && state.data.length === 0 && (
        <div className="flex flex-col items-center gap-3 py-12 text-center">
          <h2 className="text-xl font-bold text-label">{t("noSets")}</h2>
          <p className="text-text-muted">{t("noSetsBody")}</p>
          <Button variant="primary" onClick={manage} className="w-full max-w-xs">{t("createSet")}</Button>
        </div>
      )}
      {state.status === "ok" && state.data.length > 0 && (
        <ul className="flex flex-col gap-3">
          {state.data.map((s) => (
            <li key={s.id}>
              <LessonRow to={`/vocabulary/own/${s.id}`} number={0} icon={s.name.charAt(0).toUpperCase()} title={s.name} meta={s.words.length === 0 ? t("emptySet") : t("wordsOf40", { n: s.words.length })} />
            </li>
          ))}
        </ul>
      )}
    </Screen>
  );
}
