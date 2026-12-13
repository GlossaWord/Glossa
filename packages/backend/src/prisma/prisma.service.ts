import {
  Injectable,
  OnModuleDestroy,
  OnModuleInit,
  ServiceUnavailableException,
} from '@nestjs/common';
import { Prisma, PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  async onModuleInit(): Promise<void> {
    await this.$connect();
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }

  /** Serializes check-then-write sections per user inside a transaction. */
  async lockUser(
    tx: Prisma.TransactionClient,
    scope: 'support' | 'vocabulary',
    userId: string,
  ): Promise<void> {
    // Bounded wait: a stuck lock holder must fail requests, not pin their connections.
    await tx.$executeRaw`SET LOCAL lock_timeout = '3s'`;
    // Separate namespaces so one feature's pending write never blocks another's.
    const key = `${scope}:${userId}`;
    try {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${key}))`;
      // The bound is for this wait only; later statements keep the normal timeout.
      await tx.$executeRaw`SET LOCAL lock_timeout TO DEFAULT`;
    } catch (err) {
      // Only lock_not_available (SQLSTATE 55P03) is contention; anything else is a real fault.
      if ((err as { meta?: { code?: string } }).meta?.code === '55P03') {
        throw new ServiceUnavailableException({ message: 'Busy, try again', reason: 'busy' });
      }
      throw err;
    }
  }
}
