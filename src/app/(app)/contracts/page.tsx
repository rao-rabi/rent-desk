"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { toast, useUI } from "@/lib/ui";
import { byId, contractProgress, contractRef, contractStatus } from "@/lib/selectors";
import { formatDate, formatNumber, formatOMR } from "@/lib/format";
import { Button, Card, Chip, EmptyState, FilterSelect, Kpi, PageHeader, ProgressBar, SearchInput, type Tone } from "@/components/ui";
import { ConfirmDialog, Modal } from "@/components/overlays";
import { DataTable } from "@/components/DataTable";
import { RenewModal } from "@/components/forms/RenewModal";
import type { ContractStatus, Tenant } from "@/lib/types";

const TONES: Record<ContractStatus, Tone> = { Active: "green", Expiring: "amber", Expired: "red", Ended: "grey" };
const ORDER: ContractStatus[] = ["Expired", "Expiring", "Active", "Ended"];

export default function ContractsPage() {
  const tenants = useStore((s) => s.tenants);
  const units = useStore((s) => s.units);
  const properties = useStore((s) => s.properties);
  const company = useStore((s) => s.profile.company);
  const endContract = useStore((s) => s.endContract);
  const openSheet = useUI((s) => s.openSheet);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("all");
  const [viewId, setViewId] = useState<string | null>(null);
  const [renewId, setRenewId] = useState<string | null>(null);
  const [endId, setEndId] = useState<string | null>(null);

  const unitMap = useMemo(() => byId(units), [units]);
  const propMap = useMemo(() => byId(properties), [properties]);
  const all = useMemo(
    () =>
      tenants
        .map((t) => {
          const unit = unitMap.get(t.unitId);
          return { t, unit, property: propMap.get(unit?.propertyId ?? ""), status: contractStatus(t), ref: contractRef(t, unit?.label) };
        })
        .sort((a, b) => ORDER.indexOf(a.status) - ORDER.indexOf(b.status) || a.t.contractEnd.localeCompare(b.t.contractEnd)),
    [tenants, unitMap, propMap],
  );
  const needle = q.trim().toLowerCase();
  const rows = all.filter((r) => (status === "all" || r.status === status) && (!needle || `${r.t.name} ${r.unit?.label} ${r.ref}`.toLowerCase().includes(needle)));
  const live = all.filter((r) => r.t.active);
  const find = (id: string | null) => all.find((r) => r.t.id === id);
  const view = find(viewId);
  const renewing = find(renewId);
  const ending = find(endId);
  const left = (t: Tenant) => {
    const d = contractProgress(t).daysLeft;
    return !t.active ? "Ended" : d < 0 ? `${-d} days ago` : `${d} days left`;
  };

  return (
    <div>
      <PageHeader
        title="Contracts"
        sub={`${live.length} running contracts`}
        actions={
          <Button variant="primary" onClick={() => openSheet({ kind: "tenant" })}>
            + New contract
          </Button>
        }
      />
      <div className="mb-[18px] grid grid-cols-2 gap-2.5 md:gap-3.5 lg:grid-cols-4">
        <Kpi label="Running contracts" value={live.length} />
        <Kpi label="Ending in 90 days" value={live.filter((r) => r.status === "Expiring").length} valueClass="text-partial" />
        <Kpi label="Yearly contract value" value={<>{formatNumber(live.reduce((s, r) => s + r.t.monthlyRent * 12, 0))} <span className="text-[14px] font-normal text-muted">OMR</span></>} />
        <Kpi label="Deposits held" value={<>{formatNumber(live.reduce((s, r) => s + r.t.deposit, 0))} <span className="text-[14px] font-normal text-muted">OMR</span></>} />
      </div>
      <Card>
        <div className="mb-3 flex flex-col gap-2.5 sm:flex-row">
          <SearchInput value={q} onChange={setQ} label="Search contracts" placeholder="Search tenant, unit or contract no." />
          <FilterSelect label="Status" value={status} onChange={setStatus} className="sm:w-44">
            <option value="all">All statuses</option>
            {ORDER.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </FilterSelect>
        </div>
        <DataTable
          rows={rows}
          rowKey={(r) => r.t.id}
          empty={<EmptyState icon="contract" title="No contracts found" text="Try a different search or status." />}
          columns={[
            { key: "ref", header: "Contract", cell: (r) => <button onClick={() => setViewId(r.t.id)} className="rounded font-semibold text-brand hover:underline">{r.ref}</button> },
            { key: "t", header: "Tenant", cell: (r) => <div><Link href={`/tenants/${r.t.id}`} className="rounded font-semibold hover:underline">{r.t.name}</Link><span className="block text-xs text-muted">{r.unit?.label} · {r.property?.name}</span></div> },
            { key: "dates", header: "Period", cell: (r) => <span className="whitespace-nowrap text-[13px]">{formatDate(r.t.contractStart)}<span className="block text-xs text-muted">to {formatDate(r.t.contractEnd)}</span></span> },
            { key: "left", header: "Remaining", cell: (r) => <div className="w-28"><span className="text-xs">{left(r.t)}</span><ProgressBar value={contractProgress(r.t).pct} className="mt-1" /></div> },
            { key: "rent", header: "Rent", cell: (r) => <span className="tabular whitespace-nowrap font-semibold">{formatOMR(r.t.monthlyRent)}</span> },
            { key: "s", header: "Status", cell: (r) => <Chip tone={TONES[r.status]}>{r.status}</Chip> },
            { key: "a", header: <span className="sr-only">Actions</span>, align: "right", cell: (r) => (r.t.active ? <Button size="sm" icon="refresh" onClick={() => setRenewId(r.t.id)}>Renew</Button> : null) },
          ]}
          mobile={(r) => (
            <div>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <b className="block truncate font-semibold">{r.t.name}</b>
                  <div className="text-xs text-muted">{r.ref} · {r.unit?.label}</div>
                  <div className="text-xs text-muted">Ends {formatDate(r.t.contractEnd)} · {left(r.t)}</div>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1">
                  <span className="tabular font-semibold">{formatOMR(r.t.monthlyRent)}</span>
                  <Chip tone={TONES[r.status]}>{r.status}</Chip>
                </div>
              </div>
              <div className="mt-2.5 flex gap-2 [&>*]:flex-1">
                <Button size="sm" onClick={() => setViewId(r.t.id)}>View</Button>
                {r.t.active && <Button size="sm" icon="refresh" onClick={() => setRenewId(r.t.id)}>Renew</Button>}
              </div>
            </div>
          )}
        />
      </Card>

      <Modal
        open={!!view}
        onClose={() => setViewId(null)}
        title={`Contract ${view?.ref ?? ""}`}
        footer={
          <>
            {view?.t.active && <Button variant="danger-ghost" onClick={() => { setEndId(view.t.id); setViewId(null); }}>End contract</Button>}
            <Button variant="primary" onClick={() => setViewId(null)}>Close</Button>
          </>
        }
      >
        {view && (
          <dl className="grid grid-cols-2 gap-x-4 gap-y-3 border-t border-line pt-4">
            {[
              ["Landlord", company],
              ["Tenant", view.t.name],
              ["Property", view.property?.name ?? "—"],
              ["Unit", view.unit?.label ?? "—"],
              ["Start", formatDate(view.t.contractStart)],
              ["End", formatDate(view.t.contractEnd)],
              ["Monthly rent", formatOMR(view.t.monthlyRent)],
              ["Deposit", formatOMR(view.t.deposit)],
            ].map(([k, v]) => (
              <div key={k}>
                <dt className="text-xs">{k}</dt>
                <dd className="font-semibold text-ink">{v}</dd>
              </div>
            ))}
          </dl>
        )}
      </Modal>
      {renewing && <RenewModal tenant={renewing.t} onClose={() => setRenewId(null)} />}
      <ConfirmDialog
        open={!!ending}
        onClose={() => setEndId(null)}
        onConfirm={() => {
          if (!ending) return;
          endContract(ending.t.id);
          toast(`Contract ended for ${ending.t.name}. ${ending.unit?.label} is now vacant.`);
        }}
        title="End this contract?"
        body={`${ending?.t.name}'s tenancy of ${ending?.unit?.label} will end today and the unit will be marked vacant. Payment history and documents are kept.`}
        confirmLabel="End contract"
      />
    </div>
  );
}
