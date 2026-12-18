import { ArrowLeft, BarChart3, Code2, Layers } from "lucide-react";
import { useMemo, useState } from "react";
import type { TrackConfig, ViewMode } from "../types/portfolio";
import { ChartCard } from "./shared/ChartCard";
import { FilterBar } from "./shared/FilterBar";
import { KpiStrip } from "./shared/KpiStrip";
import { MethodologyCallout } from "./shared/MethodologyCallout";
import { OutputTable } from "./shared/OutputTable";
import { SqlCaseStudyPanel } from "./shared/SqlCaseStudyPanel";

interface TrackViewProps {
  track: TrackConfig;
  viewMode: ViewMode;
  onChangeViewMode: (mode: ViewMode) => void;
  onBack: () => void;
}

export function TrackView({ track, viewMode, onChangeViewMode, onBack }: TrackViewProps) {
  const defaultFilters = useMemo(() => {
    const map: Record<string, string> = {};
    for (const f of track.filters) {
      map[f.id] = f.defaultValue;
    }
    return map;
  }, [track.filters]);

  const [activeFilters, setActiveFilters] = useState<Record<string, string>>(defaultFilters);
  const [activeSubTabId, setActiveSubTabId] = useState<string>(track.subTabs?.[0]?.id ?? "");

  const currentSubTab = useMemo(() => {
    if (!track.subTabs || track.subTabs.length === 0) return null;
    return track.subTabs.find((t) => t.id === activeSubTabId) ?? track.subTabs[0];
  }, [track.subTabs, activeSubTabId]);

  const handleFilterChange = (filterId: string, value: string) => {
    setActiveFilters((prev) => ({ ...prev, [filterId]: value }));
  };

  const handleResetFilters = () => {
    setActiveFilters(defaultFilters);
  };

  const resolvedSlice = useMemo(() => {
    if (track.getFilteredData) {
      const dynamic = track.getFilteredData(activeFilters);
      return {
        kpis: dynamic.kpis ?? track.kpis,
        charts: dynamic.charts ?? track.charts,
        tables: dynamic.tables ?? track.tables,
      };
    }
    return {
      kpis: track.kpis,
      charts: track.charts,
      tables: track.tables,
    };
  }, [track, activeFilters]);

  const showDashboard = viewMode === "all" || viewMode === "dashboard";
  const showSql = viewMode === "all" || viewMode === "sql";

  const visibleCallouts = useMemo(() => {
    if (!currentSubTab || viewMode !== "all") return track.callouts;
    if (!currentSubTab.calloutIds) return [];
    return track.callouts.filter((c) => currentSubTab.calloutIds?.includes(c.id));
  }, [track.callouts, currentSubTab, viewMode]);

  const visibleCharts = useMemo(() => {
    if (!currentSubTab || viewMode !== "all") return resolvedSlice.charts;
    if (!currentSubTab.chartIds) return [];
    return resolvedSlice.charts.filter((c) => currentSubTab.chartIds?.includes(c.id));
  }, [resolvedSlice.charts, currentSubTab, viewMode]);

  const visibleTables = useMemo(() => {
    if (!currentSubTab || viewMode !== "all") return resolvedSlice.tables;
    if (!currentSubTab.tableIds) return [];
    return resolvedSlice.tables.filter((t) => currentSubTab.tableIds?.includes(t.id));
  }, [resolvedSlice.tables, currentSubTab, viewMode]);

  const visibleSql = useMemo(() => {
    if (!currentSubTab || viewMode !== "all") return track.sqlCaseStudies;
    if (!currentSubTab.sqlIds) return [];
    return track.sqlCaseStudies.filter((s) => currentSubTab.sqlIds?.includes(s.id));
  }, [track.sqlCaseStudies, currentSubTab, viewMode]);

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium text-stone-700 shadow-2xs transition-colors hover:bg-stone-100 hover:text-zinc-900"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          All Tracks
        </button>

        <div
          role="tablist"
          aria-label="Case study view mode"
          className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white p-1 shadow-2xs"
        >
          {(
            [
              { id: "all", label: "All", icon: Layers },
              { id: "dashboard", label: "Dashboard", icon: BarChart3 },
              { id: "sql", label: "SQL", icon: Code2 },
            ] as const
          ).map(({ id, label, icon: Icon }) => {
            const active = viewMode === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onChangeViewMode(id)}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? "bg-zinc-900 text-white"
                    : "text-stone-600 hover:bg-stone-100 hover:text-zinc-900"
                }`}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                {label}
              </button>
            );
          })}
        </div>
      </div>

      <header className="rounded-2xl border border-stone-200/90 bg-white p-6 shadow-[0_1px_3px_rgba(24,24,27,0.04)]">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-md bg-zinc-900 px-2 py-0.5 text-[11px] font-semibold text-white">
            {track.code}
          </span>
          <span className="rounded-md bg-stone-100 px-2 py-0.5 text-[11px] font-medium text-stone-600">
            {track.domain}
          </span>
          <span className="text-xs text-stone-400">·</span>
          <span className="text-xs font-medium text-stone-500">
            Entity: {track.syntheticEntity}
          </span>
        </div>

        <h1 className="font-editorial mt-3 text-3xl font-medium tracking-tight text-zinc-900">
          {track.title}
        </h1>

        <div className="mt-5 grid grid-cols-1 gap-4 border-t border-stone-100 pt-5 md:grid-cols-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-400">
              1. Business Problem
            </p>
            <p className="mt-1 text-xs leading-relaxed text-stone-700">{track.problem}</p>
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-400">
              2. Analytical Method
            </p>
            <p className="mt-1 text-xs leading-relaxed text-stone-700">{track.method}</p>
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-400">
              3. Executive Decision
            </p>
            <p className="mt-1 text-xs leading-relaxed text-zinc-900 font-medium">
              {track.decision}
            </p>
          </div>
        </div>
      </header>

      <FilterBar
        filters={track.filters}
        values={activeFilters}
        onChange={handleFilterChange}
        onReset={handleResetFilters}
      />

      {showDashboard ? (
        <div className="space-y-6">
          <KpiStrip kpis={resolvedSlice.kpis} />

          {track.subTabs && track.subTabs.length > 0 && viewMode === "all" ? (
            <nav
              aria-label="Dashboard sections"
              role="tablist"
              className="flex flex-wrap gap-1 border-b border-stone-200"
            >
              {track.subTabs.map((tab) => {
                const isActive = currentSubTab?.id === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveSubTabId(tab.id)}
                    className={`cursor-pointer border-b-2 px-4 py-2.5 text-xs font-semibold transition-colors ${
                      isActive
                        ? "border-zinc-900 text-zinc-900"
                        : "border-transparent text-stone-500 hover:border-stone-300 hover:text-zinc-800"
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </nav>
          ) : null}

          <MethodologyCallout callouts={visibleCallouts} />

          {visibleCharts.length > 0 ? (
            <section
              aria-label="Interactive Charts"
              className="grid grid-cols-1 gap-5 lg:grid-cols-2"
            >
              {visibleCharts.map((chart) => (
                <ChartCard key={chart.id} chart={chart} />
              ))}
            </section>
          ) : null}

          {visibleTables.length > 0 ? (
            <section aria-label="Reconciled Output Tables" className="space-y-5">
              {visibleTables.map((table) => (
                <OutputTable key={table.id} table={table} />
              ))}
            </section>
          ) : null}
        </div>
      ) : null}

      {showSql && visibleSql.length > 0 ? (
        <section aria-label="Production SQL Case Studies" className="space-y-5 pt-2">
          <div className="flex items-baseline justify-between border-b border-stone-200 pb-2">
            <h2 className="text-xs font-semibold uppercase tracking-widest text-stone-500">
              Production SQL Case Studies
            </h2>
            <span className="text-xs text-stone-400">
              Filter selections above sync live into WHERE clauses
            </span>
          </div>
          {visibleSql.map((study) => (
            <SqlCaseStudyPanel key={study.id} study={study} activeFilters={activeFilters} />
          ))}
        </section>
      ) : null}
    </div>
  );
}
