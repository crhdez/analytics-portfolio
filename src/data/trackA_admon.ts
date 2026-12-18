import type {
  ChartConfig,
  DeltaDirection,
  DeltaRow,
  KpiCardData,
  TableConfig,
  TrackConfig,
  TrackFilteredSlice,
} from "../types/portfolio";

type TitleName = "Pixel Quest" | "Word Forge" | "Sky Drift" | "Trivia Pulse";
type WindowKey = "30d" | "90d" | "ytd";

const TITLES: TitleName[] = ["Pixel Quest", "Word Forge", "Sky Drift", "Trivia Pulse"];

interface TitleProfile {
  name: TitleName;
  color: string;
  baseDauIos: number;
  baseDauAndroid: number;
  baseEcpmIos: number;
  baseEcpmAndroid: number;
  impPerDauIos: number;
  impPerDauAndroid: number;
  dodRevPct: number;
  wowRevPct: number;
  l7vP7RevPct: number;
  source: string;
}

const TITLE_PROFILES: TitleProfile[] = [
  {
    name: "Pixel Quest",
    color: "#38bdf8",
    baseDauIos: 142_000,
    baseDauAndroid: 198_000,
    baseEcpmIos: 18.4,
    baseEcpmAndroid: 11.2,
    impPerDauIos: 6.4,
    impPerDauAndroid: 7.1,
    dodRevPct: 3.8,
    wowRevPct: 6.2,
    l7vP7RevPct: 5.4,
    source: "AppLovin MAX + Snowflake",
  },
  {
    name: "Word Forge",
    color: "#818cf8",
    baseDauIos: 96_000,
    baseDauAndroid: 124_000,
    baseEcpmIos: 15.6,
    baseEcpmAndroid: 9.8,
    impPerDauIos: 5.8,
    impPerDauAndroid: 6.2,
    dodRevPct: -4.2,
    wowRevPct: -2.9,
    l7vP7RevPct: -3.6,
    source: "AppLovin MAX + Snowflake",
  },
  {
    name: "Sky Drift",
    color: "#34d399",
    baseDauIos: 78_000,
    baseDauAndroid: 138_000,
    baseEcpmIos: 14.1,
    baseEcpmAndroid: 8.9,
    impPerDauIos: 5.2,
    impPerDauAndroid: 6.0,
    dodRevPct: 2.1,
    wowRevPct: 4.5,
    l7vP7RevPct: 3.9,
    source: "LevelPlay + Snowflake",
  },
  {
    name: "Trivia Pulse",
    color: "#f59e0b",
    baseDauIos: 64_000,
    baseDauAndroid: 89_000,
    baseEcpmIos: 16.2,
    baseEcpmAndroid: 10.1,
    impPerDauIos: 4.9,
    impPerDauAndroid: 5.4,
    dodRevPct: 1.4,
    wowRevPct: 2.8,
    l7vP7RevPct: 2.2,
    source: "AppLovin MAX + Snowflake",
  },
];

const MONTHS = [
  { key: "Jan", mult: 0.91 },
  { key: "Feb", mult: 0.94 },
  { key: "Mar", mult: 0.98 },
  { key: "Apr", mult: 1.01 },
  { key: "May", mult: 1.04 },
  { key: "Jun", mult: 1.06 },
  { key: "Jul", mult: 1.09 },
  { key: "Aug", mult: 1.11 },
  { key: "Sep", mult: 1.07 },
  { key: "Oct", mult: 0.99 },
  { key: "Nov", mult: 1.15 },
];

const TREND_WEEKS = [
  { label: "W36", mult: 1.02, iosAnomaly: 1.0 },
  { label: "W37", mult: 1.04, iosAnomaly: 1.0 },
  { label: "W38", mult: 1.05, iosAnomaly: 1.0 },
  { label: "W39", mult: 1.03, iosAnomaly: 1.0 },
  { label: "W40", mult: 1.01, iosAnomaly: 1.0 },
  { label: "W41", mult: 0.99, iosAnomaly: 0.816 }, // Intentional -18.4% iOS mediation-floor drop
  { label: "W42", mult: 1.0, iosAnomaly: 0.87 }, // Partial recovery mid-week
  { label: "W43", mult: 1.06, iosAnomaly: 1.0 },
  { label: "W44", mult: 1.09, iosAnomaly: 1.0 },
  { label: "W45", mult: 1.12, iosAnomaly: 1.0 },
  { label: "W46", mult: 1.14, iosAnomaly: 1.0 },
  { label: "W47", mult: 1.16, iosAnomaly: 1.0 },
];

