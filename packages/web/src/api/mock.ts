// shortcut: in-browser mock with plaintext passwords in localStorage; replace with fetch calls to the NestJS API when /auth and /lessons exist.
import { ApiError, type Api, type Lesson, type Mode, type Question, type SentenceResult } from "./types";
import { BANK, UK, type Entry } from "./bank";
import { email } from "./session";
import { settingsMock } from "./mockSettings";

const COUNT: Record<Mode, number> = { easy: 50, hard: 25 };
const wordCount = (mode: Mode, n: number) =>
  mode === "easy" ? (n === 50 ? 21 : 20) : n === 25 ? 41 : 40;

type Progress = Record<Mode, Record<number, number>>;
const delay = () => new Promise((r) => setTimeout(r, 150));

const users = (): Record<string, string> => JSON.parse(localStorage.getItem("mock:users") ?? "{}");
const progress = (): Progress =>
  JSON.parse(localStorage.getItem(`mock:progress:${email()}`) ?? '{"easy":{},"hard":{}}');

function build(mode: Mode, n: number, p: Progress): Lesson {
  const best = p[mode][n] ?? 0;
  return {
    number: n,
    mode,
    wordCount: wordCount(mode, n),
    unlocked: n === 1 || (p[mode][n - 1] ?? 0) >= 1,
    completed: best >= 1,
    bestHearts: best,
  };
}

function shuffle<T>(a: T[]): T[] {
  const r = [...a];
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [r[i], r[j]] = [r[j], r[i]];
  }
  return r;
}

// Distractors share the part of speech where possible, as the real quiz will.
function question(e: Entry, id: number): Question {
  const others = shuffle(BANK.filter((b) => b.w !== e.w && b.pos === e.pos)).slice(0, 3);
  const options = shuffle([e, ...others]).map((o) => ({ word: o.w, definition: o.def }));
  return { id, word: e.w, definition: e.def, synonym: e.syn, options };
}

// shortcut: mock heuristics standing in for LocalPrecheck + Gemini. A sentence containing "timeout" or "quota" fails like the real service can.
function checkOne(word: string, text: string, lang: "en" | "uk"): SentenceResult {
  const uk = lang === "uk";
  const s = text.trim();
  if (/timeout/i.test(s)) throw new ApiError(504);
  if (/quota/i.test(s)) throw new ApiError(429);
  const fail = (en: string, ukr: string): SentenceResult => ({ ok: false, message: uk ? ukr : en });
  if (s.split(/\s+/).length < 4) return fail("Too short: write a full sentence of at least 4 words.", "Закоротко: напишіть повне речення щонайменше з 4 слів.");
  const stem = word.toLowerCase().slice(0, Math.max(4, word.length - 3));
  if (!s.toLowerCase().includes(stem)) return fail(`Use the word "${word}" in this sentence.`, `Використайте слово "${word}" у цьому реченні.`);
  if (!/^[A-Z]/.test(s)) return fail("Start the sentence with a capital letter.", "Почніть речення з великої літери.");
  if (!/[.!?]$/.test(s)) return fail("End the sentence with a full stop.", "Закінчіть речення крапкою.");
  const m = /\b(rules|policies|measures|steps)\s+(\w+)s\b/i.exec(s);
  if (m) {
    const at = m.index + m[0].length - m[2].length - 1;
    const verb = m[2];
    return {
      ok: false,
      range: [at, at + verb.length + 1],
      message: uk
        ? `Граматика: «${m[1]}» — множина, тому «${verb}», а не «${verb}s».`
        : `Grammar: "${m[1]}" is plural, so use "${verb}", not "${verb}s".`,
    };
  }
  return { ok: true, message: uk ? "Правильно. Природно й точно." : "Correct. Natural and precise." };
}

const token = (e: string) => {
  localStorage.setItem("mock:session", e);
  return { token: `mock.${btoa(e)}` };
};

