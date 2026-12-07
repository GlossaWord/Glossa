import { Module } from '@nestjs/common';
import { AuthModule } from './auth/auth.module';
import { HealthController } from './health/health.controller';
import { LessonsModule } from './lessons/lessons.module';
import { PracticeModule } from './practice/practice.module';
import { PrismaModule } from './prisma/prisma.module';
import { QuizModule } from './quiz/quiz.module';
import { SettingsModule } from './settings/settings.module';
import { SupportModule } from './support/support.module';
import { VocabularyModule } from './vocabulary/vocabulary.module';

@Module({
  imports: [
    PrismaModule,
    AuthModule,
    LessonsModule,
    QuizModule,
    VocabularyModule,
    PracticeModule,
    SettingsModule,
    SupportModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
