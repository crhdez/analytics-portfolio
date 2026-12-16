import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";
import type { DeltaDirection, KpiCardData } from "../../types/portfolio";

interface KpiStripProps {
  kpis: KpiCardData[];
}

function DeltaBadge({
  delta,
  direction = "neutral",
}: {
  delta: string;
  direction?: DeltaDirection;
}) {
  const styles =
    direction === "positive"
      ? "bg-emerald-50 text-emerald-700 border-emerald-200/80"
      : direction === "negative"
        ? "bg-rose-50 text-rose-700 border-rose-200/80"
        : "bg-stone-100 text-stone-600 border-stone-200";

  const Icon =
    direction === "positive" ? ArrowUpRight : direction === "negative" ? ArrowDownRight : Minus;

  return (
    <span
      className={`inline-flex items-center gap-0.5 rounded-full border px-2 py-0.5 text-xs font-medium tabular-nums ${styles}`}
    >
      <Icon className="h-3 w-3 shrink-0" aria-hidden="true" />
      {delta}
    </span>
  );
}

export function KpiStrip({ kpis }: KpiStripProps) {
  if (kpis.length === 0) return null;

  return (
    <section aria-label="Key Performance Indicators">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.map((kpi) => (
          <article
            key={kpi.id}
            className="flex flex-col justify-between rounded-xl border border-stone-200/90 bg-white p-4 shadow-[0_1px_2px_rgba(24,24,27,0.04)] transition-colors hover:border-stone-300"
          >
            <div className="flex items-start justify-between gap-2">
              <span className="text-xs font-medium uppercase tracking-wider text-stone-500">
                {kpi.label}
              </span>
              {kpi.badge ? (
                <span className="rounded bg-stone-100 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-stone-600">
                  {kpi.badge}
                </span>
              ) : null}
            </div>

            <div className="mt-2.5 flex items-baseline justify-between gap-2">
              <p className="text-2xl font-semibold tracking-tight text-zinc-900 tabular-nums">
                {kpi.value}
              </p>
              {kpi.delta ? <DeltaBadge delta={kpi.delta} direction={kpi.deltaDirection} /> : null}
            </div>

            {kpi.sublabel ? <p className="mt-1.5 text-xs text-stone-500">{kpi.sublabel}</p> : null}
          </article>
        ))}
      </div>
    </section>
  );
}
