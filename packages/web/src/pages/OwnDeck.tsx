import { useParams } from "react-router-dom";
import { api, ApiError } from "../api";
import { useAsync } from "../hooks/useAsync";
import { usePrefs } from "../prefs";
import { FlashDeck } from "../components/FlashDeck";
import { LoadError } from "../components/LoadError";
import { Screen } from "../components/Screen";

// /vocabulary/own/:id — same deck as the C1 sets; no edit here, the plus lives on the list.
export default function OwnDeck() {
  const { t } = usePrefs();
  const id = Number(useParams().id);
  const { state, retry } = useAsync(() => api.ownSet(id), [id]);
  const back = "/vocabulary/own";
  if (state.status === "ok") {
    const set = state.data;
    if (set.words.length === 0)
      return <Screen title={set.name} back={back}><p className="py-12 text-center text-text-muted">{t("emptySet")}</p></Screen>;
    const cards = set.words.map((w, i) => ({ id: i + 1, word: w.word, definition: w.definition, pos: w.pos, synonyms: w.synonym ? [w.synonym] : [] }));
    return <FlashDeck key={id} title={set.name} cards={cards} back={back} />;
  }
  return (
    <Screen title={t("ownWords")} back={back}>
      {state.status === "loading" && <div aria-busy="true" className="mx-auto mt-4 h-96 max-w-xl rounded-lg border-[1.5px] border-border bg-card opacity-60" />}
      {state.status === "error" && (state.error instanceof ApiError && state.error.status === 404 ? <p className="py-12 text-center text-text-muted">404</p> : <LoadError onRetry={retry} />)}
    </Screen>
  );
}
