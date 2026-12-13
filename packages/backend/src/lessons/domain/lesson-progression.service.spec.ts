import { LessonProgressionService } from './lesson-progression.service';

describe('LessonProgressionService', () => {
  const service = new LessonProgressionService();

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
