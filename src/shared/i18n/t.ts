import { useLang, getLang, getArabic } from "./lang";
import { fmtNum } from "./format";

type Vars = Record<string, string | number>;

const fill = (s: string, vars?: Vars) => (vars ? s.replace(/\{(\w+)\}/g, (_, k) => (k in vars ? (typeof vars[k] === "number" ? fmtNum(vars[k] as number) : String(vars[k])) : `{${k}}`)) : s);

/** Words on screen in the language chosen. English text is the key: `t("Check in")`.
 * `{name}` placeholders take `vars`; numbers are written in the language's digits.
 * What has no Arabic yet stays English. */
export function t(en: string, vars?: Vars): string {
  const ar = getLang() === "ar" ? getArabic() : null;
  if (ar) {
    const { AR, AR_PATTERNS } = ar;
    const hit = AR[en];
    if (hit) return fill(hit, vars);
    for (const [re, to] of AR_PATTERNS) {
      const m = re.exec(en);
      if (m) return to.replace(/\$(\d)/g, (_, i) => (/^\d+$/.test(m[Number(i)] ?? "") ? fmtNum(Number(m[Number(i)])) : (m[Number(i)] ?? "")));
    }
  }
  return fill(en, vars);
}

/** `t`, for a component: it also re-renders when the language is switched. */
export function useT() {
  useLang();
  return t;
}
