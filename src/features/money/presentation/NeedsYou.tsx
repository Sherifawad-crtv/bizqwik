import { useNavigate } from "react-router-dom";
import { Icon } from "../../../design-system/components/Icon";
import { listRowClass } from "../../../design-system/components/ListRow";
import { SectionCard } from "../../../design-system/components/Card";
import { useNeedsYou } from "./hooks/useMoney";
import "./NeedsYou.css";

/** The founder's first question, "what needs me today?": only the rows that are not zero, each one a tap
 * to where it gets done. When there are none, one line says so. */
export function NeedsYou() {
  const navigate = useNavigate();
  const { data } = useNeedsYou();
  if (!data) return null;
  return (
    <SectionCard title="NEEDS YOU">
      {data.length === 0 ? (
        <div className="bq-money-needs-you-clear">Nothing needs you today.</div>
      ) : (
        <div className="bq-money-needs-you-list" data-testid="needs-you">
          {data.map((i, idx) => (
            <button key={i.key} type="button" className={`bq-plain bq-scale ${listRowClass(idx < data.length - 1, "compact", "bq-money-needs-you-row")}`} onClick={() => navigate(i.to)}>
              <span className="bq-money-needs-you-count">{i.count}</span>
              <span className="bq-grow bq-money-needs-you-text">{i.text}</span>
              <Icon name="chevron-right" size={16} />
            </button>
          ))}
        </div>
      )}
    </SectionCard>
  );
}
