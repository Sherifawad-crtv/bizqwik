import type { ReactNode } from "react";
import hero from "../../../assets/auth-desktop.webp";
import "./DesktopAuth.css";

/** Sign-in and sign-up on a computer: the product in a rounded panel on the
 * left, the logo and form centred on the right. (Phones keep the single
 * column layout and the first-time welcome.) */
export function DesktopAuth({ children }: { children: ReactNode }) {
  return (
    <div className="bq-auth-desktop-auth-page">
      <aside className="bq-auth-desktop-auth-hero"
        aria-hidden
        style={{ background: `var(--color-bg-surface-secondary-default) url(${hero}) center / cover no-repeat` }}
      />
      <main className="bq-auth-desktop-auth-form-side">
        <img className="bq-auth-desktop-auth-logo" src="/wordmark.png" alt="Bizqwik" />
        {children}
      </main>
    </div>
  );
}
