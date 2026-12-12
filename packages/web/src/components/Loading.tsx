import { usePrefs } from "../prefs";

// Dims the page and shows a spinner; the veil also blocks taps while data loads.
export function Loading() {
  const { t } = usePrefs();
  return (
    <div role="status" aria-busy="true" aria-label={t("loading")} className="fixed inset-0 z-30 grid place-items-center bg-black/55">
      <span aria-hidden="true" className="size-12 animate-spin rounded-full border-[5px] border-white border-r-transparent [animation-duration:0.8s]" />
    </div>
  );
}
