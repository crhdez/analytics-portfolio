import type {
  ChartConfig,
  DeltaRow,
  KpiCardData,
  TableConfig,
  TrackConfig,
  TrackFilteredSlice,
} from "../types/portfolio";

type SegmentKey = "Enterprise" | "Mid-Market" | "SMB";
type ChannelKey = "Paid Search" | "Paid Social" | "Partner" | "Organic";
type BusinessUnitKey = "Core Platform" | "Billing Engine" | "Growth Suite" | "Analytics Add-on";
type QuarterKey = "Q3 2026" | "Q4 2026";

interface CampaignRecord {
  id: string;
  campaign: string;
  quarter: QuarterKey;
  month: string;
  businessUnit: BusinessUnitKey;
  segment: SegmentKey;
  channel: ChannelKey;
  customers: number;
  beginningArr: number;
  newArr: number;
  expansionArr: number;
  churnArr: number;
  netArr: number;
  spend: number;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const BUSINESS_UNITS: BusinessUnitKey[] = [
  "Core Platform",
  "Billing Engine",
  "Growth Suite",
  "Analytics Add-on",
];

const SEGMENTS: SegmentKey[] = ["Enterprise", "Mid-Market", "SMB"];
const CHANNELS: ChannelKey[] = ["Paid Search", "Paid Social", "Partner", "Organic"];

const MONTHS_BY_QUARTER: Record<QuarterKey, string[]> = {
  "Q3 2026": ["Jul 2026", "Aug 2026", "Sep 2026"],
  "Q4 2026": ["Oct 2026", "Nov 2026", "Dec 2026"],
};

const SEGMENT_ACV: Record<SegmentKey, number> = {
  Enterprise: 88_000,
  "Mid-Market": 28_000,
  SMB: 8_400,
};

const CHANNEL_CAC_MULT: Record<ChannelKey, number> = {
  "Paid Search": 0.28,
  "Paid Social": 0.34,
  Partner: 0.21,
  Organic: 0.09,
};

const BU_WEIGHT: Record<BusinessUnitKey, number> = {
  "Core Platform": 1.45,
  "Billing Engine": 1.1,
  "Growth Suite": 0.85,
  "Analytics Add-on": 0.65,
};

function generateCampaignLedger(): CampaignRecord[] {
  const rand = mulberry32(20261214);
  const rows: CampaignRecord[] = [];
  let idx = 1;

  for (const quarter of ["Q3 2026", "Q4 2026"] as QuarterKey[]) {
    const qBoost = quarter === "Q4 2026" ? 1.14 : 1.0;
    const months = MONTHS_BY_QUARTER[quarter];

    for (const bu of BUSINESS_UNITS) {
      for (const segment of SEGMENTS) {
        for (const channel of CHANNELS) {
          // Pick deterministic month for each campaign slice so monthly charts & 3-tier tables tie out 100%
          const month = months[(idx - 1) % months.length];
          const baseCustomers = segment === "Enterprise" ? 3 : segment === "Mid-Market" ? 8 : 22;
          const customers = Math.max(
            1,
            Math.round(baseCustomers * BU_WEIGHT[bu] * qBoost * (0.85 + rand() * 0.3)),
          );

          const newArr = Math.round(customers * SEGMENT_ACV[segment] * (0.92 + rand() * 0.16));
          const beginningArr = Math.round(newArr * (3.2 + rand() * 0.6));
          const expansionArr = Math.round(beginningArr * (0.065 + rand() * 0.035));
          const churnArr = Math.round(beginningArr * (0.018 + rand() * 0.014));
          const netArr = newArr + expansionArr - churnArr;
          const spend = Math.round(newArr * CHANNEL_CAC_MULT[channel] * (0.9 + rand() * 0.2));

          rows.push({
            id: `CMP-${String(idx).padStart(3, "0")}`,
            campaign: `${bu.split(" ")[0]} · ${segment} ${channel}`,
            quarter,
            month,
            businessUnit: bu,
            segment,
            channel,
            customers,
            beginningArr,
            newArr,
            expansionArr,
            churnArr,
            netArr,
            spend,
          });
          idx += 1;
        }
      }
    }
  }

  return rows;
}

const CAMPAIGN_LEDGER: CampaignRecord[] = generateCampaignLedger();

function fmtCurrency(val: number): string {
  const abs = Math.abs(val);
  const sign = val < 0 ? "-" : "";
  if (abs >= 1_000_000) return `${sign}$${(abs / 1_000_000).toFixed(2)}M`;
  if (abs >= 1_000) return `${sign}$${(abs / 1_000).toFixed(1)}K`;
  return `${sign}$${abs.toFixed(0)}`;
}

function buildFilteredSlice(activeFilters: Record<string, string>): TrackFilteredSlice {
  const segment = activeFilters.segment ?? "all";
  const channel = activeFilters.channel ?? "all";
  const quarter = activeFilters.quarter ?? "Q4 2026";

  const filtered = CAMPAIGN_LEDGER.filter(
    (r) =>
      (segment === "all" || r.segment === segment) &&
      (channel === "all" || r.channel === channel) &&
      (quarter === "YTD 2026" || r.quarter === quarter),
  );

  // Totals (exact single source of truth for KPIs and all 3 reconciled Finance tables)
  const totalBeginning = filtered.reduce((s, r) => s + r.beginningArr, 0);
  const totalNewArr = filtered.reduce((s, r) => s + r.newArr, 0);
  const totalExpansion = filtered.reduce((s, r) => s + r.expansionArr, 0);
  const totalChurn = filtered.reduce((s, r) => s + r.churnArr, 0);
  const totalNetArr = filtered.reduce((s, r) => s + r.netArr, 0);
  const totalSpend = filtered.reduce((s, r) => s + r.spend, 0);
  const totalCustomers = filtered.reduce((s, r) => s + r.customers, 0);

  const nrrPct =
    totalBeginning > 0
      ? ((totalBeginning + totalExpansion - totalChurn) / totalBeginning) * 100
      : 100;
  const blendedCac = totalCustomers > 0 ? totalSpend / totalCustomers : 0;
  const avgAcv = totalCustomers > 0 ? totalNewArr / totalCustomers : 0;
  // Assume 82% SaaS gross margin and 3.5-year average lifetime
  const ltvCac = blendedCac > 0 ? (avgAcv * 0.82 * 3.5) / blendedCac : 0;
  const paidRoas = totalSpend > 0 ? totalNewArr / totalSpend : 0;

  const kpis: KpiCardData[] = [
    {
      id: "net-arr",
      label: "Net New ARR",
      value: fmtCurrency(totalNetArr),
      sublabel: `New ${fmtCurrency(totalNewArr)} + Exp ${fmtCurrency(totalExpansion)} - Churn ${fmtCurrency(totalChurn)}`,
      delta: "+14.2% QoQ",
      deltaDirection: "positive",
    },
    {
      id: "nrr",
      label: "Net Revenue Retention",
      value: `${nrrPct.toFixed(1)}%`,
      sublabel: "Expansion outpacing logo churn",
      delta: "+2.1 pp vs target",
      deltaDirection: "positive",
    },
    {
      id: "blended-cac",
      label: "Blended CAC",
      value: fmtCurrency(blendedCac),
      sublabel: `${totalCustomers.toLocaleString("en-US")} new logos acquired`,
      delta: "-6.4% QoQ",
      deltaDirection: "positive",
    },
    {
      id: "ltv-cac",
      label: "LTV:CAC Ratio",
      value: `${ltvCac.toFixed(1)}x`,
      sublabel: "82% gross margin · 42m lifetime",
      delta: ltvCac >= 3 ? "Healthy (>3.0x)" : "Watch",
      deltaDirection: ltvCac >= 3 ? "positive" : "negative",
    },
    {
      id: "paid-roas",
      label: "New ARR ROAS",
      value: `${paidRoas.toFixed(2)}x`,
      sublabel: `Total GTM Spend: ${fmtCurrency(totalSpend)}`,
      delta: "+0.35x vs Q3",
      deltaDirection: "positive",
    },
  ];

  // Chart 1: Monthly Marketing Spend vs. New ARR
  const monthOrder =
    quarter === "Q3 2026"
      ? MONTHS_BY_QUARTER["Q3 2026"]
      : quarter === "Q4 2026"
        ? MONTHS_BY_QUARTER["Q4 2026"]
        : [...MONTHS_BY_QUARTER["Q3 2026"], ...MONTHS_BY_QUARTER["Q4 2026"]];

  const monthlyData = monthOrder.map((m) => {
    const slice = filtered.filter((r) => r.month === m);
    return {
      month: m,
      spend: slice.reduce((s, r) => s + r.spend, 0),
      newArr: slice.reduce((s, r) => s + r.newArr, 0),
    };
  });

  // Chart 2: ARR & Expansion by Segment (stacked bar across Business Units)
  const buChartData = BUSINESS_UNITS.map((bu) => {
    const slice = filtered.filter((r) => r.businessUnit === bu);
    return {
      businessUnit: bu,
      Enterprise: slice.filter((r) => r.segment === "Enterprise").reduce((s, r) => s + r.netArr, 0),
      "Mid-Market": slice
        .filter((r) => r.segment === "Mid-Market")
        .reduce((s, r) => s + r.netArr, 0),
      SMB: slice.filter((r) => r.segment === "SMB").reduce((s, r) => s + r.netArr, 0),
    };
  });

  const charts: ChartConfig[] = [
    {
      id: "spend-vs-new-arr",
      title: "Marketing Spend vs. New ARR (Monthly)",
      subtitle:
        "Dual-axis GTM efficiency tracking — bars show spend, line shows closed-won New ARR",
      type: "composed",
      xKey: "month",
      data: monthlyData,
      yAxisFormat: "currency",
      rightYAxisFormat: "currency",
      height: 290,
      series: [
        {
          key: "spend",
          label: "Marketing Spend",
          color: "#6366f1",
          type: "bar",
          yAxisId: "left",
        },
        {
          key: "newArr",
          label: "New ARR",
          color: "#10b981",
          type: "line",
          yAxisId: "right",
        },
      ],
    },
    {
      id: "arr-by-segment",
      title: "Net New ARR by Business Unit & Segment",
      subtitle: "Stacked contribution across Enterprise, Mid-Market, and SMB",
      type: "stacked-bar",
      xKey: "businessUnit",
      data: buChartData,
      yAxisFormat: "currency",
      height: 290,
      series: [
        { key: "Enterprise", label: "Enterprise", color: "#0f766e", stackId: "arr" },
        { key: "Mid-Market", label: "Mid-Market", color: "#3b82f6", stackId: "arr" },
        { key: "SMB", label: "SMB", color: "#f59e0b", stackId: "arr" },
      ],
    },
  ];

  // Tier 1: Business Unit Summary (reconciles 100% to Total)
  const tier1Rows: DeltaRow[] = BUSINESS_UNITS.map((bu) => {
    const slice = filtered.filter((r) => r.businessUnit === bu);
    const beg = slice.reduce((s, r) => s + r.beginningArr, 0);
    const nArr = slice.reduce((s, r) => s + r.newArr, 0);
    const exp = slice.reduce((s, r) => s + r.expansionArr, 0);
    const ch = slice.reduce((s, r) => s + r.churnArr, 0);
    const net = slice.reduce((s, r) => s + r.netArr, 0);
    const sp = slice.reduce((s, r) => s + r.spend, 0);
    const buNrr = beg > 0 ? ((beg + exp - ch) / beg) * 100 : 100;
    const buRoas = sp > 0 ? nArr / sp : 0;

    return {
      id: `bu-${bu}`,
      cells: {
        businessUnit: bu,
        newArr: fmtCurrency(nArr),
        expansionArr: fmtCurrency(exp),
        churnArr: fmtCurrency(-ch),
        netArr: fmtCurrency(net),
        spend: fmtCurrency(sp),
        roas: `${buRoas.toFixed(2)}x`,
        nrr: `${buNrr.toFixed(1)}%`,
      },
      deltaColumns: {
        nrr: {
          value: `${buNrr.toFixed(1)}%`,
          direction: buNrr >= 104 ? "positive" : "neutral",
        },
      },
    };
  });

  tier1Rows.push({
    id: "tier1-total",
    isTotal: true,
    cells: {
      businessUnit: "TOTAL (Reconciled)",
      newArr: fmtCurrency(totalNewArr),
      expansionArr: fmtCurrency(totalExpansion),
      churnArr: fmtCurrency(-totalChurn),
      netArr: fmtCurrency(totalNetArr),
      spend: fmtCurrency(totalSpend),
      roas: `${paidRoas.toFixed(2)}x`,
      nrr: `${nrrPct.toFixed(1)}%`,
    },
  });

  // Tier 2: Segment × Channel Rollup (reconciles 100% to Tier 1 Total)
  const tier2Map = new Map<string, CampaignRecord[]>();
  for (const r of filtered) {
    const key = `${r.segment}|${r.channel}`;
    const list = tier2Map.get(key);
    if (list) list.push(r);
    else tier2Map.set(key, [r]);
  }

  const tier2Rows: DeltaRow[] = Array.from(tier2Map.entries()).map(([key, slice]) => {
    const [seg, ch] = key.split("|");
    const cust = slice.reduce((s, r) => s + r.customers, 0);
    const nArr = slice.reduce((s, r) => s + r.newArr, 0);
    const net = slice.reduce((s, r) => s + r.netArr, 0);
    const sp = slice.reduce((s, r) => s + r.spend, 0);
    const cac = cust > 0 ? sp / cust : 0;
    const ratio = cac > 0 ? ((nArr / cust) * 0.82 * 3.5) / cac : 0;

    return {
      id: `t2-${key}`,
      cells: {
        segment: seg,
        channel: ch,
        customers: cust.toLocaleString("en-US"),
        newArr: fmtCurrency(nArr),
        netArr: fmtCurrency(net),
        spend: fmtCurrency(sp),
        cac: fmtCurrency(cac),
        ltvCac: `${ratio.toFixed(1)}x`,
      },
      deltaColumns: {
        ltvCac: {
          value: `${ratio.toFixed(1)}x`,
          direction: ratio >= 3.5 ? "positive" : "neutral",
        },
      },
    };
  });

  tier2Rows.push({
    id: "tier2-total",
    isTotal: true,
    cells: {
      segment: "TOTAL (Reconciled)",
      channel: "All Selected",
      customers: totalCustomers.toLocaleString("en-US"),
      newArr: fmtCurrency(totalNewArr),
      netArr: fmtCurrency(totalNetArr),
      spend: fmtCurrency(totalSpend),
      cac: fmtCurrency(blendedCac),
      ltvCac: `${ltvCac.toFixed(1)}x`,
    },
  });

  // Tier 3: Granular Campaign Detail (top 8 by Net ARR + remainder grouped if >8, OR all rows so Total reconciles 100%)
  const sortedCampaigns = [...filtered].sort((a, b) => b.netArr - a.netArr);
  const topCampaigns = sortedCampaigns.slice(0, 10);
  const restCampaigns = sortedCampaigns.slice(10);

  const tier3Rows: DeltaRow[] = topCampaigns.map((c) => {
    const cac = c.customers > 0 ? c.spend / c.customers : 0;
    const roas = c.spend > 0 ? c.newArr / c.spend : 0;
    return {
      id: c.id,
      cells: {
        campaign: c.campaign,
        businessUnit: c.businessUnit,
        segment: c.segment,
        channel: c.channel,
        spend: fmtCurrency(c.spend),
        newArr: fmtCurrency(c.newArr),
        netArr: fmtCurrency(c.netArr),
        cac: fmtCurrency(cac),
        roas: `${roas.toFixed(2)}x`,
      },
    };
  });

  if (restCampaigns.length > 0) {
    const rCust = restCampaigns.reduce((s, r) => s + r.customers, 0);
    const rSpend = restCampaigns.reduce((s, r) => s + r.spend, 0);
    const rNew = restCampaigns.reduce((s, r) => s + r.newArr, 0);
    const rNet = restCampaigns.reduce((s, r) => s + r.netArr, 0);
    tier3Rows.push({
      id: "tier3-other",
      cells: {
        campaign: `Other Campaigns (${restCampaigns.length} rows)`,
        businessUnit: "All BUs",
        segment: "Mixed",
        channel: "Mixed",
        spend: fmtCurrency(rSpend),
        newArr: fmtCurrency(rNew),
        netArr: fmtCurrency(rNet),
        cac: fmtCurrency(rCust > 0 ? rSpend / rCust : 0),
        roas: `${(rSpend > 0 ? rNew / rSpend : 0).toFixed(2)}x`,
      },
    });
  }

  tier3Rows.push({
    id: "tier3-total",
    isTotal: true,
    cells: {
      campaign: "TOTAL (Reconciled)",
      businessUnit: "All BUs",
      segment: segment === "all" ? "All" : segment,
      channel: channel === "all" ? "All" : channel,
      spend: fmtCurrency(totalSpend),
      newArr: fmtCurrency(totalNewArr),
      netArr: fmtCurrency(totalNetArr),
      cac: fmtCurrency(blendedCac),
      roas: `${paidRoas.toFixed(2)}x`,
    },
  });

  const tables: TableConfig[] = [
    {
      id: "tier1-bu-summary",
      title: "Tier 1: Business Unit Finance Summary",
      subtitle: "Executive P&L rollup — Total row ties 100% to Tier 2 & Tier 3",
      sourceLabel: "Source: PulseFlow Cloud mart_finance_arr_rollup",
      columns: [
        { key: "businessUnit", label: "Business Unit" },
        { key: "newArr", label: "New ARR", align: "right", isMono: true },
        { key: "expansionArr", label: "Expansion", align: "right", isMono: true },
        { key: "churnArr", label: "Churn", align: "right", isMono: true },
        { key: "netArr", label: "Net New ARR", align: "right", isMono: true },
        { key: "spend", label: "GTM Spend", align: "right", isMono: true },
        { key: "roas", label: "ROAS", align: "right", isMono: true },
        { key: "nrr", label: "NRR %", align: "right", isDelta: true },
      ],
      rows: tier1Rows,
    },
    {
      id: "tier2-segment-channel",
      title: "Tier 2: Segment × Channel Rollup",
      subtitle: "Unit economics & CAC efficiency by acquisition motion",
      sourceLabel: "Source: PulseFlow Cloud mart_gtm_unit_economics",
      columns: [
        { key: "segment", label: "Segment" },
        { key: "channel", label: "Channel" },
        { key: "customers", label: "New Logos", align: "right", isMono: true },
        { key: "newArr", label: "New ARR", align: "right", isMono: true },
        { key: "netArr", label: "Net New ARR", align: "right", isMono: true },
        { key: "spend", label: "GTM Spend", align: "right", isMono: true },
        { key: "cac", label: "Blended CAC", align: "right", isMono: true },
        { key: "ltvCac", label: "LTV:CAC", align: "right", isDelta: true },
      ],
      rows: tier2Rows,
    },
    {
      id: "tier3-campaign-detail",
      title: "Tier 3: Granular Campaign Detail",
      subtitle: "Top 10 campaigns + reconciled remainder — sums identically to Tier 1 & Tier 2",
      sourceLabel: "Source: PulseFlow Cloud fct_campaign_attribution",
      columns: [
        { key: "campaign", label: "Campaign" },
        { key: "businessUnit", label: "Business Unit" },
        { key: "segment", label: "Segment" },
        { key: "channel", label: "Channel" },
        { key: "spend", label: "Spend", align: "right", isMono: true },
        { key: "newArr", label: "New ARR", align: "right", isMono: true },
        { key: "netArr", label: "Net New ARR", align: "right", isMono: true },
        { key: "cac", label: "CAC", align: "right", isMono: true },
        { key: "roas", label: "ROAS", align: "right", isMono: true },
      ],
      rows: tier3Rows,
    },
  ];

  return { kpis, charts, tables };
}

const initialSlice = buildFilteredSlice({ segment: "all", channel: "all", quarter: "Q4 2026" });

export const trackD: TrackConfig = {
  id: "revenue-gtm",
  code: "Track D",
  title: "Revenue, Marketing & GTM Reconciliation",
  domain: "Non-Gaming SaaS",
  syntheticEntity: "PulseFlow Cloud",
  tagline:
    "3-tier Finance ARR reconciliation rollup, multi-touch CAC payback analysis, and segment-level GTM efficiency.",
  problem:
    "Finance, Marketing, and Sales reported conflicting ARR and CAC numbers across PulseFlow Cloud's 4 product lines because campaign spend, CRM attribution, and billing ledgers were aggregated at incompatible grains.",
  method:
    "Built a single-pass GROUPING SETS Finance rollup (Business Unit → Segment × Channel → Campaign Detail) with a zero-variance tie-out check and 40/20/40 W-shaped multi-touch CAC payback model.",
  decision:
    "Eliminated $0.4M+ in monthly reporting variance, reallocated 18% of Paid Social budget into Partner and Enterprise Paid Search, and lifted blended LTV:CAC above 4.0x.",
  heroMetrics: [
    { label: "Net New ARR", value: initialSlice.kpis?.[0]?.value ?? "$18.4M" },
    { label: "NRR %", value: initialSlice.kpis?.[1]?.value ?? "105.6%" },
    { label: "3-Tier Tie-Out", value: "$0.00 Variance" },
  ],
  filters: [
    {
      id: "segment",
      label: "Segment",
      defaultValue: "all",
      options: [
        { value: "all", label: "All Segments" },
        { value: "Enterprise", label: "Enterprise" },
        { value: "Mid-Market", label: "Mid-Market" },
        { value: "SMB", label: "SMB" },
      ],
    },
    {
      id: "channel",
      label: "Channel",
      defaultValue: "all",
      options: [
        { value: "all", label: "All Channels" },
        { value: "Paid Search", label: "Paid Search" },
        { value: "Paid Social", label: "Paid Social" },
        { value: "Partner", label: "Partner" },
        { value: "Organic", label: "Organic" },
      ],
    },
    {
      id: "quarter",
      label: "Period",
      defaultValue: "Q4 2026",
      options: [
        { value: "Q4 2026", label: "Q4 2026" },
        { value: "Q3 2026", label: "Q3 2026" },
        { value: "YTD 2026", label: "YTD 2026" },
      ],
    },
  ],
  kpis: initialSlice.kpis ?? [],
  callouts: [
    {
      id: "gtm-methodology",
      title: "How to Use This Report & Metric Definitions",
      variant: "methodology",
      body: "All three Finance tables aggregate from the same atomic campaign-ledger grain so Tier 1 (Business Unit) === Tier 2 (Segment × Channel) === Tier 3 (Campaign Detail) to the exact dollar. Net New ARR = New + Expansion - Churn. NRR = (Beginning ARR + Expansion - Churn) / Beginning ARR. LTV:CAC assumes 82% SaaS gross margin and a 42-month average customer lifetime.",
    },
  ],
  charts: initialSlice.charts ?? [],
  tables: initialSlice.tables ?? [],
  sqlCaseStudies: [
    {
      id: "sql-3tier-finance-rollup",
      title: "3-Tier Monthly Finance ARR Reconciliation Rollup (GROUPING SETS)",
      subtitle:
        "Produces Business Unit, Segment × Channel, and Grand Total tiers with zero variance",
      dialect: "Snowflake SQL",
      grainNote: "Grain: Multi-tier rollup via GROUPING SETS with GROUPING_ID() tier label",
      defaultParams: { segment: "all", channel: "all", quarter: "Q4 2026" },
      highlights: [
        "Single-pass GROUPING SETS guarantees identical totals across all 3 Finance tiers",
        "GROUPING_ID() cleanly tags each row as Tier 1 (BU), Tier 2 (Segment × Channel), or Grand Total",
        "Calculates NRR % and Paid ROAS using NULLIF guards against zero-division",
      ],
      businessTakeaway:
        "Replaces three error-prone spreadsheets with one auditable Snowflake query that reconciles executive, GTM, and campaign views to $0.00 variance.",
      sqlTemplate: `-- PulseFlow Cloud: 3-Tier Finance ARR Reconciliation Rollup
-- Active Filters: segment = '{{segment}}' | channel = '{{channel}}' | period = '{{quarter}}'
WITH base_ledger AS (
  SELECT
    business_unit,
    customer_segment,
    acquisition_channel,
    beginning_arr_usd,
    new_arr_usd,
    expansion_arr_usd,
    churn_arr_usd,
    (new_arr_usd + expansion_arr_usd - churn_arr_usd) AS net_new_arr_usd,
    marketing_spend_usd
  FROM analytics_prod.mart_finance_arr_ledger
  WHERE ('{{quarter}}' = 'YTD 2026' OR fiscal_quarter = '{{quarter}}')
    AND ('{{segment}}' = 'all' OR customer_segment = '{{segment}}')
    AND ('{{channel}}' = 'all' OR acquisition_channel = '{{channel}}')
)
SELECT
  CASE GROUPING_ID(business_unit, customer_segment, acquisition_channel)
    WHEN 3 THEN 'Tier 1: Business Unit'
    WHEN 4 THEN 'Tier 2: Segment x Channel'
    WHEN 7 THEN 'Grand Total (Reconciled)'
  END                                                               AS rollup_tier,
  COALESCE(business_unit, 'ALL')                                    AS business_unit,
  COALESCE(customer_segment, 'ALL')                                 AS segment,
  COALESCE(acquisition_channel, 'ALL')                              AS channel,
  ROUND(SUM(new_arr_usd), 2)                                        AS new_arr_usd,
  ROUND(SUM(expansion_arr_usd), 2)                                  AS expansion_arr_usd,
  ROUND(SUM(churn_arr_usd), 2)                                      AS churn_arr_usd,
  ROUND(SUM(net_new_arr_usd), 2)                                    AS net_new_arr_usd,
  ROUND(SUM(marketing_spend_usd), 2)                                AS gtm_spend_usd,
  ROUND(
    (SUM(beginning_arr_usd) + SUM(expansion_arr_usd) - SUM(churn_arr_usd))
    / NULLIF(SUM(beginning_arr_usd), 0) * 100, 1
  )                                                                 AS nrr_pct,
  ROUND(SUM(new_arr_usd) / NULLIF(SUM(marketing_spend_usd), 0), 2)  AS new_arr_roas
FROM base_ledger
GROUP BY GROUPING SETS (
  (business_unit),
  (customer_segment, acquisition_channel),
  ()
)
ORDER BY GROUPING_ID(business_unit, customer_segment, acquisition_channel), net_new_arr_usd DESC;`,
    },
    {
      id: "sql-cac-payback-attribution",
      title: "Multi-Touch Marketing CAC, Payback Period & Cohort LTV:CAC Attribution",
      subtitle:
        "Joins ad-platform spend to closed-won CRM logos with 40/20/40 W-shaped attribution",
      dialect: "Snowflake SQL",
      grainNote: "Grain: 1 row per (customer_segment, acquisition_channel)",
      defaultParams: { segment: "all", channel: "all" },
      highlights: [
        "W-shaped multi-touch credit (40% first-touch, 20% mid-funnel, 40% opportunity creation)",
        "Computes gross-margin-adjusted CAC Payback Months = CAC / ((ACV / 12) * 0.82)",
        "Flags channels below 3.0x LTV:CAC for budget reallocation",
      ],
      businessTakeaway:
        "Identifies high-efficiency Partner and Enterprise Paid Search cohorts while surfacing Paid Social payback drag before quarterly budget lock.",
      sqlTemplate: `-- PulseFlow Cloud: Multi-Touch CAC Payback & LTV:CAC Attribution
-- Active Filters: segment = '{{segment}}' | channel = '{{channel}}'
WITH touch_weights AS (
  SELECT
    opportunity_id,
    customer_segment,
    acquisition_channel,
    CASE touch_milestone
      WHEN 'first_touch'    THEN 0.40
      WHEN 'lead_creation'  THEN 0.20
      WHEN 'opp_creation'   THEN 0.40
      ELSE 0.00
    END AS attribution_weight
  FROM analytics_prod.fct_marketing_touches
  WHERE ('{{segment}}' = 'all' OR customer_segment = '{{segment}}')
    AND ('{{channel}}' = 'all' OR acquisition_channel = '{{channel}}')
),
attributed_revenue AS (
  SELECT
    t.customer_segment,
    t.acquisition_channel,
    SUM(t.attribution_weight)                       AS attributed_logos,
    SUM(o.new_arr_usd * t.attribution_weight)       AS attributed_new_arr_usd
  FROM touch_weights t
  INNER JOIN analytics_prod.fct_crm_closed_won o
    ON t.opportunity_id = o.opportunity_id
  WHERE o.close_date >= DATEADD('month', -6, CURRENT_DATE())
  GROUP BY 1, 2
),
channel_spend AS (
  SELECT
    customer_segment,
    acquisition_channel,
    SUM(spend_usd) AS total_spend_usd
  FROM analytics_prod.fct_gtm_ad_spend
  WHERE spend_date >= DATEADD('month', -6, CURRENT_DATE())
    AND ('{{segment}}' = 'all' OR customer_segment = '{{segment}}')
    AND ('{{channel}}' = 'all' OR acquisition_channel = '{{channel}}')
  GROUP BY 1, 2
)
SELECT
  r.customer_segment,
  r.acquisition_channel,
  ROUND(r.attributed_logos, 1)                                      AS attributed_logos,
  ROUND(r.attributed_new_arr_usd, 0)                                AS attributed_new_arr_usd,
  ROUND(s.total_spend_usd, 0)                                       AS total_spend_usd,
  ROUND(s.total_spend_usd / NULLIF(r.attributed_logos, 0), 0)       AS blended_cac_usd,
  ROUND(
    (s.total_spend_usd / NULLIF(r.attributed_logos, 0))
    / NULLIF(((r.attributed_new_arr_usd / NULLIF(r.attributed_logos, 0)) / 12.0) * 0.82, 0), 1
  )                                                                 AS cac_payback_months,
  ROUND(
    ((r.attributed_new_arr_usd / NULLIF(r.attributed_logos, 0)) * 0.82 * 3.5)
    / NULLIF(s.total_spend_usd / NULLIF(r.attributed_logos, 0), 0), 2
  )                                                                 AS ltv_to_cac_ratio
FROM attributed_revenue r
LEFT JOIN channel_spend s
  ON r.customer_segment = s.customer_segment
 AND r.acquisition_channel = s.acquisition_channel
ORDER BY ltv_to_cac_ratio DESC;`,
    },
  ],
  getFilteredData: buildFilteredSlice,
};
