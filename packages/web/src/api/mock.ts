// shortcut: in-browser mock with plaintext passwords in localStorage; replace with fetch calls to the NestJS API when /auth and /lessons exist.
import { ApiError, type Api, type Lesson, type Mode } from "./types";

const COUNT: Record<Mode, number> = { easy: 50, hard: 25 };
const wordCount = (mode: Mode, n: number) =>
  mode === "easy" ? (n === 50 ? 21 : 20) : n === 25 ? 41 : 40;

type Progress = Record<Mode, Record<number, number>>;
const delay = () => new Promise((r) => setTimeout(r, 150));

const users = (): Record<string, string> => JSON.parse(localStorage.getItem("mock:users") ?? "{}");
const email = () => localStorage.getItem("mock:session") ?? "";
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

const token = (e: string) => {
  localStorage.setItem("mock:session", e);
  return { token: `mock.${btoa(e)}` };
};

export const mockApi: Api = {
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
  async vocabularySets() {
    await delay();
    return {
      ownSets: 0,
      sets: Array.from({ length: 25 }, (_, i) => ({ id: i + 1, number: i + 1, wordCount: wordCount("hard", i + 1) })),
    };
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
