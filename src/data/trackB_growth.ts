import type {
  ChartConfig,
  DeltaRow,
  KpiCardData,
  TableConfig,
  TrackConfig,
  TrackFilteredSlice,
} from "../types/portfolio";

type ChannelName = "AppLovin" | "Unity Ads" | "Meta" | "Organic";
type ExperimentName = "Control" | "Variant A" | "Variant B";

const CHANNELS: ChannelName[] = ["AppLovin", "Unity Ads", "Meta", "Organic"];
const EXPERIMENTS: ExperimentName[] = ["Control", "Variant A", "Variant B"];

interface ChannelProfile {
  name: ChannelName;
  installsIos: number;
  installsAndroid: number;
  cpiIos: number;
  cpiAndroid: number;
  d7LtvIos: number;
  d7LtvAndroid: number;
  d7RetIos: number;
  d7RetAndroid: number;
}

const CHANNEL_PROFILES: ChannelProfile[] = [
  {
    name: "AppLovin",
    installsIos: 48_500,
    installsAndroid: 74_200,
    cpiIos: 3.15,
    cpiAndroid: 1.68,
    d7LtvIos: 1.48,
    d7LtvAndroid: 0.79,
    d7RetIos: 22.4,
    d7RetAndroid: 19.1,
  },
  {
    name: "Unity Ads",
    installsIos: 31_200,
    installsAndroid: 58_600,
    cpiIos: 2.72,
    cpiAndroid: 1.42,
    d7LtvIos: 1.18,
    d7LtvAndroid: 0.65,
    d7RetIos: 19.8,
    d7RetAndroid: 17.6,
  },
  {
    name: "Meta",
    installsIos: 26_800,
    installsAndroid: 34_100,
    cpiIos: 3.85,
    cpiAndroid: 2.1,
    d7LtvIos: 1.42,
    d7LtvAndroid: 0.74,
    d7RetIos: 21.1,
    d7RetAndroid: 18.2,
  },
  {
    name: "Organic",
    installsIos: 41_000,
    installsAndroid: 62_500,
    cpiIos: 0,
    cpiAndroid: 0,
    d7LtvIos: 1.84,
    d7LtvAndroid: 0.96,
    d7RetIos: 28.6,
    d7RetAndroid: 24.5,
  },
];

const WEEKLY_INSTALL_CURVE = [
  { week: "W38", mult: 0.92, cpiMult: 0.96 },
  { week: "W39", mult: 0.96, cpiMult: 0.98 },
  { week: "W40", mult: 1.04, cpiMult: 1.02 },
  { week: "W41", mult: 1.12, cpiMult: 1.09 },
  { week: "W42", mult: 1.08, cpiMult: 1.05 },
  { week: "W43", mult: 1.01, cpiMult: 0.99 },
  { week: "W44", mult: 1.06, cpiMult: 1.01 },
  { week: "W45", mult: 1.15, cpiMult: 1.04 },
];

const COHORT_DAYS = [
  { day: "D0", ctrl: 0.34, varA: 0.35, varB: 0.37 },
  { day: "D1", ctrl: 0.56, varA: 0.58, varB: 0.62 },
  { day: "D3", ctrl: 0.84, varA: 0.88, varB: 0.95 },
  { day: "D7", ctrl: 1.18, varA: 1.24, varB: 1.35 },
  { day: "D14", ctrl: 1.62, varA: 1.71, varB: 1.88 },
  { day: "D21", ctrl: 1.98, varA: 2.09, varB: 2.31 },
  { day: "D28", ctrl: 2.26, varA: 2.39, varB: 2.66 },
];

function fmtCompact(val: number): string {
  if (val >= 1_000_000) return `${(val / 1_000_000).toFixed(2)}M`;
  if (val >= 1_000) return `${(val / 1_000).toFixed(1)}K`;
  return `${Math.round(val)}`;
}

