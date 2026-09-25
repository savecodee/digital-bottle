const STORAGE_KEY = "digital-bottle-mark";
const LANG_KEY = "digital-bottle-lang";

const MARK = /^[a-zA-Z0-9-]{16,80}$/;

export function driftKey(): string {
  const existing = localStorage.getItem(STORAGE_KEY);
  if (existing && MARK.test(existing)) return existing;
  const next = crypto.randomUUID();
  localStorage.setItem(STORAGE_KEY, next);
  return next;
}

export type Lang = "ar" | "en";

export function storedLang(): Lang {
  return localStorage.getItem(LANG_KEY) === "en" ? "en" : "ar";
}

export function saveLang(lang: Lang) {
  localStorage.setItem(LANG_KEY, lang);
}
