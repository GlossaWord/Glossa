import { Injectable } from '@nestjs/common';
import { TrackMode } from '../lessons/domain/lesson-progression.service';
import { LessonDto, LessonsService } from '../lessons/lessons.service';
import { PrismaService } from '../prisma/prisma.service';
import { QuizGenerator, QuizQuestionOutput } from './domain/quiz-generator';

@Injectable()
export class QuizService {
  private readonly generator = new QuizGenerator();

  constructor(
    private readonly prisma: PrismaService,
    private readonly lessonsService: LessonsService,
  ) {}

  public async getQuiz(
    userId: string,
    mode: TrackMode,
    lessonNumber: number,
  ): Promise<{
    lesson: LessonDto;
    questions: QuizQuestionOutput[];
    attempt: string;
  }> {
    const { id, dto } = await this.lessonsService.getLessonOrThrow(
      userId,
      mode,
      lessonNumber,
    );

    const rows = await this.prisma.lessonWord.findMany({
      where: { lessonId: id },
      orderBy: { orderIndex: 'asc' },
      include: {
        word: {
          select: {
            id: true,
            word: true,
            definition: true,
            partOfSpeech: true,
            synonyms: true,
          },
        },
      },
    });

    const words = rows.map((r) => r.word);
    const questions = this.generator.generate(words);
    const attempt = await this.lessonsService.issueAttempt(
      userId,
      mode,
      lessonNumber,
      questions.length,
    );
    return { lesson: dto, questions, attempt };
  }
}
