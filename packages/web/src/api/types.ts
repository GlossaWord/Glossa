export type Mode = "easy" | "hard";

export type Lesson = {
  number: number;
  mode: Mode;
  wordCount: number;
  unlocked: boolean;
  completed: boolean;
  bestHearts: number; // 0 = not completed, 1-3
};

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
  vocabularySets(): Promise<{ sets: VocabSet[]; ownSets: number }>;
  practiceLessons(): Promise<Lesson[]>;
}
