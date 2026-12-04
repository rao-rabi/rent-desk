"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useStore } from "@/lib/store";
import { toast } from "@/lib/ui";
import { propertyStats } from "@/lib/selectors";
import { formatOMR } from "@/lib/format";
import { Button, Card, EmptyState, Field, Input, PageHeader, ProgressBar, Select, Tag } from "@/components/ui";
import { Sheet } from "@/components/overlays";
import { Icon } from "@/components/Icon";
import { MUSCAT_AREAS, PROPERTY_TYPES, type PropertyType } from "@/lib/types";

export default function PropertiesPage() {
  const properties = useStore((s) => s.properties);
  const units = useStore((s) => s.units);
  const tenants = useStore((s) => s.tenants);
  const [adding, setAdding] = useState(false);

  const totalRoll = properties.reduce((s, p) => s + propertyStats({ units, tenants }, p.id).rentRoll, 0);

  return (
    <div>
      <PageHeader
        title="Properties"
        sub={`${properties.length} properties · ${formatOMR(totalRoll)} monthly rent roll`}
        actions={
          <Button variant="primary" onClick={() => setAdding(true)}>
            + Add property
          </Button>
        }
      />
      {properties.length === 0 ? (
        <Card>
          <EmptyState icon="building" title="No properties yet" text="Add a building, commercial block or villa compound to get started." action={<Button variant="primary" onClick={() => setAdding(true)}>+ Add property</Button>} />
        </Card>
      ) : (
        <div className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-3">
          {properties.map((p) => {
            const s = propertyStats({ units, tenants }, p.id);
            return (
              <Link
                key={p.id}
                href={`/properties/${p.id}`}
                className="group overflow-hidden rounded-xl border border-line bg-white transition-shadow hover:shadow-md focus-visible:shadow-md"
              >
                <div className="relative flex h-28 items-end p-4" style={{ background: `linear-gradient(135deg, ${p.color}, ${p.color}cc)` }}>
                  <Icon name="building" size={64} strokeWidth={1.2} className="absolute right-4 top-4 text-white/25" />
                  <span className="rounded-md bg-white/90 px-2 py-0.5 text-xs font-semibold" style={{ color: p.color }}>
                    {p.type}
                  </span>
                </div>
                <div className="px-[18px] py-4">
                  <div className="text-[16px] font-bold group-hover:text-brand">{p.name}</div>
                  <div className="mt-0.5 flex items-center gap-1 text-[13px] text-muted">
                    <Icon name="pin" size={13} /> {p.area}, Muscat
                  </div>
                  <div className="mt-4 flex justify-between text-[13px]">
                    <span className="text-muted">Occupancy</span>
                    <span className="font-semibold">
                      {s.occupied} / {s.total} units
                    </span>
                  </div>
                  <ProgressBar value={s.pct} className="mt-2" />
                  <div className="mt-4 flex items-center justify-between border-t border-line pt-3">
                    <span className="text-[13px] text-muted">Monthly rent roll</span>
                    <span className="tabular font-bold">{formatOMR(s.rentRoll)}</span>
                  </div>
                  {s.total === 0 && (
                    <div className="mt-3">
                      <Tag>No units yet · open to add</Tag>
                    </div>
                  )}
                </div>
              </Link>
            );
          })}
        </div>
      )}
      {adding && <AddPropertySheet onClose={() => setAdding(false)} />}
    </div>
  );
}

function AddPropertySheet({ onClose }: { onClose: () => void }) {
  const addProperty = useStore((s) => s.addProperty);
  const router = useRouter();
  const [f, setF] = useState({ name: "", area: "", type: "Residential" as PropertyType, address: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const submit = () => {
    const e: Record<string, string> = {};
    if (!f.name.trim()) e.name = "Enter a property name";
    if (!f.area) e.area = "Choose an area";
    if (!f.address.trim()) e.address = "Enter the address";
    setErrors(e);
    if (Object.keys(e).length) return;
    const id = addProperty({ ...f, name: f.name.trim(), address: f.address.trim() });
    toast(`${f.name.trim()} added. Now add its units.`);
    onClose();
    router.push(`/properties/${id}`);
  };

  return (
    <Sheet open onClose={onClose} title="Add property" onSubmit={submit} submitLabel="Add property">
      <Field label="Property name" htmlFor="pr-name" error={errors.name} required>
        <Input id="pr-name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} invalid={!!errors.name} placeholder="e.g. Azaiba Heights" />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Area" htmlFor="pr-area" error={errors.area} required>
          <Select id="pr-area" value={f.area} onChange={(e) => setF({ ...f, area: e.target.value })} invalid={!!errors.area}>
            <option value="">Select area</option>
            {MUSCAT_AREAS.map((a) => (
              <option key={a}>{a}</option>
            ))}
          </Select>
        </Field>
        <Field label="Type" htmlFor="pr-type" required>
          <Select id="pr-type" value={f.type} onChange={(e) => setF({ ...f, type: e.target.value as PropertyType })}>
            {PROPERTY_TYPES.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </Select>
        </Field>
      </div>
      <Field label="Address" htmlFor="pr-address" error={errors.address} required>
        <Input id="pr-address" value={f.address} onChange={(e) => setF({ ...f, address: e.target.value })} invalid={!!errors.address} placeholder="Way, building number, area" />
      </Field>
    </Sheet>
  );
}
