import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { LessonMode, LessonStatus } from '@prisma/client';
import { createHmac } from 'node:crypto';
import { jwtSecret } from '../auth/jwt-secret';
import { PrismaService } from '../prisma/prisma.service';
import {
  LessonProgressionService,
  TrackMode,
} from './domain/lesson-progression.service';

// A passing result needs a quiz attempt issued at least this long ago per word, so results cannot be posted blind.
// shortcut: the proof is reusable for its 24 h lifetime and does not cover the score, so it only slows scripted
// unlocking down; make it single-use (store its jti) and score answers on the server if cheating matters.
const MIN_SECONDS_PER_WORD = 0.5;

// Quiz proofs use a key derived from the access secret, so no access-token verifier (including an older
// backend during rollback) can ever accept one as a bearer credential.
const quizSecret = (): string =>
  createHmac('sha256', jwtSecret()).update('glossa:quiz-attempt').digest('hex');

export interface LessonDto {
  number: number;
  mode: TrackMode;
  wordCount: number;
  unlocked: boolean;
  completed: boolean;
  bestHearts: number;
}

@Injectable()
export class LessonsService {
  private readonly progression = new LessonProgressionService();

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
  ) {}

  public async issueAttempt(
    userId: string,
    mode: TrackMode,
    lessonNumber: number,
    wordCount: number,
  ): Promise<string> {
    return this.jwt.signAsync(
      { sub: userId, mode, n: lessonNumber, w: wordCount, typ: 'quiz-attempt' },
      { secret: quizSecret(), expiresIn: '24h' },
    );
  }

  private async verifyAttempt(
    attempt: string | undefined,
    userId: string,
    mode: TrackMode,
    lessonNumber: number,
  ): Promise<void> {
    if (!attempt) {
      throw new BadRequestException({ message: 'Quiz attempt is required', reason: 'attempt-invalid' });
    }
    let p: { sub: string; mode: string; n: number; w: number; typ: string; iat: number };
    try {
      p = await this.jwt.verifyAsync(attempt, { secret: quizSecret() });
    } catch {
      throw new BadRequestException({ message: 'Quiz attempt is invalid or expired', reason: 'attempt-invalid' });
    }
    if (
      p.typ !== 'quiz-attempt' ||
      p.sub !== userId ||
      p.mode !== mode ||
      p.n !== lessonNumber
    ) {
      throw new BadRequestException({ message: 'Quiz attempt does not match this lesson', reason: 'attempt-invalid' });
    }
    // iat has one-second resolution, hence the +1.
    if (Date.now() / 1000 - p.iat + 1 < p.w * MIN_SECONDS_PER_WORD) {
      // Temporary: the same proof passes once enough time has elapsed.
      throw new BadRequestException({ message: 'Quiz was completed too quickly', reason: 'too-fast' });
    }
  }

  public parseMode(raw: string): TrackMode {
    const lower = raw.toLowerCase();
    if (lower !== 'easy' && lower !== 'hard') {
      throw new BadRequestException('mode must be easy or hard');
    }
    return lower;
  }

  public async listLessons(
    userId: string,
    mode: TrackMode,
  ): Promise<LessonDto[]> {
    const prismaMode = mode === 'easy' ? LessonMode.EASY : LessonMode.HARD;
    const lessons = await this.prisma.lesson.findMany({
      where: { languageCode: 'en', level: 'C1', mode: prismaMode },
      orderBy: { lessonNumber: 'asc' },
      include: {
        _count: { select: { lessonWords: true } },
        lessonProgress: { where: { userId } },
      },
    });

    return lessons.map((l) => {
      const progress = l.lessonProgress[0];
      const status =
        progress?.status ??
        (l.lessonNumber === 1 ? LessonStatus.UNLOCKED : LessonStatus.LOCKED);
      return {
        number: l.lessonNumber,
        mode,
        wordCount: l._count.lessonWords,
        unlocked: status !== LessonStatus.LOCKED,
        completed: status === LessonStatus.COMPLETED,
        bestHearts: progress?.bestHearts ?? 0,
      };
    });
  }

  public async getLessonOrThrow(
    userId: string,
    mode: TrackMode,
    lessonNumber: number,
  ): Promise<{ id: number; dto: LessonDto }> {
    const prismaMode = mode === 'easy' ? LessonMode.EASY : LessonMode.HARD;
    const lesson = await this.prisma.lesson.findUnique({
      where: {
        languageCode_level_lessonNumber_mode: {
          languageCode: 'en',
          level: 'C1',
          lessonNumber,
          mode: prismaMode,
        },
      },
      include: {
        _count: { select: { lessonWords: true } },
        lessonProgress: { where: { userId } },
      },
    });

    if (!lesson) {
      throw new NotFoundException('Lesson not found');
    }

    const progress = lesson.lessonProgress[0];
    const status =
      progress?.status ??
      (lesson.lessonNumber === 1 ? LessonStatus.UNLOCKED : LessonStatus.LOCKED);

    if (status === LessonStatus.LOCKED) {
      throw new ForbiddenException({
        message: 'Lesson is locked',
        prerequisite: { mode, number: Math.max(1, lessonNumber - 1) },
      });
    }

    return {
      id: lesson.id,
      dto: {
        number: lesson.lessonNumber,
        mode,
        wordCount: lesson._count.lessonWords,
        unlocked: true,
        completed: status === LessonStatus.COMPLETED,
        bestHearts: progress?.bestHearts ?? 0,
      },
    };
  }

  public async submitResult(input: {
    userId: string;
    mode: TrackMode;
    lessonNumber: number;
    hearts: number;
    attempt?: string;
  }): Promise<{
    bestHearts: number;
    next: { mode: TrackMode; number: number } | null;
  }> {
    const { id, dto } = await this.getLessonOrThrow(
      input.userId,
      input.mode,
      input.lessonNumber,
    );

    if (!this.progression.isPassingAttempt(input.hearts)) {
      return { bestHearts: dto.bestHearts, next: null };
    }

    await this.verifyAttempt(
      input.attempt,
      input.userId,
      input.mode,
      input.lessonNumber,
    );

    const prismaMode = input.mode === 'easy' ? LessonMode.EASY : LessonMode.HARD;
    // The next lesson exists only if the data has it; no hard-coded track length.
    const nextLesson = await this.prisma.lesson.findUnique({
      where: {
        languageCode_level_lessonNumber_mode: {
          languageCode: 'en',
          level: 'C1',
          lessonNumber: input.lessonNumber + 1,
          mode: prismaMode,
        },
      },
    });
    const next = nextLesson
      ? { mode: input.mode, number: input.lessonNumber + 1 }
      : null;

    const key = { userId_lessonId: { userId: input.userId, lessonId: id } };
    const bestHearts = await this.prisma.$transaction(async (tx) => {
      await tx.lessonProgress.upsert({
        where: key,
        update: { status: LessonStatus.COMPLETED },
        create: {
          userId: input.userId,
          lessonId: id,
          status: LessonStatus.COMPLETED,
          bestHearts: input.hearts,
          completedAt: new Date(),
        },
      });
      // Conditional updates are atomic, so a replay or a slower request can never lower the best score.
      await tx.lessonProgress.updateMany({
        where: { userId: input.userId, lessonId: id, bestHearts: { lt: input.hearts } },
        data: { bestHearts: input.hearts },
      });
      await tx.lessonProgress.updateMany({
        where: { userId: input.userId, lessonId: id, completedAt: null },
        data: { completedAt: new Date() },
      });

      if (nextLesson) {
        await tx.lessonProgress.upsert({
          where: {
            userId_lessonId: { userId: input.userId, lessonId: nextLesson.id },
          },
          update: {},
          create: {
            userId: input.userId,
            lessonId: nextLesson.id,
            status: LessonStatus.UNLOCKED,
            bestHearts: 0,
          },
        });
      }

      const row = await tx.lessonProgress.findUniqueOrThrow({
        where: key,
        select: { bestHearts: true },
      });
      return row.bestHearts;
    });

    return { bestHearts, next };
  }
}
