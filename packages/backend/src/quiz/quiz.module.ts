import { Module } from '@nestjs/common';
import { LessonsModule } from '../lessons/lessons.module';
import { QuizGenerator } from './domain/quiz-generator';
import { QuizController } from './quiz.controller';
import { QuizService } from './quiz.service';

@Module({
  imports: [LessonsModule],
  controllers: [QuizController],
  providers: [QuizService, QuizGenerator],
})
export class QuizModule {}
