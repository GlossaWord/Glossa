import { useNavigate } from "react-router-dom";
import { PillButton } from "../components/PillButton";
import { usePrefs } from "../prefs";

export default function Placeholder({ title }: { title: string }) {
  const { t } = usePrefs();
  const go = useNavigate();
  return (
    <main className="mx-auto max-w-xl p-4">
      <PillButton icon="back" onClick={() => go("/")}>{t("back")}</PillButton>
      <h1 className="mt-6 text-center text-xl font-semibold text-label">{title}</h1>
      <p className="mt-2 text-center text-text-muted">{t("soon")}</p>
    </main>
  );
}
