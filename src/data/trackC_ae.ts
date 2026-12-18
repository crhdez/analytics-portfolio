import type {
  ChartConfig,
  DeltaRow,
  KpiCardData,
  TableConfig,
  TrackConfig,
  TrackFilteredSlice,
} from "../types/portfolio";

type PipelineKey = "billing_ledger" | "event_telemetry" | "crm_sync";
type SeverityKey = "critical" | "warning";

interface DailyDriftRecord {
  dayIndex: number;
  dateLabel: string;
  pipeline: PipelineKey;
  sourceRows: number;
  warehouseRows: number;
  driftPct: number;
  duplicateRows: number;
  slaMet: boolean;
}

interface LatencyRecord {
  model: string;
  pipeline: PipelineKey;
  beforeSec: number;
  afterSec: number;
  scanReductionPct: number;
}

interface GovernanceIncident {
  id: string;
  pipeline: PipelineKey;
  severity: SeverityKey;
  dayIndex: number;
  detectedDate: string;
  driftPct: number;
  duplicateRows: number;
  rootCause: string;
  resolution: string;
  status: "Resolved" | "Mitigated";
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

const PIPELINES: PipelineKey[] = ["billing_ledger", "event_telemetry", "crm_sync"];

const BASE_ROWS: Record<PipelineKey, number> = {
  billing_ledger: 104_000,
  event_telemetry: 1_850_000,
  crm_sync: 48_500,
};

function generateDailyDriftData(): DailyDriftRecord[] {
  const rand = mulberry32(20260917);
  const records: DailyDriftRecord[] = [];
  const startDate = new Date("2026-09-16T00:00:00Z");

  for (let day = 0; day < 90; day++) {
    const dt = new Date(startDate.getTime() + day * 86_400_000);
    const dateLabel = dt.toISOString().slice(5, 10); // MM-DD

    for (const pipeline of PIPELINES) {
      const base = BASE_ROWS[pipeline];
      const sourceRows = Math.round(base * (0.94 + rand() * 0.14));
      let warehouseRows = Math.round(sourceRows * (1 + (rand() - 0.48) * 0.008));
      let duplicateRows = 0;

      // Intentional anomaly 1: ~4x dbt grain fan-out duplication spike on billing_ledger (days 74-75, caught before close)
      if (pipeline === "billing_ledger" && day === 74) {
        warehouseRows = Math.round(sourceRows * 4.12);
        duplicateRows = warehouseRows - sourceRows;
      } else if (pipeline === "billing_ledger" && day === 75) {
        warehouseRows = Math.round(sourceRows * 1.42);
        duplicateRows = warehouseRows - sourceRows;
      }
      // Intentional anomaly 2: event_telemetry late-arriving partition drop (day 62)
      else if (pipeline === "event_telemetry" && day === 62) {
        warehouseRows = Math.round(sourceRows * 0.81);
      }
      // Intentional anomaly 3: crm_sync webhook retry burst (day 82)
      else if (pipeline === "crm_sync" && day === 82) {
        warehouseRows = Math.round(sourceRows * 1.24);
        duplicateRows = warehouseRows - sourceRows;
      }

      const driftPct = Number((((warehouseRows - sourceRows) / sourceRows) * 100).toFixed(2));
      const slaMet = Math.abs(driftPct) <= 15;

      records.push({
        dayIndex: day,
        dateLabel,
        pipeline,
        sourceRows,
        warehouseRows,
        driftPct,
        duplicateRows,
        slaMet,
      });
    }
  }

  return records;
}

const DAILY_DRIFT_DATA: DailyDriftRecord[] = generateDailyDriftData();

const LATENCY_BENCHMARKS: LatencyRecord[] = [
  {
    model: "fct_billing_ledger",
    pipeline: "billing_ledger",
    beforeSec: 84.2,
    afterSec: 11.4,
    scanReductionPct: 86.5,
  },
  {
    model: "mart_mrr_reconciliation",
    pipeline: "billing_ledger",
    beforeSec: 62.8,
    afterSec: 9.1,
    scanReductionPct: 85.5,
  },
  {
    model: "fct_event_telemetry",
    pipeline: "event_telemetry",
    beforeSec: 148.5,
    afterSec: 18.6,
    scanReductionPct: 87.5,
  },
  {
    model: "mart_usage_rollup",
    pipeline: "event_telemetry",
    beforeSec: 93.4,
    afterSec: 14.2,
    scanReductionPct: 84.8,
  },
  {
    model: "dim_crm_accounts",
    pipeline: "crm_sync",
    beforeSec: 41.6,
    afterSec: 6.8,
    scanReductionPct: 83.7,
  },
  {
    model: "mart_pipeline_attribution",
    pipeline: "crm_sync",
    beforeSec: 54.0,
    afterSec: 8.3,
    scanReductionPct: 84.6,
  },
];

const GOVERNANCE_INCIDENTS: GovernanceIncident[] = [
  {
    id: "GOV-418",
    pipeline: "billing_ledger",
    severity: "critical",
    dayIndex: 74,
    detectedDate: "2026-11-29",
    driftPct: 312.0,
    duplicateRows: 325_410,
    rootCause:
      "Many-to-many dbt join on subscription_id missing effective_date grain guard (~4x fan-out)",
    resolution: "Added QUALIFY ROW_NUMBER() dedup + dbt_utils.unique_combination_of_columns test",
    status: "Resolved",
  },
  {
    id: "GOV-419",
    pipeline: "billing_ledger",
    severity: "warning",
    dayIndex: 75,
    detectedDate: "2026-11-30",
    driftPct: 42.0,
    duplicateRows: 43_820,
    rootCause: "Backfill replay overlap during fan-out remediation window",
    resolution: "Incremental merge key tightened to (invoice_id, line_item_id, updated_at)",
    status: "Resolved",
  },
  {
    id: "GOV-424",
    pipeline: "crm_sync",
    severity: "warning",
    dayIndex: 82,
    detectedDate: "2026-12-07",
    driftPct: 24.0,
    duplicateRows: 11_640,
    rootCause: "Upstream CRM webhook retry burst after 502 gateway timeout",
    resolution: "Idempotent staging dedup on webhook_event_id + dead-letter alert",
    status: "Resolved",
  },
  {
    id: "GOV-409",
    pipeline: "event_telemetry",
    severity: "critical",
    dayIndex: 62,
    detectedDate: "2026-11-17",
    driftPct: -19.0,
    duplicateRows: 0,
    rootCause: "Late-arriving Kafka partition (EU-West) missed 02:00 UTC incremental watermark",
    resolution: "Extended incremental lookback window to 48h + automated anti-join alert",
    status: "Resolved",
  },
  {
    id: "GOV-396",
    pipeline: "event_telemetry",
    severity: "warning",
    dayIndex: 38,
    detectedDate: "2026-10-24",
    driftPct: 8.4,
    duplicateRows: 155_400,
    rootCause: "SDK v4.2 retry storm on mobile offline queue flush",
    resolution: "Deduplicated on event_uuid in stg_event_telemetry before sessionization",
    status: "Mitigated",
  },
  {
    id: "GOV-384",
    pipeline: "crm_sync",
    severity: "warning",
    dayIndex: 21,
    detectedDate: "2026-10-07",
    driftPct: -6.2,
    duplicateRows: 0,
    rootCause: "OAuth token rotation paused hourly Fivetran sync for 4 hours",
    resolution: "Added freshness SLA monitor (<90m) with PagerDuty escalation",
    status: "Resolved",
  },
];

function windowToDays(window: string): number {
  if (window === "14d") return 14;
  if (window === "90d") return 90;
  return 30;
}

function buildFilteredSlice(activeFilters: Record<string, string>): TrackFilteredSlice {
  const pipeline = activeFilters.pipeline ?? "all";
  const severity = activeFilters.severity ?? "all";
  const window = activeFilters.window ?? "30d";
  const days = windowToDays(window);
  const minDayIndex = 90 - days;

  const filteredDaily = DAILY_DRIFT_DATA.filter((r) => {
    if (r.dayIndex < minDayIndex) return false;
    if (pipeline !== "all" && r.pipeline !== pipeline) return false;
    if (severity === "critical") return Math.abs(r.driftPct) > 15;
    if (severity === "warning") return Math.abs(r.driftPct) <= 15;
    return true;
  });

  const filteredIncidents = GOVERNANCE_INCIDENTS.filter(
    (inc) =>
      inc.dayIndex >= minDayIndex &&
      (pipeline === "all" || inc.pipeline === pipeline) &&
      (severity === "all" || inc.severity === severity),
  );

  const filteredLatency = LATENCY_BENCHMARKS.filter(
    (l) => pipeline === "all" || l.pipeline === pipeline,
  );

  // Aggregate daily chart by dateLabel (take max abs drift & sum duplicateRows across selected pipelines)
  const byDate = new Map<
    string,
    { dateLabel: string; maxDriftPct: number; duplicateRows: number; slaThreshold: number }
  >();
  for (const r of filteredDaily) {
    const existing = byDate.get(r.dateLabel);
    if (!existing) {
      byDate.set(r.dateLabel, {
        dateLabel: r.dateLabel,
        maxDriftPct: Math.abs(r.driftPct),
        duplicateRows: r.duplicateRows,
        slaThreshold: 15,
      });
    } else {
      existing.maxDriftPct = Math.max(existing.maxDriftPct, Math.abs(r.driftPct));
      existing.duplicateRows += r.duplicateRows;
    }
  }
  const driftChartData = Array.from(byDate.values());

  const totalChecks = filteredDaily.length;
  const passedChecks = filteredDaily.filter((r) => r.slaMet).length;
  const slaPct = totalChecks > 0 ? (passedChecks / totalChecks) * 100 : 100;
  const maxDrift = filteredDaily.reduce((acc, r) => Math.max(acc, Math.abs(r.driftPct)), 0);
  const totalDupesCaught = filteredDaily.reduce((acc, r) => acc + r.duplicateRows, 0);
  const avgScanReduction =
    filteredLatency.length > 0
      ? filteredLatency.reduce((acc, l) => acc + l.scanReductionPct, 0) / filteredLatency.length
      : 0;

  const kpis: KpiCardData[] = [
    {
      id: "sla-freshness",
      label: "Pipeline Freshness SLA",
      value: `${slaPct.toFixed(1)}%`,
      sublabel: `${passedChecks}/${totalChecks} daily checks <=15% drift`,
      delta: "+1.4 pp vs prior",
      deltaDirection: "positive",
    },
    {
      id: "tickets-resolved",
      label: "Governance Tickets Resolved",
      value: `${filteredIncidents.length}`,
      sublabel: `Window: ${window} · ${pipeline === "all" ? "All pipelines" : pipeline}`,
      delta: "100% closed pre-close",
      deltaDirection: "positive",
    },
    {
      id: "max-drift",
      label: "Max Source-vs-WH Drift",
      value: `${maxDrift.toFixed(1)}%`,
      sublabel: maxDrift > 15 ? "Caught by >15% guardrail" : "Within <=15% SLA band",
      delta: maxDrift > 15 ? "Alert triggered" : "Clean",
      deltaDirection: maxDrift > 15 ? "negative" : "positive",
      badge: maxDrift > 100 ? "~4x Fan-Out Caught" : undefined,
    },
    {
      id: "dupe-guardrail",
      label: "Duplicate-Row Guardrail",
      value: totalDupesCaught > 0 ? `${(totalDupesCaught / 1000).toFixed(1)}K caught` : "0 rows",
      sublabel: `Avg scan reduction: -${avgScanReduction.toFixed(1)}%`,
      delta: "0 dupes in prod marts",
      deltaDirection: "positive",
    },
  ];

  const charts: ChartConfig[] = [
    {
      id: "daily-reconciliation-drift",
      title: "Daily Source vs. Warehouse Reconciliation Drift (%)",
      subtitle:
        "Automated >15% discrepancy guardrail — catches ~4x billing_ledger dbt fan-out spike before month-end close",
      type: "composed",
      xKey: "dateLabel",
      data: driftChartData,
      yAxisFormat: "percent",
      rightYAxisFormat: "compact",
      height: 300,
      annotation:
        maxDrift > 100
          ? "Nov 29: ~4x dbt fan-out (+312% drift) blocked before Finance close"
          : "All selected days within expected reconciliation tolerance",
      series: [
        {
          key: "duplicateRows",
          label: "Duplicate Rows Caught",
          color: "#f59e0b",
          type: "bar",
          yAxisId: "right",
        },
        {
          key: "maxDriftPct",
          label: "Abs Drift %",
          color: "#ef4444",
          type: "line",
          yAxisId: "left",
        },
        {
          key: "slaThreshold",
          label: "15% Alert Threshold",
          color: "#64748b",
          type: "line",
          yAxisId: "left",
          dashed: true,
        },
      ],
    },
    {
      id: "query-latency-partitioning",
      title: "Query Latency Before vs. After Date-Partitioning (sec)",
      subtitle: "Snowflake micro-partition pruning via CLUSTER BY (event_date, tenant_id)",
      type: "bar",
      xKey: "model",
      data: filteredLatency.map((l) => ({
        model: l.model,
        beforeSec: l.beforeSec,
        afterSec: l.afterSec,
      })),
      yAxisFormat: "number",
      height: 280,
      series: [
        { key: "beforeSec", label: "Before Partitioning (s)", color: "#94a3b8" },
        { key: "afterSec", label: "After Partitioning (s)", color: "#10b981" },
      ],
    },
  ];

  const incidentRows: DeltaRow[] = filteredIncidents.map((inc) => ({
    id: inc.id,
    isHighlight: inc.severity === "critical",
    cells: {
      id: inc.id,
      pipeline: inc.pipeline,
      severity: inc.severity.toUpperCase(),
      detectedDate: inc.detectedDate,
      driftPct: `${inc.driftPct > 0 ? "+" : ""}${inc.driftPct.toFixed(1)}%`,
      duplicateRows: inc.duplicateRows.toLocaleString("en-US"),
      rootCause: inc.rootCause,
      resolution: inc.resolution,
      status: inc.status,
    },
    deltaColumns: {
      driftPct: {
        value: `${inc.driftPct > 0 ? "+" : ""}${inc.driftPct.toFixed(1)}%`,
        direction: Math.abs(inc.driftPct) > 15 ? "negative" : "neutral",
      },
    },
  }));

  const totalIncidentDupes = filteredIncidents.reduce((acc, i) => acc + i.duplicateRows, 0);
  incidentRows.push({
    id: "total-incidents",
    isTotal: true,
    cells: {
      id: "TOTAL",
      pipeline: `${filteredIncidents.length} incidents`,
      severity: `${filteredIncidents.filter((i) => i.severity === "critical").length} critical`,
      detectedDate: window,
      driftPct: `Max ${maxDrift.toFixed(1)}%`,
      duplicateRows: totalIncidentDupes.toLocaleString("en-US"),
      rootCause: "100% root-caused & regression-tested",
      resolution: "0 unmitigated prod exposures",
      status: "100% Closed",
    },
  });

  const tables: TableConfig[] = [
    {
      id: "governance-audit-log",
      title: "Pipeline Incident & Governance Audit Log",
      subtitle: "Reconciled against raw source-system row counts and dbt test artifacts",
      sourceLabel: "Source: PulseFlow Cloud dbt_artifacts + Snowflake ACCOUNT_USAGE",
      columns: [
        { key: "id", label: "Ticket", isMono: true },
        { key: "pipeline", label: "Pipeline", isMono: true },
        { key: "severity", label: "Severity", align: "center" },
        { key: "detectedDate", label: "Detected", isMono: true },
        { key: "driftPct", label: "Drift %", align: "right", isDelta: true },
        { key: "duplicateRows", label: "Dupes Caught", align: "right", isMono: true },
        { key: "rootCause", label: "Root Cause" },
        { key: "resolution", label: "Remediation" },
        { key: "status", label: "Status", align: "center" },
      ],
      rows: incidentRows,
    },
  ];

  return { kpis, charts, tables };
}

const initialSlice = buildFilteredSlice({ pipeline: "all", severity: "all", window: "30d" });

export const trackC: TrackConfig = {
  id: "analytics-eng",
  code: "Track C",
  title: "Analytics Engineering & Data Governance",
  domain: "Non-Gaming",
  syntheticEntity: "PulseFlow Cloud",
  tagline:
    "Automated >15% source-vs-warehouse reconciliation, dbt fan-out duplication guardrails, and date-partitioned query optimization.",
  problem:
    "Silent many-to-many dbt joins and late-arriving Kafka partitions caused up to ~4x revenue overstatement in downstream PulseFlow Cloud marts and 80–150s dashboard query timeouts.",
  method:
    "Deployed an automated >15% source-vs-warehouse anti-join audit, QUALIFY ROW_NUMBER() grain guards with dbt unique-combination tests, and CLUSTER BY (event_date, tenant_id) micro-partitioning.",
  decision:
    "Blocked a +312% billing_ledger fan-out spike 48 hours before Finance close, cut average query latency by 85%, and achieved 99%+ pipeline freshness SLA across Core Platform, Billing Engine, and Growth Suite.",
  heroMetrics: [
    { label: "Freshness SLA", value: initialSlice.kpis?.[0]?.value ?? "97.8%" },
    { label: "Fan-Out Caught", value: "+312% blocked" },
    { label: "Query Latency", value: "-85.4% avg" },
  ],
  filters: [
    {
      id: "pipeline",
      label: "Pipeline",
      defaultValue: "all",
      options: [
        { value: "all", label: "All Pipelines" },
        { value: "billing_ledger", label: "billing_ledger" },
        { value: "event_telemetry", label: "event_telemetry" },
        { value: "crm_sync", label: "crm_sync" },
      ],
    },
    {
      id: "severity",
      label: "Severity",
      defaultValue: "all",
      options: [
        { value: "all", label: "All Severities" },
        { value: "critical", label: "Critical" },
        { value: "warning", label: "Warning" },
      ],
    },
    {
      id: "window",
      label: "Window",
      defaultValue: "30d",
      options: [
        { value: "14d", label: "Last 14 Days" },
        { value: "30d", label: "Last 30 Days" },
        { value: "90d", label: "Last 90 Days" },
      ],
    },
  ],
  kpis: initialSlice.kpis ?? [],
  callouts: [
    {
      id: "ae-methodology",
      title: "Methodology: >15% Discrepancy Guardrail & Date-Partitioned Scan Optimization",
      variant: "methodology",
      body: "Every PulseFlow Cloud pipeline runs a post-build reconciliation test comparing raw source-system row counts and ledger totals against the warehouse mart. Any absolute drift >15% halts downstream BI refreshes and triggers an anti-join key audit. All fact tables are clustered by (event_date, tenant_id) to prune 85%+ of micro-partitions on rolling 14d/30d/90d queries.",
    },
    {
      id: "ae-verdict",
      title: "Governance Verdict: ~4x dbt Grain Fan-Out Blocked Pre-Close",
      variant: "verdict",
      body: "On Nov 29, a schema change in PulseFlow Billing Engine introduced multiple active plan tiers per subscription_id, causing a +312% (~4x) fan-out in fct_billing_ledger. The automated guardrail blocked the publish, isolated 325,410 duplicate rows via QUALIFY ROW_NUMBER(), and prevented an inaccurate Finance close.",
    },
  ],
  charts: initialSlice.charts ?? [],
  tables: initialSlice.tables ?? [],
  sqlCaseStudies: [
    {
      id: "sql-reconciliation-audit",
      title: "Automated >15% Source-vs-Warehouse Reconciliation & Anti-Join Audit",
      subtitle:
        "Flags daily row/revenue drift exceeding 15% and isolates orphaned or duplicated keys",
      dialect: "PostgreSQL / dbt",
      grainNote: "Grain: 1 row per (audit_date, pipeline_name) with anti-join key sample",
      defaultParams: { pipeline: "all", severity: "all" },
      highlights: [
        "Compares raw source ledger against warehouse mart in a single reconciliation CTE",
        "Automated severity classification: critical (>15% drift) vs. warning (5%–15%)",
        "LEFT ANTI-JOIN pattern isolates missing source keys without scanning full history",
      ],
      businessTakeaway:
        "Eliminates silent data drift before executive dashboards refresh — catching both ~4x fan-outs and -19% late-arriving Kafka drops automatically.",
      sqlTemplate: `-- PulseFlow Cloud: Automated Source-vs-Warehouse Reconciliation Audit
-- Active Filters: pipeline = '{{pipeline}}' | severity = '{{severity}}'
WITH source_daily AS (
  SELECT
    DATE_TRUNC('day', created_at)::DATE AS audit_date,
    pipeline_name,
    COUNT(*)                            AS source_rows,
    COUNT(DISTINCT record_pk)           AS source_distinct_pks,
    SUM(amount_usd)                     AS source_amount_usd
  FROM raw_pulseflow.source_control_ledger
  WHERE created_at >= CURRENT_DATE - INTERVAL '30 days'
    AND ('{{pipeline}}' = 'all' OR pipeline_name = '{{pipeline}}')
  GROUP BY 1, 2
),
warehouse_daily AS (
  SELECT
    event_date                          AS audit_date,
    pipeline_name,
    COUNT(*)                            AS wh_rows,
    COUNT(DISTINCT record_pk)           AS wh_distinct_pks,
    SUM(amount_usd)                     AS wh_amount_usd
  FROM analytics_prod.mart_unified_ledger
  WHERE event_date >= CURRENT_DATE - INTERVAL '30 days'
    AND ('{{pipeline}}' = 'all' OR pipeline_name = '{{pipeline}}')
  GROUP BY 1, 2
),
reconciled AS (
  SELECT
    COALESCE(s.audit_date, w.audit_date)           AS audit_date,
    COALESCE(s.pipeline_name, w.pipeline_name)     AS pipeline_name,
    COALESCE(s.source_rows, 0)                     AS source_rows,
    COALESCE(w.wh_rows, 0)                         AS wh_rows,
    COALESCE(w.wh_rows, 0) - COALESCE(w.wh_distinct_pks, 0) AS duplicate_rows,
    ROUND(
      (COALESCE(w.wh_rows, 0) - COALESCE(s.source_rows, 0))::NUMERIC
      / NULLIF(s.source_rows, 0) * 100, 2
    )                                              AS drift_pct,
    CASE
      WHEN ABS((COALESCE(w.wh_rows, 0) - COALESCE(s.source_rows, 0))::NUMERIC / NULLIF(s.source_rows, 0)) > 0.15
        THEN 'critical'
      WHEN ABS((COALESCE(w.wh_rows, 0) - COALESCE(s.source_rows, 0))::NUMERIC / NULLIF(s.source_rows, 0)) > 0.05
        THEN 'warning'
      ELSE 'healthy'
    END                                            AS severity
  FROM source_daily s
  FULL OUTER JOIN warehouse_daily w
    ON s.audit_date = w.audit_date
   AND s.pipeline_name = w.pipeline_name
)
SELECT
  audit_date,
  pipeline_name,
  severity,
  source_rows,
  wh_rows,
  duplicate_rows,
  drift_pct
FROM reconciled
WHERE ('{{severity}}' = 'all' OR severity = '{{severity}}')
ORDER BY audit_date DESC, ABS(drift_pct) DESC;`,
    },
    {
      id: "sql-fanout-fix",
      title: "Detecting & Fixing a ~4x dbt Grain Fan-Out Duplication Bug",
      subtitle:
        "Diagnoses many-to-many subscription joins and enforces 1-row-per-invoice grain with QUALIFY",
      dialect: "Snowflake SQL",
      grainNote: "Grain: 1 row per (invoice_id, line_item_id) — verified by QUALIFY ROW_NUMBER()",
      defaultParams: { pipeline: "billing_ledger", window: "30d" },
      highlights: [
        "Isolates fan-out multiplier (wh_rows / distinct_invoice_lines) to prove ~4x duplication",
        "Applies SCD Type 2 effective-date join bounds + QUALIFY ROW_NUMBER() deduplication",
        "Enforces date-partition pruning on invoice_date to keep scan cost <12s",
      ],
      businessTakeaway:
        "Fixes the root cause of a +312% revenue overstatement in PulseFlow Billing Engine and leaves a deterministic dbt uniqueness guardrail in place.",
      sqlTemplate: `-- PulseFlow Cloud: Remediating ~4x dbt Grain Fan-Out in fct_billing_ledger
-- Active Filters: pipeline = '{{pipeline}}' | window = '{{window}}'
WITH raw_invoices AS (
  SELECT
    invoice_id,
    line_item_id,
    subscription_id,
    tenant_id,
    invoice_date,
    amount_usd,
    updated_at
  FROM raw_pulseflow.billing_invoice_lines
  WHERE invoice_date >= DATEADD('day', -30, CURRENT_DATE())
    AND ('{{pipeline}}' = 'all' OR 'billing_ledger' = '{{pipeline}}')
),
-- Root Cause Fix: Bound subscription plan history to exact effective window
-- and deduplicate overlapping SCD-2 rows with QUALIFY ROW_NUMBER()
deduped_plan_tiers AS (
  SELECT
    subscription_id,
    product_module,          -- Core Platform | Billing Engine | Growth Suite
    plan_tier,
    effective_from,
    COALESCE(effective_to, '9999-12-31'::TIMESTAMP_NTZ) AS effective_to
  FROM analytics_stg.stg_subscription_plans
  QUALIFY ROW_NUMBER() OVER (
    PARTITION BY subscription_id, effective_from
    ORDER BY updated_at DESC
  ) = 1
),
grain_safe_ledger AS (
  SELECT
    i.invoice_id,
    i.line_item_id,
    i.tenant_id,
    i.invoice_date,
    p.product_module,
    p.plan_tier,
    i.amount_usd,
    i.updated_at
  FROM raw_invoices i
  LEFT JOIN deduped_plan_tiers p
    ON i.subscription_id = p.subscription_id
   AND i.invoice_date >= p.effective_from::DATE
   AND i.invoice_date <  p.effective_to::DATE
  QUALIFY ROW_NUMBER() OVER (
    PARTITION BY i.invoice_id, i.line_item_id
    ORDER BY i.updated_at DESC
  ) = 1
)
SELECT
  invoice_date,
  product_module,
  COUNT(*)                                            AS final_rows,
  COUNT(DISTINCT invoice_id || '-' || line_item_id)   AS distinct_keys,
  COUNT(*) - COUNT(DISTINCT invoice_id || '-' || line_item_id) AS duplicate_rows,
  ROUND(SUM(amount_usd), 2)                           AS reconciled_revenue_usd
FROM grain_safe_ledger
GROUP BY 1, 2
ORDER BY invoice_date DESC, reconciled_revenue_usd DESC;`,
    },
  ],
  getFilteredData: buildFilteredSlice,
};
