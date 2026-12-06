import { Badge } from "@/components/ui/badge";
import {
  APPROVAL_STATUSES,
  ASSIGNMENT_STATUSES,
  ORDER_STATUSES,
  PAYMENT_STATUSES,
  PROGRAM_STATUSES,
} from "@/lib/constants";

type Variant = "success" | "warning" | "info" | "destructive" | "muted" | "soft";

const CONFIG = {
  program: {
    labels: PROGRAM_STATUSES as Record<string, string>,
    variants: { draft: "muted", pending_review: "warning", published: "success", completed: "info", archived: "muted" },
  },
  order: {
    labels: ORDER_STATUSES as Record<string, string>,
    variants: { pending_payment: "warning", awaiting_trainer: "info", active: "success", completed: "muted", cancelled: "destructive" },
  },
  payment: {
    labels: PAYMENT_STATUSES as Record<string, string>,
    variants: { pending: "muted", submitted: "info", paid: "success", rejected: "destructive", refunded: "muted" },
  },
  assignment: {
    labels: ASSIGNMENT_STATUSES as Record<string, string>,
    variants: { unassigned: "muted", pending: "warning", accepted: "success", rejected: "destructive" },
  },
  approval: {
    labels: APPROVAL_STATUSES as Record<string, string>,
    variants: { pending: "warning", approved: "success", rejected: "destructive" },
  },
} satisfies Record<string, { labels: Record<string, string>; variants: Record<string, Variant> }>;

export function StatusBadge({ kind, status, className }: { kind: keyof typeof CONFIG; status: string; className?: string }) {
  const config = CONFIG[kind];
  const variant = (config.variants as Record<string, Variant>)[status] ?? "muted";
  return (
    <Badge variant={variant} className={className}>
      <span className="size-1.5 rounded-full bg-current" aria-hidden />
      {config.labels[status] ?? status}
    </Badge>
  );
}
