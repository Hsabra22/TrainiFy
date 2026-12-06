"use client";

import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { cn } from "@/lib/utils";

const axisProps = {
  stroke: "var(--muted-foreground)",
  fontSize: 12,
  tickLine: false,
  axisLine: false,
} as const;

function ChartTooltip({
  active,
  payload,
  label,
  unit,
}: {
  active?: boolean;
  payload?: { value?: number | string }[];
  label?: string | number;
  unit?: string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-popover text-popover-foreground rounded-lg border px-3 py-2 text-xs shadow-md">
      <p className="text-muted-foreground">{label}</p>
      <p className="text-sm font-semibold tabular-nums">
        {payload[0].value}
        {unit ? ` ${unit}` : ""}
      </p>
    </div>
  );
}

/** Single-series trend line (e.g. body weight over time). */
export function TrendLineChart<T extends Record<string, unknown>>({
  data,
  x,
  y,
  unit,
  label,
  className,
}: {
  data: T[];
  x: keyof T & string;
  y: keyof T & string;
  unit?: string;
  label: string;
  className?: string;
}) {
  return (
    <div className={cn("h-64 w-full", className)} role="img" aria-label={label}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: -12 }}>
          <CartesianGrid stroke="var(--border)" strokeDasharray="0" vertical={false} />
          <XAxis dataKey={x} {...axisProps} />
          <YAxis {...axisProps} domain={["dataMin - 2", "dataMax + 2"]} width={48} />
          <Tooltip content={<ChartTooltip unit={unit} />} cursor={{ stroke: "var(--muted-foreground)", strokeDasharray: "3 3" }} />
          <Line
            type="monotone"
            dataKey={y}
            stroke="var(--chart-1)"
            strokeWidth={2}
            dot={{ r: 4, fill: "var(--chart-1)", stroke: "var(--card)", strokeWidth: 2 }}
            activeDot={{ r: 6, stroke: "var(--card)", strokeWidth: 2 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Single-series vertical bars (e.g. orders per month). */
export function SimpleBarChart<T extends Record<string, unknown>>({
  data,
  x,
  y,
  unit,
  label,
  className,
}: {
  data: T[];
  x: keyof T & string;
  y: keyof T & string;
  unit?: string;
  label: string;
  className?: string;
}) {
  return (
    <div className={cn("h-64 w-full", className)} role="img" aria-label={label}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: -12 }} barCategoryGap="28%">
          <CartesianGrid stroke="var(--border)" vertical={false} />
          <XAxis dataKey={x} {...axisProps} />
          <YAxis {...axisProps} allowDecimals={false} width={48} />
          <Tooltip content={<ChartTooltip unit={unit} />} cursor={{ fill: "var(--accent)", opacity: 0.6 }} />
          <Bar dataKey={y} fill="var(--chart-1)" radius={[4, 4, 0, 0]} maxBarSize={44} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Labelled horizontal bars: identity is carried by the label, not colour. */
export function LabelledBars({ items, className }: { items: { label: string; value: number; display?: string }[]; className?: string }) {
  const max = Math.max(1, ...items.map((item) => item.value));
  return (
    <ul className={cn("space-y-3", className)}>
      {items.map((item) => (
        <li key={item.label} className="space-y-1.5">
          <div className="flex items-center justify-between text-sm">
            <span className="font-medium">{item.label}</span>
            <span className="text-muted-foreground tabular-nums">{item.display ?? item.value}</span>
          </div>
          <div className="bg-muted h-2 overflow-hidden rounded-full">
            <div className="bg-primary h-full rounded-full" style={{ width: `${(item.value / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}
