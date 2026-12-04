import type { HTMLAttributes } from "react";
import { cx } from "../cx";
import "./GradientHeader.css";

/** The violet gradient block that opens a founder screen (Overview, a coach's profile): the greeting or
 * name, the one big number, and chips on it. Text on it is white. */
export function GradientHeader({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cx("bq-gradient-header", className)} {...rest} />;
}

/** A small pill on a gradient header (a figure with its label, a coach's tier). */
export function HeaderChip({ className, ...rest }: HTMLAttributes<HTMLSpanElement>) {
  return <span className={cx("bq-gradient-header-chip", className)} {...rest} />;
}
