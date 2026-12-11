"use client";

import Link from "next/link";
import { useMemo } from "react";
import { useRouter } from "next/navigation";
import { useStore } from "@/lib/store";
import { useUI } from "@/lib/ui";
import { byId, contractsEndingByMonth, dashboardKpis, expensesByCategory, isLowStock, monthlyCashflow, rentBreakdown, expiringContracts, paymentStatus, propertyStats, statusRank } from "@/lib/selectors";
import { currentMonth, formatDateShort, formatMonth, formatMonthShort, formatNumber, formatOMR, todayISO } from "@/lib/format";
import { Button, Card, EmptyState, Kpi, LinkButton, ProgressBar } from "@/components/ui";
import { DataTable } from "@/components/DataTable";
import { BarList, CHART, ChartCard, ColumnChart, Donut } from "@/components/charts";
import { Icon } from "@/components/Icon";
import { PaymentChip } from "@/components/PaymentChip";
import type { Payment } from "@/lib/types";

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

export default function DashboardPage() {
  const data = useStore();
  const openSheet = useUI((s) => s.openSheet);
  const router = useRouter();
  const month = currentMonth();
  const today = todayISO();

  const kpi = useMemo(() => dashboardKpis(data), [data]);
  const tenantMap = useMemo(() => byId(data.tenants), [data.tenants]);
  const unitMap = useMemo(() => byId(data.units), [data.units]);
  const propMap = useMemo(() => byId(data.properties), [data.properties]);

  const rows = useMemo(
    () =>
      data.payments
        .filter((p) => p.month === month)
        .map((p) => ({ p, status: paymentStatus(p, today) }))
        .sort((a, b) => statusRank(a.status) - statusRank(b.status) || a.p.dueDate.localeCompare(b.p.dueDate)),
    [data.payments, month, today],
  );
  const cash = useMemo(() => monthlyCashflow(data), [data]);
  const spend = useMemo(() => expensesByCategory(data.expenses.filter((e) => e.date.slice(0, 7) >= cash[0].month)), [data.expenses, cash]);
  const ending = useMemo(() => contractsEndingByMonth(data.tenants), [data.tenants]);
  const rent = useMemo(() => rentBreakdown(data.payments), [data.payments]);
  const openJobs = data.maintenance.filter((m) => m.status !== "Resolved");
  const lowStock = data.inventory.filter(isLowStock);
  const expiring = useMemo(() => expiringContracts(data.tenants), [data.tenants]);

  const tenantOf = (p: Payment) => tenantMap.get(p.tenantId);
  const propOf = (p: Payment) => propMap.get(unitMap.get(p.unitId)?.propertyId ?? "");


  return (
    <div>
      <div className="mb-5 flex flex-col items-start justify-between gap-3 md:flex-row md:items-center">
        <div>
          <h1 className="text-[22px] font-bold">
            {greeting()}, {data.profile.name}
          </h1>
          <div className="mt-0.5 text-muted">{formatMonth(month)} overview</div>
        </div>
        <div className="flex gap-2.5">
          <Button onClick={() => openSheet({ kind: "tenant" })}>+ Add tenant</Button>
          <Button variant="primary" onClick={() => openSheet({ kind: "payment" })}>
            + Record payment
          </Button>
        </div>
      </div>

      <div className="mb-[18px] grid grid-cols-2 gap-2.5 md:gap-3.5 lg:grid-cols-4">
        <Kpi label="Properties" value={kpi.properties} note={`${kpi.totalUnits} units in total`} />
        <Kpi label="Occupancy" value={`${kpi.occupancy}%`} bar={kpi.occupancy} note={`${kpi.occupied} of ${kpi.totalUnits} units occupied`} />
        <Kpi
          label="Rent collected"
          value={
            <>
              {formatNumber(kpi.collected)} <span className="text-[14px] font-normal text-muted">OMR</span>
            </>
          }
          bar={kpi.collectedPct}
          note={`of ${formatOMR(kpi.due)} due this month`}
        />
        <Kpi
          label="Overdue"
          value={kpi.overdueCount}
          valueClass={kpi.overdueCount ? "text-over" : "text-paid"}
          note={kpi.overdueCount ? `tenants · ${formatOMR(kpi.overdueAmount)} outstanding` : "Everyone is up to date"}
        />
      </div>

      <div className="mb-3.5 grid gap-3.5 lg:grid-cols-[1.7fr_1fr]">
        <ChartCard
          title="Rent collected and expenses"
          sub={`OMR per month. ${formatMonthShort(month)} is month to date.`}
          table={{ head: ["Month", "Collected", "Expenses", "Net"], rows: cash.map((c) => [formatMonthShort(c.month), formatNumber(c.income), formatNumber(c.spent), formatNumber(c.net)]) }}
        >
          <ColumnChart
            label="Rent collected and expenses by month"
            series={[{ name: "Rent collected", color: CHART.income }, { name: "Expenses", color: CHART.expense }]}
            data={cash.map((c) => ({ key: c.month, label: formatMonthShort(c.month).slice(0, 3), full: formatMonth(c.month), values: [c.income, c.spent] }))}
            format={formatOMR}
          />
        </ChartCard>
        <ChartCard
          title="Rent this month"
          table={{ head: ["Status", "OMR"], rows: [["Collected", formatNumber(rent.collected)], ["Overdue", formatNumber(rent.overdue)], ["Not due yet", formatNumber(rent.later)]] }}
        >
          <Donut
            center={`${kpi.collectedPct}%`}
            centerLabel="collected"
            format={formatOMR}
            parts={[
              { name: "Collected", color: CHART.income, value: rent.collected },
              { name: "Overdue", color: CHART.overdue, value: rent.overdue },
              { name: "Not due yet", color: CHART.info, value: rent.later },
            ]}
          />
        </ChartCard>
      </div>
      <div className="mb-3.5 grid gap-3.5 lg:grid-cols-2">
        <ChartCard title="Expenses by category" sub="Last 6 months" table={{ head: ["Category", "OMR"], rows: spend.map((e) => [e.category, formatNumber(e.amount)]) }}>
          {spend.length ? <BarList rows={spend.map((e) => ({ label: e.category, value: e.amount }))} color={CHART.expense} format={formatOMR} /> : <p className="py-6 text-center text-[13px] text-muted">No expenses recorded.</p>}
        </ChartCard>
        <ChartCard title="Contracts ending per month" sub="Next 12 months" table={{ head: ["Month", "Contracts"], rows: ending.map((e) => [formatMonthShort(e.month), e.count]) }}>
          <ColumnChart
            label="Contracts ending per month"
            capLabels
            series={[{ name: "ending", color: CHART.info }]}
            data={ending.map((e) => ({ key: e.month, label: formatMonthShort(e.month).slice(0, 3), full: formatMonth(e.month), values: [e.count] }))}
            format={(n) => `${n} contract${n === 1 ? "" : "s"}`}
          />
        </ChartCard>
      </div>
      <div className="mb-3.5 grid gap-3.5 lg:grid-cols-3">
        {([
          ["wrench", "/maintenance", `${openJobs.length} open maintenance job${openJobs.length === 1 ? "" : "s"}`, `${openJobs.filter((m) => m.priority === "Urgent").length} urgent`],
          ["box", "/inventory", `${lowStock.length} item${lowStock.length === 1 ? "" : "s"} low on stock`, lowStock.map((i) => i.name).join(", ") || "Stock levels are fine"],
          ["sparkle", "/assistant", "Ask the AI assistant", "Try: who is overdue this month?"],
        ] as const).map(([icon, href, title, text]) => (
          <Link key={href} href={href} className="flex min-w-0 items-center gap-3 rounded-xl border border-line bg-white px-[18px] py-4 transition-colors hover:bg-[#f8f9fa]">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand">
              <Icon name={icon} size={18} />
            </span>
            <span className="min-w-0 flex-1">
              <b className="block font-semibold">{title}</b>
              <span className="block truncate text-xs text-muted">{text}</span>
            </span>
            <Icon name="chevronRight" size={16} className="text-muted" />
          </Link>
        ))}
      </div>

      <div className="grid gap-3.5 lg:grid-cols-[1.7fr_1fr]">
        <Card title="Rent status this month" action={<LinkButton href="/rents">View all rents</LinkButton>} className="min-w-0">
          <DataTable
            rows={rows.slice(0, 8)}
            rowKey={(r) => r.p.id}
            onRowClick={(r) => router.push(`/tenants/${r.p.tenantId}`)}
            rowLabel={(r) => `Open ${tenantOf(r.p)?.name ?? "tenant"}`}
            empty={
              <EmptyState
                icon="wallet"
                title="No rent due this month"
                text="Add a tenant to start tracking rent."
                action={<Button variant="primary" onClick={() => openSheet({ kind: "tenant" })}>+ Add tenant</Button>}
              />
            }
            columns={[
              {
                key: "tenant",
                header: "Tenant",
                cell: (r) => (
                  <div>
                    <b className="block font-semibold">{tenantOf(r.p)?.name}</b>
                    <span className="text-xs text-muted">{propOf(r.p)?.name}</span>
                  </div>
                ),
              },
              { key: "unit", header: "Unit", cell: (r) => unitMap.get(r.p.unitId)?.label },
              { key: "amt", header: "Amount", cell: (r) => <span className="tabular whitespace-nowrap font-semibold">{formatOMR(r.p.amountDue)}</span> },
              { key: "due", header: "Due date", cell: (r) => <span className="whitespace-nowrap">{formatDateShort(r.p.dueDate)}</span> },
              { key: "status", header: "Status", cell: (r) => <PaymentChip p={r.p} /> },
            ]}
            mobile={(r) => (
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <b className="block truncate font-semibold">{tenantOf(r.p)?.name}</b>
                  <span className="text-xs text-muted">
                    {unitMap.get(r.p.unitId)?.label} · {propOf(r.p)?.name} · due {formatDateShort(r.p.dueDate)}
                  </span>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1">
                  <span className="tabular font-semibold">{formatOMR(r.p.amountDue)}</span>
                  {<PaymentChip p={r.p} />}
                </div>
              </div>
            )}
          />
          {rows.length > 8 && (
            <div className="mt-3 border-t border-line pt-3 text-center text-[13px] text-muted">
              Showing 8 of {rows.length} ·{" "}
              <Link href="/rents" className="rounded font-medium text-brand hover:underline">
                see all
              </Link>
            </div>
          )}
        </Card>

        <div className="flex min-w-0 flex-col gap-3.5">
          <Card title="Contracts expiring soon">
            {expiring.length === 0 ? (
              <p className="py-4 text-center text-[13px] text-muted">No contracts end in the next 90 days.</p>
            ) : (
              <ul>
                {expiring.map(({ tenant, days }) => (
                  <li key={tenant.id} className="border-b border-line last:border-b-0">
                    <Link href={`/tenants/${tenant.id}`} className="-mx-1 flex items-center justify-between rounded-md px-1 py-2.5 hover:bg-[#f8f9fa]">
                      <div>
                        <b className="block font-semibold">{tenant.name}</b>
                        <span className="text-xs text-muted">
                          {unitMap.get(tenant.unitId)?.label} · ends {formatDateShort(tenant.contractEnd)}
                        </span>
                      </div>
                      <span className={`text-xs font-semibold ${days < 30 ? "text-partial" : "text-muted"}`}>
                        {days === 0 ? "Today" : `${days} day${days === 1 ? "" : "s"}`}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card title="Properties" action={<LinkButton href="/properties">Manage</LinkButton>}>
            {data.properties.length === 0 ? (
              <p className="py-4 text-center text-[13px] text-muted">No properties yet.</p>
            ) : (
              data.properties.map((p) => {
                const s = propertyStats(data, p.id);
                const noun = p.type === "Commercial" ? "shops" : p.type === "Villas" ? "villas" : "units";
                return (
                  <Link key={p.id} href={`/properties/${p.id}`} className="-mx-1 block rounded-md px-1 py-[9px] hover:bg-[#f8f9fa]">
                    <div className="flex justify-between gap-2 text-[13px]">
                      <b className="font-semibold">{p.name}</b>
                      <span className="whitespace-nowrap text-muted">
                        {s.occupied} / {s.total} {noun}
                      </span>
                    </div>
                    <ProgressBar value={s.pct} className="mt-2.5" />
                  </Link>
                );
              })
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
