import { JwtService } from '@nestjs/jwt';
import { jwtSecret } from '../auth/jwt-secret';
import { LessonProgressionService } from './domain/lesson-progression.service';
import { LessonsService } from './lessons.service';

describe('LessonsService quiz attempts', () => {
  const jwt = new JwtService();
  const service = new LessonsService({} as never, jwt, new LessonProgressionService());

  it('signs quiz proofs with a key access-token verifiers do not trust', async () => {
    const proof = await service.issueAttempt('user-1', 'easy', 1, 20);
    await expect(jwt.verifyAsync(proof, { secret: jwtSecret() })).rejects.toThrow();
  });
});
