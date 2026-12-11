import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

export type ResultRow = {
  label: string;
  value: string;
};

export function ResultRegion({ children }: { children: ReactNode }) {
  return (
    <div aria-live="polite" aria-atomic="true" className="min-h-6">
      {children}
    </div>
  );
}

export function ResultSheet({ title, rows }: { title: string; rows: ResultRow[] }) {
  return (
    <section className="border-t border-line pt-6">
      <h2 className="type-label text-muted-foreground">{title}</h2>
      <dl className="mt-4">
        {rows.map((row) => (
          <div
            key={row.label}
            className="grid grid-cols-1 gap-1 border-t border-line py-3 sm:grid-cols-[minmax(0,auto)_minmax(0,1fr)] sm:items-baseline sm:gap-4"
          >
            <dt className="type-label max-w-[14rem] text-muted-foreground">{row.label}</dt>
            <dd className="type-value min-w-0 text-left text-foreground tabular-nums sm:text-right">
              {row.value}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export type ResultTableData = {
  caption: string;
  columns: string[];
  rows: string[][];
};

export function ResultTable({ caption, columns, rows }: ResultTableData) {
  return (
    <div className="mt-5 overflow-x-auto">
      <table className="w-full border-collapse text-left">
        <caption className="type-label pb-2 text-left text-muted-foreground">{caption}</caption>
        <thead>
          <tr className="border-b border-line">
            {columns.map((column) => (
              <th key={column} scope="col" className="type-label py-3 pr-4 text-muted-foreground">
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.join("|")} className="border-b border-line">
              {row.map((cell, index) => (
                <td
                  key={`${row[0]}-${index}`}
                  className={cn(
                    "type-small py-3 pr-4 text-foreground",
                    index === 0 ? "tabular-nums" : "",
                  )}
                >
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function ToolNote({ children }: { children: ReactNode }) {
  return <p className="type-small mt-4 text-muted-foreground">{children}</p>;
}

export function Disclaimer() {
  return (
    <p className="type-small mt-8 border-t border-line pt-4 text-muted-foreground">
      This is a screening estimate, not medical advice. Talk to your clinician about your care.
    </p>
  );
}
