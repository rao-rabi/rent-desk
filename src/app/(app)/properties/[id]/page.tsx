"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { toast, useUI } from "@/lib/ui";
import { activeTenantForUnit, propertyStats } from "@/lib/selectors";
import { formatOMR } from "@/lib/format";
import { Button, Card, EmptyState, Field, Input, Kpi, PageHeader, UnitChip } from "@/components/ui";
import { ConfirmDialog, Modal, Sheet } from "@/components/overlays";
import { DataTable } from "@/components/DataTable";
import { Icon } from "@/components/Icon";
import type { Unit } from "@/lib/types";

export default function PropertyDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const property = useStore((s) => s.properties.find((p) => p.id === id));
  const allUnits = useStore((s) => s.units);
  const tenants = useStore((s) => s.tenants);
  const deleteProperty = useStore((s) => s.deleteProperty);
  const deleteUnit = useStore((s) => s.deleteUnit);
  const openSheet = useUI((s) => s.openSheet);

  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<Unit | null>(null);
  const [removing, setRemoving] = useState<Unit | null>(null);
  const [removeProperty, setRemoveProperty] = useState(false);

  const units = useMemo(
    () => allUnits.filter((u) => u.propertyId === id).sort((a, b) => a.label.localeCompare(b.label, undefined, { numeric: true })),
    [allUnits, id],
  );

  if (!property) {
    return (
      <Card>
        <EmptyState icon="building" title="Property not found" text="It may have been deleted, or the demo data was reset." action={<Button onClick={() => router.push("/properties")}>Back to properties</Button>} />
      </Card>
    );
  }

  const stats = propertyStats({ units: allUnits, tenants }, property.id);
  const vacant = stats.total - stats.occupied;

  return (
    <div>
      <PageHeader
        back={{ href: "/properties", label: "Properties" }}
        title={property.name}
        sub={
          <span className="inline-flex items-center gap-1">
            <Icon name="pin" size={13} /> {property.address} · {property.type}
          </span>
        }
        actions={
          <>
            <Button
              variant="danger-ghost"
              icon="trash"
              onClick={() =>
                stats.occupied > 0
                  ? toast(`${property.name} still has ${stats.occupied} active tenant${stats.occupied > 1 ? "s" : ""}. End their contracts before deleting it.`, "error")
                  : setRemoveProperty(true)
              }
            >
              Delete
            </Button>
            <Button variant="primary" onClick={() => setAdding(true)}>
              + Add unit
            </Button>
          </>
        }
      />

      <div className="mb-[18px] grid grid-cols-2 gap-2.5 md:grid-cols-4 md:gap-3.5">
        <Kpi label="Units" value={stats.total} note={`${vacant} vacant`} />
        <Kpi label="Occupancy" value={`${stats.pct}%`} bar={stats.pct} />
        <Kpi label="Monthly rent roll" value={<>{stats.rentRoll.toLocaleString("en-US")} <span className="text-[14px] font-normal text-muted">OMR</span></>} />
        <Kpi label="Area" value={<span className="text-[18px] md:text-[20px]">{property.area}</span>} note="Muscat Governorate" />
      </div>

      <Card title="Units" action={<span className="text-[13px] text-muted">{units.length} total</span>}>
        <DataTable
          rows={units}
          rowKey={(u) => u.id}
          empty={<EmptyState icon="door" title="No units yet" text="Add the apartments, shops or villas in this property." action={<Button variant="primary" onClick={() => setAdding(true)}>+ Add unit</Button>} />}
          columns={[
            { key: "l", header: "Unit", cell: (u) => <span className="font-semibold">{u.label}</span> },
            { key: "b", header: "Bedrooms", cell: (u) => (u.bedrooms ? u.bedrooms : <span className="text-muted">—</span>) },
            {
              key: "r",
              header: "Rent",
              cell: (u) => (
                <span className="inline-flex items-center gap-1.5">
                  <span className="tabular whitespace-nowrap font-semibold">{formatOMR(u.monthlyRent)}</span>
                  <button onClick={() => setEditing(u)} className="rounded p-1 text-muted hover:bg-brand-soft hover:text-brand" aria-label={`Edit rent for ${u.label}`}>
                    <Icon name="pencil" size={14} />
                  </button>
                </span>
              ),
            },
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
                  <Button size="sm" variant="ghost" onClick={() => openSheet({ kind: "tenant", unitId: u.id })}>
                    Assign tenant
                  </Button>
                );
              },
            },
            {
              key: "a",
              header: <span className="sr-only">Actions</span>,
              align: "right",
              cell: (u) =>
                u.status === "Vacant" ? (
                  <button onClick={() => setRemoving(u)} className="rounded-lg p-2 text-muted hover:bg-over-bg hover:text-over" aria-label={`Delete unit ${u.label}`}>
                    <Icon name="trash" size={16} />
                  </button>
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
                    {u.bedrooms ? `${u.bedrooms} bed · ` : ""}
                    {t ? (
                      <Link href={`/tenants/${t.id}`} className="font-medium text-ink underline-offset-2 hover:underline">
                        {t.name}
                      </Link>
                    ) : (
                      "No tenant"
                    )}
                  </div>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1">
                  <button onClick={() => setEditing(u)} className="tabular inline-flex items-center gap-1 rounded font-semibold" aria-label={`Edit rent for ${u.label}`}>
                    {formatOMR(u.monthlyRent)} <Icon name="pencil" size={13} className="text-muted" />
                  </button>
                  {!t && (
                    <button onClick={() => openSheet({ kind: "tenant", unitId: u.id })} className="rounded text-xs font-semibold text-brand">
                      Assign tenant
                    </button>
                  )}
                </div>
              </div>
            );
          }}
        />
      </Card>

      {adding && <AddUnitSheet propertyId={property.id} existing={units} onClose={() => setAdding(false)} />}
      {editing && <EditRentModal unit={editing} onClose={() => setEditing(null)} />}
      <ConfirmDialog
        open={!!removing}
        onClose={() => setRemoving(null)}
        onConfirm={() => {
          if (!removing) return;
          deleteUnit(removing.id);
          toast(`Unit ${removing.label} deleted`);
        }}
        title={`Delete unit ${removing?.label ?? ""}?`}
        body="The vacant unit will be removed from this property."
      />
      <ConfirmDialog
        open={removeProperty}
        onClose={() => setRemoveProperty(false)}
        onConfirm={() => {
          deleteProperty(property.id);
          toast(`${property.name} deleted`);
          router.push("/properties");
        }}
        title={`Delete ${property.name}?`}
        body={`The property and its ${stats.total} vacant unit${stats.total === 1 ? "" : "s"} will be removed.`}
        confirmLabel="Delete property"
      />
    </div>
  );
}

