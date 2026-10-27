import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ChartLegend } from "../../../components/ChartLegend";
import { ChartTooltip } from "../../../components/ChartTooltip";
import { gapBackground } from "../../../utils/gapStyle";

export interface LineDataPoint {
  index: number;
  label: string; // shown in tooltip
  xLabel: string; // shown on x-axis tick
  gap: number;
}

export function GapLineChart({
  data,
  height = 180,
  xTickFontSize = 10,
  xAxisHeight = 40,
  maxTicks,
  arrowCount = 6,
}: {
  data: LineDataPoint[];
  height?: number;
  xTickFontSize?: number;
  xAxisHeight?: number;
  // Limit x-axis tick count for dense datasets (e.g. all-time chart with 79+ points).
  // When undefined, all ticks are shown.
  maxTicks?: number;
  arrowCount?: number;
}) {
  if (data.length === 0) return <p className="note">No data</p>;

  const n = data.length;
  // Cap ticks to avoid label overlap: use maxTicks if provided, otherwise auto-cap at 10 for dense datasets.
  const effectiveMax = maxTicks ?? (n > 10 ? 10 : n);
  const tickIndices =
    effectiveMax < n
      ? Array.from({ length: effectiveMax }, (_, i) =>
          Math.round((i * (n - 1)) / (effectiveMax - 1)),
        )
      : data.map((_, i) => i);

  return (
    <div style={{ display: "flex", height }}>
      <ChartLegend arrowCount={arrowCount} />
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke="#2e303a" />
          <XAxis
            dataKey="index"
            type="number"
            domain={[0, n - 1]}
            ticks={tickIndices}
            tickFormatter={(idx: number) => data[idx]?.xLabel ?? ""}
            tick={{ fontSize: xTickFontSize, fill: "#9ca3af" }}
            angle={-30}
            textAnchor="end"
            height={xAxisHeight}
          />
          <YAxis
            domain={[100, "dataMax + 0.1"]}
            tickFormatter={(v) => `${(v as number).toFixed(1)}%`}
            width={55}
            tick={{ fontSize: 11, fill: "#9ca3af" }}
          />
          <Tooltip content={<ChartTooltip />} />
          <Line
            type="monotone"
            dataKey="gap"
            stroke="#6b7280"
            dot={(props: { cx?: number; cy?: number; index: number; payload: { gap: number } }) => {
              if (props.cx == null || props.cy == null) return <g key={props.index} />;
              return (
                <circle
                  key={props.index}
                  cx={props.cx}
                  cy={props.cy}
                  r={4}
                  fill={gapBackground(props.payload.gap, 0.85)}
                  stroke="#16171d"
                  strokeWidth={1}
                />
              );
            }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
