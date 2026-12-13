import { Module } from '@nestjs/common';
import { LessonsModule } from '../lessons/lessons.module';
import { LlmGrammarValidator } from './domain/llm-grammar.validator';
import { LocalPrecheckValidator } from './domain/local-precheck.validator';
import { SENTENCE_VALIDATORS } from './domain/sentence-validator';
import { PracticeController } from './practice.controller';
import { PracticeService } from './practice.service';

/** Validation chain in order: cheap local rules first, the language model last. */
export const sentenceValidatorsProvider = {
  provide: SENTENCE_VALIDATORS,
  useFactory: (precheck: LocalPrecheckValidator, llm: LlmGrammarValidator) => [precheck, llm],
  inject: [LocalPrecheckValidator, LlmGrammarValidator],
};

@Module({
  imports: [LessonsModule],
  controllers: [PracticeController],
  providers: [
    PracticeService,
    LocalPrecheckValidator,
    LlmGrammarValidator,
    sentenceValidatorsProvider,
  ],
})
export class PracticeModule {}