function AddUnitSheet({ propertyId, existing, onClose }: { propertyId: string; existing: Unit[]; onClose: () => void }) {
  const addUnit = useStore((s) => s.addUnit);
  const property = useStore((s) => s.properties.find((p) => p.id === propertyId));
  const commercial = property?.type === "Commercial";
  const [f, setF] = useState({ label: "", bedrooms: commercial ? "0" : "2", rent: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const submit = () => {
    const e: Record<string, string> = {};
    const label = f.label.trim();
    if (!label) e.label = "Enter a unit label";
    else if (existing.some((u) => u.label.toLowerCase() === label.toLowerCase())) e.label = `${label} already exists in this property`;
    if (f.bedrooms === "" || Number(f.bedrooms) < 0 || !Number.isInteger(Number(f.bedrooms))) e.bedrooms = "Enter 0 or more";
    if (!(Number(f.rent) > 0)) e.rent = "Rent must be more than 0";
    setErrors(e);
    if (Object.keys(e).length) return;
    addUnit({ propertyId, label, bedrooms: Number(f.bedrooms), monthlyRent: Number(f.rent) });
    toast(`Unit ${label} added as vacant`);
    onClose();
  };

  return (
    <Sheet open onClose={onClose} title="Add unit" description={property?.name} onSubmit={submit} submitLabel="Add unit">
      <Field label="Unit label" htmlFor="u-label" error={errors.label} hint={commercial ? "e.g. Shop 4" : property?.type === "Villas" ? "e.g. Villa 4" : "e.g. A-105"} required>
        <Input id="u-label" value={f.label} onChange={(e) => setF({ ...f, label: e.target.value })} invalid={!!errors.label} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Bedrooms" htmlFor="u-bed" error={errors.bedrooms} hint="Use 0 for shops and offices" required>
          <Input id="u-bed" type="number" min="0" step="1" value={f.bedrooms} onChange={(e) => setF({ ...f, bedrooms: e.target.value })} invalid={!!errors.bedrooms} />
        </Field>
        <Field label="Monthly rent (OMR)" htmlFor="u-rent" error={errors.rent} required>
          <Input id="u-rent" type="number" min="0" step="any" inputMode="decimal" value={f.rent} onChange={(e) => setF({ ...f, rent: e.target.value })} invalid={!!errors.rent} />
        </Field>
      </div>
    </Sheet>
  );
}

function EditRentModal({ unit, onClose }: { unit: Unit; onClose: () => void }) {
  const update = useStore((s) => s.updateUnitRent);
  const tenant = useStore((s) => activeTenantForUnit(s.tenants, unit.id));
  const [rent, setRent] = useState(String(unit.monthlyRent));
  const [error, setError] = useState("");

  const submit = () => {
    if (!(Number(rent) > 0)) return setError("Rent must be more than 0");
    update(unit.id, Number(rent));
    toast(`Rent for ${unit.label} updated to ${formatOMR(Number(rent))}`);
    onClose();
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={`Edit rent · ${unit.label}`}
      onSubmit={submit}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="primary">
            Save rent
          </Button>
        </>
      }
    >
      <div className="text-ink">
        <Field
          label="Monthly rent (OMR)"
          htmlFor="er-rent"
          error={error}
          hint={tenant ? `${tenant.name}'s rent will change too. Rent already billed stays the same.` : "Applies to the next tenant."}
          required
        >
          <Input id="er-rent" type="number" min="0" step="any" inputMode="decimal" value={rent} onChange={(e) => setRent(e.target.value)} invalid={!!error} />
        </Field>
      </div>
    </Modal>
  );
}
