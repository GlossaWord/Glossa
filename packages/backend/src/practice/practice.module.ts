import { Module } from '@nestjs/common';
import { LessonsModule } from '../lessons/lessons.module';
import { LlmGrammarValidator } from './domain/llm-grammar.validator';
import { LocalPrecheckValidator } from './domain/local-precheck.validator';
import { PracticeController } from './practice.controller';
import { PracticeService } from './practice.service';

@Module({
  imports: [LessonsModule],
  controllers: [PracticeController],
  providers: [PracticeService, LocalPrecheckValidator, LlmGrammarValidator],
})
export class PracticeModule {}
