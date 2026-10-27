import { gapBackground } from "../utils/gapStyle";

export function ChartTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: Array<{ value: number; payload: { label: string; count?: number } }>;
}) {
  if (!active || !payload?.length) return null;
  const gap = payload[0].value;
  const { label, count } = payload[0].payload;
  return (
    <div
      style={{
        backgroundColor: gapBackground(gap, 0.85),
        border: "1px solid #2e303a",
        fontSize: 13,
        padding: "4px 8px",
      }}
    >
      <div style={{ color: "#000", marginBottom: 2, fontWeight: 700 }}>{label}</div>
      <div style={{ color: "#323232" }}>{gap.toFixed(3)}%</div>
      {count != null && <div style={{ color: "#323232" }}>{count} combos</div>}
    </div>
  );
}
