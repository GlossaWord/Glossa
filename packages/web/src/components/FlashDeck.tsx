import { useEffect, useRef, useState, type PointerEvent } from "react";
import type { Card } from "../api";
import { useFitText } from "../hooks/useFitText";
import { usePrefs } from "../prefs";
import { Icon } from "./Icon";
import { Screen } from "./Screen";

const MS = 200;
const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

function Back({ card }: { card: Card }) {
  const { t } = usePrefs();
  const def = useFitText<HTMLParagraphElement>(card.definition);
  const synText = card.synonyms.join(", ");
  const syn = useFitText<HTMLParagraphElement>(synText, 16, 11);
  return (
    <div data-card-scroll className="relative flex h-full flex-col overflow-y-auto p-5 text-center">
      <div className="my-auto flex w-full flex-col items-center gap-3 pt-6">
        {card.pos && <span className="inline-flex rounded-full border-[1.5px] border-accent-on-card px-3 py-0.5 text-sm font-semibold text-accent-on-card">{t(`pos${card.pos}`)}</span>}
        <span className="font-display text-[2rem] font-extrabold leading-[2.25rem] text-accent-on-card">{card.word}</span>
        <p ref={def} data-card-scroll className="max-h-[40%] min-h-0 shrink overflow-y-auto rounded-xs px-1 text-[1.375rem] leading-[1.875rem] text-text">{card.definition}</p>
        {card.synonyms.length > 0 && (
          <>
            <span className="text-xs font-semibold uppercase leading-4 tracking-[0.08em] text-text-muted">{t("synonyms")}</span>
            <p ref={syn} data-card-scroll className="max-h-[25%] min-h-0 shrink overflow-y-auto rounded-xs px-1 text-text-muted">{synText}</p>
          </>
        )}
        {card.translation && (
          <>
            <span className="text-xs font-semibold uppercase leading-4 tracking-[0.08em] text-text-muted">{t("ukrainian")}</span>
            <p className="text-2xl font-bold leading-[1.875rem] text-accent-on-card">{card.translation}</p>
          </>
        )}
      </div>
    </div>
  );
}

