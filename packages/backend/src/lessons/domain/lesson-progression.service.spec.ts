import { LessonProgressionService } from './lesson-progression.service';

describe('LessonProgressionService', () => {
  const service = new LessonProgressionService();

  it('computes best_hearts using Math.max(old, new)', () => {
    expect(service.computeBestHearts(null, 2)).toBe(2);
    expect(service.computeBestHearts(2, 1)).toBe(2);
    expect(service.computeBestHearts(2, 3)).toBe(3);
  });

  it('evaluates passing vs failing attempts', () => {
    expect(service.isPassingAttempt(1, false)).toBe(true);
    expect(service.isPassingAttempt(0, false)).toBe(false);
    expect(service.isPassingAttempt(2, true)).toBe(false);
  });

  it('unlocks next lesson within independent Easy and Hard tracks', () => {
    expect(service.getNextLessonInTrack('easy', 1)).toEqual({
      mode: 'easy',
      number: 2,
    });
    expect(service.getNextLessonInTrack('easy', 50)).toBeNull();
    expect(service.getNextLessonInTrack('hard', 1)).toEqual({
      mode: 'hard',
      number: 2,
    });
    expect(service.getNextLessonInTrack('hard', 25)).toBeNull();
  });

  it('computes Practice Easy lessons as union of completed Easy and completed Hard halves without duplicates', () => {
    const result = service.getAvailablePracticeEasyLessons([1, 4], [1, 2]);
    expect(result).toEqual([1, 2, 3, 4]);
  });
});
