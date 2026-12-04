import { useSyncExternalStore } from "react";
import { setFormatLocale } from "../../design-system/format";

// The language the app is shown in. English and Arabic (right to left).
// The choice is kept on the device; `?lang=ar` switches it from a link.

export type Locale = "en" | "ar";
export const LOCALES: Locale[] = ["en", "ar"];

const KEY = "bizqwik.lang";
const isLocale = (v: unknown): v is Locale => v === "en" || v === "ar";

function initial(): Locale {
  try {
    const fromUrl = new URLSearchParams(window.location.search).get("lang");
    if (isLocale(fromUrl)) {
      localStorage.setItem(KEY, fromUrl);
      return fromUrl;
    }
    const saved = localStorage.getItem(KEY);
    if (isLocale(saved)) return saved;
  } catch {
    // storage blocked: English
  }
  return "en";
}

let current: Locale = initial();
const listeners = new Set<() => void>();

/** Applies the language to the page itself: direction, language tag and number format. */
export function applyLocale(l: Locale) {
  document.documentElement.lang = l;
  document.documentElement.dir = l === "ar" ? "rtl" : "ltr";
  setFormatLocale(l);
}
applyLocale(current);

export const getLocale = () => current;

export function setLocale(l: Locale) {
  if (l === current) return;
  current = l;
  try {
    localStorage.setItem(KEY, l);
  } catch {
    // storage blocked: the choice lasts until the page closes
  }
  applyLocale(l);
  listeners.forEach((fn) => fn());
}

export function useLocale(): Locale {
  return useSyncExternalStore(
    (fn) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    getLocale,
    getLocale,
  );
}
