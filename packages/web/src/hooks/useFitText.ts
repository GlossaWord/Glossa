import { useLayoutEffect, useRef } from "react";

// Shrinks the text from `max` px down to `min` px until it fits its box; below `min` the box scrolls.
export function useFitText<T extends HTMLElement>(text: string, max = 22, min = 12) {
  const ref = useRef<T>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fit = () => {
      let size = max;
      el.style.fontSize = `${size}px`;
      while (size > min && el.scrollHeight > el.clientHeight) {
        size -= 1;
        el.style.fontSize = `${size}px`;
      }
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, [text, max, min]);
  return ref;
}
