import { Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export interface ChartPoint {
  label: string;
  value: number;
}

type ChartProps = {
  data: ChartPoint[];
  unit: "%" | "ms";
  type?: "line" | "bar";
};

export function MonitorPlot({ data, unit, type = "bar" }: ChartProps) {
  if (!data.length) return <div className="grid h-full place-items-center text-sm text-muted-foreground">No check data yet</div>;

  const axes = <>
    <CartesianGrid strokeDasharray="3 4" vertical={false} />
    <XAxis dataKey="label" stroke="var(--muted-foreground)" fontSize={10} tickLine={false} axisLine={false}
      tickMargin={10} interval="preserveStartEnd" minTickGap={22} tickFormatter={(label: string) => label.length > 14 ? label.slice(0, 13) + "…" : label} />
    <YAxis stroke="var(--muted-foreground)" fontSize={10} tickLine={false} axisLine={false} width={51}
      domain={unit === "%" ? [0, 100] : [0, "auto"]} tickFormatter={(value: number) => unit === "%" ? `${value}%` : `${value} ms`} />
    <Tooltip cursor={{ fill: "var(--muted)", stroke: "var(--border)" }} formatter={(value) => `${value}${unit === "%" ? "%" : " ms"}`} />
  </>;

  return <ResponsiveContainer width="100%" height="100%" minWidth={1} minHeight={1} initialDimension={{ width: 350, height: 180 }}>
    {type === "line" ? (
      <LineChart accessibilityLayer data={data} margin={{ top: 8, right: 12, bottom: 2, left: 0 }}>
        {axes}
        <Line dataKey="value" name="Latency" type="monotone" stroke="var(--signal)" strokeWidth={2} dot={data.length === 1} activeDot={{ r: 4 }} isAnimationActive={false} />
      </LineChart>
    ) : (
      <BarChart accessibilityLayer data={data} margin={{ top: 8, right: 12, bottom: 2, left: 0 }}>
        {axes}
        <Bar dataKey="value" name={unit === "%" ? "Uptime" : "Latency"} fill={unit === "%" ? "var(--success)" : "var(--signal)"} maxBarSize={42} radius={[3, 3, 0, 0]} isAnimationActive={false} />
      </BarChart>
    )}
  </ResponsiveContainer>;
}

export function HealthRing({ healthy, down, healthyLabel = "Healthy", downLabel = "Down", emptyLabel = "No data" }: {
  healthy: number; down: number; healthyLabel?: string; downLabel?: string; emptyLabel?: string;
}) {
  const total = healthy + down;
  const segments = total === 0 ? [{ count: 1, color: "var(--muted)" }] : [
    { count: healthy, color: "var(--success)" },
    { count: down, color: "var(--danger)" },
  ].filter(({ count }) => count > 0);

  return <div className="flex h-full min-w-0 flex-col items-center justify-center gap-3 sm:gap-4">
    <div className="relative h-[130px] w-[130px] shrink-0" aria-hidden="true">
      <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 130, height: 130 }}>
        <PieChart>
          <Pie data={segments} dataKey="count" innerRadius={48} outerRadius={62}
            startAngle={90} endAngle={-270} paddingAngle={segments.length > 1 ? 4 : 0} stroke="none" isAnimationActive={false}>
            {segments.map(({ color }) => <Cell key={color} fill={color} />)}
          </Pie>
        </PieChart>
      </ResponsiveContainer>
      <div className="pointer-events-none absolute inset-0 grid place-content-center text-center">
        <span className="mono text-xl tracking-tight">{total ? `${Math.round(100 * healthy / total)}%` : "—"}</span>
        <span className="text-[11px] text-muted-foreground">{total ? healthyLabel : emptyLabel}</span>
      </div>
    </div>
    <dl className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs">
      <div className="flex items-center gap-1.5"><span className="status-dot text-[var(--success)]" aria-hidden /><dt className="text-muted-foreground">{healthyLabel}</dt><dd className="mono">{healthy}</dd></div>
      <div className="flex items-center gap-1.5"><span className="status-dot text-[var(--danger)]" aria-hidden /><dt className="text-muted-foreground">{downLabel}</dt><dd className="mono">{down}</dd></div>
    </dl>
  </div>;
}
