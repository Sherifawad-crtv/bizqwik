import type { Ref } from "react";
import { Icon } from "./Icon";
import "./SearchField.css";

/** A search box: magnifier, text, and a round ✕ that clears it once something is typed. The text is a search, not work worth saving,
 * so a sheet around it never asks to discard it. On a SkyHeader (`glass`) it is frosted, and turns solid white while it holds text. */
export function SearchField({ value, onChange, placeholder = "Search by name or phone", inputRef, glass, clearLabel = "Clear" }: { value: string; onChange: (v: string) => void; placeholder?: string; inputRef?: Ref<HTMLInputElement>; /** Frosted, for a SkyHeader. */ glass?: boolean; clearLabel?: string }) {
  const cls = ["bq-search-field", glass && "bq-search-field--glass", glass && value !== "" && "bq-search-field--filled"].filter(Boolean).join(" ");
  return (
    <label className={cls}>
      <span className="bq-fg-tertiary bq-flex bq-search-field-icon">
        <Icon name="search" size={20} />
      </span>
      <input className="bq-search-field-input" ref={inputRef} data-no-dirty value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder} />
      {value !== "" && (
        <button type="button" className="bq-search-field-clear" aria-label={clearLabel} onClick={() => onChange("")}>
          <Icon name="close" size={16} />
        </button>
      )}
    </label>
  );
}
