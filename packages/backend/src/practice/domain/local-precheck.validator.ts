import {
  ISentenceValidator,
  SentenceValidationContext,
  SentenceValidationResult,
  UiLang,
} from './sentence-validator';

const MIN_WORDS = 4;

const MESSAGES: Record<
  UiLang,
  { empty: string; tooShort: string; duplicate: string; ok: string }
> = {
  en: {
    empty: 'Please write a sentence before checking.',
    tooShort: `Write at least ${MIN_WORDS} words in each sentence.`,
    duplicate: 'The two sentences must be different.',
    ok: 'Passed local check.',
  },
  uk: {
    empty: 'Напишіть речення перед перевіркою.',
    tooShort: `Напишіть щонайменше ${MIN_WORDS} слова в кожному реченні.`,
    duplicate: 'Обидва речення мають бути різними.',
    ok: 'Локальну перевірку пройдено.',
  },
};

export class LocalPrecheckValidator implements ISentenceValidator {
  public async validate(
    ctx: SentenceValidationContext,
  ): Promise<[SentenceValidationResult, SentenceValidationResult]> {
    const msg = MESSAGES[ctx.lang];
    const s1 = ctx.sentences[0].trim();
    const s2 = ctx.sentences[1].trim();

    const r1 = this.checkSingle(s1, msg);
    const r2 = this.checkSingle(s2, msg);

    if (r1.ok && r2.ok && s1.toLowerCase() === s2.toLowerCase()) {
      return [
        r1,
        { ok: false, message: msg.duplicate, range: [0, s2.length] },
      ];
    }

    return [r1, r2];
  }

  private checkSingle(
    sentence: string,
    msg: (typeof MESSAGES)['en'],
  ): SentenceValidationResult {
    if (sentence.length === 0) {
      return { ok: false, message: msg.empty };
    }
    const words = sentence.split(/\s+/).filter(Boolean);
    if (words.length < MIN_WORDS) {
      return {
        ok: false,
        message: msg.tooShort,
        range: [0, sentence.length],
      };
    }
    return { ok: true, message: msg.ok };
  }
}
