import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { fmt } from "../../design-system/format";
import { useLocale, type Locale } from "./locale";
import type { Dict, Key } from "./founder.en";

// Words the founder screens show, in English and Arabic. Each language is its own
// file, loaded when the language is chosen, so the first download stays small.
// `t("team.coaches", { count: 3 })` picks the right plural form ("team.coaches.one" /
// ".other" …) and fills `{count}`; a key that is missing shows the English words.

const loaders: Record<Locale, () => Promise<{ default: Dict }>> = {
  en: () => import("./founder.en"),
  ar: () => import("./founder.ar"),
};
const loaded: Partial<Record<Locale, Dict>> = {};

export type Params = Record<string, string | number>;
type Strip<K extends string> = K extends `${infer B}.${"one" | "other" | "few" | "many" | "two" | "zero"}` ? B : K;
/** A key as screens write it: a plural's `.one` / `.other` forms are asked for by their shared name. */
export type TKey = Strip<Key>;
export type T = (key: TKey, params?: Params) => string;

function translator(locale: Locale): T {
  const dict = loaded[locale] ?? ({} as Dict);
  const en = loaded.en ?? ({} as Dict);
  const rules = new Intl.PluralRules(locale === "ar" ? "ar-EG" : "en");
  const get = (k: string) => (dict as Record<string, string>)[k] ?? (en as Record<string, string>)[k];
  return (key, params) => {
    let s: string | undefined;
    if (params && typeof params.count === "number") s = get(`${key}.${rules.select(params.count)}`) ?? get(`${key}.other`);
    s ??= get(key) ?? key;
    if (!params) return s;
    return s.replace(/\{(\w+)\}/g, (_, name: string) => (name === "count" && typeof params[name] === "number" ? fmt(params[name] as number) : String(params[name] ?? "")));
  };
}

/** A tab's name in the language in use (roles without a translation keep their English label). */
export type NavLabel = (item: { key: string; label: string }) => string;

const Ctx = createContext<{ t: T; locale: Locale; navLabel: NavLabel; egp: (n: number) => string }>({ t: (k) => k, locale: "en", navLabel: (i) => i.label, egp: (n) => String(n) });

/** Loads the chosen language before the app draws, so no screen flashes in the wrong one. */
export function LocaleProvider({ children }: { children: ReactNode }) {
  const locale = useLocale();
  const [ready, setReady] = useState<Locale | null>(null);
  useEffect(() => {
    let alive = true;
    Promise.all([loaders.en(), loaders[locale]()]).then(([en, l]) => {
      loaded.en = en.default;
      loaded[locale] = l.default;
      if (alive) setReady(locale);
    });
    return () => {
      alive = false;
    };
  }, [locale]);
  const value = useMemo(() => {
    const t = translator(ready ?? "en");
    const navLabel: NavLabel = (item) => {
      const k = `nav.${item.key}`;
      const s = t(k as TKey);
      return s === k ? item.label : s;
    };
    // A money figure with its currency, a minus sign for a negative one (so a loss reads as a loss).
    const egp = (n: number) => `${n < 0 ? "−" : ""}${fmt(Math.abs(n))} ${t("unit.egp")}`;
    return { t, locale: ready ?? "en", navLabel, egp };
  }, [ready]);
  if (ready === null) return null;
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

/** `const { t } = useT()`: the words for the language in use, plus which language it is. */
export function useT() {
  return useContext(Ctx);
}
