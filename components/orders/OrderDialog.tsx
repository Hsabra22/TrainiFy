"use client";

import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useCreateOrder } from "@/hooks/mutations/order/useCreateOrder";
import { SERVICE_KINDS } from "@/lib/constants";
import { formatMoney } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { ServicePackage } from "@/types/trainer.types";

/** Customer places an order for a trainer service (cash payment, verified later). */
export function OrderDialog({
  trainerId,
  trainerName,
  packages,
  renewalOf,
  trigger,
}: {
  trainerId: string;
  trainerName: string;
  packages: ServicePackage[];
  renewalOf?: string;
  trigger: ReactNode;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [packageId, setPackageId] = useState(packages[0]?.id ?? "");
  const [note, setNote] = useState("");
  const createOrder = useCreateOrder();
  const selected = packages.find((p) => p.id === packageId);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{renewalOf ? "Renew your coaching" : `Work with ${trainerName}`}</DialogTitle>
          <DialogDescription>
            Choose a service. You&apos;ll pay in cash and submit a confirmation — your order is activated once the payment is verified and the
            trainer accepts.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-3" role="radiogroup" aria-label="Service">
          {packages.map((pkg) => (
            <button
              key={pkg.id}
              type="button"
              role="radio"
              aria-checked={pkg.id === packageId}
              onClick={() => setPackageId(pkg.id)}
              className={cn(
                "flex items-start justify-between gap-4 rounded-xl border p-4 text-left transition-all",
                pkg.id === packageId ? "border-primary bg-accent ring-primary/20 ring-[3px]" : "hover:border-primary/40",
              )}
            >
              <div>
                <p className="font-semibold">{pkg.name}</p>
                <p className="text-muted-foreground mt-0.5 text-sm">{pkg.description ?? SERVICE_KINDS[pkg.kind as keyof typeof SERVICE_KINDS]}</p>
                <p className="text-muted-foreground mt-1 text-xs">{pkg.duration_weeks} weeks</p>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-lg font-bold">{formatMoney(pkg.price, pkg.currency)}</span>
                {pkg.id === packageId && <CheckCircle2 className="text-primary size-5" />}
              </div>
            </button>
          ))}
        </div>
        <div className="space-y-2">
          <Label htmlFor="order-note">Message for the trainer (optional)</Label>
          <Textarea
            id="order-note"
            rows={3}
            maxLength={1000}
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder="Anything they should know — goals, schedule, injuries…"
          />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button
            disabled={!selected}
            loading={createOrder.isPending}
            onClick={() =>
              createOrder.mutate(
                { packageId, trainerId, note: note || undefined, renewalOf },
                {
                  onSuccess: (orderId) => {
                    setOpen(false);
                    router.push(`/orders/${orderId}`);
                  },
                },
              )
            }
          >
            Place order {selected ? `· ${formatMoney(selected.price, selected.currency)}` : ""}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
