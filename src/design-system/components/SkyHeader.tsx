import type { HTMLAttributes } from "react";

/** The violet sky behind a screen's header: brand colour at the top fading into the page,
 * with a soft glow at the top-right. Everything on it is frosted glass (`bq-glass-chip`,
 * Button `glass` / `frost`, IconButton `glass`) or solid white (Button `onSky`), light text.
 * tone="muted" is the same sky in grey: a client whose plan has ended. */
export function SkyHeader({ tone = "brand", className, children, ...rest }: { tone?: "brand" | "muted" } & HTMLAttributes<HTMLElement>) {
  return (
    <header className={["bq-sky", tone === "muted" && "bq-sky--muted", className].filter(Boolean).join(" ")} {...rest}>
      {children}
    </header>
  );
}
