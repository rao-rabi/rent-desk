"use client";

import { Field, Select } from "../ui";
import { useStore } from "@/lib/store";

/** Property picker plus an optional unit within it. */
export function PlaceFields({ propertyId, unitId, onChange, error, commonLabel }: { propertyId: string; unitId: string; onChange: (propertyId: string, unitId: string) => void; error?: string; commonLabel: string }) {
  const properties = useStore((s) => s.properties);
  const units = useStore((s) => s.units);
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="Property" htmlFor="place-property" error={error} required>
        <Select id="place-property" value={propertyId} onChange={(e) => onChange(e.target.value, "")} invalid={!!error}>
          <option value="">Choose a property</option>
          {properties.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Unit" htmlFor="place-unit">
        <Select id="place-unit" value={unitId} onChange={(e) => onChange(propertyId, e.target.value)} disabled={!propertyId}>
          <option value="">{commonLabel}</option>
          {units
            .filter((u) => u.propertyId === propertyId)
            .map((u) => (
              <option key={u.id} value={u.id}>
                {u.label}
              </option>
            ))}
        </Select>
      </Field>
    </div>
  );
}
