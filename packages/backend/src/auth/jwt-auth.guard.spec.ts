import { ExecutionContext, ServiceUnavailableException, UnauthorizedException } from '@nestjs/common';
import { JwtAuthGuard } from './jwt-auth.guard';

function ctx(req: object): ExecutionContext {
  return { switchToHttp: () => ({ getRequest: () => req }) } as ExecutionContext;
}

function guard(payload: object | Error, user: object | null | Error) {
  const jwt = {
    verifyAsync: () => (payload instanceof Error ? Promise.reject(payload) : Promise.resolve(payload)),
  };
  const prisma = {
    user: {
      findUnique: () => (user instanceof Error ? Promise.reject(user) : Promise.resolve(user)),
    },
  };
  return new JwtAuthGuard(jwt as never, prisma as never);
}

const req = () => ({ headers: { authorization: 'Bearer t' } });

describe('JwtAuthGuard', () => {
  it('accepts access tokens, including ones issued before purposes existed', async () => {
    await expect(guard({ sub: 'u', typ: 'access' }, { isModerator: false }).canActivate(ctx(req()))).resolves.toBe(true);
    await expect(guard({ sub: 'u' }, { isModerator: false }).canActivate(ctx(req()))).resolves.toBe(true);
  });

  it('rejects quiz-attempt tokens', async () => {
    await expect(
      guard({ sub: 'u', typ: 'quiz-attempt' }, { isModerator: false }).canActivate(ctx(req())),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('takes the moderator role from the database, not the token', async () => {
    const r = req() as { headers: object; user?: { isModerator: boolean } };
    await guard({ sub: 'u', isModerator: true }, { isModerator: false }).canActivate(ctx(r));
    expect(r.user?.isModerator).toBe(false);
  });

  it('denies unknown users but reports database faults as 503', async () => {
    await expect(guard({ sub: 'u' }, null).canActivate(ctx(req()))).rejects.toBeInstanceOf(UnauthorizedException);
    await expect(guard({ sub: 'u' }, new Error('db down')).canActivate(ctx(req()))).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
  });
});
