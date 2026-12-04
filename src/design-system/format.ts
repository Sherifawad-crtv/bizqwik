// Display formatting the design system's components need: numbers, months,
// dates, initials and clock times. Pure functions. shared/format and
// shared/classTime re-export these, so app code can keep importing them there.

export const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MON_FULL = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
export const DOW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

// The language numbers and dates are written in. shared/i18n sets it; Arabic gets Arabic numerals.
let formatLocale: "en" | "ar" = "en";
export function setFormatLocale(l: "en" | "ar") {
  formatLocale = l;
}
export const numberLocale = () => (formatLocale === "ar" ? "ar-EG" : "en-US");

export function fmt(n: number): string {
  return n.toLocaleString(numberLocale());
}

/** A calendar month name ("Sep" / "سبتمبر") in the app's language. */
function monthName(monthIndex: number, style: "long" | "short"): string {
  return new Date(2024, monthIndex, 1).toLocaleDateString(numberLocale(), { month: style });
}

/** month key "2026-09" -> [year, monthIndex(0-based)] */
export function splitMonth(month: string): [number, number] {
  const [y, m] = month.split("-").map(Number);
  return [y, m - 1];
}

export function monthLabel(month: string): string {
  const [y, m] = splitMonth(month);
  return formatLocale === "ar" ? `${monthName(m, "long")} ${fmtYear(y)}` : `${MON_FULL[m]} ${y}`;
}

/** A year without a thousands separator ("2026" / "٢٠٢٦"). */
export const fmtYear = (y: number) => y.toLocaleString(numberLocale(), { useGrouping: false });

export function monthAbbr(month: string): string {
  const [, m] = splitMonth(month);
  return formatLocale === "ar" ? monthName(m, "short") : MON[m].toUpperCase();
}

export function daysInMonth(month: string): number {
  const [y, m] = splitMonth(month);
  return new Date(y, m + 1, 0).getDate();
}

export function isoDate(month: string, day: number): string {
  return `${month}-${String(day).padStart(2, "0")}`;
}

export function dateLabel(dateIso: string): string {
  const [y, m, d] = dateIso.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  if (formatLocale === "ar") return date.toLocaleDateString(numberLocale(), { weekday: "short", day: "numeric", month: "short" });
  return `${DOW[date.getDay()]}, ${MON[m - 1]} ${d}`;
}

export function weekdayOf(month: string, day: number): number {
  const [y, m] = splitMonth(month);
  return new Date(y, m, day).getDay();
}

export function initialsOf(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join("");
}

export const pad = (n: number) => String(n).padStart(2, "0");

/** "18:30" → "6:30 PM". */
export function timeLabel(hhmm: string): string {
  const [h, m] = hhmm.split(":").map(Number);
  if (formatLocale === "ar") return new Date(2024, 0, 1, h, m).toLocaleTimeString(numberLocale(), { hour: "numeric", minute: "2-digit" });
  const am = h < 12;
  const h12 = ((h + 11) % 12) + 1;
  return `${h12}:${pad(m)} ${am ? "AM" : "PM"}`;
}