const NETWORK_RECONCILIATION = [
  {
    id: "max",
    network: "AppLovin MAX (Bidding)",
    share: 0.36,
    overstatementPct: 0.4,
    status: "Reconciled",
  },
  {
    id: "levelplay",
    network: "ironSource LevelPlay",
    share: 0.24,
    overstatementPct: 6.8,
    status: "Flagged (>5% Drift)",
  },
  {
    id: "admob",
    network: "Google AdMob",
    share: 0.19,
    overstatementPct: -0.6,
    status: "Reconciled",
  },
  {
    id: "unity",
    network: "Unity Ads",
    share: 0.13,
    overstatementPct: 1.2,
    status: "Reconciled",
  },
  {
    id: "vungle",
    network: "Liftoff / Vungle",
    share: 0.08,
    overstatementPct: 0.9,
    status: "Reconciled",
  },
];

function fmtCurrencyCompact(val: number): string {
  if (val >= 1_000_000) return `$${(val / 1_000_000).toFixed(2)}M`;
  if (val >= 1_000) return `$${(val / 1_000).toFixed(1)}K`;
  return `$${val.toFixed(0)}`;
}

function fmtCompact(val: number): string {
  if (val >= 1_000_000) return `${(val / 1_000_000).toFixed(2)}M`;
  if (val >= 1_000) return `${(val / 1_000).toFixed(1)}K`;
  return `${Math.round(val)}`;
}

function fmtSignedPct(val: number): { value: string; direction: DeltaDirection } {
  const sign = val > 0 ? "+" : "";
  const direction: DeltaDirection = val > 0.2 ? "positive" : val < -0.2 ? "negative" : "neutral";
  return { value: `${sign}${val.toFixed(1)}%`, direction };
}

function getWindowDays(windowKey: string): number {
  if (windowKey === "30d") return 30;
  if (windowKey === "90d") return 90;
  return 330; // YTD through Nov
}

function getSliceMetrics(profile: TitleProfile, osFilter: string) {
  const includeIos = osFilter === "all" || osFilter === "iOS";
  const includeAndroid = osFilter === "all" || osFilter === "Android";

  const dauIos = includeIos ? profile.baseDauIos : 0;
  const dauAnd = includeAndroid ? profile.baseDauAndroid : 0;
  const dau = dauIos + dauAnd;

  const impIos = dauIos * profile.impPerDauIos;
  const impAnd = dauAnd * profile.impPerDauAndroid;
  const dailyImps = impIos + impAnd;

  const revIos = (impIos / 1000) * profile.baseEcpmIos;
  const revAnd = (impAnd / 1000) * profile.baseEcpmAndroid;
  const dailyRev = revIos + revAnd;

  const ecpm = dailyImps > 0 ? (dailyRev / dailyImps) * 1000 : 0;
  const arpdau = dau > 0 ? dailyRev / dau : 0;
  const impPerDau = dau > 0 ? dailyImps / dau : 0;

  return { dau, dailyImps, dailyRev, ecpm, arpdau, impPerDau };
}

