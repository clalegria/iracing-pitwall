import type React from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ChartLegend } from "../../components/ChartLegend";
import { ChartTooltip } from "../../components/ChartTooltip";
import { Collapsible } from "../../components/Collapsible";
import type { Lap } from "../../hooks/useLaps";
import { useLaps } from "../../hooks/useLaps";
import { gapBackground } from "../../utils/gapStyle";
import { avgGap, groupByField, groupBySeason } from "../../utils/grouping";
import type { LineDataPoint } from "./components/GapLineChart";
import { GapLineChart } from "./components/GapLineChart";
import { LapTable } from "./components/LapTable";
import styles from "./Laptimes.module.css";

// Column sets for each table context — omit the column that names the current grouping.
const RECENT_COLS = [
  "season",
  "week",
  "car_class",
  "car",
  "track",
  "setup_type",
  "my_laptime_ms",
  "benchmark_laptime_ms",
  "gap_ms",
  "gap_percent",
] as const;
const SEASON_COLS = [
  "week",
  "car_class",
  "car",
  "track",
  "setup_type",
  "my_laptime_ms",
  "benchmark_laptime_ms",
  "gap_ms",
  "gap_percent",
] as const;
const CLASS_COLS = [
  "season",
  "week",
  "car",
  "track",
  "setup_type",
  "my_laptime_ms",
  "benchmark_laptime_ms",
  "gap_ms",
  "gap_percent",
] as const;
const CAR_COLS = [
  "season",
  "week",
  "track",
  "setup_type",
  "my_laptime_ms",
  "benchmark_laptime_ms",
  "gap_ms",
  "gap_percent",
] as const;
const TRACK_COLS = [
  "season",
  "week",
  "car_class",
  "car",
  "setup_type",
  "my_laptime_ms",
  "benchmark_laptime_ms",
  "gap_ms",
  "gap_percent",
] as const;

function lapLineData(laps: Lap[], xLabelFn: (lap: Lap) => string): LineDataPoint[] {
  return laps.map((lap, i) => ({
    index: i,
    label: `${lap.season} W${lap.week ?? "—"} - ${lap.car} @ ${lap.track}`,
    xLabel: xLabelFn(lap),
    gap: lap.gap_percent,
  }));
}

