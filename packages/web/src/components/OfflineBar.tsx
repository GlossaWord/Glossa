import { useSyncExternalStore } from "react";
import { Spinner } from "./Spinner";
import { usePrefs } from "../prefs";

const subscribe = (cb: () => void) => {
  window.addEventListener("online", cb);
  window.addEventListener("offline", cb);
  return () => {
    window.removeEventListener("online", cb);
    window.removeEventListener("offline", cb);
  };
};

// Shown on top of any screen while the browser reports no connection.
export function OfflineBar() {
  const { t } = usePrefs();
  const online = useSyncExternalStore(subscribe, () => navigator.onLine);
  if (online) return null;
  return (
    <div role="status" className="sticky top-0 z-50 flex items-center justify-center gap-2.5 border-b-[1.5px] border-border bg-card px-4 py-2.5 text-sm font-semibold text-label">
      <Spinner />
      {t("offline")}
    </div>
  );
}
