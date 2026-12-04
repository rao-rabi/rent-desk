"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { useUI } from "@/lib/ui";
import { activeTenantForUnit, byId } from "@/lib/selectors";
import { formatOMR } from "@/lib/format";
import { Button, Card, EmptyState, FilterSelect, Kpi, PageHeader, UnitChip } from "@/components/ui";
import { DataTable } from "@/components/DataTable";

export default function UnitsPage() {
  const units = useStore((s) => s.units);
  const tenants = useStore((s) => s.tenants);
  const properties = useStore((s) => s.properties);
  const openSheet = useUI((s) => s.openSheet);
  const [prop, setProp] = useState("all");
  const [status, setStatus] = useState("all");

  const propMap = useMemo(() => byId(properties), [properties]);
  const order = useMemo(() => new Map(properties.map((p, i) => [p.id, i])), [properties]);
  const rows = useMemo(
    () =>
      units
        .filter((u) => prop === "all" || u.propertyId === prop)
        .filter((u) => status === "all" || u.status === status)
        .sort((a, b) => (order.get(a.propertyId) ?? 0) - (order.get(b.propertyId) ?? 0) || a.label.localeCompare(b.label, undefined, { numeric: true })),
    [units, prop, status, order],
  );

  const vacant = units.filter((u) => u.status === "Vacant");
  const vacantRent = vacant.reduce((s, u) => s + u.monthlyRent, 0);
  const assign = (unitId: string) => openSheet({ kind: "tenant", unitId });

  return (
    <div>
      <PageHeader title="Units" sub={`${units.length} units across ${properties.length} properties`} />

      <div className="mb-[18px] grid grid-cols-2 gap-2.5 md:grid-cols-3 md:gap-3.5">
        <Kpi label="Occupied" value={units.length - vacant.length} note={`of ${units.length} units`} />
        <Kpi label="Vacant" value={vacant.length} valueClass={vacant.length ? "text-partial" : ""} note={vacant.map((u) => u.label).slice(0, 4).join(", ") || "Fully let"} />
        <div className="col-span-2 md:col-span-1">
          <Kpi label="Rent lost to vacancy" value={<>{vacantRent.toLocaleString("en-US")} <span className="text-[14px] font-normal text-muted">OMR / month</span></>} />
        </div>
      </div>

      <Card>
        <div className="mb-3 grid grid-cols-2 gap-2.5 sm:flex">
          <FilterSelect label="Filter by property" value={prop} onChange={setProp} className="sm:w-56">
            <option value="all">All properties</option>
            {properties.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </FilterSelect>
          <FilterSelect label="Filter by status" value={status} onChange={setStatus} className="sm:w-40">
            <option value="all">All statuses</option>
            <option value="Occupied">Occupied</option>
            <option value="Vacant">Vacant</option>
          </FilterSelect>
        </div>
        <DataTable
          rows={rows}
          rowKey={(u) => u.id}
          empty={
            <EmptyState
              icon="door"
              title="No units match"
              text="Try another property or status."
              action={<Button onClick={() => { setProp("all"); setStatus("all"); }}>Clear filters</Button>}
            />
          }
          columns={[
            { key: "l", header: "Unit", cell: (u) => <span className="font-semibold">{u.label}</span> },
            {
              key: "p",
              header: "Property",
              cell: (u) => (
                <Link href={`/properties/${u.propertyId}`} className="rounded hover:text-brand hover:underline">
                  {propMap.get(u.propertyId)?.name}
                </Link>
              ),
            },
            { key: "b", header: "Bedrooms", cell: (u) => (u.bedrooms ? u.bedrooms : <span className="text-muted">—</span>) },
            { key: "r", header: "Rent", cell: (u) => <span className="tabular whitespace-nowrap font-semibold">{formatOMR(u.monthlyRent)}</span> },
            { key: "s", header: "Status", cell: (u) => <UnitChip status={u.status} /> },
            {
              key: "t",
              header: "Tenant",
              cell: (u) => {
                const t = activeTenantForUnit(tenants, u.id);
                return t ? (
                  <Link href={`/tenants/${t.id}`} className="rounded font-medium hover:text-brand hover:underline">
                    {t.name}
                  </Link>
                ) : (
                  <span className="text-muted">—</span>
                );
              },
            },
            {
              key: "a",
              header: <span className="sr-only">Actions</span>,
              align: "right",
              cell: (u) =>
                u.status === "Vacant" ? (
                  <Button size="sm" variant="primary" onClick={() => assign(u.id)}>
                    Assign tenant
                  </Button>
                ) : null,
            },
          ]}
          mobile={(u) => {
            const t = activeTenantForUnit(tenants, u.id);
            return (
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <b className="font-semibold">{u.label}</b>
                    <UnitChip status={u.status} />
                  </div>
                  <div className="mt-0.5 truncate text-xs text-muted">
                    {propMap.get(u.propertyId)?.name}
                    {u.bedrooms ? ` · ${u.bedrooms} bed` : ""}
                  </div>
                  {t && (
                    <Link href={`/tenants/${t.id}`} className="mt-0.5 block truncate rounded text-xs font-medium">
                      {t.name}
                    </Link>
                  )}
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1.5">
                  <span className="tabular font-semibold">{formatOMR(u.monthlyRent)}</span>
                  {u.status === "Vacant" && (
                    <Button size="sm" variant="primary" onClick={() => assign(u.id)}>
                      Assign tenant
                    </Button>
                  )}
                </div>
              </div>
            );
          }}
        />
      </Card>
    </div>
  );
}
