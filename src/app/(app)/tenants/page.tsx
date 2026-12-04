"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useStore } from "@/lib/store";
import { useUI } from "@/lib/ui";
import { byId, contractProgress } from "@/lib/selectors";
import { currentMonth, formatDate, formatOMR } from "@/lib/format";
import { Avatar, Button, Card, EmptyState, FilterSelect, PageHeader, SearchInput, Tag } from "@/components/ui";
import { DataTable } from "@/components/DataTable";
import { PaymentChip } from "@/components/PaymentChip";
import type { Tenant } from "@/lib/types";

export default function TenantsPage() {
  const tenants = useStore((s) => s.tenants);
  const units = useStore((s) => s.units);
  const properties = useStore((s) => s.properties);
  const payments = useStore((s) => s.payments);
  const openSheet = useUI((s) => s.openSheet);
  const router = useRouter();

  const [q, setQ] = useState("");
  const [prop, setProp] = useState("all");
  const [state, setState] = useState("active");

  const unitMap = useMemo(() => byId(units), [units]);
  const propMap = useMemo(() => byId(properties), [properties]);
  const month = currentMonth();
  const thisMonthPay = useMemo(() => new Map(payments.filter((p) => p.month === month).map((p) => [p.tenantId, p])), [payments, month]);

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return tenants
      .filter((t) => (state === "all" ? true : state === "active" ? t.active : !t.active))
      .filter((t) => prop === "all" || unitMap.get(t.unitId)?.propertyId === prop)
      .filter((t) => {
        if (!needle) return true;
        const u = unitMap.get(t.unitId);
        return (
          t.name.toLowerCase().includes(needle) ||
          (u?.label.toLowerCase().includes(needle) ?? false) ||
          t.phone.replace(/\s/g, "").includes(needle.replace(/\s/g, "")) ||
          t.email.toLowerCase().includes(needle)
        );
      })
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [tenants, q, prop, state, unitMap]);

  const unitLine = (t: Tenant) => {
    const u = unitMap.get(t.unitId);
    return `${u?.label ?? "—"} · ${propMap.get(u?.propertyId ?? "")?.name ?? ""}`;
  };
  const activeCount = tenants.filter((t) => t.active).length;
  const filtered = q || prop !== "all" || state !== "active";

  return (
    <div>
      <PageHeader
        title="Tenants"
        sub={`${activeCount} active tenants`}
        actions={
          <Button variant="primary" onClick={() => openSheet({ kind: "tenant" })}>
            + Add tenant
          </Button>
        }
      />
      <Card>
        <div className="mb-3 flex flex-col gap-2.5 sm:flex-row">
          <SearchInput value={q} onChange={setQ} placeholder="Search name, unit or phone" label="Search tenants" />
          <div className="grid grid-cols-2 gap-2.5 sm:flex">
            <FilterSelect label="Filter by property" value={prop} onChange={setProp} className="sm:w-52">
              <option value="all">All properties</option>
              {properties.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </FilterSelect>
            <FilterSelect label="Filter by tenancy" value={state} onChange={setState} className="sm:w-36">
              <option value="active">Active</option>
              <option value="former">Former</option>
              <option value="all">All tenants</option>
            </FilterSelect>
          </div>
        </div>
        <DataTable
          rows={rows}
          rowKey={(t) => t.id}
          onRowClick={(t) => router.push(`/tenants/${t.id}`)}
          rowLabel={(t) => `Open ${t.name}`}
          empty={
            filtered ? (
              <EmptyState icon="search" title="No tenants match" text="Try a different name, unit or filter." action={<Button onClick={() => { setQ(""); setProp("all"); setState("active"); }}>Clear filters</Button>} />
            ) : (
              <EmptyState icon="users" title="No tenants yet" text="Add your first tenant to start tracking rent." action={<Button variant="primary" onClick={() => openSheet({ kind: "tenant" })}>+ Add tenant</Button>} />
            )
          }
          columns={[
            {
              key: "name",
              header: "Tenant",
              cell: (t) => (
                <div className="flex items-center gap-3">
                  <Avatar name={t.name} color={propMap.get(unitMap.get(t.unitId)?.propertyId ?? "")?.color} size={34} />
                  <div className="min-w-0">
                    <b className="block font-semibold">{t.name}</b>
                    <span className="text-xs text-muted">{t.email || "No email"}</span>
                  </div>
                </div>
              ),
            },
            { key: "unit", header: "Unit", cell: (t) => <span className="text-[13px]">{unitLine(t)}</span> },
            { key: "phone", header: "Phone", cell: (t) => <span className="tabular whitespace-nowrap">{t.phone}</span> },
            { key: "rent", header: "Rent", cell: (t) => <span className="tabular whitespace-nowrap font-semibold">{formatOMR(t.monthlyRent)}</span> },
            {
              key: "contract",
              header: "Contract ends",
              cell: (t) => {
                const { daysLeft } = contractProgress(t);
                return (
                  <span className={`whitespace-nowrap ${t.active && daysLeft <= 90 ? "font-semibold text-partial" : ""}`}>
                    {formatDate(t.contractEnd)}
                  </span>
                );
              },
            },
            {
              key: "status",
              header: "This month",
              cell: (t) => (!t.active ? <Tag>Former</Tag> : thisMonthPay.get(t.id) ? <PaymentChip p={thisMonthPay.get(t.id)!} compact /> : <Tag>No charge</Tag>),
            },
          ]}
          mobile={(t) => (
            <div className="flex items-center gap-3">
              <Avatar name={t.name} color={propMap.get(unitMap.get(t.unitId)?.propertyId ?? "")?.color} size={38} />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <b className="truncate font-semibold">{t.name}</b>
                  {!t.active ? <Tag>Former</Tag> : thisMonthPay.get(t.id) && <PaymentChip p={thisMonthPay.get(t.id)!} compact />}
                </div>
                <div className="truncate text-xs text-muted">{unitLine(t)}</div>
                <div className="mt-0.5 text-xs text-muted">
                  {t.phone} · {formatOMR(t.monthlyRent)}/mo
                </div>
              </div>
            </div>
          )}
        />
      </Card>
    </div>
  );
}
