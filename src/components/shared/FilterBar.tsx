import { RotateCcw, SlidersHorizontal } from "lucide-react";
import type { FilterOption } from "../../types/portfolio";

interface FilterBarProps {
  filters: FilterOption[];
  values: Record<string, string>;
  onChange: (filterId: string, value: string) => void;
  onReset: () => void;
}

export function FilterBar({ filters, values, onChange, onReset }: FilterBarProps) {
  if (filters.length === 0) return null;

  const isModified = filters.some((f) => values[f.id] !== f.defaultValue);

  return (
    <section
      aria-label="Dashboard Filters"
      className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-stone-200/90 bg-white px-4 py-3 shadow-[0_1px_2px_rgba(24,24,27,0.04)]"
    >
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <div className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-stone-500">
          <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Slice</span>
        </div>

        {filters.map((filter) => {
          const activeValue = values[filter.id] ?? filter.defaultValue;
          return (
            <div key={filter.id} className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-stone-500">{filter.label}:</span>
              <fieldset
                aria-label={filter.label}
                className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-stone-100/90 p-0.5"
              >
                {filter.options.map((opt) => {
                  const selected = activeValue === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => onChange(filter.id, opt.value)}
                      className={`cursor-pointer rounded-md px-2.5 py-1 text-xs font-medium transition-all ${
                        selected
                          ? "bg-zinc-900 text-white shadow-xs"
                          : "text-stone-600 hover:bg-stone-200/70 hover:text-zinc-900"
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </fieldset>
            </div>
          );
        })}
      </div>

      {isModified ? (
        <button
          type="button"
          onClick={onReset}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-1 text-xs font-medium text-stone-600 transition-colors hover:bg-stone-100 hover:text-zinc-900"
        >
          <RotateCcw className="h-3 w-3" aria-hidden="true" />
          Reset
        </button>
      ) : null}
    </section>
  );
}
