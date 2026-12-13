import {
  Controller,
  Get,
  Param,
  ParseIntPipe,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../auth/current-user.decorator';
import { AuthPayload, JwtAuthGuard } from '../auth/jwt-auth.guard';
import { LessonDto, LessonsService } from '../lessons/lessons.service';
import { QuizQuestionOutput } from './domain/quiz-generator';
import { QuizService } from './quiz.service';

@ApiTags('quiz')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('lessons')
export class QuizController {
  constructor(
    private readonly quizService: QuizService,
    private readonly lessonsService: LessonsService,
  ) {}

  @Get(':mode/:number/quiz')
  public async getQuiz(
    @CurrentUser() user: AuthPayload,
    @Param('mode') modeRaw: string,
    @Param('number', ParseIntPipe) number: number,
  ): Promise<{
    lesson: LessonDto;
    questions: QuizQuestionOutput[];
    attempt: string;
  }> {
    const mode = this.lessonsService.parseMode(modeRaw);
    return this.quizService.getQuiz(user.sub, mode, number);
  }
}
