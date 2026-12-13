import { useState } from "react";
import { Link } from "react-router-dom";
import { api, ApiError, LIMITS, type OwnSet, type OwnWord, type Pos } from "../../api";
import { useAsync, useMountedScope } from "../../hooks/useAsync";
import { useAuth } from "../../auth";
import { usePrefs } from "../../prefs";
import { Button } from "../Button";
import { ConfirmDialog } from "../ConfirmDialog";
import { TextArea } from "../Field";
import { Icon } from "../Icon";
import { LoadError } from "../LoadError";
import { Loading } from "../Loading";
import { Spinner } from "../Spinner";
import { TextField } from "../TextField";

const POS: { value: Pos; key: "posShortN" | "posShortV" | "posShortAdj" | "posShortAdv" | "posShortOther" }[] = [
  { value: "n", key: "posShortN" }, { value: "v", key: "posShortV" }, { value: "adj", key: "posShortAdj" }, { value: "adv", key: "posShortAdv" }, { value: "other", key: "posShortOther" },
];

const countLabel = (t: ReturnType<typeof usePrefs>["t"], s: OwnSet) => (s.words.length === 0 ? t("emptySet") : t("wordsOf40", { n: s.words.length }));

function WordForm({ set, word, onDone, onClose }: { set: OwnSet; word?: OwnWord; onDone: (s: OwnSet) => void; onClose: () => void }) {
  const { t } = usePrefs();
  const { token } = useAuth();
  const scope = useMountedScope();
  const [w, setW] = useState(word?.word ?? "");
  const [def, setDef] = useState(word?.definition ?? "");
  const [pos, setPos] = useState<Pos | undefined>(word?.pos);
  const [syn, setSyn] = useState(word?.synonym ?? "");
  const [err, setErr] = useState<{ word?: string; def?: string; general?: string }>({});
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(false);

  async function save() {
    const next: typeof err = {};
    if (!w.trim()) next.word = t("required");
    if (!def.trim()) next.def = t("required");
    if (w.trim().length + def.trim().length > LIMITS.cardChars) next.def = t("tooLong");
    setErr(next);
    if (next.word || next.def) return;
    setBusy(true);
    try {
      onDone(await scope(token, () => api.saveOwnWord(set.id, { word: w, definition: def, pos, synonym: syn }, word?.id)));
    } catch (e) {
      setErr({ general: e instanceof ApiError && e.status === 409 ? t("setFull") : t("notSentBody") });
    } finally {
      setBusy(false);
    }
  }

  async function remove(id: number) {
    setBusy(true);
    try {
      onDone(await scope(token, () => api.deleteOwnWord(set.id, id)));
    } catch {
      setErr({ general: t("notSentBody") });
    } finally {
      setBusy(false);
    }
  }

  if (confirm && word)
    return (
      <ConfirmDialog key="delete-word" title={t("deleteWordQ", { word: word.word })} onClose={() => setConfirm(false)}>
        <p className="mt-2 text-text">{t("deleteWordBody")}</p>
        <div className="mt-4 flex flex-col gap-3">
          {err.general && <p role="alert" className="text-sm font-medium text-error-on-card">{err.general}</p>}
          <Button disabled={busy} onClick={() => void remove(word.id)} className="flex items-center justify-center gap-2 border-error-on-card text-error-on-card">
            <Icon name="trash" size={18} />{t("delete")}
          </Button>
          <Button autoFocus data-autofocus onClick={() => setConfirm(false)}>{t("keepWord")}</Button>
        </div>
      </ConfirmDialog>
    );

  return (
    <ConfirmDialog title={word ? t("editWord") : t("addWordTitle")} onClose={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); void save(); }} className="mt-3 flex flex-col gap-3">
        <p className="text-right text-sm text-text-muted tabular-nums">{set.words.length + (word ? 0 : 1)} / {LIMITS.words}</p>
        <TextField label={t("wordLabel")} value={w} onChange={(e) => setW(e.target.value)} error={err.word} />
        <TextArea label={t("definition")} value={def} onChange={(e) => setDef(e.target.value)} error={err.def} />
        <fieldset>
          <legend className="mb-1 text-sm font-medium text-text-muted">{t("posOptional")}</legend>
          <div className="flex flex-wrap gap-2">
            {POS.map((p) => (
              <button
                type="button"
                key={p.value}
                aria-pressed={pos === p.value}
                onClick={() => setPos(pos === p.value ? undefined : p.value)}
                className={`min-h-11 rounded-full border-[1.5px] px-4 font-semibold ${pos === p.value ? "border-accent-on-card bg-select-bg text-on-select" : "border-border bg-bg text-label"}`}
              >
                {t(p.key)}
              </button>
            ))}
          </div>
        </fieldset>
        <TextField label={t("synonymOptional")} value={syn} onChange={(e) => setSyn(e.target.value)} />
        {err.general && <p role="alert" className="text-sm font-medium text-error-on-card">{err.general}</p>}
        <Button variant="primary" type="submit" disabled={busy} className="flex items-center justify-center gap-2">{busy && <Spinner />}{t("saveWord")}</Button>
        {word && <Button type="button" onClick={() => setConfirm(true)} className="flex items-center justify-center gap-2 text-error-on-card"><Icon name="trash" size={18} />{t("deleteWord")}</Button>}
        <Button type="button" onClick={onClose}>{t("cancel")}</Button>
      </form>
    </ConfirmDialog>
  );
}

