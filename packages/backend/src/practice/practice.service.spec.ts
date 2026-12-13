import { Test } from '@nestjs/testing';
import { LessonProgressionService } from '../lessons/domain/lesson-progression.service';
import { PrismaService } from '../prisma/prisma.service';
import {
  ISentenceValidator,
  SentenceValidationResult,
} from './domain/sentence-validator';
import { LlmGrammarValidator } from './domain/llm-grammar.validator';
import { LocalPrecheckValidator } from './domain/local-precheck.validator';
import { sentenceValidatorsProvider } from './practice.module';
import { PracticeService } from './practice.service';

type Pair = [SentenceValidationResult, SentenceValidationResult];
const ok: SentenceValidationResult = { ok: true, message: 'ok' };
const bad: SentenceValidationResult = { ok: false, message: 'bad', range: [0, 1] };
const input = { word: 'meanwhile', sentences: ['a b c d', 'e f g h'] as [string, string], lang: 'en' as const };

function fake(result: Pair): ISentenceValidator & { calls: number } {
  const v = {
    calls: 0,
    validate: async () => {
      v.calls += 1;
      return result;
    },
  };
  return v;
}
const service = (validators: ISentenceValidator[]) =>
  new PracticeService({} as PrismaService, {} as LessonProgressionService, validators);

describe('PracticeService.checkSentences', () => {
  it('stops at the first validator that rejects and skips the later ones', async () => {
    const first = fake([ok, bad]);
    const second = fake([ok, ok]);
    const result = await service([first, second]).checkSentences(input);
    expect(result).toEqual([ok, bad]);
    expect(second.calls).toBe(0);
  });

  it('returns the last validator result when every earlier one passes', async () => {
    const first = fake([ok, ok]);
    const last = fake([bad, ok]);
    const result = await service([first, last]).checkSentences(input);
    expect(result).toEqual([bad, ok]);
    expect(first.calls).toBe(1);
    expect(last.calls).toBe(1);
  });

  it('fails loudly when no validators are configured', async () => {
    await expect(service([]).checkSentences(input)).rejects.toThrow('No sentence validators');
  });

  it('is wired by Nest in the module order: local rules first, then the model', async () => {
    const llm = { validate: jest.fn() };
    const moduleRef = await Test.createTestingModule({
      providers: [
        PracticeService,
        LocalPrecheckValidator,
        { provide: LlmGrammarValidator, useValue: llm },
        sentenceValidatorsProvider,
        { provide: PrismaService, useValue: {} },
        { provide: LessonProgressionService, useValue: {} },
      ],
    }).compile();
    const result = await moduleRef
      .get(PracticeService)
      .checkSentences({ word: 'meanwhile', sentences: ['Hi.', 'Hello there my friend today.'], lang: 'en' });
    expect(result[0].ok).toBe(false);
    expect(llm.validate).not.toHaveBeenCalled();
  });
});