export const mockApi: Api = {
  ...settingsMock,
  async login(e, password) {
    await delay();
    if (users()[e] !== password) throw new ApiError(401);
    return token(e);
  },
  async register(e, password) {
    await delay();
    if (password.length < 8) throw new ApiError(400, { field: "password" });
    const u = users();
    if (e in u) throw new ApiError(409, { field: "email" });
    localStorage.setItem("mock:users", JSON.stringify({ ...u, [e]: password }));
    return token(e);
  },
  async lessons(mode) {
    await delay();
    const p = progress();
    return Array.from({ length: COUNT[mode] }, (_, i) => build(mode, i + 1, p));
  },
  async lesson(mode, n) {
    await delay();
    if (n < 1 || n > COUNT[mode]) throw new ApiError(404);
    const l = build(mode, n, progress());
    if (!l.unlocked) throw new ApiError(403, { prerequisite: { mode, number: n - 1 } });
    return l;
  },
  async quiz(mode, n) {
    const lesson = await mockApi.lesson(mode, n);
    // shortcut: the mock bank has 24 words, so mock lessons are shorter than the real 20/40.
    const start = (n * 7) % BANK.length;
    const len = Math.min(lesson.wordCount, BANK.length);
    const pick = Array.from({ length: len }, (_, i) => BANK[(start + i) % BANK.length]);
    return { lesson, questions: shuffle(pick).map((e, i) => question(e, i)) };
  },
  async submitResult(mode, n, hearts) {
    await delay();
    const p = progress();
    const wasOpen = (p[mode][n + 1] ?? 0) >= 1 || (p[mode][n] ?? 0) >= 1;
    p[mode][n] = Math.max(p[mode][n] ?? 0, hearts);
    localStorage.setItem(`mock:progress:${email()}`, JSON.stringify(p));
    return {
      bestHearts: p[mode][n],
      next: !wasOpen && n < COUNT[mode] ? { mode, number: n + 1 } : null,
    };
  },
  async vocabularySets() {
    await delay();
    return {
      ownSets: (await settingsMock.ownSets()).length,
      sets: Array.from({ length: 25 }, (_, i) => ({ id: i + 1, number: i + 1, wordCount: wordCount("hard", i + 1) })),
    };
  },
  async vocabularySet(id) {
    await delay();
    if (!Number.isInteger(id) || id < 1 || id > 25) throw new ApiError(404);
    // shortcut: 24 mock words, so a set shows 24 cards instead of the real 40 (41 for set 25).
    const start = (id * 5) % BANK.length;
    const cards = Array.from({ length: BANK.length }, (_, i) => {
      const e = BANK[(start + i) % BANK.length];
      return { id: i + 1, word: e.w, definition: e.def, pos: e.pos, synonyms: [e.syn], translation: UK[e.w] };
    });
    return { number: id, cards };
  },
  async practiceWords(n) {
    const open = await mockApi.practiceLessons();
    const l = open.find((x) => x.number === n);
    if (!l) throw new ApiError(n >= 1 && n <= COUNT.easy ? 403 : 404);
    const start = (n * 7) % BANK.length;
    const words = Array.from({ length: Math.min(l.wordCount, BANK.length) }, (_, i) => ({ id: i + 1, word: BANK[(start + i) % BANK.length].w }));
    return { lesson: l, words };
  },
  async checkSentences(word, sentences, lang) {
    await new Promise((r) => setTimeout(r, 900));
    return [checkOne(word, sentences[0], lang), checkOne(word, sentences[1], lang)];
  },
  // Completed Easy lessons, plus the Easy pair that a completed Hard lesson opens (Hard k -> Easy 2k-1 and 2k).
  async practiceLessons() {
    await delay();
    const p = progress();
    const open = new Set<number>();
    for (let n = 1; n <= COUNT.easy; n++) if ((p.easy[n] ?? 0) >= 1) open.add(n);
    for (let k = 1; k <= COUNT.hard; k++) if ((p.hard[k] ?? 0) >= 1) { open.add(2 * k - 1); open.add(2 * k); }
    return [...open].sort((a, b) => a - b).map((n) => build("easy", n, p));
  },
};
