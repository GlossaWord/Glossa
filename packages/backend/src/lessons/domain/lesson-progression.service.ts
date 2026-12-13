export type TrackMode = 'easy' | 'hard';

export class LessonProgressionService {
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
      if (k >= 1) {
        available.add(2 * k - 1);
        available.add(2 * k);
      }
    }
    return Array.from(available).sort((a, b) => a - b);
  }
}
