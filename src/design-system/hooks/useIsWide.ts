import { useEffect, useState } from "react";

// Wide enough for a page to hold two columns side by side (a list and the
// thing you've opened from it). Below this a desktop window still shows the
// one-column page; a phone is told apart by useIsMobile.
const WIDE = 1280;

export function useIsWide(): boolean {
  const [wide, setWide] = useState(() => (typeof window === "undefined" ? false : window.innerWidth >= WIDE));
  useEffect(() => {
    const onResize = () => setWide(window.innerWidth >= WIDE);
    onResize();
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);
  return wide;
}
