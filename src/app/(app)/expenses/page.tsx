"use client";

import { useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { toast } from "@/lib/ui";
import { byId, monthlyCashflow } from "@/lib/selectors";
import { currentMonth, formatDate, formatMonth, formatNumber, formatOMR, monthOf, todayISO } from "@/lib/format";
import { Button, Card, EmptyState, Field, FilterSelect, Input, Kpi, PageHeader, Select, Tag } from "@/components/ui";
import { ConfirmDialog, Sheet } from "@/components/overlays";
import { DataTable } from "@/components/DataTable";
import { PlaceFields } from "@/components/forms/PlaceFields";
import { Icon } from "@/components/Icon";
import { EXPENSE_CATEGORIES, PAYMENT_METHODS, type Expense, type ExpenseCategory, type PaymentMethod } from "@/lib/types";

const omr = (n: number) => (
  <>
    {formatNumber(n)} <span className="text-[14px] font-normal text-muted">OMR</span>
  </>
);

export default function ExpensesPage() {
  const expenses = useStore((s) => s.expenses);
  const payments = useStore((s) => s.payments);
  const properties = useStore((s) => s.properties);
  const units = useStore((s) => s.units);
  const deleteExpense = useStore((s) => s.deleteExpense);
  const thisMonth = currentMonth();
  const [month, setMonth] = useState(thisMonth);
  const [category, setCategory] = useState("all");
  const [prop, setProp] = useState("all");
  const [adding, setAdding] = useState(false);
  const [toDelete, setToDelete] = useState<Expense | null>(null);

  const propMap = useMemo(() => byId(properties), [properties]);
  const unitMap = useMemo(() => byId(units), [units]);
  const months = [...new Set([thisMonth, ...expenses.map((e) => monthOf(e.date))])].sort().reverse();
  const rows = expenses
    .filter((e) => (month === "all" || monthOf(e.date) === month) && (category === "all" || e.category === category) && (prop === "all" || e.propertyId === prop))
    .sort((a, b) => b.date.localeCompare(a.date));
  const total = rows.reduce((s, e) => s + e.amount, 0);
  const cash = useMemo(() => monthlyCashflow({ payments, expenses }), [payments, expenses]);
  const now = cash[cash.length - 1];
  const prev = cash[cash.length - 2];
  const place = (e: Expense) => {
    const unit = e.unitId ? unitMap.get(e.unitId)?.label : undefined;
    return `${propMap.get(e.propertyId)?.name ?? "—"}${unit ? ` · ${unit}` : ""}`;
  };
  const del = (e: Expense) => (
    <button onClick={() => setToDelete(e)} className="rounded-lg p-2 text-muted hover:bg-over-bg hover:text-over" aria-label={`Delete ${e.description}`}>
      <Icon name="trash" size={16} />
    </button>
  );

  return (
    <div>
      <PageHeader
        title="Expenses"
        sub="What you spend on each property"
        actions={
          <Button variant="primary" onClick={() => setAdding(true)}>
            + Add expense
          </Button>
        }
      />
      <div className="mb-[18px] grid grid-cols-2 gap-2.5 md:grid-cols-3 md:gap-3.5">
        <Kpi label="Spent this month" value={omr(now.spent)} note={`${formatOMR(prev.spent)} last month`} />
        <Kpi label="Net income this month" value={omr(now.net)} valueClass={now.net < 0 ? "text-over" : "text-paid"} note="Rent collected minus expenses" />
        <div className="col-span-2 md:col-span-1">
          <Kpi label="Spent in 6 months" value={omr(cash.reduce((s, c) => s + c.spent, 0))} note={`Net income ${formatOMR(cash.reduce((s, c) => s + c.net, 0))}`} />
        </div>
      </div>
      <Card>
        <div className="mb-3 grid grid-cols-2 gap-2.5 sm:flex sm:items-center">
          <FilterSelect label="Month" value={month} onChange={setMonth} className="col-span-2 sm:w-48">
            <option value="all">All months</option>
            {months.map((m) => (
              <option key={m} value={m}>
                {formatMonth(m)}
              </option>
            ))}
          </FilterSelect>
          <FilterSelect label="Category" value={category} onChange={setCategory} className="sm:w-48">
            <option value="all">All categories</option>
            {EXPENSE_CATEGORIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </FilterSelect>
          <FilterSelect label="Property" value={prop} onChange={setProp} className="sm:w-52">
            <option value="all">All properties</option>
            {properties.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </FilterSelect>
          <div className="col-span-2 text-[13px] text-muted sm:ml-auto">
            Total <b className="tabular text-ink">{formatOMR(total)}</b>
          </div>
        </div>
        <DataTable
          rows={rows}
          rowKey={(e) => e.id}
          empty={<EmptyState icon="receipt" title="No expenses found" text="No expenses match these filters." />}
          columns={[
            { key: "d", header: "Date", cell: (e) => <span className="whitespace-nowrap">{formatDate(e.date)}</span> },
            { key: "x", header: "Expense", cell: (e) => <div><b className="block font-semibold">{e.description}</b><span className="text-xs text-muted">{e.vendor || "—"}</span></div> },
            { key: "c", header: "Category", cell: (e) => <Tag>{e.category}</Tag> },
            { key: "p", header: "Property", cell: (e) => place(e) },
            { key: "a", header: "Amount", align: "right", cell: (e) => <span className="tabular whitespace-nowrap font-semibold">{formatOMR(e.amount)}</span> },
            { key: "del", header: <span className="sr-only">Actions</span>, align: "right", cell: del },
          ]}
          mobile={(e) => (
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <b className="block truncate font-semibold">{e.description}</b>
                <div className="text-xs text-muted">{e.category} · {formatDate(e.date)}</div>
                <div className="truncate text-xs text-muted">{place(e)}</div>
              </div>
              <div className="flex shrink-0 items-center">
                <span className="tabular font-semibold">{formatOMR(e.amount)}</span>
                {del(e)}
              </div>
            </div>
          )}
        />
      </Card>
      {adding && <ExpenseForm onClose={() => setAdding(false)} />}
      <ConfirmDialog
        open={!!toDelete}
        onClose={() => setToDelete(null)}
        onConfirm={() => {
          if (!toDelete) return;
          deleteExpense(toDelete.id);
          toast(`${toDelete.description} deleted`);
        }}
        title="Delete expense?"
        body={toDelete ? `${toDelete.description} (${formatOMR(toDelete.amount)}) will be removed.` : ""}
      />
    </div>
  );
}

function ExpenseForm({ onClose }: { onClose: () => void }) {
  const addExpense = useStore((s) => s.addExpense);
  const [f, setF] = useState({ description: "", category: "Maintenance" as ExpenseCategory, propertyId: "", unitId: "", vendor: "", amount: "", date: todayISO(), method: "Bank transfer" as PaymentMethod });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const submit = () => {
    const e: Record<string, string> = {};
    if (!f.description.trim()) e.description = "Enter what the expense was for";
    if (!f.propertyId) e.propertyId = "Choose a property";
    if (!(Number(f.amount) > 0)) e.amount = "Amount must be more than 0";
    if (!f.date) e.date = "Choose the date";
    else if (f.date > todayISO()) e.date = "Date can't be in the future";
    setErrors(e);
    if (Object.keys(e).length) return;
    addExpense({ ...f, description: f.description.trim(), vendor: f.vendor.trim(), unitId: f.unitId || null, amount: Number(f.amount) });
    toast(`${formatOMR(Number(f.amount))} expense added`);
    onClose();
  };
  return (
    <Sheet open onClose={onClose} title="Add expense" onSubmit={submit} submitLabel="Add expense">
      <Field label="Description" htmlFor="e-desc" error={errors.description} required>
        <Input id="e-desc" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} invalid={!!errors.description} placeholder="e.g. Water pump repair" />
      </Field>
      <Field label="Category" htmlFor="e-cat" required>
        <Select id="e-cat" value={f.category} onChange={(e) => setF({ ...f, category: e.target.value as ExpenseCategory })}>
          {EXPENSE_CATEGORIES.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </Select>
      </Field>
      <PlaceFields propertyId={f.propertyId} unitId={f.unitId} onChange={(propertyId, unitId) => setF({ ...f, propertyId, unitId })} error={errors.propertyId} commonLabel="Whole property" />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Amount (OMR)" htmlFor="e-amount" error={errors.amount} required>
          <Input id="e-amount" type="number" min="0" step="any" inputMode="decimal" value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value })} invalid={!!errors.amount} />
        </Field>
        <Field label="Date" htmlFor="e-date" error={errors.date} required>
          <Input id="e-date" type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} invalid={!!errors.date} />
        </Field>
      </div>
      <Field label="Paid to" htmlFor="e-vendor">
        <Input id="e-vendor" value={f.vendor} onChange={(e) => setF({ ...f, vendor: e.target.value })} placeholder="Optional" />
      </Field>
      <Field label="Method" htmlFor="e-method" required>
        <Select id="e-method" value={f.method} onChange={(e) => setF({ ...f, method: e.target.value as PaymentMethod })}>
          {PAYMENT_METHODS.map((m) => (
            <option key={m}>{m}</option>
          ))}
        </Select>
      </Field>
    </Sheet>
  );
}
