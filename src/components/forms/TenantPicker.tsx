"use client";

import { useMemo, useRef, useState } from "react";
import { Icon } from "../Icon";
import { useStore } from "@/lib/store";
import { byId } from "@/lib/selectors";

/** Searchable tenant combobox. */
export function TenantPicker({
  id,
  value,
  onChange,
  invalid,
  includeFormer = false,
}: {
  id: string;
  value: string;
  onChange: (tenantId: string) => void;
  invalid?: boolean;
  includeFormer?: boolean;
}) {
  const tenants = useStore((s) => s.tenants);
  const units = useStore((s) => s.units);
  const properties = useStore((s) => s.properties);
  const unitMap = useMemo(() => byId(units), [units]);
  const propMap = useMemo(() => byId(properties), [properties]);
  const selected = tenants.find((t) => t.id === value);

  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const listRef = useRef<HTMLUListElement>(null);

  const options = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tenants
      .filter((t) => includeFormer || t.active)
      .map((t) => {
        const u = unitMap.get(t.unitId);
        const p = u ? propMap.get(u.propertyId) : undefined;
        return { t, sub: `${u?.label ?? "—"} · ${p?.name ?? ""}` };
      })
      .filter(({ t, sub }) => !q || t.name.toLowerCase().includes(q) || sub.toLowerCase().includes(q))
      .sort((a, b) => a.t.name.localeCompare(b.t.name));
  }, [tenants, unitMap, propMap, query, includeFormer]);

  const choose = (tid: string) => {
    onChange(tid);
    setQuery("");
    setOpen(false);
  };

  const label = selected ? `${selected.name} (${unitMap.get(selected.unitId)?.label ?? "—"})` : "";

  return (
    <div className="relative">
      <Icon name="search" size={16} className="pointer-events-none absolute left-3 top-[13px] text-muted" />
      <input
        id={id}
        role="combobox"
        aria-expanded={open}
        aria-controls={`${id}-list`}
        aria-autocomplete="list"
        aria-invalid={invalid || undefined}
        aria-describedby={invalid ? `${id}-error` : undefined}
        autoComplete="off"
        placeholder="Search by name or unit"
        value={open ? query : label}
        onFocus={() => {
          setOpen(true);
          setActive(0);
        }}
        onBlur={() => setTimeout(() => setOpen(false), 120)}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
          setActive(0);
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setOpen(true);
            setActive((a) => Math.min(a + 1, options.length - 1));
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setActive((a) => Math.max(a - 1, 0));
          } else if (e.key === "Enter" && open) {
            e.preventDefault();
            if (options[active]) choose(options[active].t.id);
          } else if (e.key === "Escape" && open) {
            e.stopPropagation();
            e.nativeEvent.stopImmediatePropagation();
            setOpen(false);
          }
        }}
        className={`w-full rounded-lg border bg-white py-[9px] pl-9 pr-3 text-[14px] outline-none focus:border-brand focus:ring-2 focus:ring-brand/15 ${
          invalid ? "border-over" : "border-line"
        }`}
      />
      {open && (
        <ul
          id={`${id}-list`}
          ref={listRef}
          role="listbox"
          className="absolute z-10 mt-1 max-h-64 w-full overflow-y-auto rounded-lg border border-line bg-white py-1 shadow-lg"
        >
          {options.length === 0 && <li className="px-3 py-2.5 text-[13px] text-muted">No tenants match “{query}”</li>}
          {options.map(({ t, sub }, i) => (
            <li
              key={t.id}
              role="option"
              aria-selected={t.id === value}
              onMouseDown={(e) => {
                e.preventDefault();
                choose(t.id);
              }}
              onMouseEnter={() => setActive(i)}
              className={`cursor-pointer px-3 py-2 ${i === active ? "bg-brand-soft" : ""}`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-medium">{t.name}</span>
                {t.id === value && <Icon name="check" size={15} className="text-brand" />}
              </div>
              <div className="text-xs text-muted">
                {sub}
                {!t.active && " · former tenant"}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
