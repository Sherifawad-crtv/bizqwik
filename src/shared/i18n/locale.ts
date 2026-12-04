import { getLang, setLang, useLang, type Lang } from "./lang";

// The founder screens read the language from the app's one switch (lang.ts), the same one the front desk
// uses: `?lang=ar` and the Account row change both at once.

export type Locale = Lang;
export const LOCALES: Locale[] = ["en", "ar"];

export const getLocale = getLang;
export const setLocale = setLang;
export const useLocale = useLang;
