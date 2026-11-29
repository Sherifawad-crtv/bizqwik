import { NavLink, Outlet } from "react-router-dom";
import { useAuth } from "../../../shared/session/auth";
import { useIsMobile } from "../../../design-system/hooks/useIsMobile";
import { Icon, type IconName } from "../../../design-system/components/Icon";
import { Avatar } from "../../../design-system/components/Avatar";
import { BIZQWIK_ROLE_LABELS } from "../../../shared/types";
import "./OpsShell.css";

const NAV: { to: string; label: string; icon: IconName; end?: boolean }[] = [
  { to: "/bizqwik", label: "Overview", icon: "insights", end: true },
  { to: "/bizqwik/team", label: "Team", icon: "coaches" },
  { to: "/bizqwik/plans", label: "Plans", icon: "tag" },
];

function NavItem({ to, label, icon, end, onNavigate }: { to: string; label: string; icon: IconName; end?: boolean; onNavigate?: () => void }) {
  return (
    <NavLink className="bq-ops-shell-nav-item-link" to={to} end={end} onClick={onNavigate}>
      {({ isActive }) => (
        <div className="bq-ops-shell-nav-item-label"
          style={{ background: isActive ? "var(--color-bg-fill-accent-default)" : "transparent", color: isActive ? "var(--color-bg-fill-primary-active)" : "var(--color-text-secondary-default)" }}
        >
          <Icon name={icon} size={19} solid={isActive} />
          {label}
        </div>
      )}
    </NavLink>
  );
}

export function OpsShell() {
  const { bizqwikTeam, logout } = useAuth();
  const isMobile = useIsMobile();
  if (!bizqwikTeam) return null;

  if (isMobile) {
    return (
      <div className="bq-ops-shell-phone">
        <div className="bq-ops-shell-phone-header"
        >
          <div className="bq-flex bq-items-center bq-gap-2">
            <img className="bq-ops-shell-phone-logo" src="/wordmark.png" alt="Bizqwik" />
            <span className="bq-label">OPS</span>
            <button className="bq-ops-shell-phone-signout"
              onClick={logout}
              aria-label="Sign out"
            >
              <Icon name="logout" size={18} />
            </button>
          </div>
          <div className="bq-ops-shell-phone-tabs">
            {NAV.map((n) => (
              <NavLink className="bq-ops-shell-phone-tab-link" key={n.to} to={n.to} end={n.end}>
                {({ isActive }) => (
                  <div className="bq-ops-shell-phone-tab"
                    style={{ color: isActive ? "var(--color-bg-fill-primary-active)" : "var(--color-text-tertiary-default)", borderBottom: isActive ? "2px solid var(--color-bg-fill-primary-default)" : "2px solid transparent" }}
                  >
                    {n.label}
                  </div>
                )}
              </NavLink>
            ))}
          </div>
        </div>
        <div className="bq-ops-shell-phone-body">
          <Outlet />
        </div>
      </div>
    );
  }

  return (
    <div className="bq-ops-shell-desk">
      <div className="bq-ops-shell-sidebar"
      >
        <img className="bq-ops-shell-sidebar-logo" src="/wordmark.png" alt="Bizqwik" />
        <div className="bq-ops-shell-sidebar-label">OPS DASHBOARD</div>
        <div className="bq-flex bq-col bq-gap-1">
          {NAV.map((n) => (
            <NavItem key={n.to} {...n} />
          ))}
        </div>
        <div className="bq-ops-shell-sidebar-footer">
          <div className="bq-ops-shell-user">
            <Avatar name={bizqwikTeam.name} size={34} />
            <div className="bq-min-w-0">
              <div className="bq-ops-shell-user-name">{bizqwikTeam.name}</div>
              <div className="bq-ops-shell-user-role">{BIZQWIK_ROLE_LABELS[bizqwikTeam.role]}</div>
            </div>
          </div>
          <button className="bq-ops-shell-sidebar-signout"
            onClick={logout}
          >
            <Icon name="logout" size={18} /> Sign out
          </button>
        </div>
      </div>
      {/* Fill the space beside the sidebar, same as the org Shell — no
          centered/capped column, which on wide screens left the body frozen
          at 860px in a sea of empty gutters. */}
      <div className="bq-ops-shell-desk-body">
        <Outlet />
      </div>
    </div>
  );
}
