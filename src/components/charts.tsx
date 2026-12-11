"use client";

import { useState, type ReactNode } from "react";
import { Card } from "./ui";

export const CHART = { income: "#0f8560", expense: "#c47f17", info: "#3b5bdb", overdue: "#b42318" };

export interface Series {
  name: string;
  color: string;
}

/** A card holding one chart, with a switch to the same numbers as a table. */
export function ChartCard({ title, sub, table, children, className = "" }: { title: string; sub?: ReactNode; table: { head: string[]; rows: (string | number)[][] }; children: ReactNode; className?: string }) {
  const [asTable, setAsTable] = useState(false);
  return (
    <Card
      className={`min-w-0 ${className}`}
      title={title}
      action={
        <button onClick={() => setAsTable((v) => !v)} aria-label={`${asTable ? "Show chart" : "Show table"}: ${title}`} className="shrink-0 rounded text-[13px] font-medium text-brand hover:underline">
          {asTable ? "Show chart" : "Show table"}
        </button>
      }
    >
      {sub && <div className="-mt-2.5 mb-3 text-xs text-muted">{sub}</div>}
      {asTable ? (
        <table className="w-full text-[13px]">
          <thead>
            <tr>
              {table.head.map((h, i) => (
                <th key={h} scope="col" className={`border-b border-line py-2 text-xs font-semibold text-muted ${i ? "text-right" : "text-left"}`}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {table.rows.map((r) => (
              <tr key={r[0]} className="border-b border-line last:border-b-0">
                {r.map((c, i) => (
                  <td key={i} className={`py-2 ${i ? "tabular text-right" : ""}`}>
                    {c}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        children
      )}
    </Card>
  );
}

function Swatch({ color }: { color: string }) {
  return <span className="inline-block h-2.5 w-2.5 shrink-0 rounded-[3px]" style={{ background: color }} aria-hidden="true" />;
}

function axisTicks(max: number): number[] {
  const raw = Math.max(1, max / 4);
  const pow = 10 ** Math.floor(Math.log10(raw));
  const step = ([1, 2, 5, 10].find((m) => m * pow >= raw) ?? 10) * pow;
  const count = Math.max(1, Math.ceil(max / step));
  return Array.from({ length: count + 1 }, (_, i) => i * step);
}

export function ColumnChart({ data, series, format, label, capLabels = false }: { data: { key: string; label: string; full: string; values: number[] }[]; series: Series[]; format: (n: number) => string; label: string; capLabels?: boolean }) {
  const ticks = axisTicks(Math.max(0, ...data.flatMap((d) => d.values)));
  const top = ticks[ticks.length - 1];
  return (
    <figure role="group" aria-label={label}>
      {series.length > 1 && (
        <div className="mb-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
          {series.map((s) => (
            <span key={s.name} className="flex items-center gap-1.5">
              <Swatch color={s.color} />
              {s.name}
            </span>
          ))}
        </div>
      )}
      <div className="flex pt-4">
        <div className="relative mr-2 h-[190px] w-9 shrink-0" aria-hidden="true">
          {ticks.map((t) => (
            <span key={t} className="tabular absolute right-0 translate-y-1/2 text-[11px] text-muted" style={{ bottom: `${(t / top) * 100}%` }}>
              {t.toLocaleString("en-US")}
            </span>
          ))}
        </div>
        <div className="min-w-0 flex-1">
          <div className="relative h-[190px]">
            {ticks.map((t) => (
              <div key={t} className="absolute inset-x-0 border-t border-line" style={{ bottom: `${(t / top) * 100}%` }} aria-hidden="true" />
            ))}
            <div className="absolute inset-0 flex">
              {data.map((d, i) => {
                const peak = Math.max(...d.values) / top;
                const side = i < data.length / 3 ? "left-0" : i >= (data.length * 2) / 3 ? "right-0" : "left-1/2 -translate-x-1/2";
                return (
                  <div
                    key={d.key}
                    tabIndex={0}
                    role="img"
                    aria-label={`${d.full}: ${d.values.map((v, j) => `${series[j].name} ${format(v)}`).join(", ")}`}
                    className="group relative flex h-full flex-1 items-end justify-center gap-[2px] rounded hover:bg-canvas/60"
                  >
                    {d.values.map((v, j) => (
                      <div
                        key={series[j].name}
                        className="w-[34%] max-w-[24px] rounded-t-[4px] transition-[height,filter] duration-500 group-hover:brightness-110"
                        style={{ height: `${(v / top) * 100}%`, minHeight: v > 0 ? 2 : 0, background: series[j].color }}
                      />
                    ))}
                    {capLabels && d.values[0] > 0 && (
                      <span className="tabular absolute left-0 right-0 text-center text-xs font-semibold" style={{ bottom: `calc(${peak * 100}% + 3px)` }}>
                        {d.values[0]}
                      </span>
                    )}
                    <div className={`pointer-events-none invisible absolute z-20 whitespace-nowrap rounded-lg border border-line bg-white px-3 py-2 text-xs shadow-lg group-hover:visible group-focus-visible:visible ${side}`} style={{ bottom: `min(calc(${peak * 100}% + 8px), 135px)` }}>
                      <div className="mb-1 text-muted">{d.full}</div>
                      {d.values.map((v, j) => (
                        <div key={series[j].name} className="flex items-center gap-2">
                          <span className="h-[3px] w-3 rounded" style={{ background: series[j].color }} />
                          <b className="tabular">{format(v)}</b>
                          <span className="text-muted">{series[j].name}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
          <div className="mt-2 flex" aria-hidden="true">
            {data.map((d, i) => (
              <span key={d.key} className={`min-w-0 flex-1 text-center text-[11px] text-muted ${data.length > 8 && i % 2 ? "max-sm:invisible" : ""}`}>
                {d.label}
              </span>
            ))}
          </div>
        </div>
      </div>
    </figure>
  );
}

export function BarList({ rows, color, format }: { rows: { label: string; value: number }[]; color: string; format: (n: number) => string }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <ul className="space-y-2.5">
      {rows.map((r) => (
        <li key={r.label} className="grid grid-cols-[104px_1fr] items-center gap-2">
          <div className="text-[13px]">{r.label}</div>
          <div className="flex items-center gap-2">
            <div className="h-3 rounded-r-[4px] transition-[width] duration-500" style={{ width: `calc((100% - 84px) * ${r.value / max})`, minWidth: 2, background: color }} />
            <span className="tabular whitespace-nowrap text-xs font-semibold">{format(r.value)}</span>
          </div>
        </li>
      ))}
    </ul>
  );
}

export function Donut({ parts, format, center, centerLabel }: { parts: (Series & { value: number })[]; format: (n: number) => string; center: string; centerLabel: string }) {
  const [hot, setHot] = useState<string | null>(null);
  const total = parts.reduce((s, p) => s + p.value, 0);
  const shown = parts.filter((p) => p.value > 0);
  const R = 56;
  const C = 2 * Math.PI * R;
  const gap = shown.length > 1 ? 2 : 0;
  const active = parts.find((p) => p.name === hot);
  return (
    <div className="flex flex-col items-center gap-5">
      <div className="relative h-[168px] w-[168px]">
        <svg viewBox="0 0 140 140" className="h-full w-full -rotate-90" role="img" aria-label={parts.map((p) => `${p.name} ${format(p.value)}`).join(", ")}>
          <circle cx="70" cy="70" r={R} fill="none" stroke="var(--color-track)" strokeWidth="18" />
          {shown.map((p, i) => {
            const before = shown.slice(0, i).reduce((s, x) => s + x.value, 0);
            return (
              <circle
                key={p.name}
                cx="70"
                cy="70"
                r={R}
                fill="none"
                stroke={p.color}
                strokeWidth={hot === p.name ? 22 : 18}
                strokeDasharray={`${Math.max(1, (p.value / total) * C - gap)} ${C}`}
                strokeDashoffset={-(before / total) * C}
                onMouseEnter={() => setHot(p.name)}
                onMouseLeave={() => setHot(null)}
                className="transition-[stroke-width]"
              />
            );
          })}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="tabular text-[22px] font-bold leading-tight">{active ? `${Math.round((active.value / total) * 100)}%` : center}</span>
          <span className="max-w-[90px] text-xs text-muted">{active ? active.name : centerLabel}</span>
        </div>
      </div>
      <ul className="w-full space-y-2 text-[13px]">
        {parts.map((p) => (
          <li key={p.name} className="flex items-center gap-2">
            <Swatch color={p.color} />
            <span className="flex-1">{p.name}</span>
            <b className="tabular font-semibold">{format(p.value)}</b>
          </li>
        ))}
      </ul>
    </div>
  );
}
