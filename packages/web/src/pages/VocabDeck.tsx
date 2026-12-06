import { useParams } from "react-router-dom";
import { api, ApiError } from "../api";
import { useAsync } from "../hooks/useAsync";
import { usePrefs } from "../prefs";
import { FlashDeck } from "../components/FlashDeck";
import { LoadError } from "../components/LoadError";
import { Screen } from "../components/Screen";

// /vocabulary/sets/:id — C1 set flashcards, open from day one (no locks, no hearts).
export default function VocabDeck() {
  const { t } = usePrefs();
  const id = Number(useParams().id);
  const { state, retry } = useAsync(() => api.vocabularySet(id), [id]);
  const back = "/vocabulary";

  if (state.status === "ok") return <FlashDeck key={id} title={`${t("set")} ${state.data.number}`} cards={state.data.cards} back={back} />;
  return (
    <Screen title={`${t("set")} ${id || ""}`} back={back}>
      {state.status === "loading" && <div aria-busy="true" className="mx-auto mt-4 h-96 max-w-xl rounded-lg border-[1.5px] border-border bg-card opacity-60" />}
      {state.status === "error" && (state.error instanceof ApiError && state.error.status === 404
        ? <p className="py-12 text-center text-text-muted">404</p>
        : <LoadError onRetry={retry} />)}
    </Screen>
  );
}