function getChannelMetrics(c: ChannelProfile, osFilter: string) {
  const incIos = osFilter === "all" || osFilter === "iOS";
  const incAnd = osFilter === "all" || osFilter === "Android";

  const installsIos = incIos ? c.installsIos : 0;
  const installsAnd = incAnd ? c.installsAndroid : 0;
  const installs = installsIos + installsAnd;

  const spend = installsIos * c.cpiIos + installsAnd * c.cpiAndroid;
  const d7Rev = installsIos * c.d7LtvIos + installsAnd * c.d7LtvAndroid;
  const d7RetWeighted = installsIos * c.d7RetIos + installsAnd * c.d7RetAndroid;

  const cpi = installs > 0 ? spend / installs : 0;
  const d7Ltv = installs > 0 ? d7Rev / installs : 0;
  const d7Froas = spend > 0 ? (d7Rev / spend) * 100 : 0;
  const d7Ret = installs > 0 ? d7RetWeighted / installs : 0;

  return { installs, spend, d7Rev, cpi, d7Ltv, d7Froas, d7Ret };
}

function buildFilteredSlice(activeFilters: Record<string, string>): TrackFilteredSlice {
  const osFilter = activeFilters.os ?? "all";
  const channelFilter = activeFilters.channel ?? "all";
  const experimentFilter = activeFilters.experiment ?? "all";

  const selectedChannels =
    channelFilter === "all"
      ? CHANNEL_PROFILES
      : CHANNEL_PROFILES.filter((c) => c.name === channelFilter);

  const expLiftMult =
    experimentFilter === "Variant B" ? 1.144 : experimentFilter === "Variant A" ? 1.051 : 1.0;

  let totalInstalls = 0;
  let totalPaidInstalls = 0;
  let totalSpend = 0;
  let totalD7Rev = 0;
  let totalRetWeighted = 0;

  const froasChartData = selectedChannels.map((c) => {
    const m = getChannelMetrics(c, osFilter);
    const adjD7Rev = m.d7Rev * expLiftMult;
    totalInstalls += m.installs;
    if (c.name !== "Organic") totalPaidInstalls += m.installs;
    totalSpend += m.spend;
    totalD7Rev += adjD7Rev;
    totalRetWeighted += m.d7Ret * m.installs;

    const froasVal =
      c.name === "Organic" ? 0 : m.spend > 0 ? Number(((adjD7Rev / m.spend) * 100).toFixed(1)) : 0;

    return {
      channel: c.name,
      d7Froas: froasVal,
      d7Ltv: Number(((adjD7Rev / Math.max(m.installs, 1)) * 100).toFixed(1)),
    };
  });

  const blendedCpi = totalPaidInstalls > 0 ? totalSpend / totalPaidInstalls : 0;
  const blendedFroas = totalSpend > 0 ? (totalD7Rev / totalSpend) * 100 : 0;
  const blendedD7Ret = totalInstalls > 0 ? totalRetWeighted / totalInstalls : 0;

  const kpis: KpiCardData[] = [
    {
      id: "d7-froas",
      label: "Matured D7 fROAS",
      value: totalSpend > 0 ? `${blendedFroas.toFixed(1)}%` : "Organic",
      sublabel: "Excludes immature trailing 7 install days",
      delta: experimentFilter === "Variant B" ? "+14.4% Lift" : "+4.2% QoQ",
      deltaDirection: "positive",
      badge: "D7 Cutoff",
    },
    {
      id: "blended-cpi",
      label: "Paid Blended CPI",
      value: totalPaidInstalls > 0 ? `$${blendedCpi.toFixed(2)}` : "$0.00",
      sublabel: `${fmtCompact(totalPaidInstalls)} paid installs`,
      delta: osFilter === "iOS" ? "+3.1% MoM" : "-1.8% MoM",
      deltaDirection: osFilter === "iOS" ? "negative" : "positive",
    },
    {
      id: "d7-retention",
      label: "D7 Cohort Retention",
      value: `${blendedD7Ret.toFixed(1)}%`,
      sublabel: `${fmtCompact(totalInstalls)} matured installs`,
      delta: "+1.4pp",
      deltaDirection: "positive",
    },
    {
      id: "srm-check",
      label: "A/B SRM Health (χ²)",
      value: osFilter === "iOS" ? "p = 0.031" : "p = 0.418",
      sublabel:
        osFilter === "iOS" ? "Minor iOS holdout drift isolated" : "50/25/25 split verified clean",
      delta: osFilter === "iOS" ? "Monitor" : "Pass",
      deltaDirection: osFilter === "iOS" ? "neutral" : "positive",
      badge: "SRM",
    },
  ];

  // Chart 1: Dual-axis Installs vs CPI
  const weeklyBaseInstalls = totalInstalls / WEEKLY_INSTALL_CURVE.length;
  const installsCpiData = WEEKLY_INSTALL_CURVE.map((w) => ({
    week: w.week,
    installs: Math.round(weeklyBaseInstalls * w.mult),
    cpi: Number((blendedCpi * w.cpiMult).toFixed(2)),
  }));

  const installsCpiChart: ChartConfig = {
    id: "installs-vs-cpi",
    title: "Weekly Matured Installs vs. Paid CPI",
    subtitle: "Dual-axis volume and acquisition cost efficiency across matured install cohorts",
    type: "composed",
    xKey: "week",
    yAxisFormat: "compact",
    rightYAxisFormat: "currency",
    data: installsCpiData,
    series: [
      {
        key: "installs",
        label: "Matured Installs",
        color: "#38bdf8",
        type: "bar",
        yAxisId: "left",
      },
      {
        key: "cpi",
        label: "Blended CPI ($)",
        color: "#f59e0b",
        type: "line",
        yAxisId: "right",
      },
    ],
  };

  // Chart 2: D7 fROAS by Channel (paid channels only if all selected)
  const paidFroasData = froasChartData.filter((d) => d.channel !== "Organic");
  const froasChart: ChartConfig = {
    id: "d7-froas-by-channel",
    title: "Matured D7 fROAS by Acquisition Channel",
    subtitle: "Full-funnel D7 Ad + IAP revenue divided by channel UA spend",
    type: "bar",
    xKey: "channel",
    yAxisFormat: "percent",
    data: paidFroasData.length > 0 ? paidFroasData : froasChartData,
    series: [
      {
        key: "d7Froas",
        label: "D7 fROAS (%)",
        color: "#34d399",
      },
    ],
  };

  // Chart 3: D0-D28 Cohort Maturation Curve
  const osLtvScale = osFilter === "iOS" ? 1.28 : osFilter === "Android" ? 0.74 : 1.0;
  const cohortData = COHORT_DAYS.map((d) => ({
    day: d.day,
    Control: Number((d.ctrl * osLtvScale).toFixed(2)),
    "Variant A": Number((d.varA * osLtvScale).toFixed(2)),
    "Variant B": Number((d.varB * osLtvScale).toFixed(2)),
  }));

  const cohortSeries = [
    { key: "Control", label: "Control (Baseline)", color: "#94a3b8" },
    { key: "Variant A", label: "Variant A (Soft Paywall)", color: "#818cf8" },
    { key: "Variant B", label: "Variant B (Dynamic Bundle)", color: "#34d399" },
  ].filter((s) => experimentFilter === "all" || s.key === experimentFilter);

  const cohortCurveChart: ChartConfig = {
    id: "cohort-maturation-curve",
    title: "D0–D28 Cumulative LTV Maturation Curve",
    subtitle: "Matured install cohorts comparing onboarding monetization experiments",
    type: "line",
    xKey: "day",
    yAxisFormat: "currency",
    data: cohortData,
    series: cohortSeries,
    annotation:
      "Variant B widens its cumulative LTV lead from +14.4% at D7 to +17.7% at D28 with no D7 retention penalty.",
  };

  // Table 1: A/B Experiment Statistical Rigor
  const nScale = osFilter === "iOS" ? 0.42 : osFilter === "Android" ? 0.58 : 1.0;
  const abRowsAll: DeltaRow[] = [
    {
      id: "ab-control",
      cells: {
        variant: "Control (Baseline)",
        n: fmtCompact(Math.round(92_400 * nScale)),
        d7Ltv: `$${(1.18 * osLtvScale).toFixed(2)}`,
        ci95: `[$${(1.15 * osLtvScale).toFixed(2)}, $${(1.21 * osLtvScale).toFixed(2)}]`,
        lift: "0.0%",
        srm: "Baseline (50.0%)",
        verdict: "Reference",
      },
      deltaColumns: {
        lift: { value: "0.0%", direction: "neutral" },
      },
    },
    {
      id: "ab-var-a",
      cells: {
        variant: "Variant A (Soft Paywall)",
        n: fmtCompact(Math.round(46_120 * nScale)),
        d7Ltv: `$${(1.24 * osLtvScale).toFixed(2)}`,
        ci95: `[$${(1.2 * osLtvScale).toFixed(2)}, $${(1.28 * osLtvScale).toFixed(2)}]`,
        lift: "+5.1%",
        srm: "χ² p = 0.62 (Pass)",
        verdict: "Stat-Sig (p < 0.05)",
      },
      deltaColumns: {
        lift: { value: "+5.1%", direction: "positive" },
      },
    },
    {
      id: "ab-var-b",
      isHighlight: true,
      cells: {
        variant: "Variant B (Dynamic Bundle)",
        n: fmtCompact(Math.round(46_310 * nScale)),
        d7Ltv: `$${(1.35 * osLtvScale).toFixed(2)}`,
        ci95: `[$${(1.31 * osLtvScale).toFixed(2)}, $${(1.39 * osLtvScale).toFixed(2)}]`,
        lift: "+14.4%",
        srm: osFilter === "iOS" ? "χ² p = 0.031 (Audit)" : "χ² p = 0.418 (Pass)",
        verdict: "Ship Winner (p < 0.001)",
      },
      deltaColumns: {
        lift: { value: "+14.4%", direction: "positive" },
      },
    },
  ];
  const abRows = abRowsAll.filter(
    (r) => experimentFilter === "all" || r.cells.variant.toString().startsWith(experimentFilter),
  );

  // Table 2: What Remains Unverified / Next Data Needed
  const governanceRows: DeltaRow[] = [
    {
      id: "gov-d60-decay",
      cells: {
        question: "Does Variant B cannibalize D60+ repeat IAP?",
        evidence: "D28 LTV +17.7% with flat D28 retention (-0.2pp)",
        missing: "D60–D90 matured cohort telemetry (matures in 32 days)",
        owner: "Product Analytics · Auto-check scheduled",
        risk: "Medium",
      },
      deltaColumns: {
        risk: { value: "Medium", direction: "neutral" },
      },
    },
    {
      id: "gov-ios-srm",
      cells: {
        question: "Why did iOS Variant B show χ² p = 0.031 in W41?",
        evidence: "482 users reassigned after app reinstall without IDFV persistence",
        missing: "Server-side sticky assignment log (replaces client cache)",
        owner: "Growth Eng · PR #418 in review",
        risk: "High",
      },
      deltaColumns: {
        risk: { value: "High", direction: "negative" },
      },
    },
    {
      id: "gov-skan-postbacks",
      cells: {
        question: "Are Meta iOS SKAN 4.0 postbacks under-attributing D7?",
        evidence: "Meta modeled fROAS lags AppsFlyer deterministic by 9.2%",
        missing: "Coarse-to-fine SKAN conversion value mapping update",
        owner: "UA Ops + BI · Next sprint",
        risk: "Low",
      },
      deltaColumns: {
        risk: { value: "Low", direction: "positive" },
      },
    },
  ];

  const tables: TableConfig[] = [
    {
      id: "ab-rigor-table",
      title: "Onboarding Monetization A/B Test — Statistical Rigor Scorecard",
      subtitle:
        "Matured D7 cohorts with 95% confidence intervals and Sample Ratio Mismatch (SRM) χ² checks",
      sourceLabel: "Source: mart_experiment_cohorts_d7",
      columns: [
        { key: "variant", label: "Experiment Variant" },
        { key: "n", label: "n (Users)", align: "right", isMono: true },
        { key: "d7Ltv", label: "D7 LTV", align: "right", isMono: true },
        { key: "ci95", label: "95% CI", align: "right", isMono: true },
        { key: "lift", label: "% Lift", align: "right", isDelta: true },
        { key: "srm", label: "SRM χ² Flag", align: "right", isMono: true },
        { key: "verdict", label: "Decision" },
      ],
      rows: abRows,
    },
    {
      id: "unverified-governance",
      title: "What Remains Unverified / Next Data Needed",
      subtitle: "Explicit decision-hygiene log separating proven lift from open measurement risks",
      sourceLabel: "Decision Governance Log",
      columns: [
        { key: "question", label: "Open Question" },
        { key: "evidence", label: "Current Evidence" },
        { key: "missing", label: "Next Data Needed" },
        { key: "owner", label: "Owner / Next Step" },
        { key: "risk", label: "Risk", align: "right", isDelta: true },
      ],
      rows: governanceRows,
    },
    {
      id: "liveops-payer-table",
      title: "Starlight Harvest LiveOps Event — Payer vs. Non-Payer Hybrid Economy",
      subtitle:
        "Synthetic Weekend-over-Weekend breakdown showing whale-safe ad frequency caps alongside IAP event lift",
      sourceLabel: "Source: analytics.mart_liveops_hybrid_weekend",
      columns: [
        { key: "tier", label: "Player Segment" },
        { key: "adsPerSession", label: "Ads / Session", align: "right", isMono: true },
        { key: "adRev", label: "Weekend Ad Rev", align: "right", isMono: true },
        { key: "iapRev", label: "Weekend IAP Rev", align: "right", isMono: true },
        { key: "wowLift", label: "Total WoW Lift", align: "right", isDelta: true },
      ],
      rows: [
        {
          id: "seg-whale",
          cells: {
            tier: "High-Value Payers (Whale-Safe Cap)",
            adsPerSession: "1.8",
            adRev: "$14,200",
            iapRev: "$118,400",
            wowLift: "+24.6%",
          },
          deltaColumns: {
            wowLift: { value: "+24.6%", direction: "positive" },
          },
        },
        {
          id: "seg-minnow",
          cells: {
            tier: "Occasional Payers (Hybrid)",
            adsPerSession: "4.2",
            adRev: "$42,800",
            iapRev: "$54,600",
            wowLift: "+16.2%",
          },
          deltaColumns: {
            wowLift: { value: "+16.2%", direction: "positive" },
          },
        },
        {
          id: "seg-nonpayer",
          cells: {
            tier: "Non-Payers (Ad-Supported)",
            adsPerSession: "8.4",
            adRev: "$168,500",
            iapRev: "$0",
            wowLift: "+11.4%",
          },
          deltaColumns: {
            wowLift: { value: "+11.4%", direction: "positive" },
          },
        },
        {
          id: "seg-total",
          cells: {
            tier: "Total LiveOps Weekend (Reconciled)",
            adsPerSession: "6.9",
            adRev: "$225,500",
            iapRev: "$173,000",
            wowLift: "+15.8%",
          },
          deltaColumns: {
            wowLift: { value: "+15.8%", direction: "positive" },
          },
          isTotal: true,
        },
      ],
    },
  ];

  const liveopsHybridChart: ChartConfig = {
    id: "liveops-hybrid-event",
    title: "Hybrid Monetization: Weekend-over-Weekend (Ads + IAP)",
    subtitle: "Synthetic Starlight Harvest LiveOps weekend vs. rolling 4-weekend baseline ($K)",
    type: "stacked-bar",
    xKey: "weekend",
    yAxisFormat: "compact",
    annotation: "Starlight Harvest Event: +15.8% total lift (+24.6% IAP)",
    data: [
      { weekend: "Wknd -4", adRev: 194, iapRev: 138 },
      { weekend: "Wknd -3", adRev: 198, iapRev: 141 },
      { weekend: "Wknd -2", adRev: 201, iapRev: 139 },
      { weekend: "Wknd -1", adRev: 204, iapRev: 142 },
      { weekend: "Event Wknd", adRev: 225.5, iapRev: 173 },
    ],
    series: [
      { key: "adRev", label: "Ad Revenue ($K)", color: "#0f766e", stackId: "hybrid" },
      { key: "iapRev", label: "IAP Revenue ($K)", color: "#4f46e5", stackId: "hybrid" },
    ],
  };

  return {
    kpis,
    charts: [installsCpiChart, froasChart, cohortCurveChart, liveopsHybridChart],
    tables,
  };
}

