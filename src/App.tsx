import { Github, Linkedin, Mail } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { LandingHero } from "./components/LandingHero";
import { TrackView } from "./components/TrackView";
import { TRACKS } from "./data";
import type { TrackId, ViewMode } from "./types/portfolio";

const VALID_TRACK_IDS = new Set<TrackId>([
  "ad-monetization",
  "product-growth",
  "analytics-eng",
  "revenue-gtm",
]);

const VALID_VIEW_MODES = new Set<ViewMode>(["all", "dashboard", "sql"]);

function readUrlState(): { trackId: TrackId | null; viewMode: ViewMode } {
  const params = new URLSearchParams(window.location.search);
  const rawTrack = params.get("track") as TrackId | null;
  const rawView = params.get("view") as ViewMode | null;

  return {
    trackId: rawTrack && VALID_TRACK_IDS.has(rawTrack) ? rawTrack : null,
    viewMode: rawView && VALID_VIEW_MODES.has(rawView) ? rawView : "all",
  };
}

function writeUrlState(trackId: TrackId | null, viewMode: ViewMode) {
  const url = new URL(window.location.href);
  if (trackId) {
    url.searchParams.set("track", trackId);
    if (viewMode !== "all") {
      url.searchParams.set("view", viewMode);
    } else {
      url.searchParams.delete("view");
    }
  } else {
    url.searchParams.delete("track");
    url.searchParams.delete("view");
  }
  window.history.pushState({}, "", url.toString());
}

export function App() {
  const [selectedTrackId, setSelectedTrackId] = useState<TrackId | null>(
    () => readUrlState().trackId,
  );
  const [viewMode, setViewMode] = useState<ViewMode>(() => readUrlState().viewMode);

  useEffect(() => {
    const onPopState = () => {
      const next = readUrlState();
      setSelectedTrackId(next.trackId);
      setViewMode(next.viewMode);
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  const handleSelectTrack = useCallback((trackId: TrackId) => {
    setSelectedTrackId(trackId);
    setViewMode("all");
    writeUrlState(trackId, "all");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const handleChangeViewMode = useCallback(
    (mode: ViewMode) => {
      setViewMode(mode);
      writeUrlState(selectedTrackId, mode);
    },
    [selectedTrackId],
  );

  const handleBack = useCallback(() => {
    setSelectedTrackId(null);
    setViewMode("all");
    writeUrlState(null, "all");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const activeTrack = selectedTrackId
    ? (TRACKS.find((t) => t.id === selectedTrackId) ?? null)
    : null;

  return (
    <div className="min-h-screen bg-[#FAFAF9] text-[#18181B]">
      <nav
        aria-label="Top Navigation"
        className="sticky top-0 z-20 border-b border-stone-200/80 bg-[#FAFAF9]/90 backdrop-blur-md"
      >
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={handleBack}
            className="cursor-pointer text-left text-sm font-semibold tracking-tight text-zinc-900 hover:text-stone-600"
          >
            Cinthya Rodriguez, PhD{" "}
            <span className="font-normal text-stone-400">/ Analytics Portfolio</span>
          </button>

          <div className="flex items-center gap-2">
            <div className="hidden items-center gap-1 md:flex">
              {TRACKS.map((track) => {
                const isActive = activeTrack?.id === track.id;
                return (
                  <button
                    key={track.id}
                    type="button"
                    onClick={() => handleSelectTrack(track.id)}
                    className={`cursor-pointer rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                      isActive
                        ? "bg-zinc-900 text-white"
                        : "text-stone-600 hover:bg-stone-200/70 hover:text-zinc-900"
                    }`}
                  >
                    {track.code}
                  </button>
                );
              })}
            </div>

            <div className="hidden h-4 w-px bg-stone-200 md:block" aria-hidden="true" />

            <div className="flex items-center gap-1.5">
              <a
                href="https://www.linkedin.com/in/cinthya-rodriguez-doctor/"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-md border border-stone-200 bg-white px-2.5 py-1 text-xs font-medium text-stone-700 shadow-2xs transition-colors hover:border-[#0A66C2]/40 hover:bg-[#0A66C2]/5 hover:text-[#0A66C2]"
              >
                <Linkedin className="h-3.5 w-3.5" aria-hidden="true" />
                <span>LinkedIn</span>
              </a>
              <a
                href="https://github.com/crhdez"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-md border border-stone-200 bg-white px-2.5 py-1 text-xs font-medium text-stone-700 shadow-2xs transition-colors hover:border-zinc-400 hover:bg-stone-100 hover:text-zinc-900"
              >
                <Github className="h-3.5 w-3.5" aria-hidden="true" />
                <span>GitHub</span>
              </a>
              <a
                href="mailto:crhdez1987@gmail.com"
                aria-label="Email Cinthya Rodriguez"
                className="inline-flex items-center gap-1.5 rounded-md bg-zinc-900 px-2.5 py-1 text-xs font-medium text-white shadow-2xs transition-colors hover:bg-zinc-700"
              >
                <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Contact</span>
              </a>
            </div>
          </div>
        </div>
      </nav>

      <main>
        {activeTrack ? (
          <TrackView
            key={activeTrack.id}
            track={activeTrack}
            viewMode={viewMode}
            onChangeViewMode={handleChangeViewMode}
            onBack={handleBack}
          />
        ) : (
          <LandingHero tracks={TRACKS} onSelectTrack={handleSelectTrack} />
        )}
      </main>

      <footer className="mt-16 border-t border-stone-200/80 bg-white/60 py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-2 px-4 text-xs text-stone-500 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <p>
            Built by Cinthya Rodriguez, PhD · Interactive case studies powered by representative
            demo datasets.
          </p>
          <p className="font-mono-code text-[11px] text-stone-400">
            React 19 · TypeScript · Recharts · Tailwind v4
          </p>
        </div>
      </footer>
    </div>
  );
}
