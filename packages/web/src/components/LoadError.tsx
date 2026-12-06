import { Icon } from "./Icon";
import { Button } from "./Button";
import { usePrefs } from "../prefs";

export function LoadError({ onRetry }: { onRetry: () => void }) {
  const { t } = usePrefs();
  return (
    <div role="alert" className="flex flex-col items-center gap-3 py-12 text-center">
      <span className="text-accent"><Icon name="wifi-off" size={48} /></span>
      <h2 className="text-xl font-bold text-label">{t("loadFailed")}</h2>
      <p className="text-text-muted">{t("loadFailedHint")}</p>
      <Button variant="primary" onClick={onRetry} className="w-full max-w-xs">{t("retry")}</Button>
    </div>
  );
}
