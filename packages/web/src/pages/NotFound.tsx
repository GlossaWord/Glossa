import { useNavigate } from "react-router-dom";
import { Button } from "../components/Button";
import { Notice } from "../components/Notice";
import { usePrefs } from "../prefs";

export default function NotFound() {
  const { t } = usePrefs();
  const go = useNavigate();
  return (
    <Notice icon="search" title={t("notFound")} hint={t("notFoundHint")}>
      <Button variant="primary" onClick={() => go("/")}>{t("home")}</Button>
    </Notice>
  );
}
