import { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "./Button";
import { Notice } from "./Notice";
import { usePrefs } from "../prefs";

export function LoadError({ onRetry, back = "/" }: { onRetry: () => void; back?: string }) {
  const { t } = usePrefs();
  const go = useNavigate();
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { ref.current?.showModal(); }, []);

  function goBack() {
    const idx = (window.history.state as { idx?: number } | null)?.idx;
    if (typeof idx === "number" && idx > 0) go(-1);
    else go(back);
  }

  return (
    <dialog
      ref={ref}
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