// Flashcards: tap flips, swipe or arrow keys change the word. Used for C1 sets and, later, own sets.
export function FlashDeck({ title, cards, back }: { title: string; cards: Card[]; back: string }) {
  const { t, minimalism } = usePrefs();
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [dx, setDx] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [cardWidth, setCardWidth] = useState(300);
  const [leaving, setLeaving] = useState<0 | 1 | -1>(0); // -1 leaves to the left (next word)
  const [enter, setEnter] = useState({ key: 0, from: "0%" });
  const drag = useRef<{ x: number; t: number; id: number } | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const busy = useRef(false);
  const card = cards[index];
  const total = cards.length;

  function go(dir: 1 | -1) {
    const to = index + dir;
    if (busy.current || to < 0 || to >= total) { setDx(0); return; }
    busy.current = true;
    setLeaving(dir === 1 ? -1 : 1);
    setTimeout(() => {
      setIndex(to);
      setFlipped(false);
      setLeaving(0);
      setDx(0);
      setEnter((e) => ({ key: e.key + 1, from: dir === 1 ? "40%" : "-40%" }));
      busy.current = false;
    }, MS);
  }

  const goRef = useRef(go);
  useEffect(() => {
    goRef.current = go;
  });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") goRef.current(-1);
      if (e.key === "ArrowRight") goRef.current(1);
      if ((e.key === "ArrowDown" || e.key === "ArrowUp") && flipped && box.current) {
        const scrollers = box.current.querySelectorAll<HTMLElement>("[data-card-scroll]");
        const delta = e.key === "ArrowDown" ? 48 : -48;
        let scrolled = false;
        for (const el of scrollers) {
          const canMove = delta > 0 ? el.scrollTop + el.clientHeight < el.scrollHeight - 1 : el.scrollTop > 0;
          if (canMove) {
            el.scrollBy({ top: delta });
            scrolled = true;
          }
        }
        if (scrolled) e.preventDefault();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [flipped]);

  function down(e: PointerEvent) {
    if (busy.current || (e.target instanceof Element && e.target.closest("button"))) return;
    const el = e.target instanceof HTMLElement ? e.target : null;
    if (el && el.scrollHeight > el.clientHeight && e.clientX >= el.getBoundingClientRect().left + el.clientLeft + el.clientWidth) return;
    setIsDragging(true);
    if (box.current) setCardWidth(box.current.offsetWidth);
    drag.current = { x: e.clientX, t: Date.now(), id: e.pointerId };
  }
  function move(e: PointerEvent) {
    if (!drag.current) return;
    const delta = e.clientX - drag.current.x;
    if (Math.abs(delta) >= 6 && box.current && !box.current.hasPointerCapture(drag.current.id)) {
      box.current.setPointerCapture(drag.current.id);
    }
    setDx(delta);
  }
  function up(e: PointerEvent) {
    const d = drag.current;
    drag.current = null;
    setIsDragging(false);
    if (!d) return;
    const delta = e.clientX - d.x;
    const w = box.current?.offsetWidth ?? 1;
    const fast = Math.abs(delta) / Math.max(1, Date.now() - d.t) > 0.6 && Math.abs(delta) > 20;
    if (Math.abs(delta) < 6) {
      setDx(0);
      setFlipped((f) => !f);
    } else if (Math.abs(delta) > 0.3 * w || fast) go(delta < 0 ? 1 : -1);
    else setDx(0);
  }

  const tilt = reduced() ? 0 : Math.max(-1, Math.min(1, (leaving ? leaving * cardWidth : dx) / cardWidth)) * 7;
  const style = leaving
    ? { transform: reduced() ? "none" : `translateX(${leaving * 120}%) rotate(${leaving * 7}deg)`, opacity: reduced() ? 0 : 1, transition: `transform ${MS}ms ease-out, opacity 100ms` }
    : { transform: `translateX(${dx}px) rotate(${tilt}deg)`, transition: isDragging ? "none" : `transform ${MS}ms ease-out` };

  const arrowBtn = "sr-only lg:not-sr-only lg:flex lg:size-14 lg:shrink-0 lg:items-center lg:justify-center lg:rounded-full lg:border-[1.5px] lg:border-border lg:bg-card lg:text-label lg:disabled:opacity-40 lg:[@media(hover:hover)]:hover:bg-card-hover";

  if (!card)
    return <Screen title={title} back={back}><p className="py-12 text-center text-text-muted">{t("emptySet")}</p></Screen>;

  return (
    <Screen title={title} back={back} wide>
      <div className="mx-auto flex max-w-[52rem] flex-col items-center gap-4 pt-2">
        <div className="flex w-full items-center justify-center gap-6">
          <button type="button" className={arrowBtn} disabled={index === 0} onClick={() => go(-1)}>
            <span className="lg:hidden">{t("prevWord")}</span>
            <span className="hidden lg:inline"><Icon name="back" /><span className="sr-only">{t("prevWord")}</span></span>
          </button>

          <div className="w-full overflow-hidden py-2 lg:w-[42.5rem]">
            <div key={enter.key} className="card-in" style={{ ["--from" as string]: enter.from }}>
              <div
                ref={box}
                onPointerDown={down}
                onPointerMove={move}
                onPointerUp={up}
                onPointerCancel={() => { drag.current = null; setIsDragging(false); setDx(0); }}
                style={{ ...style, touchAction: "pan-y", perspective: "1200px" }}
              >
                <div className="relative block h-[calc(100svh-11rem)] min-h-[24rem] w-full select-none rounded-lg lg:h-[25rem]">
                  <button
                    type="button"
                    aria-label={t("flipCard")}
                    aria-pressed={flipped}
                    onClick={() => setFlipped((f) => !f)}
                    className={`absolute right-2 top-2 z-10 flex size-11 items-center justify-center rounded-md ${flipped ? "text-label" : "text-accent-on-card"}`}
                  >
                    <Icon name="flip" size={22} />
                  </button>
                  <div
                    className="absolute inset-0 transition-transform duration-[250ms] ease-in-out [transform-style:preserve-3d]"
                    style={{ transform: flipped ? "rotateY(180deg)" : "none" }}
                  >
                    <div aria-hidden={flipped} className="absolute inset-0 flex flex-col items-center justify-center gap-4 rounded-lg border-[1.5px] border-border bg-card shadow-panel [backface-visibility:hidden]">
                      <span className="text-xs font-semibold tracking-widest text-text-muted">{t("doYouKnow")}</span>
                      <span className="px-4 font-display text-[2.5rem] font-extrabold leading-[2.875rem] text-accent-on-card">{card.word}</span>
                    </div>
                    <div aria-hidden={!flipped} className="absolute inset-0 rounded-lg border-[1.5px] border-border bg-card shadow-panel [backface-visibility:hidden] [transform:rotateY(180deg)]">
                      <Back card={card} />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <button type="button" className={arrowBtn} disabled={index === total - 1} onClick={() => go(1)}>
            <span className="lg:hidden">{t("nextWord")}</span>
            <span className="hidden lg:inline"><Icon name="chevron-right" /><span className="sr-only">{t("nextWord")}</span></span>
          </button>
        </div>

        <p className="text-sm font-semibold text-text-muted tabular-nums">{index + 1} / {total}</p>

        {!minimalism && (
          <>
            <p aria-hidden="true" className="hidden items-center gap-2 text-sm text-text-muted [@media(pointer:coarse)]:flex">
              <Icon name="swipe-left" size={40} /> {t("swipe")} <Icon name="swipe-right" size={40} />
            </p>
            <p className="hidden text-sm text-text-muted [@media(pointer:fine)]:block">{t("keyHint")}</p>
          </>
        )}
      </div>
    </Screen>
  );
}
