"use client";

import { useState } from "react";
import { useShallow } from "zustand/react/shallow";
import { useStore } from "@/lib/store";
import { toast, useUI } from "@/lib/ui";
import { Button, Card, Field, Input, PageHeader } from "@/components/ui";

export default function SettingsPage() {
  const profile = useStore((s) => s.profile);
  return <SettingsView key={JSON.stringify(profile)} />;
}

function SettingsView() {
  const profile = useStore((s) => s.profile);
  const updateProfile = useStore((s) => s.updateProfile);
  const setResetOpen = useUI((s) => s.setResetOpen);
  const counts = useStore(useShallow((s) => ({ p: s.properties.length, u: s.units.length, t: s.tenants.length, pay: s.payments.length, d: s.documents.length })));
  const [f, setF] = useState(profile);
  const [errors, setErrors] = useState<{ name?: string; email?: string }>({});
  const dirty = JSON.stringify(f) !== JSON.stringify(profile);

  const save = () => {
    const e: typeof errors = {};
    if (!f.name.trim()) e.name = "Enter your name";
    if (f.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim())) e.email = "Enter a valid email address";
    setErrors(e);
    if (e.name || e.email) return;
    const next = { name: f.name.trim(), company: f.company.trim(), email: f.email.trim(), phone: f.phone.trim() };
    updateProfile(next);
    toast("Profile saved");
  };

  return (
    <div className="max-w-3xl">
      <PageHeader title="Settings" sub="Your landlord profile and demo controls" />
      <div className="flex flex-col gap-3.5">
        <Card title="Landlord profile">
          <form
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              save();
            }}
            className="space-y-4"
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Your name" htmlFor="s-name" error={errors.name} required>
                <Input id="s-name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} invalid={!!errors.name} />
              </Field>
              <Field label="Company" htmlFor="s-company">
                <Input id="s-company" value={f.company} onChange={(e) => setF({ ...f, company: e.target.value })} />
              </Field>
              <Field label="Email" htmlFor="s-email" error={errors.email}>
                <Input id="s-email" type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} invalid={!!errors.email} />
              </Field>
              <Field label="Phone" htmlFor="s-phone">
                <Input id="s-phone" type="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} />
              </Field>
              <Field label="Currency" htmlFor="s-currency" hint="RentDesk works in Omani rials">
                <Input id="s-currency" value="OMR (Omani rial)" disabled />
              </Field>
              <Field label="Country" htmlFor="s-country">
                <Input id="s-country" value="Sultanate of Oman" disabled />
              </Field>
            </div>
            <div className="flex justify-end gap-2.5 border-t border-line pt-4">
              <Button disabled={!dirty} onClick={() => { setF(profile); setErrors({}); }}>
                Discard
              </Button>
              <Button type="submit" variant="primary" disabled={!dirty}>
                Save changes
              </Button>
            </div>
          </form>
        </Card>

        <Card title="Demo data">
          <p className="text-[13px] text-muted">
            This prototype stores everything in your browser. It currently holds {counts.p} properties, {counts.u} units, {counts.t} tenants, {counts.pay} rent
            records and {counts.d} documents.
          </p>
          <div className="mt-4 flex flex-col items-start justify-between gap-3 rounded-lg border border-over/20 bg-over-bg/50 p-4 sm:flex-row sm:items-center">
            <div>
              <div className="font-semibold">Reset demo data</div>
              <div className="text-[13px] text-muted">Discard every change and restore the original sample data.</div>
            </div>
            <Button variant="danger" icon="refresh" onClick={() => setResetOpen(true)}>
              Reset demo data
            </Button>
          </div>
        </Card>
      </div>
    </div>
  );
}
