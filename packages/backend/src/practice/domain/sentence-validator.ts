export type UiLang = 'en' | 'uk';

export interface SentenceValidationResult {
  ok: boolean;
  message: string;
  range?: [number, number];
}

export interface SentenceValidationContext {
  word: string;
  sentences: [string, string];
  lang: UiLang;
}

export interface ISentenceValidator {
  validate(
    ctx: SentenceValidationContext,
  ): Promise<[SentenceValidationResult, SentenceValidationResult]>;
}

/** Injection token for the ordered validator chain: cheap checks first, the language model last. */
export const SENTENCE_VALIDATORS = Symbol('SENTENCE_VALIDATORS');
