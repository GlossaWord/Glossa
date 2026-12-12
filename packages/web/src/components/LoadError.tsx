import { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "./Button";
import { Icon } from "./Icon";
import { Notice } from "./Notice";
import { usePrefs } from "../prefs";

export function LoadError({ onRetry, back = "/", inline = false }: { onRetry: () => void; back?: string; inline?: boolean }) {
  const { t } = usePrefs();
  const go = useNavigate();
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (!inline) ref.current?.showModal();
  }, [inline]);

  function goBack() {
    const idx = (window.history.state as { idx?: number } | null)?.idx;
    if (typeof idx === "number" && idx > 0) go(-1);
    else go(back);
  }

  if (inline) {
    return (
      <div role="alert" className="flex flex-col items-center gap-3 py-12 text-center">
        <span className="text-accent"><Icon name="wifi-off" size={48} /></span>
        <h2 className="text-xl font-bold text-label">{t("loadFailed")}</h2>
        <p className="text-text-muted">{t("loadFailedHint")}</p>
        <Button variant="primary" onClick={onRetry} className="w-full max-w-xs">{t("retry")}</Button>
      </div>
    );
  }

  return (
    <dialog
      ref={ref}
      aria-label={t("loadFailed")}
      onCancel={(e) => e.preventDefault()}
      className="fixed inset-0 m-0 h-dvh max-h-none w-screen max-w-none overflow-y-auto border-0 bg-bg p-0 text-text"
    >
      <Notice icon="wifi-off" title={t("loadFailed")} hint={t("loadFailedHint")}>
        <Button variant="primary" onClick={onRetry}>{t("retry")}</Button>
        <Button onClick={goBack}>{t("back")}</Button>
      </Notice>
    </dialog>
  );
}
