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
      <h2 className="text-xs tracking-[0.16em] text-muted uppercase">{title}</h2>
      <dl className="mt-3 grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-2">
        {rows.map((row) => (
          <div key={row.label} className="contents">
            <dt className="text-sm text-muted">{row.label}</dt>
            <dd className="text-right text-sm text-ink tabular-nums">{row.value}</dd>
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
      <table className="w-full border-collapse text-left text-sm">
        <caption className="pb-2 text-left text-xs tracking-[0.16em] text-muted uppercase">
          {caption}
        </caption>
        <thead>
          <tr className="border-b border-line">
            {columns.map((column) => (
              <th key={column} scope="col" className="py-2 pr-4 text-xs font-medium text-muted">
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.join("|")} className="border-b border-line/70">
              {row.map((cell, index) => (
                <td
                  key={`${row[0]}-${index}`}
                  className={cn("py-2 pr-4 text-ink", index === 0 ? "tabular-nums" : "")}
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
  return <p className="text-sm text-muted">{children}</p>;
}

export function Disclaimer() {
  return (
    <p className="mt-6 text-xs text-muted">
      This is a screening estimate, not medical advice. Talk to your clinician about your care.
    </p>
  );
}
