import { useLocation, useNavigate, useParams } from "react-router-dom";
import { useSetHeader } from "../../../shared/screen/header";
import { useBackAction } from "../../../shared/screen/floatingActions";
import { monthShort } from "../../../shared/format";
import { CURRENT_MONTH } from "./hooks/useCoaches";
import { CoachMonthPanel } from "./CoachMonthPanel";

/** The routed coach page (phone, and desktop below the wide layout): back, header, then the month panel. */
export function CoachDetail() {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  const nav = (location.state as { month?: string; from?: "history" | "team" } | null) ?? {};
  const month = nav.month ?? CURRENT_MONTH;
  const from = nav.from === "history" ? "history" : "team";
  // Back goes to wherever you came from, as you left it.
  const goBack = () => (location.key !== "default" ? navigate(-1) : navigate(from === "history" ? `/history?month=${month}` : "/coaches"));

  useSetHeader({ kicker: monthShort(month), title: "Coach" }, [month]);
  useBackAction(goBack);

  return <CoachMonthPanel coachId={id ?? ""} month={month} back={{ label: from === "history" ? "History" : "Team", onClick: goBack }} />;
}
