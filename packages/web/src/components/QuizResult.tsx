import { useNavigate } from "react-router-dom";
import { Banner } from "./Banner";
import { Button } from "./Button";
import { Hearts } from "./Hearts";
import { Icon } from "./Icon";
import { usePrefs } from "../prefs";
import type { Mode } from "../api";

export type Outcome =
  | { kind: "completed"; hearts: number; next: { mode: Mode; number: number } | null; saveFailed: boolean; saveRejected?: boolean }
  | { kind: "hearts" }
  | { kind: "timeout" };

type Props = { outcome: Outcome; mode: Mode; number: number; onRetry: () => void; onResave: () => void };

// Completed / Wasted screens. Wasted says progress was discarded; Retry is primary.
export function QuizResult({ outcome, mode, number, onRetry, onResave }: Props) {
  const { t } = usePrefs();
  const go = useNavigate();
  const name = (m: Mode, n: number) => `${t(m)} ${n}`;
  const back = () => go(`/quiz?mode=${mode}`);
  const done = outcome.kind === "completed";

  const icon = done ? "check" : outcome.kind === "timeout" ? "clock" : "heart-outline";
  const tone = done ? "text-success" : "text-error";
  const title = done ? t("lessonCompleted") : outcome.kind === "timeout" ? t("timeUp") : t("outOfHearts");
  const body = done
    ? outcome.next
      ? t("completedNext", { lesson: name(mode, number), next: name(outcome.next.mode, outcome.next.number) })
      : t("completedPlain", { lesson: name(mode, number) })
    : outcome.kind === "timeout"
      ? t("timeUpBody")
      : t("outOfHeartsBody");

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-[40rem] flex-col items-center px-4 pb-8 pt-16 text-center">
      <span className={`flex size-24 items-center justify-center rounded-full border-[3px] border-current ${tone}`}>
        <Icon name={icon} size={44} />
      </span>
      <h1 className="mt-6 text-3xl font-extrabold text-accent">{title}</h1>
      {done && <div className="mt-4"><Hearts n={outcome.hearts} size={40} onBg /></div>}
      <p className="mt-4 max-w-sm text-text">{body}</p>
      {done && outcome.saveFailed && (
        <div className="mt-4 w-full text-left">
          <Banner title={outcome.saveRejected ? t("saveRejected") : t("saveFailed")}>
            {outcome.saveRejected ? t("saveRejectedHint") : t("saveFailedHint")}
          </Banner>
        </div>
      )}
      <div className="mt-auto flex w-full max-w-sm flex-col gap-3 pt-8">
        {done && outcome.saveFailed ? (
          outcome.saveRejected
            ? <Button variant="primary" onClick={onRetry}>{t("retryLesson")}</Button>
            : <Button variant="primary" onClick={onResave}>{t("retry")}</Button>
        ) : done ? (
          <Button variant="primary" onClick={back}>{t("backToLessons")}</Button>
        ) : (
          <>
            <Button variant="primary" onClick={onRetry}>{t("retryLesson")}</Button>
            <Button onClick={back}>{t("backToLessons")}</Button>
          </>
        )}
      </div>
    </main>
  );
}
