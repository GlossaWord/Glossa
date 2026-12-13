export interface QuizWordInput {
  id: number;
  word: string;
  definition: string;
  partOfSpeech: string;
  synonyms: string[];
}

export interface QuizOptionOutput {
  word: string;
  definition: string;
}

export interface QuizQuestionOutput {
  id: number;
  word: string;
  definition: string;
  synonym: string;
  options: QuizOptionOutput[];
}

export interface IDistractorStrategy {
  pickDistractors(
    target: QuizWordInput,
    pool: readonly QuizWordInput[],
    count: number,
  ): QuizWordInput[];
}

export function shuffleFisherYates<T>(items: readonly T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function stripLevelTag(raw: string): string {
  return raw.replace(/^\[[A-C][12]\]\s*/i, '').trim();
}

export class SamePosRandomDistractorStrategy implements IDistractorStrategy {
  public pickDistractors(
    target: QuizWordInput,
    pool: readonly QuizWordInput[],
    count = 3,
  ): QuizWordInput[] {
    const candidates = pool.filter((w) => w.id !== target.id);
    const samePos = shuffleFisherYates(
      candidates.filter((w) => w.partOfSpeech === target.partOfSpeech),
    );
    const otherPos = shuffleFisherYates(
      candidates.filter((w) => w.partOfSpeech !== target.partOfSpeech),
    );
    return [...samePos, ...otherPos].slice(0, count);
  }
}

export class QuizGenerator {
  constructor(
    private readonly distractorStrategy: IDistractorStrategy = new SamePosRandomDistractorStrategy(),
  ) {}

  public generate(
    lessonWords: readonly QuizWordInput[],
    fallbackPool: readonly QuizWordInput[] = lessonWords,
  ): QuizQuestionOutput[] {
    // Dedupe by id so a small lesson never offers the same word twice as an option.
    const pool =
      lessonWords.length >= 4
        ? lessonWords
        : [...new Map([...lessonWords, ...fallbackPool].map((w) => [w.id, w])).values()];
    const shuffledTargets = shuffleFisherYates(lessonWords);

    return shuffledTargets.map((target) => {
      const distractors = this.distractorStrategy.pickDistractors(
        target,
        pool,
        3,
      );
      const options = shuffleFisherYates([target, ...distractors]).map(
        (item) => ({
          word: item.word,
          definition: item.definition,
        }),
      );
      const primarySynonym =
        target.synonyms.length > 0 ? stripLevelTag(target.synonyms[0]) : '';

      return {
        id: target.id,
        word: target.word,
        definition: target.definition,
        synonym: primarySynonym,
        options,
      };
    });
  }
}
