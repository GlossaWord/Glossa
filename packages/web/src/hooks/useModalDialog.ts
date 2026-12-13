import { useLayoutEffect, type RefObject } from "react";

// Opens the dialog modally and, when it unmounts without a native close, closes it and returns focus to the opener.
export function useModalDialog(ref: RefObject<HTMLDialogElement | null>, enabled = true) {
  useLayoutEffect(() => {
    const dlg = ref.current;
    if (!enabled || !dlg) return;
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    if (!dlg.open) dlg.showModal();
    return () => {
      if (dlg.open) dlg.close();
      opener?.focus();
    };
  }, [ref, enabled]);
}
