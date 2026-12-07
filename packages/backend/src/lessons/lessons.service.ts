import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { LessonMode, LessonStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import {
  LessonProgressionService,
  TrackMode,
} from './domain/lesson-progression.service';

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

  constructor(private readonly prisma: PrismaService) {}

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

    const bestHearts = this.progression.computeBestHearts(
      dto.bestHearts,
      input.hearts,
    );
    const next = this.progression.getNextLessonInTrack(
      input.mode,
      input.lessonNumber,
    );

    await this.prisma.$transaction(async (tx) => {
      await tx.lessonProgress.upsert({
        where: {
          userId_lessonId: { userId: input.userId, lessonId: id },
        },
        update: {
          status: LessonStatus.COMPLETED,
          bestHearts,
          completedAt: new Date(),
        },
        create: {
          userId: input.userId,
          lessonId: id,
          status: LessonStatus.COMPLETED,
          bestHearts,
          completedAt: new Date(),
        },
      });

      if (next) {
        const nextMode =
          next.mode === 'easy' ? LessonMode.EASY : LessonMode.HARD;
        const nextLesson = await tx.lesson.findUnique({
          where: {
            languageCode_level_lessonNumber_mode: {
              languageCode: 'en',
              level: 'C1',
              lessonNumber: next.number,
              mode: nextMode,
            },
          },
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
      }
    });

    return { bestHearts, next };
  }
}
