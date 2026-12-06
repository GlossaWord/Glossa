import { Icon } from "./Icon";
import { usePrefs } from "../prefs";

export function Hearts({ n, size = 20, onBg = false }: { n: number; size?: number; onBg?: boolean }) {
  const { t, heartColor } = usePrefs();
  return (
    <span role="img" aria-label={t("heartsOf", { n })} className={`inline-flex gap-0.5 ${heartColor === "gold" ? "text-heart-gold" : onBg ? "text-heart" : "text-heart-on-card"}`}>
      {[1, 2, 3].map((i) => (
        <Icon key={i} name={i <= n ? "heart" : "heart-outline"} size={size} />
      ))}
    </span>
  );
}
