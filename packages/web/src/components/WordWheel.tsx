import { useLayoutEffect, useRef, useState } from "react";
import { usePrefs } from "../prefs";

// Horizontal wheel: the chosen word is a raised card-coloured pill, exactly centred; neighbours fade out.
export function WordWheel({ words, index, onPick, disabled }: { words: string[]; index: number; onPick: (i: number) => void; disabled?: boolean }) {
  const { t } = usePrefs();
  const box = useRef<HTMLDivElement>(null);
  const items = useRef<(HTMLButtonElement | null)[]>([]);
  const [shift, setShift] = useState(0);

  useLayoutEffect(() => {
    const center = () => {
      const el = items.current[index];
      if (el && box.current) setShift(box.current.clientWidth / 2 - (el.offsetLeft + el.offsetWidth / 2));
    };
    center();
    const ro = new ResizeObserver(center);
    if (box.current) ro.observe(box.current);
    return () => ro.disconnect();
  }, [index, words]);

  return (
    <div ref={box} role="group" aria-label={t("wordWheel")} className="relative overflow-hidden py-2">
      <div className="flex w-max items-center gap-1 transition-transform duration-200 ease-out" style={{ transform: `translateX(${shift}px)` }}>
        {words.map((w, i) => {
          const d = Math.abs(i - index);
          return (
            <button
              key={w}
              type="button"
              ref={(el) => { items.current[i] = el; }}
              disabled={disabled}
              aria-current={i === index}
              tabIndex={d > 2 ? -1 : 0}
              onClick={() => onPick(i)}
              style={{ opacity: d === 0 ? 1 : d === 1 ? 0.75 : d === 2 ? 0.5 : 0.2 }}
              className={
                d === 0
                  ? "rounded-full border-[1.5px] border-border bg-card px-5 py-2 text-lg font-bold text-label shadow-raised-card"
                  : "rounded-full px-3 py-2 text-base text-text-muted"
              }
            >
              {w}
            </button>
          );
        })}
      </div>
    </div>
  );
}
