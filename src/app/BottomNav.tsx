import { NavLink, useLocation } from "react-router-dom";
import { Icon } from "../design-system/components/Icon";
import { matchTabIndex, type NavItem } from "../shared/screen/nav";
import { useIsNarrowPhone } from "../design-system/hooks/useIsMobile";
import { noteTabTap } from "../shared/screen/tabTap";
import { CONTROL_MS, QUICK_MS, tr } from "../design-system/motion/motion";
import { useT } from "../shared/i18n/i18n";
import "./BottomNav.css";

const BAR_BORDER = 1;

// Sizes: the icon circle (ITEM), the gap around it (PAD) and between circles (GAP).
// The bar is exactly ITEM + 2 × (PAD + border) tall, so it hugs its contents evenly.
const REGULAR = { ITEM: 50, GAP: 6, PAD: 6 };
// Phones too narrow for 5 tabs beside the + button (see useIsNarrowPhone) get
// a slightly smaller circle and a gap of 7, which keeps the bar 64px tall.
const COMPACT = { ITEM: 48, GAP: 4, PAD: 7 };

export function BottomNav({ items }: { items: NavItem[] }) {
  const { locale, navLabel } = useT();
  // Right to left: the first tab sits at the right edge, so the pill travels the other way.
  const dirSign = locale === "ar" ? -1 : 1;
  const { pathname } = useLocation();
  const activeIndex = matchTabIndex(pathname, items);
  const narrow = useIsNarrowPhone();
  const { ITEM, GAP, PAD } = narrow ? COMPACT : REGULAR;
  // The bar hugs its contents with the same gap on every side, and its corner is
  // the active circle's radius plus that gap: outer = inner + padding (26 + 6 = 32).
  const INDICATOR = ITEM;
  const BAR_H = ITEM + 2 * (PAD + BAR_BORDER);
  // Real hit area extends past the visible ITEM box using space that already
  // exists but is otherwise unused: the bar's own vertical padding (64px bar
  // minus ITEM), and half the gap on each side horizontally (so two adjacent
  // items' hit zones meet exactly at the gap's midpoint — full coverage,
  // no overlap). Purely invisible; the icons themselves never change size.
  const HIT_SLOP_Y = (BAR_H - ITEM) / 2;
  const HIT_SLOP_X = GAP / 2;

  return (
    <div
      style={{
        position: "relative",
        flex: "0 1 auto",
        minWidth: 0,
        height: BAR_H,
        borderRadius: ITEM / 2 + PAD + BAR_BORDER,
        background: "var(--color-bg-surface-glass-default)",
        backdropFilter: "blur(28px) saturate(180%)",
        WebkitBackdropFilter: "blur(28px) saturate(180%)",
        // Frosted glass has no stroke and no highlight line: fill, blur and shadow only. (The border stays as an invisible 1px so the pill keeps its size.)
        border: "1px solid transparent",
        boxShadow: "var(--shadow-float)",
        display: "flex",
        alignItems: "center",
        gap: GAP,
        padding: `0 ${PAD}px`,
        overflow: "hidden",
      }}
    >
      {activeIndex >= 0 && (
        <div className="bq-bottom-nav-layer"
          aria-hidden
          style={{ insetInlineStart: PAD, top: PAD, width: INDICATOR, height: INDICATOR, transform: `translateX(${dirSign * activeIndex * (ITEM + GAP)}px)`, transition: tr("transform", CONTROL_MS) }}
        />
      )}
      {items.map((it) => (
        <NavLink
          key={it.key}
          to={it.path}
          end={it.path === "/"}
          title={navLabel(it)}
          aria-label={navLabel(it)}
          className="bq-scale bq-bottom-nav-tab"
          onClick={noteTabTap}
          style={{ width: ITEM, height: ITEM }}
        >
          {({ isActive }) => (
            <>
              <span className="bq-bottom-nav-hit-area" aria-hidden style={{ inset: `${-HIT_SLOP_Y}px ${-HIT_SLOP_X}px` }} />
              <span className="bq-bottom-nav-tab-icon"
                style={{ width: ITEM, height: ITEM, color: isActive ? "var(--color-bg-fill-primary-active)" : "var(--color-text-secondary-default)", transition: tr("color", QUICK_MS) }}
              >
                <Icon name={it.icon} solid={isActive} />
              </span>
            </>
          )}
        </NavLink>
      ))}
    </div>
  );
}
