import { useEffect, useRef, type ReactNode } from "react";

// Native <dialog>: focus is trapped, Escape closes, focus returns to the opener. The safe choice is first and focused.
export function ConfirmDialog({ title, children, onClose }: { title: string; children: ReactNode; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dlg = ref.current;
    if (!dlg) return;
    dlg.showModal();
    dlg.querySelector<HTMLElement>("[data-autofocus]")?.focus();
  }, []);
  return (
    <dialog
      ref={ref}
      onClose={onClose}
      aria-labelledby="dlg-title"
      className="mx-auto mb-4 mt-auto w-[min(32.5rem,calc(100%-2rem))] lg:my-auto rounded-[1.25rem] border-[1.5px] border-border bg-card p-5 text-text shadow-panel backdrop:bg-black/60"
    >
      <h2 id="dlg-title" className="text-xl font-bold text-label">{title}</h2>
      {children}
    </dialog>
  );
}
