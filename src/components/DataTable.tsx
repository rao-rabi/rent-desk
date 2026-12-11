"use client";

import type { ReactNode } from "react";

export interface Column<T> {
  key: string;
  header: ReactNode;
  cell: (row: T) => ReactNode;
  className?: string;
  align?: "left" | "right";
}

/**
 * A table on desktop and a list of stacked cards below 768px.
 * Rows with onRowClick are keyboard reachable through their first link-like cell.
 */
export function DataTable<T>({
  columns,
  rows,
  rowKey,
  onRowClick,
  mobile,
  empty,
  rowLabel,
}: {
  columns: Column<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  onRowClick?: (row: T) => void;
  mobile: (row: T) => ReactNode;
  empty?: ReactNode;
  rowLabel?: (row: T) => string;
}) {
  if (rows.length === 0) return <>{empty}</>;
  return (
    <>
      <div className="relative hidden overflow-x-auto md:block">
        <table className="w-full border-collapse">
          <thead>
            <tr>
              {columns.map((c) => (
                <th
                  key={c.key}
                  scope="col"
                  className={`border-b border-line px-1.5 py-2 text-xs font-semibold text-muted ${c.align === "right" ? "text-right" : "text-left"} ${c.className ?? ""}`}
                >
                  {c.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr
                key={rowKey(row)}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                onKeyDown={
                  onRowClick
                    ? (e) => {
                        if (e.target === e.currentTarget && (e.key === "Enter" || e.key === " ")) {
                          e.preventDefault();
                          onRowClick(row);
                        }
                      }
                    : undefined
                }
                tabIndex={onRowClick ? 0 : undefined}
                aria-label={onRowClick && rowLabel ? rowLabel(row) : undefined}
                className={`border-b border-line last:border-b-0 ${onRowClick ? "cursor-pointer transition-colors hover:bg-[#f8f9fa] focus-visible:bg-brand-soft" : ""}`}
              >
                {columns.map((c) => (
                  <td key={c.key} className={`px-1.5 py-[11px] align-middle ${c.align === "right" ? "text-right" : ""} ${c.className ?? ""}`}>
                    {c.cell(row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className="-mx-1 divide-y divide-line md:hidden">
        {rows.map((row) => (
          <li key={rowKey(row)}>
            {onRowClick ? (
              <div
                role="button"
                tabIndex={0}
                onClick={() => onRowClick(row)}
                onKeyDown={(e) => {
                  if (e.target === e.currentTarget && (e.key === "Enter" || e.key === " ")) {
                    e.preventDefault();
                    onRowClick(row);
                  }
                }}
                aria-label={rowLabel?.(row)}
                className="block rounded-lg px-1 py-3 active:bg-canvas"
              >
                {mobile(row)}
              </div>
            ) : (
              <div className="px-1 py-3">{mobile(row)}</div>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}

/** Stops row click when pressing an action button inside a clickable row. */
export const stop = (e: React.SyntheticEvent) => e.stopPropagation();
