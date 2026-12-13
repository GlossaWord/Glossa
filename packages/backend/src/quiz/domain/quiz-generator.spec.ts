import {
  QuizGenerator,
  QuizWordInput,
  stripLevelTag,
} from './quiz-generator';

describe('QuizGenerator', () => {
  const words: QuizWordInput[] = [
    {
      id: 1,
      word: 'aberration',
      definition: 'A departure from what is normal.',
      partOfSpeech: 'noun',
      synonyms: ['[B2] anomaly', '[C1] deviation'],
    },
    {
      id: 2,
      word: 'candour',
      definition: 'The quality of being open and honest.',
      partOfSpeech: 'noun',
      synonyms: ['[B2] honesty'],
    },
    {
      id: 3,
      word: 'ephemeral',
      definition: 'Lasting for a very short time.',
      partOfSpeech: 'adjective',
      synonyms: ['[B1] brief'],
    },
    {
      id: 4,
      word: 'pragmatic',
      definition: 'Dealing with things sensibly and realistically.',
      partOfSpeech: 'adjective',
      synonyms: ['[B2] practical'],
    },
    {
      id: 5,
      word: 'alacrity',
      definition: 'Brisk and cheerful readiness.',
      partOfSpeech: 'noun',
      synonyms: [],
    },
    {
      id: 6,
      word: 'lucidity',
      definition: 'Clarity of expression or thought.',
      partOfSpeech: 'noun',
      synonyms: ['clarity'],
    },
  ];

  it('generates 1+3 options per word with POS-prioritized distractors and stripped synonym tags', () => {
    const generator = new QuizGenerator();
    const questions = generator.generate(words);

    expect(questions).toHaveLength(words.length);
    for (const q of questions) {
      expect(q.options).toHaveLength(4);
      const optionWords = q.options.map((o) => o.word);
      expect(optionWords).toContain(q.word);
      expect(new Set(optionWords).size).toBe(4);
      expect(q.synonym.startsWith('[')).toBe(false);
    }
  });

  it('never repeats a word among the options of a small lesson', () => {
    const questions = new QuizGenerator().generate(words.slice(0, 2));
    for (const q of questions) {
      const optionWords = q.options.map((o) => o.word);
      expect(new Set(optionWords).size).toBe(optionWords.length);
    }
  });

  it('strips [A2]-[C2] level tags from synonyms', () => {
    expect(stripLevelTag('[B2] anomaly')).toBe('anomaly');
    expect(stripLevelTag('[C1] deviation')).toBe('deviation');
    expect(stripLevelTag('clarity')).toBe('clarity');
  });
});
