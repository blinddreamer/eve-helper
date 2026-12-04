"use client";
import React, { useState, useSyncExternalStore } from "react";
import {
  ResponsiveContainer,
  ComposedChart,
  Line,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import { formatCompact } from "../../utils/format";

const RANGES = [
  { label: "30d", days: 30 },
  { label: "90d", days: 90 },
  { label: "1y", days: 365 },
  { label: "All", days: null },
];

const formatISK = (value) => formatCompact(value, 2);

// On phones a second (volume) axis left the plot ~80px wide; drop it and slim the price axis.
const NARROW = "(max-width: 575.98px)";
const subscribe = (cb) => {
  const m = window.matchMedia(NARROW);
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
};
const useNarrow = () => useSyncExternalStore(subscribe, () => window.matchMedia(NARROW).matches, () => false);

const TICK = { fontSize: 11, fill: "var(--eh-muted)" };

function MarketHistory({ history }) {
  const [range, setRange] = useState(30);
  const narrow = useNarrow();

  if (!history || history.length === 0) return null;

  const data = (range ? history.slice(-range) : history).map((d) => ({
    date: d.date,
    average: d.average,
    highest: d.highest,
    lowest: d.lowest,
    volume: d.volume,
  }));

  return (
    <div className="market-history">
      <div className="d-flex justify-content-between align-items-center mb-3">
        <span style={{ fontSize: "0.9rem" }}>Price history</span>
        <div className="btn-group btn-group-sm">
          {RANGES.map((r) => (
            <button
              key={r.label}
              className={`btn btn-secondary ${range === r.days ? "active" : ""}`}
              onClick={() => setRange(r.days)}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>
      <ResponsiveContainer width="100%" height={260}>
        <ComposedChart data={data} margin={narrow ? { top: 4, right: 4, left: 0, bottom: 0 } : { top: 4, right: 10, left: 10, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--eh-line-soft)" />
          <XAxis
            dataKey="date"
            tick={TICK}
            tickFormatter={(d) => d.slice(5)}
            interval="preserveStartEnd"
          />
          <YAxis
            yAxisId="price"
            // fit the price range; a 0-based axis flattened every move into a straight line
            domain={["auto", "auto"]}
            tick={TICK}
            tickFormatter={formatISK}
            width={narrow ? 40 : 65}
          />
          <YAxis
            yAxisId="volume"
            orientation="right"
            // keep volume bars in the bottom third so they don't sit under the price lines
            domain={[0, (max) => max * 3]}
            tick={TICK}
            tickFormatter={formatISK}
            width={65}
            hide={narrow}
          />
          <Tooltip
            formatter={(value, name) => [
              name === "Volume" ? formatISK(value) : formatISK(value) + " ISK",
              name,
            ]}
            contentStyle={{
              background: "var(--eh-surface)",
              border: "1px solid var(--eh-line)",
              borderRadius: 4,
              fontSize: 11,
            }}
            labelStyle={{ color: "var(--eh-text)" }}
          />
          <Legend wrapperStyle={{ fontSize: 11, paddingTop: 8 }} />
          <Bar
            yAxisId="volume"
            dataKey="volume"
            // fillOpacity, not opacity: the legend swatch takes the full colour and stays visible
            fill="var(--eh-muted)"
            fillOpacity={0.3}
            name="Volume"
            isAnimationActive={false}
          />
          <Line
            yAxisId="price"
            type="monotone"
            dataKey="highest"
            stroke="var(--eh-sell)"
            dot={false}
            isAnimationActive={false}
            name="High"
            strokeWidth={1}
            strokeDasharray="4 4"
          />
          <Line
            yAxisId="price"
            type="monotone"
            dataKey="lowest"
            stroke="var(--eh-buy)"
            dot={false}
            isAnimationActive={false}
            name="Low"
            strokeWidth={1}
            strokeDasharray="4 4"
          />
          <Line
            yAxisId="price"
            type="monotone"
            dataKey="average"
            stroke="var(--eh-signal)"
            dot={false}
            isAnimationActive={false}
            name="Avg"
            strokeWidth={2}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}

export default MarketHistory;
