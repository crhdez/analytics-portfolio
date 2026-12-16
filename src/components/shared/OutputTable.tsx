import type { DeltaDirection, TableConfig } from "../../types/portfolio";

interface OutputTableProps {
  table: TableConfig;
}

function deltaPillClass(direction: DeltaDirection): string {
  if (direction === "positive") {
    return "bg-emerald-50 text-emerald-700 border-emerald-200/80";
  }
  if (direction === "negative") {
    return "bg-rose-50 text-rose-700 border-rose-200/80";
  }
  return "bg-stone-100 text-stone-600 border-stone-200";
}

export function OutputTable({ table }: OutputTableProps) {
  return (
    <article className="overflow-hidden rounded-xl border border-stone-200/90 bg-white shadow-[0_1px_2px_rgba(24,24,27,0.04)]">
      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-stone-200/80 px-5 py-4">
        <div>
          <h3 className="text-sm font-semibold tracking-tight text-zinc-900">{table.title}</h3>
          {table.subtitle ? (
            <p className="mt-0.5 text-xs text-stone-500">{table.subtitle}</p>
          ) : null}
        </div>
        {table.sourceLabel ? (
          <span className="rounded-md bg-stone-100 px-2 py-0.5 text-[11px] font-medium text-stone-600 font-mono-code">
            {table.sourceLabel}
          </span>
        ) : null}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-stone-200 bg-stone-50/80 text-[11px] font-semibold uppercase tracking-wider text-stone-500">
              {table.columns.map((col) => (
                <th
                  key={col.key}
                  scope="col"
                  className={`px-4 py-2.5 whitespace-nowrap ${
                    col.align === "right"
                      ? "text-right"
                      : col.align === "center"
                        ? "text-center"
                        : "text-left"
                  }`}
                >
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {table.rows.map((row) => (
              <tr
                key={row.id}
                className={
                  row.isTotal
                    ? "border-t-2 border-stone-300 bg-stone-50/90 font-semibold text-zinc-900"
                    : row.isHighlight
                      ? "bg-amber-50/50 text-zinc-900"
                      : "text-zinc-800 hover:bg-stone-50/60"
                }
              >
                {table.columns.map((col) => {
                  const delta = row.deltaColumns?.[col.key];
                  const rawValue = row.cells[col.key];
                  const alignClass =
                    col.align === "right"
                      ? "text-right"
                      : col.align === "center"
                        ? "text-center"
                        : "text-left";

                  return (
                    <td
                      key={col.key}
                      className={`px-4 py-2.5 whitespace-nowrap tabular-nums ${alignClass} ${
                        col.isMono ? "font-mono-code text-[11.5px]" : ""
                      }`}
                    >
                      {delta ? (
                        <span
                          className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium ${deltaPillClass(
                            delta.direction,
                          )}`}
                        >
                          {delta.value}
                        </span>
                      ) : (
                        (rawValue ?? "—")
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </article>
  );
}
