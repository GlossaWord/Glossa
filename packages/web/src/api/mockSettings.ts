// shortcut: in-browser mock for support, moderation and Own Words; replace with the NestJS endpoints (support_messages, own_word_sets).
import { ApiError, LIMITS, type Api, type OwnSet, type OwnWordInput, type SupportMessage } from "./types";
import { email, read, write } from "./session";

const delay = () => new Promise((r) => setTimeout(r, 150));
type Stored = SupportMessage & { email: string; isSpam?: boolean };

const messages = () => read<Stored[]>("mock:support", []);
const sets = () => read<OwnSet[]>(`mock:own:${email()}`, []);
const save = (s: OwnSet[]) => write(`mock:own:${email()}`, s);
const hash = (e: string) => [...e].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 1000, 7);
const isMod = () => email().startsWith("mod"); // mock rule: addresses starting with "mod" are moderators; the real flag is a column on users
const clean = (n: string) => n.trim();
const nameTaken = (all: OwnSet[], name: string, except?: number) =>
  all.some((s) => s.id !== except && s.name.toLowerCase() === name.toLowerCase());

export const settingsMock: Pick<Api, "me" | "sendSupport" | "supportMessages" | "openTickets" | "answerTicket" | "ownSets" | "ownSet" | "createOwnSet" | "renameOwnSet" | "deleteOwnSet" | "saveOwnWord" | "deleteOwnWord"> = {
  async me() { await delay(); return { email: email(), isModerator: isMod() }; },

  async sendSupport(body) {
    await delay();
    const lastKey = `mock:supportlast:${email()}`;
    const left = 60 - Math.floor((Date.now() - read<number>(lastKey, 0)) / 60000);
    if (left > 0) throw new ApiError(429, { minutesLeft: left });
    if (!body.trim() || body.length > LIMITS.message) throw new ApiError(400);
    write("mock:support", [...messages(), { id: Date.now(), email: email(), body: body.trim(), createdAt: new Date().toISOString(), status: "waiting" }]);
    write(lastKey, Date.now());
  },
  async supportMessages() {
    await delay();
    return messages().filter((m) => m.email === email()).map(({ email: _e, isSpam: _s, ...m }) => m).reverse();
  },
  async openTickets() {
    await delay();
    if (!isMod()) throw new ApiError(403);
    return messages()
      .filter((m) => m.status === "waiting")
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
      .map((m) => ({ id: m.id, userLabel: String(hash(m.email)), body: m.body, createdAt: m.createdAt, isSpam: !!m.isSpam }));
  },
  async answerTicket(id, reply, isSpam) {
    await delay();
    if (!isMod()) throw new ApiError(403);
    const all = messages();
    const m = all.find((x) => x.id === id);
    if (!m) throw new ApiError(404);
    if (m.status === "answered") throw new ApiError(409);
    Object.assign(m, { status: "answered", reply, repliedAt: new Date().toISOString(), isSpam });
    write("mock:support", all);
  },

  async ownSets() { await delay(); return sets(); },
  async ownSet(id) {
    await delay();
    const s = sets().find((x) => x.id === id);
    if (!s) throw new ApiError(404);
    return s;
  },
  async createOwnSet(name) {
    await delay();
    const n = clean(name);
    const all = sets();
    if (!n || n.length > LIMITS.setName) throw new ApiError(400);
    if (all.length >= LIMITS.sets) throw new ApiError(409, { reason: "limit" });
    if (all.some((s) => s.words.length === 0)) throw new ApiError(409, { reason: "empty-set" });
    if (nameTaken(all, n)) throw new ApiError(409, { reason: "name" });
    const set = { id: Date.now(), name: n, words: [] };
    save([...all, set]);
    return set;
  },
  async renameOwnSet(id, name) {
    await delay();
    const n = clean(name);
    const all = sets();
    if (!n || n.length > LIMITS.setName) throw new ApiError(400);
    if (nameTaken(all, n, id)) throw new ApiError(409, { reason: "name" });
    const s = all.find((x) => x.id === id);
    if (!s) throw new ApiError(404);
    s.name = n;
    save(all);
    return s;
  },
  async deleteOwnSet(id) { await delay(); save(sets().filter((s) => s.id !== id)); },
  async saveOwnWord(setId, input: OwnWordInput, wordId) {
    await delay();
    const all = sets();
    const s = all.find((x) => x.id === setId);
    if (!s) throw new ApiError(404);
    const word = input.word.trim(), definition = input.definition.trim();
    if (!word) throw new ApiError(400, { field: "word" });
    if (!definition) throw new ApiError(400, { field: "definition" });
    if (word.length + definition.length > LIMITS.cardChars) throw new ApiError(413);
    const rec = { word, definition, pos: input.pos, synonym: input.synonym?.trim() || undefined };
    if (wordId === undefined) {
      if (s.words.length >= LIMITS.words) throw new ApiError(409, { reason: "full" });
      s.words.push({ id: Date.now(), ...rec });
    } else {
      const w = s.words.find((x) => x.id === wordId);
      if (!w) throw new ApiError(404);
      Object.assign(w, rec);
    }
    save(all);
    return s;
  },
  async deleteOwnWord(setId, wordId) {
    await delay();
    const all = sets();
    const s = all.find((x) => x.id === setId);
    if (!s) throw new ApiError(404);
    s.words = s.words.filter((w) => w.id !== wordId);
    save(all);
    return s;
  },
};
