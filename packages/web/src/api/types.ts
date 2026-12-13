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

export type Pos = "v" | "adj" | "n" | "adv" | "other";
export type Card = { id: number; word: string; definition: string; pos?: Pos; synonyms: string[]; translation?: string };

export type PracticeWord = { id: number; word: string };
// Per sentence: ok flag, explanation in the UI language, and the part to underline (whole sentence when absent).
export type SentenceResult = { ok: boolean; message: string; range?: [number, number] };

export type Me = { email: string; isModerator: boolean };
export type SupportMessage = { id: number; body: string; createdAt: string; status: "waiting" | "answered"; reply?: string; repliedAt?: string };
export type Ticket = { id: number; userLabel: string; body: string; createdAt: string; isSpam: boolean };
export type OwnWord = { id: number; word: string; definition: string; pos?: Pos; synonym?: string };
export type OwnSet = { id: number; name: string; words: OwnWord[] };
export type OwnWordInput = { word: string; definition: string; pos?: Pos; synonym?: string };
export const LIMITS = { sets: 20, words: 40, cardChars: 1000, setName: 30, message: 10000 } as const;

export type VocabSet = { id: number; number: number; wordCount: number };
export type RemoteSettings = {
  theme?: "dark-royal" | "light-aqua";
  fontSize?: "sm" | "md" | "lg";
  heartColor?: "red" | "gold";
  minimalism?: boolean;
  language?: "en" | "uk";
};
export type SettingsResponse = {
  settings: RemoteSettings;
  activeLanguages: { code: string; name: string }[];
};

export class ApiError extends Error {
  constructor(
    public status: number,
    public data: Record<string, unknown> = {},
  ) {
    super(`HTTP ${status}`);
  }
}

// The contract the screens use, implemented by http.ts against the NestJS API.
export interface Api {
  login(email: string, password: string): Promise<{ token: string }>;
  register(email: string, password: string): Promise<{ token: string }>;
  lessons(mode: Mode): Promise<Lesson[]>;
  lesson(mode: Mode, number: number): Promise<Lesson>; // 403 with { prerequisite } when locked
  quiz(mode: Mode, number: number): Promise<{ lesson: Lesson; questions: Question[]; attempt: string }>; // 403 when locked
  submitResult(mode: Mode, number: number, hearts: number, attempt: string): Promise<QuizResult>; // best_hearts = max(old, new)
  vocabularySets(): Promise<{ sets: VocabSet[]; ownSets: number }>;
  vocabularySet(id: number): Promise<{ number: number; cards: Card[] }>; // 404 when there is no such set
  practiceWords(lesson: number): Promise<{ lesson: Lesson; words: PracticeWord[] }>; // 403 when not available for practice
  checkSentences(word: string, sentences: [string, string], lang: "en" | "uk"): Promise<[SentenceResult, SentenceResult]>; // 504 timeout, 429 daily limit
  me(): Promise<Me>;
  sendSupport(body: string): Promise<void>; // 429 { minutesLeft }: one message per hour
  supportMessages(): Promise<SupportMessage[]>;
  openTickets(): Promise<Ticket[]>; // moderators only (403), oldest first
  answerTicket(id: number, reply: string, isSpam: boolean): Promise<void>; // 409 when already answered
  ownSets(): Promise<OwnSet[]>;
  ownSet(id: number): Promise<OwnSet>; // 404
  createOwnSet(name: string): Promise<OwnSet>; // 400 empty name, 409 { reason: "name" | "empty-set" | "limit" }
  renameOwnSet(id: number, name: string): Promise<OwnSet>; // 409 { reason: "name" }
  deleteOwnSet(id: number): Promise<void>;
  saveOwnWord(setId: number, input: OwnWordInput, wordId?: number): Promise<OwnSet>; // 400 { field }, 409 { reason: "full" }, 413 too long
  deleteOwnWord(setId: number, wordId: number): Promise<OwnSet>;
  practiceLessons(): Promise<Lesson[]>;
  settings(): Promise<SettingsResponse>;
  updateSettings(patch: RemoteSettings): Promise<RemoteSettings>;
}
