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

  it('computes Practice Easy lessons as union of completed Easy and completed Hard halves without duplicates', () => {
    const result = service.getAvailablePracticeEasyLessons([1, 4], [1, 2]);
    expect(result).toEqual([1, 2, 3, 4]);
  });

  it('has no Hard-track cap: Hard 26 opens Easy 51 and 52', () => {
    expect(service.getAvailablePracticeEasyLessons([], [26])).toEqual([51, 52]);
  });
});
