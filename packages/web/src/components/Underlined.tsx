import { Icon } from "./Icon";
import type { SentenceResult } from "../api";

// Sentence with its underline: solid + check when correct, wavy + cross when not. Line style, icon and words carry the meaning, not colour.
export function Underlined({ text, result }: { text: string; result: SentenceResult }) {
  const [a, b] = result.range ?? [0, text.length];
  const line = result.ok
    ? "underline decoration-solid decoration-success-on-card"
    : "underline decoration-wavy decoration-error-on-card";
  return (
    <>
      {text.slice(0, a)}
      <span className={`${line} decoration-2 underline-offset-4 [text-decoration-skip-ink:none]`}>{text.slice(a, b)}</span>
      {text.slice(b)}
    </>
  );
}

export function Verdict({ result }: { result: SentenceResult }) {
  return (
    <p className={`mt-2 flex items-start gap-1.5 text-sm font-medium ${result.ok ? "text-success-on-card" : "text-error-on-card"}`}>
      <span className="mt-0.5 shrink-0"><Icon name={result.ok ? "check" : "close"} size={16} /></span>
      {result.message}
    </p>
  );
}
