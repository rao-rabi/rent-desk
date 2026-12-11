"use client";

import { useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { toast } from "@/lib/ui";
import { byId } from "@/lib/selectors";
import { formatDate, formatDateShort, formatNumber, formatOMR } from "@/lib/format";
import { Button, Chip, Field, FilterSelect, Input, Kpi, PageHeader, Select, Tag, Textarea, type Tone } from "@/components/ui";
import { ConfirmDialog, Modal, Sheet } from "@/components/overlays";
import { PlaceFields } from "@/components/forms/PlaceFields";
import { Icon } from "@/components/Icon";
import { MAINTENANCE_CATEGORIES, MAINTENANCE_PRIORITIES, MAINTENANCE_STATUSES, type MaintenanceCategory, type MaintenancePriority, type MaintenanceRequest } from "@/lib/types";

const PRIORITY_TONE: Record<MaintenancePriority, Tone> = { Urgent: "red", High: "amber", Medium: "blue", Low: "grey" };

export default function MaintenancePage() {
  const jobs = useStore((s) => s.maintenance);
  const properties = useStore((s) => s.properties);
  const units = useStore((s) => s.units);
  const tenants = useStore((s) => s.tenants);
  const deleteJob = useStore((s) => s.deleteMaintenance);
  const [prop, setProp] = useState("all");
  const [priority, setPriority] = useState("all");
  const [adding, setAdding] = useState(false);
  const [step, setStep] = useState<MaintenanceRequest | null>(null);
  const [toDelete, setToDelete] = useState<MaintenanceRequest | null>(null);

  const propMap = useMemo(() => byId(properties), [properties]);
  const unitMap = useMemo(() => byId(units), [units]);
  const shown = jobs.filter((m) => (prop === "all" || m.propertyId === prop) && (priority === "all" || m.priority === priority));
  const open = jobs.filter((m) => m.status !== "Resolved");
  const cost = jobs.reduce((s, m) => s + (m.status === "Resolved" ? m.cost : 0), 0);

  const column = (status: MaintenanceRequest["status"]) =>
    shown
      .filter((m) => m.status === status)
      .sort((a, b) =>
        status === "Resolved"
          ? (b.resolvedAt ?? "").localeCompare(a.resolvedAt ?? "")
          : MAINTENANCE_PRIORITIES.indexOf(a.priority) - MAINTENANCE_PRIORITIES.indexOf(b.priority) || a.reportedAt.localeCompare(b.reportedAt),
      );

  return (
    <div>
      <PageHeader
        title="Maintenance"
        sub="Repair requests from report to completion"
        actions={
          <Button variant="primary" onClick={() => setAdding(true)}>
            + New request
          </Button>
        }
      />
      <div className="mb-[18px] grid grid-cols-2 gap-2.5 md:gap-3.5 lg:grid-cols-4">
        <Kpi label="Open jobs" value={open.length} note={`${jobs.filter((m) => m.status === "In progress").length} in progress`} />
        <Kpi label="Urgent" value={open.filter((m) => m.priority === "Urgent").length} valueClass={open.some((m) => m.priority === "Urgent") ? "text-over" : "text-paid"} note="not yet resolved" />
        <Kpi label="Resolved" value={jobs.filter((m) => m.status === "Resolved").length} note="on record" />
        <Kpi label="Repair cost" value={<>{formatNumber(cost)} <span className="text-[14px] font-normal text-muted">OMR</span></>} note="resolved jobs" />
      </div>
      <div className="mb-3.5 grid grid-cols-2 gap-2.5 sm:flex">
        <FilterSelect label="Property" value={prop} onChange={setProp} className="sm:w-52">
          <option value="all">All properties</option>
          {properties.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </FilterSelect>
        <FilterSelect label="Priority" value={priority} onChange={setPriority} className="sm:w-44">
          <option value="all">All priorities</option>
          {MAINTENANCE_PRIORITIES.map((p) => (
            <option key={p}>{p}</option>
          ))}
        </FilterSelect>
      </div>

      <div className="grid items-start gap-3.5 lg:grid-cols-3">
        {MAINTENANCE_STATUSES.map((status) => {
          const list = column(status);
          return (
            <section key={status} aria-label={status} className="min-w-0 rounded-xl border border-line bg-[#eceef1] p-2.5">
              <h2 className="flex items-center justify-between px-1.5 pb-2.5 pt-1 text-[14px] font-bold">
                {status}
                <span className="rounded-full bg-white px-2 text-xs font-semibold leading-5 text-muted">{list.length}</span>
              </h2>
              <ul className="space-y-2.5">
                {list.length === 0 && <li className="rounded-lg border border-dashed border-[#d3d7dd] py-6 text-center text-[13px] text-muted">No jobs here</li>}
                {list.map((m) => {
                  const tenant = m.unitId ? tenants.find((t) => t.active && t.unitId === m.unitId) : undefined;
                  return (
                    <li key={m.id} className="rounded-lg border border-line bg-white p-3.5">
                      <div className="mb-2 flex items-center gap-1.5">
                        <Chip tone={PRIORITY_TONE[m.priority]}>{m.priority}</Chip>
                        <Tag>{m.category}</Tag>
                        <button onClick={() => setToDelete(m)} className="-mr-1.5 ml-auto rounded-lg p-1.5 text-muted hover:bg-over-bg hover:text-over" aria-label={`Delete ${m.title}`}>
                          <Icon name="trash" size={15} />
                        </button>
                      </div>
                      <h3 className="font-semibold">{m.title}</h3>
                      <div className="text-xs text-muted">
                        {m.unitId ? unitMap.get(m.unitId)?.label : "Common area"} · {propMap.get(m.propertyId)?.name}
                        {tenant && ` · ${tenant.name}`}
                      </div>
                      {m.description && <p className="mt-1.5 text-[13px]">{m.description}</p>}
                      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-2.5 text-xs text-muted">
                        <span className="min-w-0">
                          {m.resolvedAt ? `Resolved ${formatDate(m.resolvedAt)}` : `Reported ${formatDateShort(m.reportedAt)}`}
                          {m.assignedTo && <span className="block">{m.assignedTo}</span>}
                        </span>
                        {status === "Resolved" ? (
                          <b className="tabular text-ink">{m.cost ? formatOMR(m.cost) : "No cost"}</b>
                        ) : (
                          <Button size="sm" variant={status === "Open" ? "secondary" : "primary"} onClick={() => setStep(m)}>
                            {status === "Open" ? "Assign" : "Mark resolved"}
                          </Button>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </div>

      {adding && <RequestForm onClose={() => setAdding(false)} />}
      {step && <StepModal job={step} onClose={() => setStep(null)} />}
      <ConfirmDialog
        open={!!toDelete}
        onClose={() => setToDelete(null)}
        onConfirm={() => {
          if (!toDelete) return;
          deleteJob(toDelete.id);
          toast(`${toDelete.title} deleted`);
        }}
        title="Delete request?"
        body={toDelete ? `"${toDelete.title}" will be removed. Any expense already recorded for it is kept.` : ""}
      />
    </div>
  );
}

/** Assign an open job, or close one that is in progress. */
function StepModal({ job, onClose }: { job: MaintenanceRequest; onClose: () => void }) {
  const start = useStore((s) => s.startMaintenance);
  const resolve = useStore((s) => s.resolveMaintenance);
  const assigning = job.status === "Open";
  const [value, setValue] = useState("");
  const [error, setError] = useState("");
  const submit = () => {
    if (assigning) {
      if (!value.trim()) return setError("Enter who will do the work");
      start(job.id, value.trim());
      toast(`${job.title} assigned to ${value.trim()}`);
    } else {
      const cost = Number(value);
      if (value === "" || !(cost >= 0)) return setError("Enter the cost, or 0 if it was free");
      resolve(job.id, cost);
      toast(cost > 0 ? `Job resolved. ${formatOMR(cost)} added to expenses.` : "Job resolved");
    }
    onClose();
  };
  return (
    <Modal
      open
      onClose={onClose}
      title={assigning ? "Assign job" : "Mark as resolved"}
      onSubmit={submit}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="primary">
            {assigning ? "Assign" : "Mark resolved"}
          </Button>
        </>
      }
    >
      <p className="mb-4">{job.title}</p>
      <div className="text-ink">
        <Field label={assigning ? "Contractor or staff member" : "Final cost (OMR)"} htmlFor="m-step" error={error} hint={assigning ? undefined : "The cost is added to Expenses"} required>
          <Input id="m-step" type={assigning ? "text" : "number"} min="0" step="any" value={value} onChange={(e) => setValue(e.target.value)} invalid={!!error} />
        </Field>
      </div>
    </Modal>
  );
}

function RequestForm({ onClose }: { onClose: () => void }) {
  const add = useStore((s) => s.addMaintenance);
  const [f, setF] = useState({ title: "", description: "", propertyId: "", unitId: "", category: "Plumbing" as MaintenanceCategory, priority: "Medium" as MaintenancePriority });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const submit = () => {
    const e: Record<string, string> = {};
    if (!f.title.trim()) e.title = "Enter what needs fixing";
    if (!f.propertyId) e.propertyId = "Choose a property";
    setErrors(e);
    if (Object.keys(e).length) return;
    add({ ...f, title: f.title.trim(), description: f.description.trim(), unitId: f.unitId || null });
    toast("Maintenance request added");
    onClose();
  };
  return (
    <Sheet open onClose={onClose} title="New maintenance request" onSubmit={submit} submitLabel="Add request">
      <Field label="What needs fixing?" htmlFor="m-title" error={errors.title} required>
        <Input id="m-title" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} invalid={!!errors.title} placeholder="e.g. Kitchen tap leaking" />
      </Field>
      <PlaceFields propertyId={f.propertyId} unitId={f.unitId} onChange={(propertyId, unitId) => setF({ ...f, propertyId, unitId })} error={errors.propertyId} commonLabel="Common area" />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Category" htmlFor="m-cat" required>
          <Select id="m-cat" value={f.category} onChange={(e) => setF({ ...f, category: e.target.value as MaintenanceCategory })}>
            {MAINTENANCE_CATEGORIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </Select>
        </Field>
        <Field label="Priority" htmlFor="m-pri" required>
          <Select id="m-pri" value={f.priority} onChange={(e) => setF({ ...f, priority: e.target.value as MaintenancePriority })}>
            {MAINTENANCE_PRIORITIES.map((p) => (
              <option key={p}>{p}</option>
            ))}
          </Select>
        </Field>
      </div>
      <Field label="Details" htmlFor="m-desc">
        <Textarea id="m-desc" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} />
      </Field>
    </Sheet>
  );
}
