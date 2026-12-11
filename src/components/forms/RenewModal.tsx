"use client";

import { useState } from "react";
import { Button, Field, Input } from "../ui";
import { Modal } from "../overlays";
import { useStore } from "@/lib/store";
import { toast } from "@/lib/ui";
import { addDays, addMonths, formatDate } from "@/lib/format";
import type { Tenant } from "@/lib/types";

export function RenewModal({ tenant, onClose }: { tenant: Tenant; onClose: () => void }) {
  const renew = useStore((s) => s.renewContract);
  const [end, setEnd] = useState(addDays(addMonths(addDays(tenant.contractEnd, 1), 12), -1));
  const [rent, setRent] = useState(String(tenant.monthlyRent));
  const [errors, setErrors] = useState<{ end?: string; rent?: string }>({});

  const submit = () => {
    const e: typeof errors = {};
    if (!end) e.end = "Choose the new end date";
    else if (end <= tenant.contractEnd) e.end = `Must be after the current end date, ${formatDate(tenant.contractEnd)}`;
    if (!(Number(rent) > 0)) e.rent = "Rent must be more than 0";
    setErrors(e);
    if (e.end || e.rent) return;
    renew(tenant.id, end, Number(rent));
    toast(`Contract renewed for ${tenant.name} until ${formatDate(end)}`);
    onClose();
  };

  return (
    <Modal
      open
      onClose={onClose}
      title="Renew contract"
      onSubmit={submit}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="primary">
            Renew contract
          </Button>
        </>
      }
    >
      <p className="mb-4">
        Current contract ends on <b className="text-ink">{formatDate(tenant.contractEnd)}</b>.
      </p>
      <div className="space-y-4 text-ink">
        <Field label="New end date" htmlFor="r-end" error={errors.end} required>
          <Input id="r-end" type="date" value={end} onChange={(e) => setEnd(e.target.value)} invalid={!!errors.end} />
        </Field>
        <Field label="Monthly rent (OMR)" htmlFor="r-rent" error={errors.rent} hint="Change it if the rent is revised on renewal" required>
          <Input id="r-rent" type="number" min="0" step="any" value={rent} onChange={(e) => setRent(e.target.value)} invalid={!!errors.rent} />
        </Field>
      </div>
    </Modal>
  );
}
