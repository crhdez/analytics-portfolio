import { ArrowUpRight, BarChart3, Code2, ShieldCheck } from "lucide-react";
import type { TrackConfig, TrackId } from "../types/portfolio";

interface LandingHeroProps {
  tracks: TrackConfig[];
  onSelectTrack: (trackId: TrackId) => void;
}

export function LandingHero({ tracks, onSelectTrack }: LandingHeroProps) {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <header className="max-w-3xl space-y-5">
        <div className="inline-flex items-center gap-2 rounded-full border border-stone-200 bg-white px-3 py-1 text-xs font-medium text-stone-600 shadow-2xs">
          <ShieldCheck className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
          <span>Interactive Analytics Dashboards &amp; Production SQL · Gaming &amp; SaaS</span>
        </div>

        <h1 className="font-editorial text-4xl font-medium tracking-tight text-zinc-900 sm:text-5xl">
          Cinthya Rodriguez, PhD
        </h1>

        <p className="text-lg leading-relaxed text-stone-600">
          Senior Data Analyst &amp; Analytics Lead specializing in{" "}
          <span className="font-medium text-zinc-900">Ad Monetization</span>,{" "}
          <span className="font-medium text-zinc-900">Product &amp; Growth Experimentation</span>,{" "}
          <span className="font-medium text-zinc-900">Analytics Engineering</span>, and{" "}
          <span className="font-medium text-zinc-900">Revenue / GTM Reconciliation</span>.
        </p>

        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-1 text-xs text-stone-500">
          <span className="inline-flex items-center gap-1.5">
            <BarChart3 className="h-3.5 w-3.5 text-stone-400" aria-hidden="true" />
            Interactive Executive Dashboards
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Code2 className="h-3.5 w-3.5 text-stone-400" aria-hidden="true" />
            Production SQL with Live Filter Mirroring
          </span>
          <span className="tabular-nums">SQL (Snowflake) · Python · dbt · Hex · Looker</span>
        </div>
      </header>

      <section aria-label="Portfolio Tracks" className="mt-12">
        <div className="mb-5 flex items-baseline justify-between border-b border-stone-200 pb-3">
          <h2 className="text-xs font-semibold uppercase tracking-widest text-stone-500">
            Select an Analytics Track
          </h2>
          <span className="text-xs text-stone-400">
            4 domains · Dashboard + SQL paired in each view
          </span>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {tracks.map((track) => (
            <button
              key={track.id}
              type="button"
              onClick={() => onSelectTrack(track.id)}
              className="group flex cursor-pointer flex-col justify-between rounded-2xl border border-stone-200/90 bg-white p-6 text-left shadow-[0_1px_3px_rgba(24,24,27,0.04)] transition-all hover:-translate-y-0.5 hover:border-zinc-400 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="rounded-md bg-zinc-900 px-2 py-0.5 text-[11px] font-semibold text-white">
                      {track.code}
                    </span>
                    <span className="rounded-md bg-stone-100 px-2 py-0.5 text-[11px] font-medium text-stone-600">
                      {track.domain}
                    </span>
                  </div>
                  <ArrowUpRight
                    className="h-4 w-4 text-stone-400 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-zinc-900"
                    aria-hidden="true"
                  />
                </div>

                <h3 className="mt-4 text-xl font-semibold tracking-tight text-zinc-900">
                  {track.title}
                </h3>
                <p className="mt-1 text-xs font-medium text-stone-500">
                  Synthetic Entity: {track.syntheticEntity}
                </p>
                <p className="mt-3 text-sm leading-relaxed text-stone-600">{track.tagline}</p>
              </div>

              <div className="mt-6 grid grid-cols-3 gap-2 border-t border-stone-100 pt-4">
                {track.heroMetrics.slice(0, 3).map((metric) => (
                  <div key={metric.label}>
                    <p className="text-[11px] text-stone-500">{metric.label}</p>
                    <p className="mt-0.5 text-sm font-semibold text-zinc-900 tabular-nums">
                      {metric.value}
                    </p>
                  </div>
                ))}
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
