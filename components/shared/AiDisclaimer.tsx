import { ShieldAlert } from "lucide-react";
import { AI_DISCLAIMER } from "@/lib/site";
import { cn } from "@/lib/utils";

export function AiDisclaimer({ className }: { className?: string }) {
  return (
    <div className={cn("bg-warning-soft text-warning flex gap-2.5 rounded-xl px-4 py-3 text-xs leading-relaxed", className)}>
      <ShieldAlert className="mt-0.5 size-4 shrink-0" />
      <p>{AI_DISCLAIMER}</p>
    </div>
  );
}

export function Notice({
  tone = "info",
  title,
  children,
  className,
}: {
  tone?: "info" | "warning" | "success" | "destructive";
  title?: string;
  children: React.ReactNode;
  className?: string;
}) {
  const tones = {
    info: "bg-info-soft text-info",
    warning: "bg-warning-soft text-warning",
    success: "bg-success-soft text-success",
    destructive: "bg-destructive-soft text-destructive",
  };
  return (
    <div className={cn("rounded-xl px-4 py-3 text-sm", tones[tone], className)} role="status">
      {title && <p className="font-semibold">{title}</p>}
      <div className="opacity-90">{children}</div>
    </div>
  );
}
