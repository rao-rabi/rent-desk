"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { toast, useUI } from "@/lib/ui";
import { contractProgress, outstanding } from "@/lib/selectors";
import { addDays, addMonths, formatDate, formatMonthShort, formatOMR, formatSize } from "@/lib/format";
import { Avatar, Button, Card, EmptyState, Field, Input, PageHeader, ProgressBar, Tag } from "@/components/ui";
import { ConfirmDialog, Modal } from "@/components/overlays";
import { DataTable } from "@/components/DataTable";
import { PaymentChip } from "@/components/PaymentChip";
import { Icon, type IconName } from "@/components/Icon";
import type { Tenant } from "@/lib/types";

function InfoRow({ icon, label, children }: { icon: IconName; label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-3 py-2">
      <Icon name={icon} size={16} className="mt-0.5 text-muted" />
      <div className="min-w-0">
        <div className="text-xs text-muted">{label}</div>
        <div className="break-words font-medium">{children}</div>
      </div>
    </div>
  );
}

export default function TenantProfilePage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const tenant = useStore((s) => s.tenants.find((t) => t.id === id));
  const units = useStore((s) => s.units);
  const properties = useStore((s) => s.properties);
  const allPayments = useStore((s) => s.payments);
  const allDocs = useStore((s) => s.documents);
  const endContract = useStore((s) => s.endContract);
  const deleteDocument = useStore((s) => s.deleteDocument);
  const openSheet = useUI((s) => s.openSheet);

  const [confirmEnd, setConfirmEnd] = useState(false);
  const [renewOpen, setRenewOpen] = useState(false);
  const [docToDelete, setDocToDelete] = useState<string | null>(null);

  const payments = useMemo(() => allPayments.filter((p) => p.tenantId === id).sort((a, b) => b.month.localeCompare(a.month)), [allPayments, id]);
  const docs = useMemo(() => allDocs.filter((d) => d.tenantId === id).sort((a, b) => b.uploadedAt.localeCompare(a.uploadedAt)), [allDocs, id]);

  if (!tenant) {
    return (
      <Card>
        <EmptyState icon="users" title="Tenant not found" text="This tenant may have been removed, or the demo data was reset." action={<Button onClick={() => router.push("/tenants")}>Back to tenants</Button>} />
      </Card>
    );
  }

  const unit = units.find((u) => u.id === tenant.unitId);
  const property = properties.find((p) => p.id === unit?.propertyId);
  const { pct, daysLeft } = contractProgress(tenant);
  const owed = payments.reduce((s, p) => s + outstanding(p), 0);
  const paidTotal = payments.reduce((s, p) => s + p.amountPaid, 0);
  const docToDeleteName = docs.find((d) => d.id === docToDelete)?.fileName;

  return (
    <div>
      <PageHeader
        back={{ href: "/tenants", label: "Tenants" }}
        title={
          <span className="flex items-center gap-3">
            <Avatar name={tenant.name} color={property?.color} size={40} />
            <span className="min-w-0">
              {tenant.name} {!tenant.active && <Tag>Former tenant</Tag>}
            </span>
          </span>
        }
        sub={
          <>
            {unit?.label} ·{" "}
            {property ? (
              <Link href={`/properties/${property.id}`} className="rounded hover:text-brand hover:underline">
                {property.name}
              </Link>
            ) : (
              "—"
            )}
          </>
        }
        actions={
          <>
            {tenant.active && (
              <Button variant="danger-ghost" onClick={() => setConfirmEnd(true)}>
                End contract
              </Button>
            )}
            {tenant.active && (
              <Button icon="refresh" onClick={() => setRenewOpen(true)}>
                Renew contract
              </Button>
            )}
            <Button variant="primary" onClick={() => openSheet({ kind: "payment", tenantId: tenant.id })}>
              + Record payment
            </Button>
          </>
        }
      />

      <div className="grid gap-3.5 lg:grid-cols-[1fr_1.7fr]">
        <div className="flex min-w-0 flex-col gap-3.5">
          <Card title="Contract">
            <div className="mb-1 flex items-end justify-between">
              <div>
                <div className="text-xs text-muted">Start</div>
                <div className="font-semibold">{formatDate(tenant.contractStart)}</div>
              </div>
              <div className="text-right">
                <div className="text-xs text-muted">End</div>
                <div className="font-semibold">{formatDate(tenant.contractEnd)}</div>
              </div>
            </div>
            <ProgressBar value={pct} className="my-2.5" color={tenant.active && daysLeft < 30 ? "var(--color-partial)" : undefined} />
            <div className={`text-[13px] ${tenant.active && daysLeft <= 90 ? "font-semibold text-partial" : "text-muted"}`}>
              {!tenant.active ? "Contract ended" : daysLeft < 0 ? `Ended ${-daysLeft} days ago` : daysLeft === 0 ? "Ends today" : `${daysLeft} days remaining · ${pct}% complete`}
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3 border-t border-line pt-4">
              <div>
                <div className="text-xs text-muted">Monthly rent</div>
                <div className="tabular text-[17px] font-bold">{formatOMR(tenant.monthlyRent)}</div>
              </div>
              <div>
                <div className="text-xs text-muted">Deposit held</div>
                <div className="tabular text-[17px] font-bold">{formatOMR(tenant.deposit)}</div>
              </div>
            </div>
          </Card>

          <Card title="Contact details">
            <InfoRow icon="phone" label="Phone">
              <a href={`tel:${tenant.phone.replace(/\s/g, "")}`} className="rounded hover:text-brand hover:underline">
                {tenant.phone}
              </a>
            </InfoRow>
            <InfoRow icon="mail" label="Email">
              {tenant.email ? (
                <a href={`mailto:${tenant.email}`} className="rounded hover:text-brand hover:underline">
                  {tenant.email}
                </a>
              ) : (
                "—"
              )}
            </InfoRow>
            <InfoRow icon="id" label="National ID">
              <span className="tabular tracking-wide">{tenant.nationalId}</span>
            </InfoRow>
            <InfoRow icon="door" label="Unit">
              {unit?.label} · {unit?.bedrooms ? `${unit.bedrooms} bedroom${unit.bedrooms > 1 ? "s" : ""}` : "Commercial"}
            </InfoRow>
            {tenant.notes && (
              <div className="mt-2 rounded-lg bg-canvas px-3.5 py-2.5 text-[13px]">
                <div className="mb-0.5 text-xs font-semibold text-muted">Notes</div>
                {tenant.notes}
              </div>
            )}
          </Card>
        </div>

        <div className="flex min-w-0 flex-col gap-3.5">
          <Card
            title="Payment history"
            action={
              <span className={`text-[13px] font-semibold ${owed > 0 ? "text-over" : "text-paid"}`}>
                {owed > 0 ? `${formatOMR(owed)} outstanding` : "All paid up"}
              </span>
            }
          >
            <DataTable
              rows={payments}
              rowKey={(p) => p.id}
              empty={<EmptyState icon="wallet" title="No payments yet" />}
              columns={[
                { key: "m", header: "Month", cell: (p) => <span className="font-semibold">{formatMonthShort(p.month)}</span> },
                { key: "due", header: "Due", cell: (p) => <span className="whitespace-nowrap">{formatDate(p.dueDate)}</span> },
                { key: "amt", header: "Paid / due", cell: (p) => <span className="tabular whitespace-nowrap">{formatOMR(p.amountPaid)} <span className="text-muted">/ {p.amountDue}</span></span> },
                { key: "paid", header: "Paid on", cell: (p) => <span className="whitespace-nowrap text-[13px]">{p.paidDate ? formatDate(p.paidDate) : "—"}<span className="block text-xs text-muted">{p.method ?? ""}</span></span> },
                { key: "s", header: "Status", cell: (p) => <PaymentChip p={p} compact /> },
                {
                  key: "a",
                  header: <span className="sr-only">Actions</span>,
                  align: "right",
                  cell: (p) =>
                    outstanding(p) > 0 ? (
                      <Button size="sm" variant="ghost" onClick={() => openSheet({ kind: "payment", tenantId: tenant.id, month: p.month })}>
                        Record
                      </Button>
                    ) : null,
                },
              ]}
              mobile={(p) => (
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <b className="font-semibold">{formatMonthShort(p.month)}</b>
                    <div className="text-xs text-muted">
                      {formatOMR(p.amountPaid)} of {formatOMR(p.amountDue)} · {p.paidDate ? `paid ${formatDate(p.paidDate)}` : `due ${formatDate(p.dueDate)}`}
                    </div>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1.5">
                    <PaymentChip p={p} compact />
                    {outstanding(p) > 0 && (
                      <button className="rounded text-xs font-semibold text-brand" onClick={() => openSheet({ kind: "payment", tenantId: tenant.id, month: p.month })}>
                        Record payment
                      </button>
                    )}
                  </div>
                </div>
              )}
            />
            <div className="mt-3 border-t border-line pt-3 text-[13px] text-muted">Total received in the last 6 months: <b className="text-ink">{formatOMR(paidTotal)}</b></div>
          </Card>

          <Card
            title="Documents"
            action={
              <Button size="sm" icon="upload" onClick={() => openSheet({ kind: "document", tenantId: tenant.id })}>
                Upload
              </Button>
            }
          >
            {docs.length === 0 ? (
              <EmptyState icon="file" title="No documents" text="Upload the lease contract and an ID copy." />
            ) : (
              <ul>
                {docs.map((d) => (
                  <li key={d.id} className="flex items-center gap-3 border-b border-line py-2.5 last:border-b-0">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand">
                      <Icon name="file" size={17} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-medium">{d.fileName}</div>
                      <div className="text-xs text-muted">
                        {d.type} · {formatDate(d.uploadedAt)} · {formatSize(d.size)}
                      </div>
                    </div>
                    <button onClick={() => setDocToDelete(d.id)} className="rounded-lg p-2 text-muted hover:bg-over-bg hover:text-over" aria-label={`Delete ${d.fileName}`}>
                      <Icon name="trash" size={16} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>

      <ConfirmDialog
        open={confirmEnd}
        onClose={() => setConfirmEnd(false)}
        onConfirm={() => {
          endContract(tenant.id);
          toast(`Contract ended for ${tenant.name}. ${unit?.label} is now vacant.`);
        }}
        title="End this contract?"
        body={`${tenant.name}'s tenancy of ${unit?.label} will end today and the unit will be marked vacant. Payment history and documents are kept.`}
        confirmLabel="End contract"
      />
      <ConfirmDialog
        open={!!docToDelete}
        onClose={() => setDocToDelete(null)}
        onConfirm={() => {
          if (docToDelete) deleteDocument(docToDelete);
          toast(`${docToDeleteName} deleted`);
        }}
        title="Delete document?"
        body={`${docToDeleteName} will be removed from ${tenant.name}'s file.`}
      />
      {renewOpen && <RenewModal tenant={tenant} onClose={() => setRenewOpen(false)} />}
    </div>
  );
}

function RenewModal({ tenant, onClose }: { tenant: Tenant; onClose: () => void }) {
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
