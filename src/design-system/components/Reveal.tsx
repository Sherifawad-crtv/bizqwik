import type { ReactNode } from "react";
import { CONTROL_MS, QUICK_MS, tr } from "../motion/motion";

/** Something that appears or goes away: it grows open and fades instead of
 * popping in and shoving everything below it. `gap` is the spacing the parent
 * puts between its children, taken back while closed so a hidden item leaves
 * no hole. */
export function Reveal({ show, children, gap = 0 }: { show: boolean; children: ReactNode; gap?: number }) {
  return (
    <div className="bq-grid"
      aria-hidden={!show}
      style={{ gridTemplateRows: show ? "1fr" : "0fr", opacity: show ? 1 : 0, marginTop: show ? 0 : -gap, transition: `${tr(["grid-template-rows", "margin-top"], CONTROL_MS)}, ${tr("opacity", QUICK_MS)}`, pointerEvents: show ? undefined : "none" }}
    >
      <div className="bq-reveal-inner"
        style={{ visibility: show ? "visible" : "hidden", transition: show ? "visibility 0s" : `visibility 0s linear ${CONTROL_MS}ms` }}
        inert={!show}
      >
        {children}
      </div>
    </div>
  );
}
