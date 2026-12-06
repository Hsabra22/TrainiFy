"use client";

import type { LucideIcon } from "lucide-react";
import { AlertTriangle, Inbox, Loader2 } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getErrorMessage } from "@/lib/errors";
import { cn } from "@/lib/utils";

export function LoadingState({ label = "Loading…", className }: { label?: string; className?: string }) {
  return (
    <div className={cn("text-muted-foreground flex min-h-40 items-center justify-center gap-2 text-sm", className)} role="status">
      <Loader2 className="text-primary size-5 animate-spin" /> {label}
    </div>
  );
}

export function PageSkeleton() {
  return (
    <div className="space-y-6" role="status" aria-label="Loading">
      <div className="space-y-2">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-4 w-96 max-w-full" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-24" />
        ))}
      </div>
      <Skeleton className="h-72" />
    </div>
  );
}

export function ErrorState({ error, onRetry, className }: { error: unknown; onRetry?: () => void; className?: string }) {
  return (
    <div className={cn("surface flex flex-col items-center gap-3 px-6 py-10 text-center", className)} role="alert">
      <span className="bg-destructive-soft text-destructive inline-flex size-12 items-center justify-center rounded-2xl">
        <AlertTriangle className="size-6" />
      </span>
      <div>
        <p className="font-semibold">Something went wrong</p>
        <p className="text-muted-foreground mt-1 max-w-md text-sm">{getErrorMessage(error)}</p>
      </div>
      {onRetry && (
        <Button variant="outline" size="sm" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}

export function EmptyState({
  icon: Icon = Inbox,
  title,
  description,
  action,
  className,
}: {
  icon?: LucideIcon;
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col items-center gap-3 rounded-2xl border border-dashed px-6 py-12 text-center", className)}>
      <span className="bg-accent text-accent-foreground inline-flex size-12 items-center justify-center rounded-2xl">
        <Icon className="size-6" />
      </span>
      <div>
        <p className="font-semibold">{title}</p>
        {description && <p className="text-muted-foreground mx-auto mt-1 max-w-md text-sm">{description}</p>}
      </div>
      {action}
    </div>
  );
}