function AveragesBarChart({ groups }: { groups: [string, Lap[]][] }) {
  const data = groups.map(([label, laps]) => ({
    label,
    gap: avgGap(laps),
    count: laps.length,
  }));
  return (
    <div style={{ display: "flex", height: 280 }}>
      <ChartLegend arrowCount={8} justify="center" />
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 5, right: 10, bottom: 50, left: 10 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#2e303a" vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fontSize: 10, fill: "#9ca3af" }}
            angle={-30}
            textAnchor="end"
            interval={0}
          />
          <YAxis
            domain={[100, "dataMax + 0.1"]}
            tickFormatter={(v) => `${(v as number).toFixed(1)}%`}
            width={55}
            tick={{ fontSize: 11, fill: "#9ca3af" }}
          />
          <Tooltip content={<ChartTooltip />} cursor={{ fill: "#2e303a" }} />
          <Bar dataKey="gap">
            {data.map((entry) => (
              <Cell key={entry.label} fill={gapBackground(entry.gap, 0.85)} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

function AveragesTable({
  groups,
  groupLabel,
  allLaps,
  renderLabel,
}: {
  groups: [string, Lap[]][];
  groupLabel: string;
  allLaps: Lap[];
  renderLabel?: (label: string, laps: Lap[]) => React.ReactNode;
}) {
  const overallAvg = avgGap(allLaps);
  return (
    <table className={styles.table}>
      <thead>
        <tr>
          <th>{groupLabel}</th>
          <th>Avg Gap (%)</th>
          <th>Combos</th>
        </tr>
      </thead>
      <tbody>
        {groups.map(([label, laps]) => {
          const avg = avgGap(laps);
          return (
            <tr key={label} style={{ backgroundColor: gapBackground(avg) }}>
              <td>{renderLabel ? renderLabel(label, laps) : label}</td>
              <td>{avg.toFixed(3)}%</td>
              <td>{laps.length}</td>
            </tr>
          );
        })}
        <tr
          style={{
            backgroundColor: gapBackground(overallAvg),
            fontWeight: 600,
            borderTop: "2px solid #2e303a",
          }}
        >
          <td>Overall</td>
          <td>{overallAvg.toFixed(3)}%</td>
          <td>{allLaps.length}</td>
        </tr>
      </tbody>
    </table>
  );
}

function SeasonAveragesTable({ seasons, allLaps }: { seasons: [string, Lap[]][]; allLaps: Lap[] }) {
  // Overall is the mean of every individual lap — not the mean of season averages.
  // This prevents a season with 1 lap from weighing the same as a season with 10.
  const overallAvg = avgGap(allLaps);
  return (
    <table className={styles.table}>
      <thead>
        <tr>
          <th>Season</th>
          <th>Avg Gap (%)</th>
          <th>Car/Track Combos</th>
        </tr>
      </thead>
      <tbody>
        {seasons.map(([season, laps]) => {
          const avg = avgGap(laps);
          return (
            <tr key={season} style={{ backgroundColor: gapBackground(avg) }}>
              <td>{season}</td>
              <td>{avg.toFixed(3)}%</td>
              <td>{laps.length}</td>
            </tr>
          );
        })}
        <tr
          style={{
            backgroundColor: gapBackground(overallAvg),
            fontWeight: 600,
            borderTop: "2px solid #2e303a",
          }}
        >
          <td>Overall</td>
          <td>{overallAvg.toFixed(3)}%</td>
          <td>{allLaps.length}</td>
        </tr>
      </tbody>
    </table>
  );
}

function Laptimes() {
  const { laps, loading, error } = useLaps();

  if (loading)
    return (
      <p className="note" style={{ padding: "2rem" }}>
        Loading...
      </p>
    );

  // Only the API can fail; the DEV guard keeps this text out of the published bundle.
  if (import.meta.env.DEV && error)
    return (
      <div className="page">
        <h1>Laptimes</h1>
        <p className="note">The laps couldn't be loaded. Check that the server is running.</p>
      </div>
    );

  if (laps.length === 0)
    return (
      <div className="page">
        <h1>Laptimes</h1>
        <p className="note">
          No laps recorded yet.
          {import.meta.env.DEV && (
            <>
              {" "}
              Add some in the{" "}
              <a href="/manage/laps" style={{ color: "var(--accent)" }}>
                Manage
              </a>{" "}
              section.
            </>
          )}
        </p>
      </div>
    );

  const allTimeData = lapLineData(laps, (lap) =>
    lap.week != null ? `${lap.season} W${lap.week}` : lap.season,
  );

  const last10 = [...laps]
    .sort((a, b) => b.season.localeCompare(a.season) || (b.week ?? 0) - (a.week ?? 0))
    .slice(0, 10);

  const seasons = groupBySeason(laps);
  const classes = groupByField(laps, (l) => l.car_class ?? "Other");
  const cars = groupByField(laps, (l) => l.car);
  const tracks = groupByField(laps, (l) => l.track);

  // Season averages chart: chronological order, one point per season.
  const seasonAvgData: LineDataPoint[] = [...seasons]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([season, laps], i) => ({ index: i, label: season, xLabel: season, gap: avgGap(laps) }));

  return (
    <div className="page">
      <h1>Laptimes</h1>
      <p className="note">
        This page shows the performance gap between the best laptime in a given car/track combo,
        compared to the best laptime registered in Garage 61 for the same combo in the same season.
        Fixed setup laptimes are compared only to fixed setup benchmarks.
      </p>
      {import.meta.env.DEV && (
        <p className="note">
          Laptimes are entered by hand in the Manage section, which exists only in this local
          editor.
        </p>
      )}

      <ul className={styles.sectionNav}>
        <li>
          <a href="#all-time">All-time</a>
        </li>
        <li>
          <a href="#recent">Most recent</a>
        </li>
        <li>
          <a href="#per-season">Per season</a>
        </li>
        <li>
          <a href="#per-class">Per class</a>
        </li>
        <li>
          <a href="#per-car">Per car</a>
        </li>
        <li>
          <a href="#per-track">Per track</a>
        </li>
      </ul>

      <Collapsible title="All-time" id="all-time">
        <GapLineChart
          data={allTimeData}
          height={300}
          maxTicks={12}
          xAxisHeight={55}
          arrowCount={10}
        />
      </Collapsible>

      <Collapsible title="Most recent" id="recent">
        <LapTable laps={last10} columns={[...RECENT_COLS]} />
      </Collapsible>

      <Collapsible title="Per season" id="per-season" defaultOpen={false}>
        <GapLineChart data={seasonAvgData} height={180} />
        <div style={{ marginTop: "1rem", marginBottom: "1.5rem" }}>
          <SeasonAveragesTable seasons={seasons} allLaps={laps} />
        </div>
        {seasons.map(([season, seasonLaps]) => {
          const sorted = [...seasonLaps].sort((a, b) => (a.week ?? 0) - (b.week ?? 0));
          const data = lapLineData(sorted, (lap) => (lap.week != null ? `W${lap.week}` : "—"));
          return (
            <Collapsible key={season} title={season} defaultOpen={false} nested>
              <p className="note">Avg gap: {avgGap(seasonLaps).toFixed(3)}%</p>
              <GapLineChart data={data} height={180} xAxisHeight={40} />
              <div style={{ marginTop: "1rem" }}>
                <LapTable laps={seasonLaps} columns={[...SEASON_COLS]} />
              </div>
            </Collapsible>
          );
        })}
      </Collapsible>

      <Collapsible title="Per class" id="per-class" defaultOpen={false}>
        <AveragesBarChart groups={classes} />
        <div style={{ marginTop: "1rem", marginBottom: "1.5rem" }}>
          <AveragesTable groups={classes} groupLabel="Class" allLaps={laps} />
        </div>
        {classes.map(([cls, classLaps]) => {
          const data = lapLineData(classLaps, (lap) =>
            lap.week != null ? `${lap.season} W${lap.week}` : lap.season,
          );
          return (
            <Collapsible key={cls} title={cls} defaultOpen={false} nested>
              <p className="note">Avg gap: {avgGap(classLaps).toFixed(3)}%</p>
              <GapLineChart data={data} height={180} xTickFontSize={9} xAxisHeight={50} />
              <div style={{ marginTop: "1rem" }}>
                <LapTable laps={classLaps} columns={[...CLASS_COLS]} />
              </div>
            </Collapsible>
          );
        })}
      </Collapsible>

      <Collapsible title="Per car" id="per-car" defaultOpen={false}>
        <AveragesBarChart groups={cars} />
        <div style={{ marginTop: "1rem", marginBottom: "1.5rem" }}>
          <AveragesTable groups={cars} groupLabel="Car" allLaps={laps} />
        </div>
        {cars.map(([car, carLaps]) => {
          const data = lapLineData(carLaps, (lap) =>
            lap.week != null ? `${lap.season} W${lap.week}` : lap.season,
          );
          return (
            <Collapsible key={car} title={car} defaultOpen={false} nested>
              <p className="note">Avg gap: {avgGap(carLaps).toFixed(3)}%</p>
              <GapLineChart data={data} height={180} xTickFontSize={9} xAxisHeight={50} />
              <div style={{ marginTop: "1rem" }}>
                <LapTable laps={carLaps} columns={[...CAR_COLS]} />
              </div>
            </Collapsible>
          );
        })}
      </Collapsible>

      <Collapsible title="Per track" id="per-track" defaultOpen={false}>
        <AveragesBarChart groups={tracks} />
        <div style={{ marginTop: "1rem", marginBottom: "1.5rem" }}>
          <AveragesTable
            groups={tracks}
            groupLabel="Track"
            allLaps={laps}
            renderLabel={(label, laps) => {
              const country = laps[0]?.track_country;
              return country ? (
                <>
                  <span
                    className={`fi fi-${country.toLowerCase()}`}
                    style={{ marginRight: "0.4rem" }}
                  />
                  {label}
                </>
              ) : (
                label
              );
            }}
          />
        </div>
        {tracks.map(([track, trackLaps]) => {
          const data = lapLineData(trackLaps, (lap) =>
            lap.week != null ? `${lap.season} W${lap.week}` : lap.season,
          );
          const country = trackLaps[0]?.track_country;
          const trackTitle = country ? (
            <>
              <span
                className={`fi fi-${country.toLowerCase()}`}
                style={{ marginRight: "0.4rem" }}
              />
              {track}
            </>
          ) : (
            track
          );
          return (
            <Collapsible key={track} title={trackTitle} defaultOpen={false} nested>
              <p className="note">Avg gap: {avgGap(trackLaps).toFixed(3)}%</p>
              <GapLineChart data={data} height={180} xTickFontSize={9} xAxisHeight={50} />
              <div style={{ marginTop: "1rem" }}>
                <LapTable laps={trackLaps} columns={[...TRACK_COLS]} />
              </div>
            </Collapsible>
          );
        })}
      </Collapsible>

      <p className="note">
        Developed by Claudio Alegria, 2026. And by Anthropic's Claude Code. Mostly by Claude Code.
      </p>
    </div>
  );
}

export default Laptimes;
