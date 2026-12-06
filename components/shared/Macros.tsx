import { cn } from "@/lib/utils";

const MACROS = [
  { key: "protein", label: "Protein", color: "bg-chart-1", kcal: 4 },
  { key: "carbs", label: "Carbs", color: "bg-chart-2", kcal: 4 },
  { key: "fats", label: "Fats", color: "bg-chart-3", kcal: 9 },
] as const;

/** Horizontal macro split bar with legend. */
export function MacroBar({
  protein,
  carbs,
  fats,
  className,
}: {
  protein: number;
  carbs: number;
  fats: number;
  className?: string;
}) {
  const values = { protein, carbs, fats };
  const total = MACROS.reduce((sum, macro) => sum + values[macro.key] * macro.kcal, 0);
  return (
    <div className={cn("space-y-2", className)}>
      <div className="bg-muted flex h-2.5 overflow-hidden rounded-full">
        {total > 0 &&
          MACROS.map((macro) => (
            <div
              key={macro.key}
              className={macro.color}
              style={{ width: `${((values[macro.key] * macro.kcal) / total) * 100}%` }}
            />
          ))}
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs">
        {MACROS.map((macro) => (
          <span key={macro.key} className="text-muted-foreground inline-flex items-center gap-1.5">
            <span className={cn("size-2 rounded-full", macro.color)} />
            {macro.label} <span className="text-foreground font-semibold">{values[macro.key]} g</span>
          </span>
        ))}
      </div>
    </div>
  );
}
