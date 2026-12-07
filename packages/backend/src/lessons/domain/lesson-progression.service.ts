export type TrackMode = 'easy' | 'hard';

export class LessonProgressionService {
  public static readonly MAX_EASY = 50;
  public static readonly MAX_HARD = 25;

  public computeBestHearts(
    previousBest: number | null | undefined,
    heartsLeft: number,
  ): number {
    const prev = previousBest ?? 0;
    const clamped = Math.max(0, Math.min(3, Math.floor(heartsLeft)));
    return Math.max(prev, clamped);
  }

  public isPassingAttempt(heartsLeft: number, timedOut = false): boolean {
    return !timedOut && heartsLeft >= 1;
  }

  public getNextLessonInTrack(
    mode: TrackMode,
    lessonNumber: number,
  ): { mode: TrackMode; number: number } | null {
    const max =
      mode === 'easy'
        ? LessonProgressionService.MAX_EASY
        : LessonProgressionService.MAX_HARD;
    if (lessonNumber >= max) {
      return null;
    }
    return { mode, number: lessonNumber + 1 };
  }

  /**
   * Returns sorted unique Easy lesson numbers available in Practice:
   * completed Easy lessons union the two Easy lessons (2k-1, 2k) inside each completed Hard lesson.
   */
  public getAvailablePracticeEasyLessons(
    completedEasyNumbers: readonly number[],
    completedHardNumbers: readonly number[],
  ): number[] {
    const available = new Set<number>(completedEasyNumbers);
    for (const k of completedHardNumbers) {
      if (k >= 1 && k <= LessonProgressionService.MAX_HARD) {
        available.add(2 * k - 1);
        available.add(2 * k);
      }
    }
    return Array.from(available).sort((a, b) => a - b);
  }
}
