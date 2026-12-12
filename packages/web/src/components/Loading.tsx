import { usePrefs } from "../prefs";

// Dims the page and shows a spinner; inline mode scopes loading to a Settings tab body.
export function Loading({ inline = false }: { inline?: boolean }) {
  const { t } = usePrefs();
  if (inline) {
    return (
      <div role="status" aria-busy="true" aria-label={t("loading")} className="flex justify-center py-16">
        <span aria-hidden="true" className="size-10 animate-spin rounded-full border-4 border-accent border-r-transparent [animation-duration:0.8s]" />
      </div>
    );
  }
  return (
    <div role="status" aria-busy="true" aria-label={t("loading")} className="fixed inset-0 z-30 grid place-items-center bg-black/55">
      <span aria-hidden="true" className="size-12 animate-spin rounded-full border-[5px] border-white border-r-transparent [animation-duration:0.8s]" />
    </div>
  );
}
