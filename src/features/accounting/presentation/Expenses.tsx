import { cx } from "../../../design-system/cx";
import { EmptyState } from "../../../design-system/components/EmptyState";
import { useEffect, useState } from "react";
import { fmt, monthAbbr } from "../../../shared/format";
import type { Expense, ExpenseCategory } from "../domain/types";
import { Button } from "../../../design-system/components/Button";
import { Icon } from "../../../design-system/components/Icon";
import { Card } from "../../../design-system/components/Card";
import { SectionHeader } from "../../../design-system/components/SectionHeader";
import { CategoriesSheet, ExpenseSheet } from "./ExpenseSheet";
import { MotionList } from "../../../design-system/components/MotionList";
import { Chip } from "../../../design-system/components/Chip";
import { Tag } from "../../../design-system/components/Tag";
import { useExpenses } from "./hooks/useAccounting";
import "./Expenses.css";

function ReceiptIcon({ has }: { has: boolean }) {
  if (!has) return null;
  return (
    <span className="bq-fg-tertiary bq-flex bq-flex-none">
      <Icon name="card" size={14} />
    </span>
  );
}

export function ExpensesPanel({
  month,
  categories,
  coachPayouts,
  openAdd,
  onAddHandled,
  onCoachPayouts,
  onChanged,
  onCategoriesChanged,
}: {
  month: string;
  categories: ExpenseCategory[];
  coachPayouts: number;
  openAdd: boolean;
  onAddHandled: () => void;
  onCoachPayouts: () => void;
  onChanged: () => void;
  onCategoriesChanged: () => void;
}) {
  const [query, setQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const { loaded, expenses, total, refetch } = useExpenses(month, categoryFilter, query);
  const [sheetMode, setSheetMode] = useState<"add" | Expense | null>(null);
  const [managingCats, setManagingCats] = useState(false);

  useEffect(() => {
    if (openAdd) {
      setSheetMode("add");
      onAddHandled();
    }
  }, [openAdd, onAddHandled]);

  return (
    <div>
      <div className="bq-flex bq-gap-2 bq-mb-3">
        <label className="bq-accounting-expenses-search">
          <span className="bq-fg-tertiary bq-flex"><Icon name="search" size={18} /></span>
          <input className="bq-accounting-expenses-search-input"
            aria-label="Search expense notes"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search notes"
          />
        </label>
      </div>
      <div className="bq-accounting-expenses-category-chips">
        <Chip size="sm" on={categoryFilter === ""} onClick={() => setCategoryFilter("")}>All</Chip>
        {categories.map((c) => (
          <Chip size="sm" key={c.id} on={categoryFilter === c.id} onClick={() => setCategoryFilter(c.id)}>{c.name}</Chip>
        ))}
      </div>

      <SectionHeader count={fmt(total) + " EGP"} right={<button className="bq-accounting-expenses-categories-btn" onClick={() => setManagingCats(true)}>Categories</button>}>
        Expenses
      </SectionHeader>

      <Card className="bq-overflow-hidden bq-mb-4" pad="none">
        {coachPayouts > 0 && !categoryFilter && !query && (
          <button className="bq-plain bq-scale bq-listrow bq-listrow--compact bq-listrow--divider bq-accounting-expenses-payouts-row" onClick={onCoachPayouts}>
            <div className="bq-grow">
              <div className="bq-accounting-expenses-payouts-title">Coach payouts</div>
              <div className="bq-accounting-expenses-payouts-note">Settled this month · locked</div>
            </div>
            <div className="tabular bq-accounting-expenses-amount">{fmt(coachPayouts)}</div>
            <Icon name="chevron-right" size={16} />
          </button>
        )}
        <MotionList>
{expenses.map((e, i) => (
          <button key={e.id} className={cx(`bq-plain bq-scale bq-listrow bq-listrow--compact ${!(i === expenses.length - 1) ? "bq-listrow--divider" : ""}`, "bq-accounting-expenses-row")} onClick={() => setSheetMode(e)}>
            <div className="bq-grow">
              <div className="bq-flex bq-items-center bq-gap-1-5">
                <Tag tone="neutral">{e.categoryName}</Tag>
                <ReceiptIcon has={e.hasReceipt} />
              </div>
              <div className="bq-accounting-expenses-row-details">
                {e.date.slice(8, 10)} {monthAbbr(e.date.slice(0, 7))}{e.note ? ` · ${e.note}` : ""}{e.editedAfterMonthEnd ? " · edited after month end" : ""}
              </div>
            </div>
            <div className="tabular bq-accounting-expenses-amount">{fmt(e.amount)}</div>
            <Icon name="chevron-right" size={16} />
          </button>
        ))}
</MotionList>
        {expenses.length === 0 && coachPayouts === 0 && (
          <EmptyState compact icon="cash" title={loaded ? "No expenses this month" : "Loading…"} body="Rent, salaries, utilities — whatever the business spent on. Add the first one below." />
        )}
      </Card>

      {!sheetMode && (
        <Button className="bq-mb-4" fullWidth size="lg" onClick={() => setSheetMode("add")}>
          Add expense
        </Button>
      )}

      <ExpenseSheet
        mode={sheetMode}
        categories={categories}
        onClose={() => setSheetMode(null)}
        onSaved={() => {
          refetch();
          onChanged();
        }}
      />
      <CategoriesSheet open={managingCats} categories={categories} onClose={() => setManagingCats(false)} onChanged={onCategoriesChanged} />
    </div>
  );
}

