import { useNavigate } from "react-router-dom";
import { api } from "../api";
import { useAsync } from "../hooks/useAsync";
import { usePrefs } from "../prefs";
import { Button } from "../components/Button";
import { Icon } from "../components/Icon";
import { LessonRow } from "../components/LessonRow";
import { LoadError } from "../components/LoadError";
import { Screen } from "../components/Screen";
import { Loading } from "../components/Loading";

// /vocabulary/own — the user's own sets. Study only; sets are managed in Settings.
export default function OwnSets() {
  const { t } = usePrefs();
  const go = useNavigate();
  const { state, retry } = useAsync(() => api.ownSets(), []);
  const manage = () => go("/settings?tab=own-words");
  return (
    <Screen title={t("ownSetsTitle")} back="/vocabulary">
      {state.status === "loading" && <Loading />}
      {state.status === "error" && <LoadError onRetry={retry} back="/vocabulary" />}
      {state.status === "ok" && state.data.length === 0 && (
        <div className="mt-12 flex flex-col items-center gap-3 text-center">
          <span className="grid size-24 place-items-center rounded-full border-[3px] border-label text-label"><Icon name="sheet" size={48} /></span>
          <h2 className="text-[1.375rem] font-bold leading-7 text-accent">{t("noSets")}</h2>
          <p className="max-w-[17.5rem] text-text">{t("noSetsBody")}</p>
        </div>
      )}
      {state.status === "ok" && state.data.length > 0 && (
        <ul className="mb-16 flex flex-col gap-3 lg:mb-0">
          {state.data.map((s) => (
            <li key={s.id}>
              <LessonRow to={`/vocabulary/own/${s.id}`} number={0} icon={s.name.charAt(0).toUpperCase()} title={s.name} meta={s.words.length === 0 ? t("emptySet") : t("wordsOf40", { n: s.words.length })} />
            </li>
          ))}
        </ul>
      )}
      {state.status === "ok" && (
        <Button variant="primary" onClick={manage} className="fixed inset-x-4 bottom-4 mx-auto flex max-w-[38rem] items-center justify-center gap-2 lg:static lg:mt-6 lg:max-w-sm">
          <Icon name="plus" size={18} />{t("createSet")}
        </Button>
      )}
    </Screen>
  );
}