function buildFilteredSlice(activeFilters: Record<string, string>): TrackFilteredSlice {
  const osFilter = activeFilters.os ?? "all";
  const titleFilter = activeFilters.title ?? "all";
  const windowFilter = (activeFilters.window ?? "ytd") as WindowKey;

  const days = getWindowDays(windowFilter);
  const selectedProfiles =
    titleFilter === "all" ? TITLE_PROFILES : TITLE_PROFILES.filter((p) => p.name === titleFilter);

  let totalDailyRev = 0;
  let totalDailyImps = 0;
  let totalDau = 0;
  let weightedDod = 0;
  let weightedWow = 0;
  let weightedL7 = 0;

  const perTitleRows: DeltaRow[] = selectedProfiles.map((p) => {
    const m = getSliceMetrics(p, osFilter);
    const periodRev = m.dailyRev * days;
    totalDailyRev += m.dailyRev;
    totalDailyImps += m.dailyImps;
    totalDau += m.dau;

    const osAdj = osFilter === "iOS" ? -1.4 : osFilter === "Android" ? 0.9 : 0;
    const dod = p.dodRevPct + osAdj * 0.4;
    const wow = p.wowRevPct + osAdj * 0.7;
    const l7 = p.l7vP7RevPct + osAdj * 0.6;

    weightedDod += dod * m.dailyRev;
    weightedWow += wow * m.dailyRev;
    weightedL7 += l7 * m.dailyRev;

    return {
      id: p.name.toLowerCase().replace(/\s+/g, "-"),
      cells: {
        title: p.name,
        periodRev: fmtCurrencyCompact(periodRev),
        dau: fmtCompact(m.dau),
        ecpm: `$${m.ecpm.toFixed(2)}`,
        arpdau: `$${m.arpdau.toFixed(3)}`,
        dod: fmtSignedPct(dod).value,
        wow: fmtSignedPct(wow).value,
        l7vP7: fmtSignedPct(l7).value,
        source: p.source,
      },
      deltaColumns: {
        dod: fmtSignedPct(dod),
        wow: fmtSignedPct(wow),
        l7vP7: fmtSignedPct(l7),
      },
      isHighlight: p.name === "Word Forge" && osFilter !== "Android",
    };
  });

  const blendedEcpm = totalDailyImps > 0 ? (totalDailyRev / totalDailyImps) * 1000 : 0;
  const blendedArpdau = totalDau > 0 ? totalDailyRev / totalDau : 0;
  const blendedImpPerDau = totalDau > 0 ? totalDailyImps / totalDau : 0;
  const totalPeriodRev = totalDailyRev * days;

  const avgDod = totalDailyRev > 0 ? weightedDod / totalDailyRev : 0;
  const avgWow = totalDailyRev > 0 ? weightedWow / totalDailyRev : 0;
  const avgL7 = totalDailyRev > 0 ? weightedL7 / totalDailyRev : 0;

  perTitleRows.push({
    id: "portfolio-total",
    isTotal: true,
    cells: {
      title: "Portfolio Total",
      periodRev: fmtCurrencyCompact(totalPeriodRev),
      dau: fmtCompact(totalDau),
      ecpm: `$${blendedEcpm.toFixed(2)}`,
      arpdau: `$${blendedArpdau.toFixed(3)}`,
      dod: fmtSignedPct(avgDod).value,
      wow: fmtSignedPct(avgWow).value,
      l7vP7: fmtSignedPct(avgL7).value,
      source: "Snowflake Mart (Reconciled)",
    },
    deltaColumns: {
      dod: fmtSignedPct(avgDod),
      wow: fmtSignedPct(avgWow),
      l7vP7: fmtSignedPct(avgL7),
    },
  });

  const recordHighDaily = totalDailyRev * 1.18;
  const recordLowDaily = totalDailyRev * (osFilter === "Android" ? 0.89 : 0.79);

  const kpis: KpiCardData[] = [
    {
      id: "ad-rev",
      label: `${windowFilter.toUpperCase()} Ad Revenue`,
      value: fmtCurrencyCompact(totalPeriodRev),
      sublabel: `Record High ${fmtCurrencyCompact(recordHighDaily)}/d · Low ${fmtCurrencyCompact(recordLowDaily)}/d`,
      delta: fmtSignedPct(avgL7).value,
      deltaDirection: fmtSignedPct(avgL7).direction,
      badge: osFilter === "all" ? "All OS" : osFilter,
    },
    {
      id: "blended-ecpm",
      label: "Blended eCPM",
      value: `$${blendedEcpm.toFixed(2)}`,
      sublabel: "Weighted across Rewarded, Interstitial & Banner",
      delta: osFilter === "iOS" ? "-2.1% WoW" : "+1.6% WoW",
      deltaDirection: osFilter === "iOS" ? "negative" : "positive",
    },
    {
      id: "arpdau",
      label: "Ad ARPDAU",
      value: `$${blendedArpdau.toFixed(3)}`,
      sublabel: `${blendedImpPerDau.toFixed(2)} Impressions / DAU`,
      delta: fmtSignedPct(avgWow * 0.65).value,
      deltaDirection: fmtSignedPct(avgWow * 0.65).direction,
    },
    {
      id: "dau",
      label: "Avg Daily Active Users",
      value: fmtCompact(totalDau),
      sublabel: `${selectedProfiles.length} active title${selectedProfiles.length > 1 ? "s" : ""}`,
      delta: "+3.4% L7 vs P7",
      deltaDirection: "positive",
    },
    {
      id: "recon-drift",
      label: "Max Mediation Drift",
      value: "6.8%",
      sublabel: "LevelPlay overstatement flagged & isolated",
      delta: "1 Alert",
      deltaDirection: "negative",
      badge: "Audit",
    },
  ];

  // Chart 1: Monthly Stacked Bar by Title
  const monthsSlice =
    windowFilter === "30d" ? MONTHS.slice(-3) : windowFilter === "90d" ? MONTHS.slice(-5) : MONTHS;

  const monthlyData = monthsSlice.map((mo) => {
    const row: Record<string, string | number> = { month: mo.key };
    for (const p of selectedProfiles) {
      const m = getSliceMetrics(p, osFilter);
      const octDip = mo.key === "Oct" && osFilter !== "Android" ? 0.91 : 1.0;
      row[p.name] = Math.round(m.dailyRev * 30 * mo.mult * octDip);
    }
    return row;
  });

  const stackedRevenueChart: ChartConfig = {
    id: "monthly-ad-rev",
    title: "Monthly Ad Revenue by Title",
    subtitle: `Stacked monthly net ad revenue (${osFilter === "all" ? "iOS + Android" : osFilter})`,
    type: "stacked-bar",
    xKey: "month",
    yAxisFormat: "currency",
    data: monthlyData,
    series: selectedProfiles.map((p) => ({
      key: p.name,
      label: p.name,
      color: p.color,
      stackId: "rev",
    })),
  };

  // Chart 2: ARPDAU & eCPM Trend with intentional iOS mediation-floor anomaly
  const weeksSlice =
    windowFilter === "30d"
      ? TREND_WEEKS.slice(-5)
      : windowFilter === "90d"
        ? TREND_WEEKS.slice(-9)
        : TREND_WEEKS;

  const trendData = weeksSlice.map((w) => {
    const anomalyFactor =
      osFilter === "Android" ? 1.0 : osFilter === "iOS" ? w.iosAnomaly : 0.45 * w.iosAnomaly + 0.55;
    const ecpmVal = Number((blendedEcpm * w.mult * anomalyFactor).toFixed(2));
    const arpdauVal = Number((blendedArpdau * w.mult * anomalyFactor).toFixed(4));
    return {
      week: w.label,
      arpdau: arpdauVal,
      ecpm: ecpmVal,
    };
  });

  const ecpmTrendChart: ChartConfig = {
    id: "ecpm-arpdau-trend",
    title: "Weekly Blended eCPM & Ad ARPDAU Trend",
    subtitle: "Dual-axis yield diagnostics separating eCPM floor shifts from DAU volume",
    type: "composed",
    xKey: "week",
    yAxisFormat: "currency",
    rightYAxisFormat: "currency",
    data: trendData,
    series: [
      {
        key: "ecpm",
        label: "Blended eCPM ($)",
        color: "#38bdf8",
        type: "line",
        yAxisId: "left",
      },
      {
        key: "arpdau",
        label: "Ad ARPDAU ($)",
        color: "#f59e0b",
        type: "line",
        yAxisId: "right",
        dashed: true,
      },
    ],
    annotation:
      osFilter === "Android"
        ? "Android waterfall remained stable across W41–W42 (+1.2% eCPM lift)."
        : "W41 Anomaly: iOS Rewarded Video floor misconfiguration dropped eCPM -18.4%; resolved via rollback in W42.",
  };

  // Table 2: Mediation vs Direct-API Reconciliation
  const totalPeriodImps = totalDailyImps * days;
  let sumMedImps = 0;
  let sumApiImps = 0;

  const reconRows: DeltaRow[] = NETWORK_RECONCILIATION.map((n) => {
    const apiImps = Math.round(totalPeriodImps * n.share);
    const medImps = Math.round(apiImps * (1 + n.overstatementPct / 100));
    sumMedImps += medImps;
    sumApiImps += apiImps;
    const isFlagged = Math.abs(n.overstatementPct) > 5;
    return {
      id: n.id,
      isHighlight: isFlagged,
      cells: {
        network: n.network,
        medImps: fmtCompact(medImps),
        apiImps: fmtCompact(apiImps),
        drift: `${n.overstatementPct > 0 ? "+" : ""}${n.overstatementPct.toFixed(1)}%`,
        status: n.status,
      },
      deltaColumns: {
        drift: {
          value: `${n.overstatementPct > 0 ? "+" : ""}${n.overstatementPct.toFixed(1)}%`,
          direction: isFlagged ? "negative" : "positive",
        },
      },
    };
  });

  const totalDriftPct = sumApiImps > 0 ? ((sumMedImps - sumApiImps) / sumApiImps) * 100 : 0;
  reconRows.push({
    id: "recon-total",
    isTotal: true,
    cells: {
      network: "Portfolio Total",
      medImps: fmtCompact(sumMedImps),
      apiImps: fmtCompact(sumApiImps),
      drift: `+${totalDriftPct.toFixed(2)}%`,
      status: "1 Network Actioned",
    },
    deltaColumns: {
      drift: {
        value: `+${totalDriftPct.toFixed(2)}%`,
        direction: totalDriftPct > 2 ? "negative" : "neutral",
      },
    },
  });

  const tables: TableConfig[] = [
    {
      id: "admon-scorecard",
      title: "Executive Ad Monetization Scorecard (DoD / WoW / L7 vs. P7)",
      subtitle: "Reconciled title-level revenue, yield, and short-term velocity",
      sourceLabel: "Source: mart_ad_monetization_daily",
      columns: [
        { key: "title", label: "Title" },
        {
          key: "periodRev",
          label: `${windowFilter.toUpperCase()} Rev`,
          align: "right",
          isMono: true,
        },
        { key: "dau", label: "Avg DAU", align: "right", isMono: true },
        { key: "ecpm", label: "eCPM", align: "right", isMono: true },
        { key: "arpdau", label: "ARPDAU", align: "right", isMono: true },
        { key: "dod", label: "DoD %", align: "right", isDelta: true },
        { key: "wow", label: "WoW %", align: "right", isDelta: true },
        { key: "l7vP7", label: "L7 vs P7", align: "right", isDelta: true },
        { key: "source", label: "Source" },
      ],
      rows: perTitleRows,
    },
    {
      id: "mediation-reconciliation",
      title: "Mediation vs. Direct-API Impression Reconciliation",
      subtitle:
        "Automated anti-join audit flagging >5% impression overstatement before Finance close",
      sourceLabel: "Source: audit_mediation_vs_network_api",
      columns: [
        { key: "network", label: "Ad Network" },
        { key: "medImps", label: "Mediation Imps", align: "right", isMono: true },
        { key: "apiImps", label: "Direct-API Imps", align: "right", isMono: true },
        { key: "drift", label: "Overstatement %", align: "right", isDelta: true },
        { key: "status", label: "Audit Status" },
      ],
      rows: reconRows,
    },
    {
      id: "placement-cannibalization",
      title: "Ad-Format & Placement Cannibalization Matrix",
      subtitle:
        "Synthetic W40–W43 placement audit isolating Rewarded Video opt-in cannibalization after Interstitial rollout",
      sourceLabel: "Source: analytics.mart_ad_placement_daily",
      columns: [
        { key: "format", label: "Ad Format / Placement" },
        { key: "fillRate", label: "Fill Rate", align: "right", isMono: true },
        { key: "impsPerSession", label: "Imps / Session", align: "right", isMono: true },
        { key: "ecpm", label: "Blended eCPM", align: "right", isMono: true },
        { key: "netLift", label: "Net ARPDAU Impact", align: "right", isDelta: true },
      ],
      rows: [
        {
          id: "fmt-rv",
          cells: {
            format: "Rewarded Video (Level-Up & Extra Life)",
            fillRate: "94.2%",
            impsPerSession: "2.18",
            ecpm: "$19.40",
            netLift: "-$0.0042",
          },
          deltaColumns: {
            netLift: { value: "-$0.0042 (-4.1%)", direction: "negative" },
          },
        },
        {
          id: "fmt-int",
          cells: {
            format: "Interstitial (Post-Match Transition)",
            fillRate: "91.8%",
            impsPerSession: "3.05",
            ecpm: "$11.20",
            netLift: "+$0.0068",
          },
          deltaColumns: {
            netLift: { value: "+$0.0068 (+6.6%)", direction: "positive" },
          },
        },
        {
          id: "fmt-ban",
          cells: {
            format: "Banner (Persistent HUD)",
            fillRate: "98.6%",
            impsPerSession: "5.40",
            ecpm: "$1.15",
            netLift: "+$0.0004",
          },
          deltaColumns: {
            netLift: { value: "+$0.0004 (+0.4%)", direction: "neutral" },
          },
        },
        {
          id: "fmt-total",
          cells: {
            format: "Net Blended Impact (All Formats)",
            fillRate: "95.4%",
            impsPerSession: "10.63",
            ecpm: "$12.85",
            netLift: "+$0.0030",
          },
          deltaColumns: {
            netLift: { value: "+$0.0030 (+2.9%)", direction: "positive" },
          },
          isTotal: true,
        },
      ],
    },
  ];

  const adFormatMixChart: ChartConfig = {
    id: "ad-format-mix",
    title: "Weekly Ad Revenue by Format (Cannibalization View)",
    subtitle:
      "Synthetic NovaQuest format mix ($K) showing W41 Interstitial rollout vs. Rewarded Video opt-ins",
    type: "stacked-bar",
    xKey: "week",
    yAxisFormat: "compact",
    annotation: "W41: Interstitial cap loosened (+18% Imps, -4.1% RV)",
    data: [
      { week: "W39", rewarded: 298, interstitial: 162, banner: 44 },
      { week: "W40", rewarded: 304, interstitial: 168, banner: 45 },
      { week: "W41", rewarded: 281, interstitial: 204, banner: 46 },
      { week: "W42", rewarded: 289, interstitial: 196, banner: 46 },
      { week: "W43", rewarded: 309, interstitial: 189, banner: 47 },
    ],
    series: [
      { key: "rewarded", label: "Rewarded Video ($K)", color: "#0f766e", stackId: "fmt" },
      { key: "interstitial", label: "Interstitial ($K)", color: "#2563eb", stackId: "fmt" },
      { key: "banner", label: "Banner ($K)", color: "#94a3b8", stackId: "fmt" },
    ],
  };

  return {
    kpis,
    charts: [stackedRevenueChart, ecpmTrendChart, adFormatMixChart],
    tables,
  };
}

