import { useSyncExternalStore } from "react";
import { setFormatLocale } from "../../design-system/format";

// Which language the app shows. English by default; Arabic (right to left) when
// chosen with ?lang=ar (remembered on this device) or ?lang=en to go back.
export type Lang = "en" | "ar";
const KEY = "bq-lang";
const listeners = new Set<() => void>();
let current: Lang = "en";
// The Arabic words are a separate file, fetched only when Arabic is chosen, so English never pays for them.
let arabic: typeof import("./ar") | null = null;
let version = 0;
export const getArabic = () => arabic;
function loadArabic() {
  if (arabic) return;
  import("./ar").then((m) => {
    arabic = m;
    version++;
    listeners.forEach((l) => l());
  });
}

// Readex Pro (the Arabic face) is fetched only when Arabic is on, so English pages never wait for it.
function loadArabicFont() {
  if (document.getElementById("bq-font-ar")) return;
  const link = document.createElement("link");
  link.id = "bq-font-ar";
  link.rel = "stylesheet";
  link.href = "https://fonts.googleapis.com/css2?family=Readex+Pro:wght@300;400;500;600;700&display=swap";
  document.head.appendChild(link);
}

const apply = (lang: Lang) => {
  setFormatLocale(lang);
  if (lang === "ar") loadArabicFont();
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
};

/** Reads the saved or requested language and puts it on <html>. Call once, before the first render. */
export function initLang() {
  let lang: Lang = "en";
  try {
    const asked = new URLSearchParams(window.location.search).get("lang");
    if (asked === "ar" || asked === "en") localStorage.setItem(KEY, asked);
    lang = localStorage.getItem(KEY) === "ar" ? "ar" : "en";
  } catch {
    // Storage can be blocked; English it is.
  }
  current = lang;
  apply(lang);
  if (lang === "ar") loadArabic();
}

export function setLang(lang: Lang) {
  current = lang;
  try {
    localStorage.setItem(KEY, lang);
  } catch {
    // Not remembered; still applies now.
  }
  apply(lang);
  if (lang === "ar") loadArabic();
  version++;
  listeners.forEach((l) => l());
}

export const getLang = (): Lang => current;

export function useLang(): Lang {
  useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => version,
    () => 0,
  );
  return current;
}
