import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { AxisFormat, ChartConfig } from "../../types/portfolio";

interface ChartCardProps {
  chart: ChartConfig;
}

function formatAxisValue(value: number, format: AxisFormat = "number"): string {
  if (format === "currency") {
    if (Math.abs(value) >= 1_000_000) return `$${(value / 1_000_000).toFixed(1)}M`;
    if (Math.abs(value) >= 1_000) return `$${(value / 1_000).toFixed(0)}k`;
    return `$${value.toFixed(value % 1 === 0 ? 0 : 2)}`;
  }
  if (format === "percent") {
    return `${value.toFixed(value % 1 === 0 ? 0 : 1)}%`;
  }
  if (format === "compact") {
    if (Math.abs(value) >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
    if (Math.abs(value) >= 1_000) return `${(value / 1_000).toFixed(0)}k`;
    return String(value);
  }
  return value.toLocaleString();
}

export function ChartCard({ chart }: ChartCardProps) {
  const height = chart.height ?? 290;
  const hasRightAxis = chart.series.some((s) => s.yAxisId === "right");

  const commonAxisProps = {
    tick: { fontSize: 11, fill: "#71717A" },
    axisLine: { stroke: "#E7E5E4" },
    tickLine: false,
  };

  const tooltipStyle = {
    backgroundColor: "#FFFFFF",
    borderColor: "#E7E5E4",
    borderRadius: "10px",
    boxShadow: "0 4px 12px rgba(24, 24, 27, 0.08)",
    fontSize: "12px",
  };

  const renderChart = () => {
    if (chart.type === "line") {
      return (
        <LineChart data={chart.data} margin={{ top: 8, right: 12, left: 0, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#F0EFED" vertical={false} />
          <XAxis dataKey={chart.xKey} {...commonAxisProps} />
          <YAxis
            yAxisId="left"
            {...commonAxisProps}
            tickFormatter={(v: number) => formatAxisValue(v, chart.yAxisFormat)}
          />
          {hasRightAxis ? (
            <YAxis
              yAxisId="right"
              orientation="right"
              {...commonAxisProps}
              tickFormatter={(v: number) => formatAxisValue(v, chart.rightYAxisFormat)}
            />
          ) : null}
          <Tooltip contentStyle={tooltipStyle} />
          <Legend wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }} />
          {chart.series.map((s) => (
            <Line
              key={s.key}
              type="monotone"
              dataKey={s.key}
              name={s.label}
              stroke={s.color}
              strokeWidth={2}
              strokeDasharray={s.dashed ? "5 4" : undefined}
              yAxisId={s.yAxisId ?? "left"}
              dot={{ r: 2.5, strokeWidth: 0, fill: s.color }}
              activeDot={{ r: 4.5 }}
            />
          ))}
        </LineChart>
      );
    }

    if (chart.type === "bar" || chart.type === "stacked-bar") {
      return (
        <BarChart data={chart.data} margin={{ top: 8, right: 12, left: 0, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#F0EFED" vertical={false} />
          <XAxis dataKey={chart.xKey} {...commonAxisProps} />
          <YAxis
            {...commonAxisProps}
            tickFormatter={(v: number) => formatAxisValue(v, chart.yAxisFormat)}
          />
          <Tooltip contentStyle={tooltipStyle} />
          <Legend wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }} />
          {chart.series.map((s) => (
            <Bar
              key={s.key}
              dataKey={s.key}
              name={s.label}
              fill={s.color}
              stackId={chart.type === "stacked-bar" ? (s.stackId ?? "stack") : s.stackId}
              radius={chart.type === "stacked-bar" ? [0, 0, 0, 0] : [4, 4, 0, 0]}
            />
          ))}
        </BarChart>
      );
    }

    if (chart.type === "area") {
      return (
        <AreaChart data={chart.data} margin={{ top: 8, right: 12, left: 0, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#F0EFED" vertical={false} />
          <XAxis dataKey={chart.xKey} {...commonAxisProps} />
          <YAxis
            {...commonAxisProps}
            tickFormatter={(v: number) => formatAxisValue(v, chart.yAxisFormat)}
          />
          <Tooltip contentStyle={tooltipStyle} />
          <Legend wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }} />
          {chart.series.map((s) => (
            <Area
              key={s.key}
              type="monotone"
              dataKey={s.key}
              name={s.label}
              stroke={s.color}
              fill={s.color}
              fillOpacity={0.18}
              strokeWidth={2}
              stackId={s.stackId}
            />
          ))}
        </AreaChart>
      );
    }

    return (
      <ComposedChart data={chart.data} margin={{ top: 8, right: 12, left: 0, bottom: 4 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#F0EFED" vertical={false} />
        <XAxis dataKey={chart.xKey} {...commonAxisProps} />
        <YAxis
          yAxisId="left"
          {...commonAxisProps}
          tickFormatter={(v: number) => formatAxisValue(v, chart.yAxisFormat)}
        />
        {hasRightAxis ? (
          <YAxis
            yAxisId="right"
            orientation="right"
            {...commonAxisProps}
            tickFormatter={(v: number) => formatAxisValue(v, chart.rightYAxisFormat)}
          />
        ) : null}
        <Tooltip contentStyle={tooltipStyle} />
        <Legend wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }} />
        {chart.series.map((s) => {
          const kind = s.type ?? "bar";
          if (kind === "line") {
            return (
              <Line
                key={s.key}
                type="monotone"
                dataKey={s.key}
                name={s.label}
                stroke={s.color}
                strokeWidth={2.2}
                strokeDasharray={s.dashed ? "5 4" : undefined}
                yAxisId={s.yAxisId ?? "left"}
                dot={{ r: 2.5, fill: s.color }}
              />
            );
          }
          if (kind === "area") {
            return (
              <Area
                key={s.key}
                type="monotone"
                dataKey={s.key}
                name={s.label}
                stroke={s.color}
                fill={s.color}
                fillOpacity={0.16}
                yAxisId={s.yAxisId ?? "left"}
                stackId={s.stackId}
              />
            );
          }
          return (
            <Bar
              key={s.key}
              dataKey={s.key}
              name={s.label}
              fill={s.color}
              yAxisId={s.yAxisId ?? "left"}
              stackId={s.stackId}
              radius={[4, 4, 0, 0]}
            />
          );
        })}
      </ComposedChart>
    );
  };

  return (
    <article
      aria-label={chart.title}
      className="flex flex-col rounded-xl border border-stone-200/90 bg-white p-5 shadow-[0_1px_2px_rgba(24,24,27,0.04)]"
    >
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold tracking-tight text-zinc-900">{chart.title}</h3>
          {chart.subtitle ? (
            <p className="mt-0.5 text-xs text-stone-500">{chart.subtitle}</p>
          ) : null}
        </div>
      </div>

      <div className="w-full tabular-nums" style={{ height }}>
        <ResponsiveContainer width="100%" height="100%">
          {renderChart()}
        </ResponsiveContainer>
      </div>

      {chart.annotation ? (
        <p className="mt-3 border-t border-stone-100 pt-2.5 text-xs leading-relaxed text-stone-500">
          {chart.annotation}
        </p>
      ) : null}
    </article>
  );
}
