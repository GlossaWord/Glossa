export type Mode = "easy" | "hard";

export type Lesson = {
  number: number;
  mode: Mode;
  wordCount: number;
  unlocked: boolean;
  completed: boolean;
  bestHearts: number; // 0 = not completed, 1-3
};

export type QuizOption = { word: string; definition: string };
export type Question = {
  id: number;
  word: string; // the correct answer
  definition: string;
  synonym: string;
  options: QuizOption[]; // 4, shuffled, includes the correct word
};
export type QuizResult = { bestHearts: number; next: { mode: Mode; number: number } | null }; // next = newly unlocked lesson

export type Pos = "v" | "adj" | "n";
export type Card = { id: number; word: string; definition: string; pos?: Pos; synonyms: string[]; translation?: string };

export type PracticeWord = { id: number; word: string };
// Per sentence: ok flag, explanation in the UI language, and the part to underline (whole sentence when absent).
export type SentenceResult = { ok: boolean; message: string; range?: [number, number] };

export type VocabSet = { id: number; number: number; wordCount: number };

export class ApiError extends Error {
  constructor(
    public status: number,
    public data: Record<string, unknown> = {},
  ) {
    super(`HTTP ${status}`);
  }
}

// The contract the screens use. mock.ts implements it until the backend has these endpoints.
export interface Api {
  login(email: string, password: string): Promise<{ token: string }>;
  register(email: string, password: string): Promise<{ token: string }>;
  lessons(mode: Mode): Promise<Lesson[]>;
  lesson(mode: Mode, number: number): Promise<Lesson>; // 403 with { prerequisite } when locked
  quiz(mode: Mode, number: number): Promise<{ lesson: Lesson; questions: Question[] }>; // 403 when locked
  submitResult(mode: Mode, number: number, hearts: number): Promise<QuizResult>; // best_hearts = max(old, new)
  vocabularySets(): Promise<{ sets: VocabSet[]; ownSets: number }>;
  vocabularySet(id: number): Promise<{ number: number; cards: Card[] }>; // 404 when there is no such set
  practiceWords(lesson: number): Promise<{ lesson: Lesson; words: PracticeWord[] }>; // 403 when not available for practice
  checkSentences(word: string, sentences: [string, string], lang: "en" | "uk"): Promise<[SentenceResult, SentenceResult]>; // 504 timeout, 429 daily limit
  practiceLessons(): Promise<Lesson[]>;
}