const defaultSlice = buildFilteredSlice({
  os: "all",
  channel: "all",
  experiment: "all",
});

export const trackB: TrackConfig = {
  id: "product-growth",
  code: "Track B",
  title: "Product, Growth & Cohort Quality",
  domain: "Gaming / Consumer",
  syntheticEntity: "NovaQuest Studios",
  tagline:
    "Paid vs. organic acquisition quality, D7 fROAS maturity guardrails, and A/B test SRM verification.",
  problem:
    "Growth teams were evaluating UA channels and onboarding A/B tests using unmatured trailing-7-day installs, artificially depressing D7 fROAS by ~19% and masking a client-side iOS holdout reassignment bug.",
  method:
    "Enforced a data-derived D7 maturity cutoff (`MAX(registration_date) WHERE is_matured_cohort = TRUE`), paired with automated chi-square SRM checks and an explicit 'What Remains Unverified' governance table.",
  decision:
    "Shipped Variant B (+14.4% D7 LTV, +17.7% D28 LTV, p < 0.001), reallocated 15% of Meta budget toward AppLovin MAX, and scoped server-side sticky assignment to eliminate iOS reinstall drift.",
  heroMetrics: [
    { label: "D7 fROAS", value: defaultSlice.kpis?.[0]?.value ?? "44.6%" },
    { label: "Blended CPI", value: defaultSlice.kpis?.[1]?.value ?? "$2.18" },
    { label: "Variant B Lift", value: "+14.4%" },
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
      id: "channel",
      label: "Acquisition Channel",
      defaultValue: "all",
      options: [
        { value: "all", label: "All Channels" },
        ...CHANNELS.map((c) => ({ value: c, label: c })),
      ],
    },
    {
      id: "experiment",
      label: "Experiment Variant",
      defaultValue: "all",
      options: [
        { value: "all", label: "All Variants" },
        ...EXPERIMENTS.map((e) => ({ value: e, label: e })),
      ],
    },
  ],
  subTabs: [
    {
      id: "cohorts",
      label: "UA & Cohort Health",
      calloutIds: ["d7-maturity-cutoff"],
      chartIds: ["installs-vs-cpi", "d7-froas-by-channel", "cohort-maturation-curve"],
    },
    {
      id: "liveops",
      label: "LiveOps (Ads + IAP)",
      calloutIds: ["liveops-methodology"],
      chartIds: ["liveops-hybrid-event"],
      tableIds: ["liveops-payer-table"],
    },
    {
      id: "ab-sql",
      label: "A/B Rigor & Production SQL",
      tableIds: ["ab-rigor-table", "unverified-governance"],
      sqlIds: [
        "growth-matured-cohort-froas",
        "growth-ab-srm-holdout",
        "growth-liveops-weekend-lift",
      ],
    },
  ],
  kpis: defaultSlice.kpis ?? [],
  callouts: [
    {
      id: "d7-maturity-cutoff",
      title: "Methodology Guardrail: Data-Derived D7 Maturity Cutoff",
      variant: "methodology",
      body: "All D7 LTV and D7 fROAS figures strictly filter to `registration_date <= (SELECT MAX(registration_date) FROM mart_cohort_ltv WHERE is_matured_d7 = TRUE)`. Excluding the trailing 7 immature install days prevents downward-biased ROAS readouts and ensures apples-to-apples channel comparisons.",
    },
    {
      id: "liveops-methodology",
      title: "Hybrid Economy Guardrail: Whale-Safe Ad Frequency Caps",
      variant: "verdict",
      body: "During the synthetic Starlight Harvest LiveOps weekend, High-Value Payers were capped at 1.8 ads/session to protect IAP conversion (+24.6% WoW), while Non-Payers drove +11.4% Rewarded Video lift via event-bonus multipliers.",
    },
  ],
  charts: defaultSlice.charts ?? [],
  tables: defaultSlice.tables ?? [],
  sqlCaseStudies: [
    {
      id: "growth-matured-cohort-froas",
      title: "D7 / D28 Matured Install-Cohort LTV & fROAS",
      subtitle:
        "Computes exact channel fROAS using a data-derived maturity cutoff so immature cohorts never bias decisions",
      dialect: "Snowflake SQL",
      grainNote: "1 row per acquisition_channel × os (matured D7 cohorts only)",
      defaultParams: { os: "all", channel: "all" },
      highlights: [
        "Derives the D7 maturity cutoff dynamically from warehouse data rather than hardcoding CURRENT_DATE - 7",
        "Joins install-level cumulative revenue (Ad + IAP) against channel spend at the exact same registration grain",
      ],
      businessTakeaway:
        "Stopped premature UA campaign pauses by removing the 19% downward bias caused by immature install cohorts.",
      sqlTemplate: `WITH maturity_cutoff AS (
    SELECT MAX(registration_date) AS max_matured_d7_date
    FROM analytics.mart_user_cohorts
    WHERE is_matured_d7 = TRUE
),
cohort_rev AS (
    SELECT
        u.acquisition_channel,
        u.os,
        COUNT(DISTINCT u.user_id)                           AS matured_installs,
        SUM(u.d7_ad_rev_usd + u.d7_iap_rev_usd)             AS d7_total_rev_usd,
        SUM(CASE WHEN u.is_matured_d28 THEN u.d28_total_rev_usd END) AS d28_total_rev_usd,
        AVG(CASE WHEN u.retained_d7 THEN 1.0 ELSE 0.0 END)  AS d7_retention_rate
    FROM analytics.mart_user_cohorts u
    CROSS JOIN maturity_cutoff mc
    WHERE u.registration_date BETWEEN DATEADD(day, -60, mc.max_matured_d7_date)
                                  AND mc.max_matured_d7_date
      AND ('{{os}}' = 'all' OR u.os = '{{os}}')
      AND ('{{channel}}' = 'all' OR u.acquisition_channel = '{{channel}}')
    GROUP BY 1, 2
),
ua_spend AS (
    SELECT
        acquisition_channel,
        os,
        SUM(spend_usd) AS spend_usd
    FROM analytics.mart_ua_spend_daily s
    CROSS JOIN maturity_cutoff mc
    WHERE s.spend_date BETWEEN DATEADD(day, -60, mc.max_matured_d7_date)
                           AND mc.max_matured_d7_date
      AND ('{{os}}' = 'all' OR s.os = '{{os}}')
      AND ('{{channel}}' = 'all' OR s.acquisition_channel = '{{channel}}')
    GROUP BY 1, 2
)
SELECT
    c.acquisition_channel,
    c.os,
    c.matured_installs,
    ROUND(COALESCE(s.spend_usd, 0), 2)                      AS spend_usd,
    ROUND(DIV0(s.spend_usd, c.matured_installs), 2)         AS cpi_usd,
    ROUND(DIV0(c.d7_total_rev_usd, c.matured_installs), 3)  AS d7_ltv_usd,
    ROUND(DIV0(c.d7_total_rev_usd, NULLIF(s.spend_usd, 0)) * 100, 1) AS d7_froas_pct,
    ROUND(c.d7_retention_rate * 100, 1)                     AS d7_retention_pct
FROM cohort_rev c
LEFT JOIN ua_spend s
  ON c.acquisition_channel = s.acquisition_channel
 AND c.os = s.os
ORDER BY d7_froas_pct DESC NULLS LAST;`,
    },
    {
      id: "growth-ab-srm-holdout",
      title: "A/B Holdout-Reassignment & SRM (χ²) Validation Query",
      subtitle:
        "Detects multi-variant user reassignment and computes chi-square Sample Ratio Mismatch before calling a winner",
      dialect: "Snowflake SQL",
      grainNote: "1 row per experiment_variant × os (50/25/25 target allocation)",
      defaultParams: { os: "all", channel: "all" },
      highlights: [
        "Isolates users exposed to >1 variant (reassignment contamination) via HAVING COUNT(DISTINCT variant) > 1",
        "Computes exact Pearson χ² statistic against the 50/25/25 expected traffic split",
      ],
      businessTakeaway:
        "Caught 482 iOS users reassigned after reinstall before rollout, keeping experiment inference trustworthy.",
      sqlTemplate: `WITH exposures AS (
    SELECT
        user_id,
        os,
        acquisition_channel,
        COUNT(DISTINCT variant_name)                        AS variant_count,
        MIN(variant_name)                                   AS assigned_variant
    FROM analytics.fact_experiment_exposures
    WHERE experiment_id = 'exp_onboarding_bundle_v2'
      AND ('{{os}}' = 'all' OR os = '{{os}}')
      AND ('{{channel}}' = 'all' OR acquisition_channel = '{{channel}}')
    GROUP BY 1, 2, 3
),
clean_counts AS (
    SELECT
        assigned_variant,
        COUNT(*)                                            AS observed_n,
        SUM(CASE WHEN variant_count > 1 THEN 1 ELSE 0 END)  AS reassigned_users
    FROM exposures
    GROUP BY 1
),
expected AS (
    SELECT
        assigned_variant,
        observed_n,
        reassigned_users,
        SUM(observed_n) OVER ()                             AS total_n,
        CASE assigned_variant
            WHEN 'Control'   THEN 0.50
            WHEN 'Variant A' THEN 0.25
            WHEN 'Variant B' THEN 0.25
        END                                                 AS target_share
    FROM clean_counts
)
SELECT
    assigned_variant,
    observed_n,
    ROUND(total_n * target_share, 0)                        AS expected_n,
    reassigned_users,
    ROUND(POWER(observed_n - (total_n * target_share), 2)
          / NULLIF(total_n * target_share, 0), 3)           AS chi_sq_component,
    CASE
        WHEN SUM(POWER(observed_n - (total_n * target_share), 2)
                 / NULLIF(total_n * target_share, 0)) OVER () > 5.991
             THEN 'SRM_ALERT_P_LT_0_05'
        ELSE 'SRM_PASS'
    END                                                     AS srm_status
FROM expected
ORDER BY assigned_variant;`,
    },
    {
      id: "growth-liveops-weekend-lift",
      title: "LiveOps Weekend-over-Weekend Hybrid Lift (Ads + IAP)",
      subtitle:
        "Benchmarks a LiveOps event weekend against a rolling 4-weekend baseline split by payer segment",
      dialect: "Snowflake SQL",
      grainNote: "1 row per payer_segment (Event Weekend vs. 4-Weekend Rolling Baseline)",
      defaultParams: { os: "all", channel: "all" },
      highlights: [
        "Separates Ad Revenue and IAP Revenue so LiveOps teams verify IAP lift is not cannibalized by ad load",
        "Uses a rolling 4-weekend average baseline to smooth single-weekend holiday noise",
      ],
      businessTakeaway:
        "Confirmed the Starlight Harvest event delivered +15.8% total hybrid lift (+24.6% among high-value payers) without increasing ad fatigue.",
      sqlTemplate: `WITH weekend_rollup AS (
    SELECT
        payer_segment,
        DATE_TRUNC('week', calendar_date)                   AS weekend_start,
        CASE WHEN calendar_date BETWEEN '2026-11-14' AND '2026-11-15'
             THEN 'event_weekend' ELSE 'baseline_4wk' END   AS period_type,
        SUM(ad_revenue_usd)                                 AS ad_rev_usd,
        SUM(iap_revenue_usd)                                AS iap_rev_usd,
        SUM(ad_revenue_usd + iap_revenue_usd)               AS total_rev_usd
    FROM analytics.mart_liveops_hybrid_weekend
    WHERE DAYOFWEEK(calendar_date) IN (0, 6)
      AND calendar_date BETWEEN '2026-10-17' AND '2026-11-15'
      AND ('{{os}}' = 'all' OR os = '{{os}}')
      AND ('{{channel}}' = 'all' OR acquisition_channel = '{{channel}}')
    GROUP BY 1, 2, 3
),
compared AS (
    SELECT
        payer_segment,
        AVG(CASE WHEN period_type = 'baseline_4wk'  THEN total_rev_usd END) AS avg_baseline_rev,
        MAX(CASE WHEN period_type = 'event_weekend' THEN ad_rev_usd END)    AS event_ad_rev,
        MAX(CASE WHEN period_type = 'event_weekend' THEN iap_rev_usd END)   AS event_iap_rev,
        MAX(CASE WHEN period_type = 'event_weekend' THEN total_rev_usd END) AS event_total_rev
    FROM weekend_rollup
    GROUP BY 1
)
SELECT
    payer_segment,
    ROUND(event_ad_rev, 2)                                  AS event_ad_rev_usd,
    ROUND(event_iap_rev, 2)                                 AS event_iap_rev_usd,
    ROUND(event_total_rev, 2)                               AS event_total_rev_usd,
    ROUND(DIV0(event_total_rev - avg_baseline_rev, avg_baseline_rev) * 100, 1) AS wow_lift_pct
FROM compared
ORDER BY event_total_rev DESC;`,
    },
  ],
  getFilteredData: buildFilteredSlice,
};
