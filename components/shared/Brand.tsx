import Link from "next/link";
import { cn } from "@/lib/utils";

export function BrandMark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "bg-primary text-primary-foreground inline-flex size-9 items-center justify-center rounded-xl shadow-sm",
        className,
      )}
      aria-hidden
    >
      <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round">
        <path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11" />
      </svg>
    </span>
  );
}

export function Brand({ href = "/", className, inverted = false }: { href?: string; className?: string; inverted?: boolean }) {
  return (
    <Link href={href} className={cn("inline-flex items-center gap-2.5 font-bold tracking-tight", className)}>
      <BrandMark />
      <span className={cn("text-lg", inverted ? "text-white" : "text-foreground")}>
        Traini<span className={inverted ? "text-mint" : "text-primary"}>Fy</span>
      </span>
    </Link>
  );
}
