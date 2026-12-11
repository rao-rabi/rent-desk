"use client";

import { useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { toast } from "@/lib/ui";
import { byId, isLowStock } from "@/lib/selectors";
import { formatNumber, formatOMR } from "@/lib/format";
import { Button, Card, Chip, EmptyState, Field, FilterSelect, Input, Kpi, PageHeader, SearchInput, Select, Tag, type Tone } from "@/components/ui";
import { ConfirmDialog, Sheet } from "@/components/overlays";
import { DataTable } from "@/components/DataTable";
import { PlaceFields } from "@/components/forms/PlaceFields";
import { Icon } from "@/components/Icon";
import { INVENTORY_CATEGORIES, INVENTORY_CONDITIONS, type InventoryCategory, type InventoryCondition, type InventoryItem } from "@/lib/types";

const CONDITION_TONE: Record<InventoryCondition, Tone> = { New: "green", Good: "blue", Fair: "amber", "Needs repair": "red" };

export default function InventoryPage() {
  const items = useStore((s) => s.inventory);
  const properties = useStore((s) => s.properties);
  const units = useStore((s) => s.units);
  const setQuantity = useStore((s) => s.setInventoryQuantity);
  const deleteItem = useStore((s) => s.deleteInventory);
  const [q, setQ] = useState("");
  const [category, setCategory] = useState("all");
  const [stock, setStock] = useState("all");
  const [form, setForm] = useState<InventoryItem | "new" | null>(null);
  const [toDelete, setToDelete] = useState<InventoryItem | null>(null);

  const propMap = useMemo(() => byId(properties), [properties]);
  const unitMap = useMemo(() => byId(units), [units]);
  const place = (i: InventoryItem) => `${propMap.get(i.propertyId)?.name ?? "—"} · ${i.unitId ? (unitMap.get(i.unitId)?.label ?? "—") : "Store room"}`;
  const low = items.filter(isLowStock);
  const needle = q.trim().toLowerCase();
  const rows = items
    .filter(
      (i) =>
        (category === "all" || i.category === category) &&
        (stock === "all" || (stock === "low" ? isLowStock(i) : i.condition === "Needs repair")) &&
        (!needle || `${i.name} ${place(i)}`.toLowerCase().includes(needle)),
    )
    .sort((a, b) => Number(isLowStock(b)) - Number(isLowStock(a)));

  const change = (i: InventoryItem, by: number) => {
    setQuantity(i.id, i.quantity + by);
    toast(`${i.name}: ${i.quantity + by} in stock`);
  };
  const stepper = (i: InventoryItem) => (
    <div className="inline-flex items-center rounded-lg border border-line">
      <button onClick={() => change(i, -1)} disabled={i.quantity === 0} aria-label={`Remove one ${i.name}`} className="px-2.5 py-1 font-semibold text-muted hover:text-ink disabled:opacity-40">
        −
      </button>
      <span className="tabular min-w-7 text-center font-semibold">{i.quantity}</span>
      <button onClick={() => change(i, 1)} aria-label={`Add one ${i.name}`} className="px-2.5 py-1 font-semibold text-muted hover:text-ink">
        +
      </button>
    </div>
  );
  const actions = (i: InventoryItem) => (
    <div className="flex justify-end">
      <button onClick={() => setForm(i)} className="rounded-lg p-2 text-muted hover:bg-canvas hover:text-ink" aria-label={`Edit ${i.name}`}>
        <Icon name="pencil" size={16} />
      </button>
      <button onClick={() => setToDelete(i)} className="rounded-lg p-2 text-muted hover:bg-over-bg hover:text-over" aria-label={`Delete ${i.name}`}>
        <Icon name="trash" size={16} />
      </button>
    </div>
  );
  const state = (i: InventoryItem) => (isLowStock(i) ? <Chip tone="red">Low stock</Chip> : <Chip tone={CONDITION_TONE[i.condition]}>{i.condition}</Chip>);

  return (
    <div>
      <PageHeader
        title="Inventory"
        sub="Spare parts, appliances and furniture across your properties"
        actions={
          <Button variant="primary" onClick={() => setForm("new")}>
            + Add item
          </Button>
        }
      />
      <div className="mb-[18px] grid grid-cols-2 gap-2.5 md:gap-3.5 lg:grid-cols-4">
        <Kpi label="Items" value={items.length} note={`${items.reduce((s, i) => s + i.quantity, 0)} pieces in total`} />
        <Kpi label="Low stock" value={low.length} valueClass={low.length ? "text-over" : "text-paid"} note={low.length ? "below minimum" : "All stocked"} />
        <Kpi label="Needs repair" value={items.filter((i) => i.condition === "Needs repair").length} />
        <Kpi label="Total value" value={<>{formatNumber(Math.round(items.reduce((s, i) => s + i.quantity * i.unitCost, 0)))} <span className="text-[14px] font-normal text-muted">OMR</span></>} note="at purchase cost" />
      </div>
      <Card>
        <div className="mb-3 flex flex-col gap-2.5 sm:flex-row">
          <SearchInput value={q} onChange={setQ} label="Search inventory" placeholder="Search item or place" />
          <div className="grid grid-cols-2 gap-2.5 sm:flex">
            <FilterSelect label="Category" value={category} onChange={setCategory} className="sm:w-44">
              <option value="all">All categories</option>
              {INVENTORY_CATEGORIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </FilterSelect>
            <FilterSelect label="Stock" value={stock} onChange={setStock} className="sm:w-40">
              <option value="all">All items</option>
              <option value="low">Low stock</option>
              <option value="repair">Needs repair</option>
            </FilterSelect>
          </div>
        </div>
        <DataTable
          rows={rows}
          rowKey={(i) => i.id}
          empty={<EmptyState icon="box" title="No items found" text="Try a different search or filter." />}
          columns={[
            { key: "n", header: "Item", cell: (i) => <b className="font-semibold">{i.name}</b> },
            { key: "c", header: "Category", cell: (i) => <Tag>{i.category}</Tag> },
            { key: "p", header: "Location", cell: place },
            { key: "q", header: "Quantity", cell: (i) => <div className="flex items-center gap-2 whitespace-nowrap">{stepper(i)}{i.minQuantity > 0 && <span className="text-xs text-muted">min {i.minQuantity}</span>}</div> },
            { key: "v", header: "Value", cell: (i) => <span className="tabular whitespace-nowrap">{formatOMR(i.quantity * i.unitCost)}</span> },
            { key: "s", header: "Status", cell: state },
            { key: "a", header: <span className="sr-only">Actions</span>, align: "right", cell: actions },
          ]}
          mobile={(i) => (
            <div>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <b className="block font-semibold">{i.name}</b>
                  <div className="text-xs text-muted">{place(i)}</div>
                  <div className="text-xs text-muted">{i.category}{i.minQuantity > 0 && ` · min ${i.minQuantity}`}</div>
                </div>
                {state(i)}
              </div>
              <div className="mt-2 flex items-center justify-between">
                {stepper(i)}
                {actions(i)}
              </div>
            </div>
          )}
        />
      </Card>
      {form && <ItemForm item={form === "new" ? undefined : form} onClose={() => setForm(null)} />}
      <ConfirmDialog
        open={!!toDelete}
        onClose={() => setToDelete(null)}
        onConfirm={() => {
          if (!toDelete) return;
          deleteItem(toDelete.id);
          toast(`${toDelete.name} deleted`);
        }}
        title="Delete item?"
        body={`${toDelete?.name} will be removed from your inventory.`}
      />
    </div>
  );
}

function ItemForm({ item, onClose }: { item?: InventoryItem; onClose: () => void }) {
  const save = useStore((s) => s.saveInventory);
  const [f, setF] = useState({
    name: item?.name ?? "",
    category: item?.category ?? ("Spare parts" as InventoryCategory),
    propertyId: item?.propertyId ?? "",
    unitId: item?.unitId ?? "",
    quantity: String(item?.quantity ?? 1),
    minQuantity: String(item?.minQuantity ?? 0),
    unitCost: String(item?.unitCost ?? ""),
    condition: item?.condition ?? ("New" as InventoryCondition),
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const submit = () => {
    const e: Record<string, string> = {};
    const whole = (v: string) => v !== "" && Number.isInteger(Number(v)) && Number(v) >= 0;
    if (!f.name.trim()) e.name = "Enter the item name";
    if (!f.propertyId) e.propertyId = "Choose a property";
    if (!whole(f.quantity)) e.quantity = "Enter a whole number";
    if (!whole(f.minQuantity)) e.minQuantity = "Enter a whole number";
    if (f.unitCost === "" || !(Number(f.unitCost) >= 0)) e.unitCost = "Enter the cost";
    setErrors(e);
    if (Object.keys(e).length) return;
    save({ ...f, name: f.name.trim(), unitId: f.unitId || null, quantity: Number(f.quantity), minQuantity: Number(f.minQuantity), unitCost: Number(f.unitCost) }, item?.id);
    toast(`${f.name.trim()} ${item ? "updated" : "added to inventory"}`);
    onClose();
  };
  return (
    <Sheet open onClose={onClose} title={item ? "Edit item" : "Add item"} onSubmit={submit} submitLabel={item ? "Save changes" : "Add item"}>
      <Field label="Item name" htmlFor="i-name" error={errors.name} required>
        <Input id="i-name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} invalid={!!errors.name} placeholder="e.g. Split AC 1.5 ton" />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Category" htmlFor="i-cat" required>
          <Select id="i-cat" value={f.category} onChange={(e) => setF({ ...f, category: e.target.value as InventoryCategory })}>
            {INVENTORY_CATEGORIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </Select>
        </Field>
        <Field label="Condition" htmlFor="i-cond" required>
          <Select id="i-cond" value={f.condition} onChange={(e) => setF({ ...f, condition: e.target.value as InventoryCondition })}>
            {INVENTORY_CONDITIONS.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </Select>
        </Field>
      </div>
      <PlaceFields propertyId={f.propertyId} unitId={f.unitId} onChange={(propertyId, unitId) => setF({ ...f, propertyId, unitId })} error={errors.propertyId} commonLabel="Store room" />
      <div className="grid gap-4 sm:grid-cols-3">
        {([["quantity", "Quantity"], ["minQuantity", "Minimum"], ["unitCost", "Unit cost (OMR)"]] as const).map(([k, label]) => (
          <Field key={k} label={label} htmlFor={`i-${k}`} error={errors[k]} required>
            <Input id={`i-${k}`} type="number" min="0" step={k === "unitCost" ? "any" : 1} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} invalid={!!errors[k]} />
          </Field>
        ))}
      </div>
      <p className="text-xs text-muted">Items below their minimum are flagged as low stock. Use 0 if you don&apos;t restock this item.</p>
    </Sheet>
  );
}
