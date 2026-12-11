"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { toast, useUI } from "@/lib/ui";
import { byId, outstanding, paymentStatus, statusRank } from "@/lib/selectors";
import { currentMonth, formatDate, formatDateShort, formatMonth, formatNumber, formatOMR, todayISO } from "@/lib/format";
import { Button, Card, EmptyState, FilterSelect, Kpi, PageHeader } from "@/components/ui";
import { DataTable, stop } from "@/components/DataTable";
import { RentRoll } from "@/components/RentRoll";
import { PaymentChip } from "@/components/PaymentChip";
import type { Payment, PaymentStatus } from "@/lib/types";

const STATUSES: PaymentStatus[] = ["Paid", "Partial", "Overdue", "Upcoming"];

function csvCell(v: string | number) {
  const s = String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export default function RentsPage() {
  const payments = useStore((s) => s.payments);
  const tenants = useStore((s) => s.tenants);
  const units = useStore((s) => s.units);
  const properties = useStore((s) => s.properties);
  const openSheet = useUI((s) => s.openSheet);

  const thisMonth = currentMonth();
  const today = todayISO();
  const [month, setMonth] = useState(thisMonth);
  const [view, setView] = useState<"payments" | "roll">("payments");
  const [status, setStatus] = useState("all");
  const [prop, setProp] = useState("all");

  const tenantMap = useMemo(() => byId(tenants), [tenants]);
  const unitMap = useMemo(() => byId(units), [units]);
  const propMap = useMemo(() => byId(properties), [properties]);

  const months = useMemo(() => [...new Set([thisMonth, ...payments.map((p) => p.month)])].sort().reverse(), [payments, thisMonth]);

  const rows = useMemo(
    () =>
      payments
        .filter((p) => month === "all" || p.month === month)
        .map((p) => ({ p, s: paymentStatus(p, today) }))
        .filter((r) => status === "all" || r.s === status)
        .filter((r) => prop === "all" || unitMap.get(r.p.unitId)?.propertyId === prop)
        .sort((a, b) => b.p.month.localeCompare(a.p.month) || statusRank(a.s) - statusRank(b.s) || a.p.dueDate.localeCompare(b.p.dueDate)),
    [payments, month, status, prop, unitMap, today],
  );

  const totals = useMemo(() => {
    const due = rows.reduce((s, r) => s + r.p.amountDue, 0);
    const collected = rows.reduce((s, r) => s + Math.min(r.p.amountPaid, r.p.amountDue), 0);
    return { due, collected, outstanding: Math.round((due - collected) * 1000) / 1000 };
  }, [rows]);

  const name = (p: Payment) => tenantMap.get(p.tenantId)?.name ?? "Unknown tenant";
  const place = (p: Payment) => {
    const u = unitMap.get(p.unitId);
    return { unit: u?.label ?? "—", property: propMap.get(u?.propertyId ?? "")?.name ?? "—" };
  };

  const remind = (p: Payment, s: PaymentStatus) => {
    if (s === "Paid") toast(`Receipt sent to ${name(p)} (demo)`, "info");
    else toast(`Reminder sent to ${name(p)} (demo)`, "info");
  };

  const exportCsv = () => {
    const header = ["Tenant", "Property", "Unit", "Month", "Due date", "Amount due (OMR)", "Amount paid (OMR)", "Outstanding (OMR)", "Status", "Paid date", "Method", "Reference"];
    const lines = rows.map(({ p, s }) => {
      const { unit, property } = place(p);
      return [name(p), property, unit, p.month, p.dueDate, p.amountDue, p.amountPaid, outstanding(p), s, p.paidDate ?? "", p.method ?? "", p.reference].map(csvCell).join(",");
    });
    const csv = "﻿" + [header.join(","), ...lines].join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `rentdesk-payments-${month === "all" ? "all-months" : month}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast(`Exported ${rows.length} payment${rows.length === 1 ? "" : "s"} to CSV`);
  };

  const filtered = status !== "all" || prop !== "all";

  return (
    <div>
      <PageHeader
        title="Rents"
        sub={month === "all" ? "All months" : formatMonth(month)}
        actions={
          <>
            <Button icon="download" onClick={exportCsv} disabled={rows.length === 0}>
              Export CSV
            </Button>
            <Button variant="primary" onClick={() => openSheet({ kind: "payment", month: month === "all" ? undefined : month })}>
              + Record payment
            </Button>
          </>
        }
      />

      <div className="mb-[18px] inline-flex rounded-lg border border-line bg-white p-1" role="group" aria-label="View">
        {([["payments", "Rent payments"], ["roll", "Rent roll"]] as const).map(([v, text]) => (
          <button key={v} aria-pressed={view === v} onClick={() => setView(v)} className={`rounded-md px-3 py-1.5 text-[13px] font-semibold ${view === v ? "bg-brand-soft text-brand" : "text-muted hover:text-ink"}`}>
            {text}
          </button>
        ))}
      </div>

      {view === "roll" ? <RentRoll /> : <>
      <div className="mb-[18px] grid grid-cols-2 gap-2.5 md:grid-cols-3 md:gap-3.5">
        <Kpi label="Total due" value={<>{formatNumber(totals.due)} <span className="text-[14px] font-normal text-muted">OMR</span></>} note={`${rows.length} rent record${rows.length === 1 ? "" : "s"}`} />
        <Kpi
          label="Collected"
          value={<>{formatNumber(totals.collected)} <span className="text-[14px] font-normal text-muted">OMR</span></>}
          bar={totals.due ? Math.round((totals.collected / totals.due) * 100) : 0}
        />
        <div className="col-span-2 md:col-span-1">
          <Kpi
            label="Outstanding"
            valueClass={totals.outstanding > 0 ? "text-over" : "text-paid"}
            value={<>{formatNumber(totals.outstanding)} <span className="text-[14px] font-normal text-muted">OMR</span></>}
            note={`${rows.filter((r) => r.s === "Overdue").length} overdue`}
          />
        </div>
      </div>

      <Card>
        <div className="mb-3 grid grid-cols-2 gap-2.5 sm:flex">
          <FilterSelect label="Month" value={month} onChange={setMonth} className="col-span-2 sm:w-48">
            {months.map((m) => (
              <option key={m} value={m}>
                {formatMonth(m)}
              </option>
            ))}
            <option value="all">All months</option>
          </FilterSelect>
          <FilterSelect label="Status" value={status} onChange={setStatus} className="sm:w-40">
            <option value="all">All statuses</option>
            {STATUSES.map((s) => (
              <option key={s}>{s}</option>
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
        </div>

        <DataTable
          rows={rows}
          rowKey={(r) => r.p.id}
          empty={
            <EmptyState
              icon="wallet"
              title="No payments found"
              text={filtered ? "No rent records match these filters." : "There are no rent records for this month yet."}
              action={filtered ? <Button onClick={() => { setStatus("all"); setProp("all"); }}>Clear filters</Button> : undefined}
            />
          }
          columns={[
            {
              key: "t",
              header: "Tenant",
              cell: ({ p }) => (
                <div>
                  <Link href={`/tenants/${p.tenantId}`} className="rounded font-semibold hover:text-brand hover:underline">
                    {name(p)}
                  </Link>
                  <span className="block text-xs text-muted">
                    {place(p).unit} · {place(p).property}
                  </span>
                </div>
              ),
            },
            ...(month === "all" ? [{ key: "m", header: "Month", cell: ({ p }: { p: Payment }) => <span className="whitespace-nowrap">{formatMonth(p.month)}</span> }] : []),
            { key: "due", header: "Due date", cell: ({ p }) => <span className="whitespace-nowrap">{formatDate(p.dueDate)}</span> },
            { key: "amt", header: "Amount", cell: ({ p }) => <span className="tabular whitespace-nowrap font-semibold">{formatOMR(p.amountDue)}</span> },
            {
              key: "paid",
              header: "Paid",
              cell: ({ p }) => (
                <span className="tabular whitespace-nowrap">
                  {p.amountPaid ? formatOMR(p.amountPaid) : "—"}
                  {p.paidDate && <span className="block text-xs text-muted">{formatDateShort(p.paidDate)} · {p.method}</span>}
                </span>
              ),
            },
            { key: "s", header: "Status", cell: ({ p }) => <PaymentChip p={p} compact /> },
            {
              key: "a",
              header: <span className="sr-only">Actions</span>,
              align: "right",
              cell: ({ p, s }) => (
                <div className="flex justify-end gap-1.5" onClick={stop}>
                  {s !== "Paid" && (
                    <Button size="sm" variant="ghost" onClick={() => openSheet({ kind: "payment", tenantId: p.tenantId, month: p.month })}>
                      Record
                    </Button>
                  )}
                  <Button size="sm" icon={s === "Paid" ? "send" : "bell"} onClick={() => remind(p, s)}>
                    {s === "Paid" ? "Send receipt" : "Send reminder"}
                  </Button>
                </div>
              ),
            },
          ]}
          mobile={({ p, s }) => (
            <div>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <Link href={`/tenants/${p.tenantId}`} className="block truncate rounded font-semibold">
                    {name(p)}
                  </Link>
                  <div className="text-xs text-muted">
                    {place(p).unit} · {place(p).property}
                  </div>
                  <div className="text-xs text-muted">
                    {month === "all" && `${formatMonth(p.month)} · `}Due {formatDate(p.dueDate)}
                    {p.amountPaid > 0 && p.amountPaid < p.amountDue && ` · ${formatOMR(p.amountPaid)} paid`}
                  </div>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1">
                  <span className="tabular font-semibold">{formatOMR(p.amountDue)}</span>
                  <PaymentChip p={p} compact />
                </div>
              </div>
              <div className="mt-2.5 flex gap-2 [&>*]:flex-1">
                {s !== "Paid" && (
                  <Button size="sm" variant="primary" onClick={() => openSheet({ kind: "payment", tenantId: p.tenantId, month: p.month })}>
                    Record payment
                  </Button>
                )}
                <Button size="sm" icon={s === "Paid" ? "send" : "bell"} onClick={() => remind(p, s)}>
                  {s === "Paid" ? "Send receipt" : "Send reminder"}
                </Button>
              </div>
            </div>
          )}
        />
      </Card>
      </>}
    </div>
  );
}
