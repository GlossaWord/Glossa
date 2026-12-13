import { Module } from '@nestjs/common';
import { LessonProgressionService } from './domain/lesson-progression.service';
import { LessonsController } from './lessons.controller';
import { LessonsService } from './lessons.service';

@Module({
  controllers: [LessonsController],
  providers: [LessonsService, LessonProgressionService],
  exports: [LessonsService, LessonProgressionService],
})
export class LessonsModule {}