function SetView({ set, onChange, onBack, onDeleted }: { set: OwnSet; onChange: (s: OwnSet) => void; onBack: () => void; onDeleted: () => void }) {
  const { t } = usePrefs();
  const { token } = useAuth();
  const scope = useMountedScope();
  const [form, setForm] = useState<{ word?: OwnWord } | null>(null);
  const [confirm, setConfirm] = useState(false);
  const [renaming, setRenaming] = useState(false);
  const [name, setName] = useState(set.name);
  const [nameErr, setNameErr] = useState("");
  const full = set.words.length >= LIMITS.words;

  async function rename() {
    try {
      onChange(await scope(token, () => api.renameOwnSet(set.id, name)));
      setRenaming(false);
      setNameErr("");
    } catch (e) {
      // 409: duplicate name; 400: empty/too long; anything else (busy, offline) is retryable and keeps the name.
      setNameErr(e instanceof ApiError && e.status === 409 ? t("nameInUse") : e instanceof ApiError && e.status === 400 ? t("nameEmpty") : t("notSentBody"));
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <Button className="lg:hidden" onClick={onBack}><Icon name="back" size={18} /> {t("back")}</Button>
      {renaming ? (
        <form onSubmit={(e) => { e.preventDefault(); void rename(); }} className="flex flex-col gap-2">
          <TextField label={t("setName")} value={name} maxLength={LIMITS.setName} onChange={(e) => setName(e.target.value)} error={nameErr} />
          <div className="grid grid-cols-2 gap-3"><Button variant="primary" type="submit">{t("save")}</Button><Button type="button" onClick={() => { setRenaming(false); setName(set.name); }}>{t("cancel")}</Button></div>
        </form>
      ) : (
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-xl font-bold text-label">{set.name}</h2>
            <p className="text-sm text-text-muted">{countLabel(t, set)}</p>
          </div>
          <button type="button" aria-label={t("rename")} onClick={() => setRenaming(true)} className="flex size-12 items-center justify-center rounded-md border-[1.5px] border-border bg-card text-label"><Icon name="pen" /></button>
        </div>
      )}
      <ul className="flex flex-col gap-2">
        {set.words.map((w) => (
          <li key={w.id} className="flex items-center gap-2 rounded-md border-[1.5px] border-border bg-card p-3 text-text">
            <div className="min-w-0 flex-1"><p className="font-semibold">{w.word}</p><p className="truncate text-sm">{w.definition}</p></div>
            <button type="button" aria-label={`${t("editWord")}: ${w.word}`} onClick={() => setForm({ word: w })} className="flex size-11 shrink-0 items-center justify-center rounded-md text-label"><Icon name="pen" /></button>
          </li>
        ))}
      </ul>
      <Button variant="primary" disabled={full} onClick={() => setForm({})} className="flex items-center justify-center gap-2"><Icon name="plus" size={18} />{t("addWord")}</Button>
      {full && <p className="text-sm text-text-muted">{t("setFull")}</p>}
      <Button onClick={() => setConfirm(true)} className="flex items-center justify-center gap-2 text-error-on-card"><Icon name="trash" size={18} />{t("deleteSet")}</Button>

      {form && <WordForm set={set} word={form.word} onDone={(s) => { onChange(s); setForm(null); }} onClose={() => setForm(null)} />}
      {confirm && (
        <ConfirmDialog title={t("deleteSetQ", { name: set.name })} onClose={() => setConfirm(false)}>
          <p className="mt-2 text-text">{t("deleteSetBody", { n: set.words.length })}</p>
          <div className="mt-4 flex flex-col gap-3">
            <Button onClick={async () => { await scope(token, () => api.deleteOwnSet(set.id)); onDeleted(); }} className="flex items-center justify-center gap-2 border-error-on-card text-error-on-card"><Icon name="trash" size={18} />{t("deleteSet")}</Button>
            <Button autoFocus data-autofocus onClick={() => setConfirm(false)}>{t("keepSet")}</Button>
          </div>
        </ConfirmDialog>
      )}
    </div>
  );
}

export function OwnWordsTab() {
  const { t } = usePrefs();
  const { signedIn, token } = useAuth();
  const scope = useMountedScope();
  const [version, setVersion] = useState(0);
  const { state, retry } = useAsync(() => (signedIn ? api.ownSets() : Promise.resolve([] as OwnSet[])), [signedIn, version]);
  const [sel, setSel] = useState<number | null>(null);
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");
  const [err, setErr] = useState("");

  if (!signedIn) return <p className="text-text">{t("guestOwn")} <Link to="/login" className="font-semibold text-accent underline">{t("logIn")}</Link></p>;
  if (state.status === "loading") return <Loading inline />;
  if (state.status === "error") return <LoadError inline onRetry={retry} />;

  const sets = state.data;
  const empty = sets.find((s) => s.words.length === 0);
  const atLimit = sets.length >= LIMITS.sets;
  const current = sets.find((s) => s.id === sel);
  const refresh = () => setVersion((v) => v + 1);

  async function create() {
    try {
      const s = await scope(token, () => api.createOwnSet(name));
      setCreating(false);
      setName("");
      setErr("");
      setSel(s.id);
      refresh();
    } catch (e) {
      if (e instanceof ApiError && e.status === 409) setErr(e.data.reason === "name" ? t("nameInUse") : e.data.reason === "limit" ? t("setLimit") : t("addWordFirst", { name: empty?.name ?? "" }));
      else if (e instanceof ApiError && e.status === 400) setErr(t("nameEmpty"));
      else setErr(t("notSentBody")); // busy or offline: the name is kept, try again
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className={`flex flex-col gap-3 ${current ? "hidden lg:flex" : ""}`}>
        <ul className="flex flex-col gap-3">
          {sets.map((s) => (
            <li key={s.id}>
              <button
                type="button"
                onClick={() => setSel(s.id)}
                aria-current={s.id === sel}
                className={`flex w-full items-center justify-between gap-2 rounded-md border-[1.5px] p-3 text-left ${s.id === sel ? "border-accent-on-card bg-select-bg text-on-select" : "border-border bg-card text-text"}`}
              >
                <span><span className="block font-semibold">{s.name}</span><span className="block text-sm">{countLabel(t, s)}</span></span>
                <Icon name="chevron-right" />
              </button>
            </li>
          ))}
        </ul>
        {creating ? (
          <form onSubmit={(e) => { e.preventDefault(); void create(); }} className="flex flex-col gap-3">
            <TextField label={t("setName")} value={name} maxLength={LIMITS.setName} onChange={(e) => setName(e.target.value)} error={err} />
            <p className="text-right text-sm text-text-muted tabular-nums">{name.length} / {LIMITS.setName}</p>
            <div className="grid grid-cols-2 gap-3"><Button variant="primary" type="submit">{t("createSetBtn")}</Button><Button type="button" onClick={() => { setCreating(false); setErr(""); }}>{t("cancel")}</Button></div>
          </form>
        ) : (
          <>
            <Button variant="primary" disabled={!!empty || atLimit} onClick={() => setCreating(true)} className="flex items-center justify-center gap-2"><Icon name="plus" size={18} />{t("createSet")}</Button>
            {empty ? <p className="text-sm text-text-muted">{t("addWordFirst", { name: empty.name })}</p> : atLimit ? <p className="text-sm text-text-muted">{t("setLimit")}</p> : null}
          </>
        )}
      </div>
      {current && <SetView key={current.id} set={current} onChange={refresh} onBack={() => setSel(null)} onDeleted={() => { setSel(null); refresh(); }} />}
    </div>
  );
}
