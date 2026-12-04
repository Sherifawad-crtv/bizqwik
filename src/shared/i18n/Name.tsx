import type { ReactNode } from "react";

/** A person's or a plan's name. Inside Arabic text a Latin name must not scramble the words
 * around it, so it is isolated with `<bdi>`. */
export function Name({ children }: { children: ReactNode }) {
  return <bdi>{children}</bdi>;
}
