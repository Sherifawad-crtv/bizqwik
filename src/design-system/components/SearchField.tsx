import type { Ref } from "react";
import { Icon } from "./Icon";
import "./SearchField.css";

/** A search box: magnifier, text, nothing else. The text is a search, not work worth saving, so a sheet around it never asks to discard it. */
export function SearchField({ value, onChange, placeholder = "Search by name or phone", inputRef, glass }: { value: string; onChange: (v: string) => void; placeholder?: string; inputRef?: Ref<HTMLInputElement>; /** Frosted, for a SkyHeader. */ glass?: boolean }) {
  return (
    <label className={glass ? "bq-search-field bq-search-field--glass" : "bq-search-field"}>
      <span className="bq-fg-tertiary bq-flex bq-search-field-icon">
        <Icon name="search" size={18} />
      </span>
      <input className="bq-search-field-input" ref={inputRef} data-no-dirty value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder} />
    </label>
  );
}