const defaultSlice = buildFilteredSlice({ os: "all", title: "all", window: "ytd" });

export const trackA: TrackConfig = {
  id: "ad-monetization",
  code: "Track A",
  title: "Ad Monetization & Mediation Yield",
  domain: "Gaming",
  syntheticEntity: "NovaQuest Studios",
  tagline:
    "Executive ad-revenue scorecards, eCPM waterfall diagnostics, and mediation-vs-API impression reconciliation.",
  problem:
    "Daily ad revenue dipped 6.2% WoW across NovaQuest Studios' flagship iOS titles, but headline dashboards conflated UA volume swings with waterfall eCPM degradation—while LevelPlay mediation logs overstated impressions by 6.8%.",
  method:
    "Built a reconciled Snowflake ad-monetization mart decomposing daily revenue variance into DAU volume vs. eCPM/Imp-per-DAU yield, paired with an automated mediation-vs-direct-API anti-join audit.",
  decision:
    "Isolated and rolled back a misconfigured W41 iOS Rewarded Video floor within 48 hours (+18.4% eCPM recovery) and excluded duplicate LevelPlay impression pings from monthly Finance accruals.",
  heroMetrics: [
    { label: "YTD Ad Rev", value: defaultSlice.kpis?.[0]?.value ?? "$24.8M" },
    { label: "Blended eCPM", value: defaultSlice.kpis?.[1]?.value ?? "$13.20" },
    { label: "Max Drift Caught", value: "6.8%" },
  ],
  filters: [
    {
      id: "os",
      label: "Operating System",
      defaultValue: "all",
      options: [
        { value: "all", label: "All OS" },
        { value: "iOS", label: "iOS" },
        { value: "Android", label: "Android" },
      ],
    },
    {
      id: "title",
      label: "Game Title",
      defaultValue: "all",
      options: [
        { value: "all", label: "All Titles" },
        ...TITLES.map((t) => ({ value: t, label: t })),
      ],
    },
    {
      id: "window",
      label: "Time Window",
      defaultValue: "ytd",
      options: [
        { value: "30d", label: "Last 30d" },
        { value: "90d", label: "Last 90d" },
        { value: "ytd", label: "YTD 2026" },
      ],
    },
  ],
  subTabs: [
    {
      id: "overview",
      label: "Overview & Reconciliation",
      calloutIds: ["admon-anomaly-verdict"],
      chartIds: ["monthly-ad-rev", "ecpm-arpdau-trend"],
      tableIds: ["admon-scorecard", "mediation-reconciliation"],
    },
    {
      id: "formats",
      label: "Ad Formats & Placements",
      calloutIds: ["admon-anomaly-verdict"],
      chartIds: ["ad-format-mix"],
      tableIds: ["placement-cannibalization"],
    },
    {
      id: "digest-sql",
      label: "AI Digest & Production SQL",
      calloutIds: ["ai-daily-digest"],
      sqlIds: [
        "admon-dod-wow-decomposition",
        "admon-mediation-api-reconciliation",
        "admon-placement-cannibalization",
      ],
    },
  ],
  kpis: defaultSlice.kpis ?? [],
  callouts: [
    {
      id: "admon-anomaly-verdict",
      title: "W41 iOS Mediation-Floor Anomaly & LevelPlay Audit",
      variant: "verdict",
      body: "Variance decomposition confirmed W41 revenue softness was 100% eCPM-driven (-18.4% on iOS Rewarded Video) rather than DAU churn. Rolling back the floor restored yield by W43. Separately, the Direct-API anti-join flagged a +6.8% LevelPlay impression overstatement caused by SDK retry double-counting.",
    },
    {
      id: "ai-daily-digest",
      title: "AI-Assisted Daily Ad Health Digest (Automated Claude Workflow)",
      variant: "info",
      body: "Automated 07:00 UTC summary generated from Snowflake anomaly SQL: [ALERT] NovaQuest iOS Rewarded Video eCPM dropped -18.4% WoW ($18.58 → $14.86) while DAU held flat (-0.6%), isolating a W41 waterfall floor regression. [AUDIT] LevelPlay Mediation vs. Direct-API drift hit +6.8% (>5% threshold); Finance accrual auto-flagged for exclusion.",
    },
  ],
  charts: defaultSlice.charts ?? [],
  tables: defaultSlice.tables ?? [],
  sqlCaseStudies: [
    {
      id: "admon-dod-wow-decomposition",
      title: "DoD / WoW Ad Revenue Rollup & Volume-vs-eCPM Variance",
      subtitle:
        "Separates UA traffic changes (DAU) from monetization efficiency (eCPM & Impressions/DAU) in one executive query",
      dialect: "Snowflake SQL",
      grainNote: "1 row per title_name × os × calendar_date (reconciled to Finance net revenue)",
      defaultParams: { os: "all", title: "all" },
      highlights: [
        "Uses LAG() over 1-day and 7-day windows to compute DoD and WoW deltas cleanly",
        "Decomposes revenue delta into DAU Volume Effect vs. eCPM Yield Effect",
        "Dynamic {{os}} and {{title}} predicates mirror the interactive dashboard filters",
      ],
      businessTakeaway:
        "Eliminates guesswork in Monday trading reviews by proving immediately whether a revenue dip came from UA spend pullbacks or ad-waterfall eCPM decay.",
      sqlTemplate: `WITH daily_base AS (
    SELECT
        calendar_date,
        title_name,
        os,
        SUM(dau)                                            AS dau,
        SUM(ad_impressions)                                 AS impressions,
        SUM(net_ad_revenue_usd)                             AS ad_rev_usd,
        DIV0(SUM(net_ad_revenue_usd), SUM(ad_impressions)) * 1000 AS ecpm_usd,
        DIV0(SUM(net_ad_revenue_usd), SUM(dau))             AS arpdau_usd
    FROM analytics.mart_ad_monetization_daily
    WHERE calendar_date >= DATEADD(day, -30, CURRENT_DATE())
      AND ('{{os}}' = 'all' OR os = '{{os}}')
      AND ('{{title}}' = 'all' OR title_name = '{{title}}')
    GROUP BY 1, 2, 3
),
windowed AS (
    SELECT
        *,
        LAG(ad_rev_usd, 1) OVER (PARTITION BY title_name, os ORDER BY calendar_date) AS rev_d1,
        LAG(ad_rev_usd, 7) OVER (PARTITION BY title_name, os ORDER BY calendar_date) AS rev_d7,
        LAG(dau, 7)        OVER (PARTITION BY title_name, os ORDER BY calendar_date) AS dau_d7,
        LAG(ecpm_usd, 7)   OVER (PARTITION BY title_name, os ORDER BY calendar_date) AS ecpm_d7
    FROM daily_base
)
SELECT
    calendar_date,
    title_name,
    os,
    ROUND(ad_rev_usd, 2)                                    AS ad_rev_usd,
    ROUND(ecpm_usd, 2)                                      AS ecpm_usd,
    ROUND(arpdau_usd, 4)                                    AS arpdau_usd,
    ROUND(DIV0(ad_rev_usd - rev_d1, rev_d1) * 100, 2)       AS dod_rev_pct,
    ROUND(DIV0(ad_rev_usd - rev_d7, rev_d7) * 100, 2)       AS wow_rev_pct,
    ROUND(DIV0(dau - dau_d7, dau_d7) * 100, 2)              AS wow_dau_volume_pct,
    ROUND(DIV0(ecpm_usd - ecpm_d7, ecpm_d7) * 100, 2)       AS wow_ecpm_yield_pct
FROM windowed
WHERE calendar_date = DATEADD(day, -1, CURRENT_DATE())
ORDER BY ad_rev_usd DESC;`,
    },
    {
      id: "admon-mediation-api-reconciliation",
      title: "Mediation vs. Direct-API Impression Overstatement Audit",
      subtitle:
        "FULL OUTER JOIN reconciliation catching SDK retry double-counting (>5% drift) before monthly Finance close",
      dialect: "Snowflake SQL",
      grainNote: "1 row per ad_network × title_name × os (30-day rolling audit window)",
      defaultParams: { os: "all", title: "all" },
      highlights: [
        "FULL OUTER JOIN ensures unmapped placements or missing API pulls are never silently dropped",
        "Flags any network exceeding ±5.0% impression variance for immediate ad-ops triage",
      ],
      businessTakeaway:
        "Caught a 6.8% LevelPlay impression overstatement caused by client-side retry pings, preventing inflated eCPM/fill-rate reporting in Q4 board decks.",
      sqlTemplate: `WITH mediation_logs AS (
    SELECT
        ad_network,
        title_name,
        os,
        SUM(impressions) AS mediation_imps,
        SUM(est_rev_usd) AS mediation_rev_usd
    FROM raw.mediation_impression_daily
    WHERE report_date >= DATEADD(day, -30, CURRENT_DATE())
      AND ('{{os}}' = 'all' OR os = '{{os}}')
      AND ('{{title}}' = 'all' OR title_name = '{{title}}')
    GROUP BY 1, 2, 3
),
direct_network_api AS (
    SELECT
        ad_network,
        title_name,
        os,
        SUM(billed_impressions) AS api_imps,
        SUM(actual_rev_usd)     AS api_rev_usd
    FROM raw.ad_network_direct_api_daily
    WHERE report_date >= DATEADD(day, -30, CURRENT_DATE())
      AND ('{{os}}' = 'all' OR os = '{{os}}')
      AND ('{{title}}' = 'all' OR title_name = '{{title}}')
    GROUP BY 1, 2, 3
)
SELECT
    COALESCE(m.ad_network, a.ad_network)                    AS ad_network,
    COALESCE(m.title_name, a.title_name)                    AS title_name,
    COALESCE(m.os, a.os)                                    AS os,
    COALESCE(m.mediation_imps, 0)                           AS mediation_imps,
    COALESCE(a.api_imps, 0)                                 AS direct_api_imps,
    ROUND(DIV0(COALESCE(m.mediation_imps, 0) - COALESCE(a.api_imps, 0),
               NULLIF(a.api_imps, 0)) * 100, 2)             AS imp_overstatement_pct,
    CASE
        WHEN a.api_imps IS NULL THEN 'MISSING_DIRECT_API'
        WHEN ABS(DIV0(m.mediation_imps - a.api_imps, a.api_imps)) > 0.05
             THEN 'ALERT_DRIFT_GT_5PCT'
        ELSE 'RECONCILED'
    END                                                     AS audit_status
FROM mediation_logs m
FULL OUTER JOIN direct_network_api a
  ON m.ad_network = a.ad_network
 AND m.title_name = a.title_name
 AND m.os = a.os
ORDER BY ABS(imp_overstatement_pct) DESC;`,
    },
    {
      id: "admon-placement-cannibalization",
      title: "Ad-Format Placement Cannibalization & Net Incremental ARPDAU",
      subtitle:
        "Measures whether a new Interstitial placement generates net-new revenue or cannibalizes Rewarded Video opt-ins",
      dialect: "Snowflake SQL",
      grainNote: "1 row per ad_format × pre/post rollout window",
      defaultParams: { os: "all", title: "all" },
      highlights: [
        "Compares pre-rollout vs. post-rollout ARPDAU by ad format in a single conditional aggregation",
        "Quantifies net incremental ARPDAU after subtracting Rewarded Video cannibalization",
      ],
      businessTakeaway:
        "Showed that loosening the post-match Interstitial cap added +$0.0068 ARPDAU while cannibalizing -$0.0042 from Rewarded Video, leaving a net +$0.0030 lift only when paired with a 90-second cooldown.",
      sqlTemplate: `WITH placement_windows AS (
    SELECT
        ad_format,
        CASE
            WHEN calendar_date BETWEEN '2026-10-05' AND '2026-10-18' THEN 'pre_rollout'
            WHEN calendar_date BETWEEN '2026-10-19' AND '2026-11-01' THEN 'post_rollout'
        END                                                 AS rollout_period,
        SUM(net_ad_revenue_usd)                             AS rev_usd,
        SUM(ad_impressions)                                 AS impressions,
        SUM(ad_requests)                                    AS requests,
        SUM(dau)                                            AS dau
    FROM analytics.mart_ad_placement_daily
    WHERE calendar_date BETWEEN '2026-10-05' AND '2026-11-01'
      AND ('{{os}}' = 'all' OR os = '{{os}}')
      AND ('{{title}}' = 'all' OR title_name = '{{title}}')
    GROUP BY 1, 2
)
SELECT
    ad_format,
    ROUND(MAX(CASE WHEN rollout_period = 'pre_rollout'
                   THEN DIV0(rev_usd, dau) END), 4)         AS pre_arpdau,
    ROUND(MAX(CASE WHEN rollout_period = 'post_rollout'
                   THEN DIV0(rev_usd, dau) END), 4)         AS post_arpdau,
    ROUND(MAX(CASE WHEN rollout_period = 'post_rollout' THEN DIV0(rev_usd, dau) END)
        - MAX(CASE WHEN rollout_period = 'pre_rollout'  THEN DIV0(rev_usd, dau) END), 4)
                                                            AS net_arpdau_delta,
    ROUND(MAX(CASE WHEN rollout_period = 'post_rollout'
                   THEN DIV0(impressions, requests) * 100 END), 1) AS post_fill_rate_pct
FROM placement_windows
GROUP BY 1
ORDER BY net_arpdau_delta DESC;`,
    },
  ],
  getFilteredData: buildFilteredSlice,
};
