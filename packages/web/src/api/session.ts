export const email = () => localStorage.getItem("mock:session") ?? "";
export const read = <T>(key: string, fallback: T): T => {
  try { return (JSON.parse(localStorage.getItem(key) ?? "null") as T) ?? fallback; } catch { return fallback; }
};
export const write = (key: string, v: unknown) => localStorage.setItem(key, JSON.stringify(v));
