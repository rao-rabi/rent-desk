"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { toast, useUI } from "@/lib/ui";
import { byId } from "@/lib/selectors";
import { formatDate, formatSize } from "@/lib/format";
import { Button, Card, EmptyState, FilterSelect, PageHeader, SearchInput, Tag } from "@/components/ui";
import { ConfirmDialog } from "@/components/overlays";
import { DataTable } from "@/components/DataTable";
import { Icon } from "@/components/Icon";
import { DOCUMENT_TYPES, type DocumentRecord } from "@/lib/types";

const TYPE_COLORS: Record<string, string> = {
  "Lease contract": "bg-brand-soft text-brand",
  "ID copy": "bg-due-bg text-due",
  Receipt: "bg-paid-bg text-paid",
  Other: "bg-[#eef0f3] text-muted",
};

function FileIcon({ name }: { name: string }) {
  const ext = name.includes(".") ? name.split(".").pop()!.toUpperCase().slice(0, 4) : "";
  return (
    <span className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand">
      <Icon name="file" size={17} />
      {ext && <span className="absolute -bottom-1 -right-1 rounded bg-white px-0.5 text-[8px] font-bold text-muted shadow-sm">{ext}</span>}
    </span>
  );
}

export default function DocumentsPage() {
  const documents = useStore((s) => s.documents);
  const tenants = useStore((s) => s.tenants);
  const units = useStore((s) => s.units);
  const deleteDocument = useStore((s) => s.deleteDocument);
  const openSheet = useUI((s) => s.openSheet);
  const [type, setType] = useState("all");
  const [q, setQ] = useState("");
  const [toDelete, setToDelete] = useState<DocumentRecord | null>(null);

  const tenantMap = useMemo(() => byId(tenants), [tenants]);
  const unitMap = useMemo(() => byId(units), [units]);

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return documents
      .filter((d) => type === "all" || d.type === type)
      .filter((d) => !needle || d.fileName.toLowerCase().includes(needle) || (tenantMap.get(d.tenantId)?.name.toLowerCase().includes(needle) ?? false))
      .sort((a, b) => b.uploadedAt.localeCompare(a.uploadedAt) || a.fileName.localeCompare(b.fileName));
  }, [documents, type, q, tenantMap]);

  const tenantCell = (d: DocumentRecord) => {
    const t = tenantMap.get(d.tenantId);
    if (!t) return <span className="text-muted">—</span>;
    return (
      <Link href={`/tenants/${t.id}`} className="rounded hover:text-brand hover:underline">
        {t.name}
        <span className="text-muted"> · {unitMap.get(t.unitId)?.label}</span>
      </Link>
    );
  };

  return (
    <div>
      <PageHeader
        title="Documents"
        sub={`${documents.length} files across ${new Set(documents.map((d) => d.tenantId)).size} tenants`}
        actions={
          <Button variant="primary" icon="upload" onClick={() => openSheet({ kind: "document" })}>
            Upload document
          </Button>
        }
      />
      <Card>
        <div className="mb-3 flex flex-col gap-2.5 sm:flex-row">
          <SearchInput value={q} onChange={setQ} placeholder="Search file or tenant" label="Search documents" />
          <FilterSelect label="Filter by type" value={type} onChange={setType} className="sm:w-48">
            <option value="all">All types</option>
            {DOCUMENT_TYPES.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </FilterSelect>
        </div>
        <DataTable
          rows={rows}
          rowKey={(d) => d.id}
          empty={
            documents.length === 0 ? (
              <EmptyState icon="file" title="No documents yet" text="Upload lease contracts, ID copies and receipts." action={<Button variant="primary" onClick={() => openSheet({ kind: "document" })}>Upload document</Button>} />
            ) : (
              <EmptyState icon="search" title="No documents match" action={<Button onClick={() => { setType("all"); setQ(""); }}>Clear filters</Button>} />
            )
          }
          columns={[
            {
              key: "f",
              header: "File",
              cell: (d) => (
                <div className="flex min-w-0 items-center gap-3">
                  <FileIcon name={d.fileName} />
                  <span className="break-all font-medium">{d.fileName}</span>
                </div>
              ),
            },
            { key: "type", header: "Type", cell: (d) => <span className={`whitespace-nowrap rounded-full px-2.5 py-[3px] text-xs font-semibold ${TYPE_COLORS[d.type]}`}>{d.type}</span> },
            { key: "t", header: "Tenant", cell: tenantCell },
            { key: "d", header: "Uploaded", cell: (d) => <span className="whitespace-nowrap">{formatDate(d.uploadedAt)}</span> },
            { key: "s", header: "Size", cell: (d) => <span className="tabular whitespace-nowrap text-muted">{formatSize(d.size)}</span> },
            {
              key: "a",
              header: <span className="sr-only">Actions</span>,
              align: "right",
              cell: (d) => (
                <button onClick={() => setToDelete(d)} className="rounded-lg p-2 text-muted hover:bg-over-bg hover:text-over" aria-label={`Delete ${d.fileName}`}>
                  <Icon name="trash" size={16} />
                </button>
              ),
            },
          ]}
          mobile={(d) => (
            <div className="flex items-center gap-3">
              <FileIcon name={d.fileName} />
              <div className="min-w-0 flex-1">
                <div className="truncate font-medium">{d.fileName}</div>
                <div className="truncate text-xs text-muted">{tenantMap.get(d.tenantId)?.name}</div>
                <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-muted">
                  <Tag>{d.type}</Tag>
                  {formatDate(d.uploadedAt)} · {formatSize(d.size)}
                </div>
              </div>
              <button onClick={() => setToDelete(d)} className="rounded-lg p-2 text-muted hover:bg-over-bg hover:text-over" aria-label={`Delete ${d.fileName}`}>
                <Icon name="trash" size={16} />
              </button>
            </div>
          )}
        />
      </Card>
      <ConfirmDialog
        open={!!toDelete}
        onClose={() => setToDelete(null)}
        onConfirm={() => {
          if (!toDelete) return;
          deleteDocument(toDelete.id);
          toast(`${toDelete.fileName} deleted`);
        }}
        title="Delete document?"
        body={`${toDelete?.fileName ?? ""} will be removed from ${tenantMap.get(toDelete?.tenantId ?? "")?.name ?? "the tenant"}'s file.`}
      />
    </div>
  );
}
