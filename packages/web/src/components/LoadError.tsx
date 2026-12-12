import { useNavigate } from "react-router-dom";
import { Button } from "./Button";
import { Notice } from "./Notice";
import { usePrefs } from "../prefs";

export function LoadError({ onRetry }: { onRetry: () => void }) {
  const { t } = usePrefs();
  const go = useNavigate();
  return (
    <div className="fixed inset-0 z-30 overflow-y-auto bg-bg">
      <Notice icon="wifi-off" title={t("loadFailed")} hint={t("loadFailedHint")}>
        <Button variant="primary" onClick={onRetry}>{t("retry")}</Button>
        <Button onClick={() => go(-1)}>{t("back")}</Button>
      </Notice>
    </div>
  );
}
