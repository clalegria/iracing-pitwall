// Vertical SLOWER/FASTER direction indicator rendered to the left of all gap charts.
// arrowCount: how many caret characters to show per direction (more = fills taller charts).
// justify: 'space-between' fills the full height (line charts), 'center' clusters in the middle (bar charts).
export function ChartLegend({
  arrowCount = 6,
  justify = "space-between",
}: {
  arrowCount?: number;
  justify?: "space-between" | "center";
}) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: justify,
        gap: justify === "center" ? "0.75rem" : undefined,
        padding: "0 8px",
        fontSize: 9,
        letterSpacing: "0.08em",
        userSelect: "none",
        lineHeight: 1.5,
      }}
    >
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
        <span style={{ color: "#f87171", fontWeight: 500 }}>SLOWER</span>
        {Array.from({ length: arrowCount }, (_, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: a fixed run of carets that never reorders
          <span key={i} style={{ color: "#f87171" }}>
            ^
          </span>
        ))}
      </div>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
        {Array.from({ length: arrowCount }, (_, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: a fixed run of carets that never reorders
          <span key={i} style={{ color: "#4ade80" }}>
            v
          </span>
        ))}
        <span style={{ color: "#4ade80", fontWeight: 500 }}>FASTER</span>
      </div>
    </div>
  );
}
