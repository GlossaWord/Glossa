import { httpApi, withRequestContext } from "./http";
import { clearPendingQuiz, quizPendingKey, writePendingQuiz } from "./session";
import { ApiError, type Mode } from "./types";

export type QuizSaveOutcome =
  | { ok: true; next: { mode: Mode; number: number } | null }
  | { ok: false; rejected?: boolean }; // rejected: the server refuses this attempt for good (e.g. its proof expired)

const inFlight = new Map<string, { attemptId: string; p: Promise<QuizSaveOutcome> }>();

export function getInFlightQuizSave(email: string, mode: Mode, num: number): Promise<QuizSaveOutcome> | undefined {
  if (!email) return undefined;
  return inFlight.get(quizPendingKey(email, mode, num))?.p;
}

export function submitQuizAttempt(params: {
  email: string;
  token: string | null;
  mode: Mode;
  number: number;
  hearts: number;
  attemptId: string;
  serverAttempt: string;
  ownsNavigation: () => boolean;
}): Promise<QuizSaveOutcome> {
  const { email, token, mode, number, hearts, attemptId, serverAttempt, ownsNavigation } = params;
  const key = email ? quizPendingKey(email, mode, number) : `${mode}:${number}`;
  const existing = inFlight.get(key);
  // Share a save only with the same attempt; a different attempt must be sent on its own.
  if (existing?.attemptId === attemptId) return existing.p;

  // Without a persisted record an expiry redirect would lose the result, so keep the in-place retry instead.
  const persisted = email && serverAttempt ? writePendingQuiz({ email: email.toLowerCase(), mode, number, hearts, attemptId, serverAttempt }) : false;

  const p: Promise<QuizSaveOutcome> = withRequestContext(
    { expectedToken: token, ownsNavigation: () => persisted && ownsNavigation() },
    () => httpApi.submitResult(mode, number, hearts, serverAttempt),
  )
    .then(
      (r): QuizSaveOutcome => {
        clearPendingQuiz(email, mode, number, attemptId);
        return { ok: true, next: r.next };
      },
      (err: unknown): QuizSaveOutcome => {
        // A 400 is final unless the server says it is the temporary "too-fast" check, which passes later.
        const rejected = err instanceof ApiError && err.status === 400 && err.data.reason !== "too-fast";
        if (rejected) clearPendingQuiz(email, mode, number, attemptId);
        return { ok: false, rejected };
      },
    )
    .finally(() => {
      if (inFlight.get(key)?.p === p) inFlight.delete(key);
    });

  inFlight.set(key, { attemptId, p });
  return p;
}
