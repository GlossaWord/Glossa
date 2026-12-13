import { ForbiddenException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { LessonMode, LessonStatus } from '@prisma/client';
import { LessonProgressionService } from '../lessons/domain/lesson-progression.service';
import { LessonDto } from '../lessons/lessons.service';
import { PrismaService } from '../prisma/prisma.service';
import {
  ISentenceValidator,
  SENTENCE_VALIDATORS,
  SentenceValidationResult,
  UiLang,
} from './domain/sentence-validator';

@Injectable()
export class PracticeService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly progression: LessonProgressionService,
    @Inject(SENTENCE_VALIDATORS)
    private readonly validators: readonly ISentenceValidator[],
  ) {}

  public async listAvailableLessons(userId: string): Promise<LessonDto[]> {
    const availableNumbers = await this.getAvailableEasyNumbers(userId);
    if (availableNumbers.length === 0) {
      return [];
    }

    const lessons = await this.prisma.lesson.findMany({
      where: {
        languageCode: 'en',
        level: 'C1',
        mode: LessonMode.EASY,
        lessonNumber: { in: availableNumbers },
      },
      orderBy: { lessonNumber: 'asc' },
      include: {
        _count: { select: { lessonWords: true } },
        lessonProgress: { where: { userId } },
      },
    });

    return lessons.map((l) => ({
      number: l.lessonNumber,
      mode: 'easy',
      wordCount: l._count.lessonWords,
      unlocked: true,
      completed: l.lessonProgress[0]?.status === LessonStatus.COMPLETED,
      bestHearts: l.lessonProgress[0]?.bestHearts ?? 0,
    }));
  }

  public async getLessonWords(
    userId: string,
    lessonNumber: number,
  ): Promise<{ lesson: LessonDto; words: { id: number; word: string }[] }> {
    const available = await this.getAvailableEasyNumbers(userId);
    if (!available.includes(lessonNumber)) {
      throw new ForbiddenException('Lesson is not available for practice');
    }

    const lesson = await this.prisma.lesson.findUnique({
      where: {
        languageCode_level_lessonNumber_mode: {
          languageCode: 'en',
          level: 'C1',
          lessonNumber,
          mode: LessonMode.EASY,
        },
      },
      include: {
        lessonProgress: { where: { userId } },
        lessonWords: {
          orderBy: { orderIndex: 'asc' },
          include: { word: { select: { id: true, word: true } } },
        },
      },
    });

    if (!lesson) {
      throw new NotFoundException('Practice lesson not found');
    }

    return {
      lesson: {
        number: lesson.lessonNumber,
        mode: 'easy',
        wordCount: lesson.lessonWords.length,
        unlocked: true,
        completed: lesson.lessonProgress[0]?.status === LessonStatus.COMPLETED,
        bestHearts: lesson.lessonProgress[0]?.bestHearts ?? 0,
      },
      words: lesson.lessonWords.map((lw) => lw.word),
    };
  }

  public async checkSentences(input: {
    word: string;
    sentences: [string, string];
    lang: UiLang;
  }): Promise<[SentenceValidationResult, SentenceValidationResult]> {
    // Validators run in order; the first one that rejects a sentence ends the chain, so later (costlier) ones are skipped.
    let result: [SentenceValidationResult, SentenceValidationResult] | undefined;
    for (const validator of this.validators) {
      result = await validator.validate(input);
      if (!result[0].ok || !result[1].ok) {
        return result;
      }
    }
    if (!result) {
      throw new Error('No sentence validators are configured');
    }
    return result;
  }

  private async getAvailableEasyNumbers(userId: string): Promise<number[]> {
    const completed = await this.prisma.lessonProgress.findMany({
      where: { userId, status: LessonStatus.COMPLETED },
      include: {
        lesson: { select: { mode: true, lessonNumber: true } },
      },
    });

    const completedEasy = completed
      .filter((p) => p.lesson.mode === LessonMode.EASY)
      .map((p) => p.lesson.lessonNumber);
    const completedHard = completed
      .filter((p) => p.lesson.mode === LessonMode.HARD)
      .map((p) => p.lesson.lessonNumber);

    return this.progression.getAvailablePracticeEasyLessons(
      completedEasy,
      completedHard,
    );
  }
}
