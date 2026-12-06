import { usePrefs } from "../../prefs";
import { Segmented } from "../Segmented";

export function LanguageTab() {
  const { t, lang, setLang } = usePrefs();
  return (
    <section className="flex flex-col gap-2">
      <h2 className="text-sm font-semibold text-text-muted">{t("interfaceLanguage")}</h2>
      <Segmented value={lang} onChange={setLang} options={[{ value: "uk", label: "Українська" }, { value: "en", label: "English" }]} />
      <p className="text-sm text-text-muted">{t("translationsNote")}</p>
    </section>
  );
}
