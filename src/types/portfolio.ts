export type TrackId = "ad-monetization" | "product-growth" | "analytics-eng" | "revenue-gtm";

export type ViewMode = "all" | "dashboard" | "sql";

export type DeltaDirection = "positive" | "negative" | "neutral";

export interface FilterChoice {
  value: string;
  label: string;
}

export interface FilterOption {
  id: string;
  label: string;
  options: FilterChoice[];
  defaultValue: string;
}

export interface KpiCardData {
  id: string;
  label: string;
  value: string;
  sublabel?: string;
  delta?: string;
  deltaDirection?: DeltaDirection;
  badge?: string;
}

export interface ChartSeries {
  key: string;
  label: string;
  color: string;
  type?: "line" | "bar" | "area";
  yAxisId?: "left" | "right";
  stackId?: string;
  dashed?: boolean;
}

export type AxisFormat = "currency" | "percent" | "number" | "compact";

export interface ChartConfig {
  id: string;
  title: string;
  subtitle?: string;
  type: "line" | "bar" | "stacked-bar" | "area" | "composed";
  xKey: string;
  data: Record<string, string | number>[];
  series: ChartSeries[];
  yAxisFormat?: AxisFormat;
  rightYAxisFormat?: AxisFormat;
  height?: number;
  annotation?: string;
}

export interface DeltaCell {
  value: string;
  direction: DeltaDirection;
}

export interface DeltaRow {
  id: string;
  cells: Record<string, string | number>;
  deltaColumns?: Record<string, DeltaCell>;
  isTotal?: boolean;
  isHighlight?: boolean;
}

export interface TableColumn {
  key: string;
  label: string;
  align?: "left" | "right" | "center";
  isDelta?: boolean;
  isMono?: boolean;
}

export interface TableConfig {
  id: string;
  title: string;
  subtitle?: string;
  sourceLabel?: string;
  columns: TableColumn[];
  rows: DeltaRow[];
}

export interface CalloutNote {
  id: string;
  title: string;
  body: string;
  variant?: "info" | "warning" | "methodology" | "verdict";
}

export interface SqlCaseStudy {
  id: string;
  title: string;
  subtitle: string;
  dialect: "Snowflake SQL" | "BigQuery SQL" | "PostgreSQL / dbt";
  grainNote: string;
  /**
   * SQL string supporting `{{filterId}}` placeholders that dynamically
   * interpolate active FilterBar values and highlight changed lines.
   */
  sqlTemplate: string;
  defaultParams: Record<string, string>;
  highlights?: string[];
  businessTakeaway: string;
}

export interface TrackFilteredSlice {
  kpis?: KpiCardData[];
  charts?: ChartConfig[];
  tables?: TableConfig[];
}

export interface TrackSubTab {
  id: string;
  label: string;
  calloutIds?: string[];
  chartIds?: string[];
  tableIds?: string[];
  sqlIds?: string[];
}

export interface TrackConfig {
  id: TrackId;
  code: "Track A" | "Track B" | "Track C" | "Track D";
  title: string;
  domain: "Gaming" | "Gaming / Consumer" | "Non-Gaming" | "Non-Gaming SaaS";
  syntheticEntity: string;
  tagline: string;
  problem: string;
  method: string;
  decision: string;
  heroMetrics: { label: string; value: string }[];
  filters: FilterOption[];
  subTabs?: TrackSubTab[];
  kpis: KpiCardData[];
  callouts: CalloutNote[];
  charts: ChartConfig[];
  tables: TableConfig[];
  sqlCaseStudies: SqlCaseStudy[];
  /**
   * Optional dynamic filter resolver so tracks can return reconciled KPIs,
   * charts, and tables for any combination of active filter values.
   */
  getFilteredData?: (activeFilters: Record<string, string>) => TrackFilteredSlice;
}
