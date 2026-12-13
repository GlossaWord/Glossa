import { ServiceUnavailableException } from '@nestjs/common';
import { PrismaService } from './prisma.service';

describe('PrismaService.lockUser', () => {
  const service = Object.create(PrismaService.prototype) as PrismaService;
  const txFailingWith = (err: unknown) => {
    let calls = 0;
    // First statement (SET LOCAL lock_timeout) succeeds; the lock itself fails.
    return { $executeRaw: () => (calls++ === 0 ? Promise.resolve(0) : Promise.reject(err)) } as never;
  };

  it('maps lock_not_available (55P03) to a retryable busy 503', async () => {
    await expect(service.lockUser(txFailingWith({ meta: { code: '55P03' } }), 'support', 'u')).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
  });

  it('rethrows any other database error unchanged', async () => {
    const err = new Error('connection reset');
    await expect(service.lockUser(txFailingWith(err), 'support', 'u')).rejects.toBe(err);
  });
});
