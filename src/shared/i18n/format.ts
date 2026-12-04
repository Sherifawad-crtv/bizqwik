import { getLang } from "./lang";

// Numbers and dates in the language on screen: Arabic-Indic digits and Arabic
// month and day names in Arabic, the app's usual forms in English.
const locale = () => (getLang() === "ar" ? "ar-EG" : "en-US");

export const fmtNum = (n: number) => n.toLocaleString(locale());

const parse = (v: string | Date) => {
  if (v instanceof Date) return v;
  // A plain date (2026-03-23) is a calendar day, not a moment: read it in local time.
  const day = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v);
  return day ? new Date(Number(day[1]), Number(day[2]) - 1, Number(day[3])) : new Date(v);
};

/** "Tue, Mar 23" · with the year: "Tue, Mar 23, 2027". */
export function fmtDate(v: string | Date, withYear = false): string {
  return parse(v).toLocaleDateString(locale(), { weekday: "short", month: "short", day: "numeric", ...(withYear ? { year: "numeric" } : {}) });
}

/** "Mar 2026". */
export const fmtMonthYear = (v: string | Date) => parse(v).toLocaleDateString(locale(), { month: "short", year: "numeric" });

/** "Mar 24, 2026" (no weekday). */
export const fmtDay = (v: string | Date) => parse(v).toLocaleDateString(locale(), { month: "short", day: "numeric", year: "numeric" });

/** "6:31 PM". */
export const fmtTime = (v: string | Date) => parse(v).toLocaleTimeString(locale(), { hour: "numeric", minute: "2-digit" });

/** "Thursday, Dec 3". */
export const fmtLongDate = (v: string | Date) => parse(v).toLocaleDateString(locale(), { weekday: "long", month: "short", day: "numeric" });

/** Money in the language on screen: "6,500 EGP" / "٦٬٥٠٠ ج.م". */
export const fmtEgp = (n: number) => (getLang() === "ar" ? `${fmtNum(n)} ج.م` : `${fmtNum(n)} EGP`);
