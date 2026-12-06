"use client";

import Link from "next/link";
import { useState } from "react";
import { Ban, Banknote, CheckCircle2, CircleDollarSign, Clock, MessageCircle, RefreshCcw, Undo2, UserCheck, UserX, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Notice } from "@/components/shared/AiDisclaimer";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { PageHeader } from "@/components/shared/PageHeader";
import { ErrorState, PageSkeleton } from "@/components/shared/States";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { PersonCell } from "@/components/shared/UserAvatar";
import { OrderDialog } from "@/components/orders/OrderDialog";
import { CreateProgramDialog } from "@/components/program/ProgramDialogs";
import { useGetOrder } from "@/hooks/queries/order/useGetOrders";
import { useGetApprovedTrainers } from "@/hooks/queries/trainer/useGetTrainers";
import { useGetPackages } from "@/hooks/queries/catalog/useGetCatalog";
import { useSubmitPayment } from "@/hooks/mutations/order/useSubmitPayment";
import { useCancelOrder } from "@/hooks/mutations/order/useCancelOrder";
import { useVerifyPayment } from "@/hooks/mutations/order/useVerifyPayment";
import { useRespondToOrder } from "@/hooks/mutations/order/useRespondToOrder";
import { useRefundOrder } from "@/hooks/mutations/order/useRefundOrder";
import { useAssignTrainer } from "@/hooks/mutations/order/useAssignTrainer";
import { useCompleteOrder } from "@/hooks/mutations/order/useCompleteOrder";
import { ORDER_EVENT_LABELS, SERVICE_KINDS, type Role } from "@/lib/constants";
import { formatDate, formatDateTime, formatMoney, orderRef } from "@/lib/format";
import type { OrderDetail as OrderDetailType } from "@/types/order.types";

function PaymentForm({ order }: { order: OrderDetailType }) {
  const submit = useSubmitPayment();
  const [reference, setReference] = useState("");
  return (
    <div className="surface space-y-3 p-5">
      <p className="flex items-center gap-2 font-semibold">
        <Banknote className="text-primary size-5" /> Confirm your cash payment
      </p>
      <p className="text-muted-foreground text-sm">
        Pay {formatMoney(order.price, order.currency)} in cash to {order.trainer?.full_name ?? "your trainer"}, then tell us when and how. Your order
        is marked paid only after it is verified.
      </p>
      {order.payment_status === "rejected" && (
        <Notice tone="destructive">Your last confirmation was rejected. Check the timeline below for the reason and submit again.</Notice>
      )}
      <Label htmlFor="reference">Payment details</Label>
      <Textarea
        id="reference"
        rows={3}
        maxLength={500}
        value={reference}
        onChange={(e) => setReference(e.target.value)}
        placeholder="e.g. Paid $99 cash to Jamal at the gym on 5 Dec, 6 pm"
      />
      <Button disabled={reference.trim().length < 3} loading={submit.isPending} onClick={() => submit.mutate({ orderId: order.id, reference })}>
        Submit payment confirmation
      </Button>
    </div>
  );
}

function AssignTrainer({ order }: { order: OrderDetailType }) {
  const { data: trainers = [] } = useGetApprovedTrainers();
  const assign = useAssignTrainer();
  const [trainerId, setTrainerId] = useState("");
  const options = trainers.filter((t) => t.profile_id !== order.trainer_id || order.assignment_status !== "accepted");
  return (
    <div className="space-y-2">
      <Label htmlFor="assign">Reassign trainer</Label>
      <div className="flex gap-2">
        <select
          id="assign"
          value={trainerId}
          onChange={(e) => setTrainerId(e.target.value)}
          className="border-input bg-card h-10 flex-1 rounded-xl border px-3 text-sm"
        >
          <option value="">Choose an approved trainer…</option>
          {options.map((t) => (
            <option key={t.profile_id} value={t.profile_id}>
              {t.profile.full_name}
            </option>
          ))}
        </select>
        <Button variant="outline" disabled={!trainerId} loading={assign.isPending} onClick={() => assign.mutate({ orderId: order.id, trainerId })}>
          Assign
        </Button>
      </div>
    </div>
  );
}

function Actions({ order, role }: { order: OrderDetailType; role: Role }) {
  const cancel = useCancelOrder();
  const verify = useVerifyPayment();
  const respond = useRespondToOrder();
  const refund = useRefundOrder();
  const complete = useCompleteOrder();
  const { data: packages = [] } = useGetPackages();
  const closed = order.status === "cancelled" || order.status === "completed";
  const canVerify = (role === "admin" || role === "trainer") && !closed && ["pending", "submitted"].includes(order.payment_status);

  return (
    <div className="surface space-y-4 p-5">
      <p className="font-semibold">Actions</p>
      <div className="flex flex-col gap-2">
        {canVerify && (
          <>
            <ConfirmDialog
              title="Mark payment as received?"
              description={`Confirms you received ${formatMoney(order.price, order.currency)} in cash. This is recorded with your name.`}
              confirmLabel="Mark as paid"
              reason={{ label: "Note" }}
              onConfirm={(note) => verify.mutateAsync({ orderId: order.id, approved: true, note })}
              trigger={
                <Button>
                  <CircleDollarSign /> Verify payment
                </Button>
              }
            />
            {order.payment_status === "submitted" && (
              <ConfirmDialog
                title="Reject this payment confirmation?"
                description="The customer will be asked to submit it again."
                confirmLabel="Reject payment"
                destructive
                reason={{ label: "Reason shown to the customer", required: true }}
                onConfirm={(note) => verify.mutateAsync({ orderId: order.id, approved: false, note })}
                trigger={
                  <Button variant="outline">
                    <XCircle /> Reject confirmation
                  </Button>
                }
              />
            )}
          </>
        )}

        {role === "trainer" && order.assignment_status === "pending" && !closed && (
          <>
            <ConfirmDialog
              title="Accept this client?"
              description="You'll become their coach and can build and adjust their programs."
              confirmLabel="Accept client"
              onConfirm={() => respond.mutateAsync({ orderId: order.id, accept: true })}
              trigger={
                <Button disabled={order.payment_status !== "paid"}>
                  <UserCheck /> Accept client
                </Button>
              }
            />
            {order.payment_status !== "paid" && <p className="text-muted-foreground text-xs">Verify the payment before accepting.</p>}
            <ConfirmDialog
              title="Decline this request?"
              description="An admin will reassign the order to another trainer."
              confirmLabel="Decline"
              destructive
              reason={{ label: "Reason" }}
              onConfirm={(note) => respond.mutateAsync({ orderId: order.id, accept: false, note })}
              trigger={
                <Button variant="outline">
                  <UserX /> Decline
                </Button>
              }
            />
          </>
        )}

        {role === "trainer" && order.status === "active" && (
          <CreateProgramDialog
            customerId={order.customer_id}
            customerName={order.customer?.full_name ?? "Client"}
            basePath="/trainer/programs"
            trigger={<Button variant="soft">Build their program</Button>}
          />
        )}

        {(role === "admin" || role === "trainer") && order.status === "active" && (
          <ConfirmDialog
            title="Complete this order?"
            description="Use this when the service period is finished."
            confirmLabel="Complete order"
            onConfirm={(note) => complete.mutateAsync({ orderId: order.id, note })}
            reason={{ label: "Note" }}
            trigger={
              <Button variant="outline">
                <CheckCircle2 /> Complete order
              </Button>
            }
          />
        )}

        {role === "admin" && !closed && <AssignTrainer order={order} />}

        {role === "admin" && order.payment_status === "paid" && order.status !== "completed" && (
          <ConfirmDialog
            title="Refund this order?"
            description="Marks the payment as refunded, cancels the order and ends the coaching linked to it. This can't be undone."
            confirmLabel="Refund"
            destructive
            confirmWord="REFUND"
            reason={{ label: "Refund reason", required: true }}
            onConfirm={(note) => refund.mutateAsync({ orderId: order.id, note })}
            trigger={
              <Button variant="outline" className="text-destructive">
                <Undo2 /> Refund
              </Button>
            }
          />
        )}

        {((role === "customer" && order.status === "pending_payment" && order.payment_status !== "paid") ||
          (role === "admin" && !closed && order.payment_status !== "paid")) && (
          <ConfirmDialog
            title="Cancel this order?"
            description="The order stays in history as cancelled."
            confirmLabel="Cancel order"
            destructive
            reason={{ label: "Reason" }}
            onConfirm={(note) => cancel.mutateAsync({ orderId: order.id, note })}
            trigger={
              <Button variant="ghost" className="text-destructive">
                <Ban /> Cancel order
              </Button>
            }
          />
        )}

        {role === "customer" && order.trainer && (order.status === "active" || order.status === "completed") && (
          <OrderDialog
            trainerId={order.trainer.user_id}
            trainerName={order.trainer.full_name ?? "your trainer"}
            packages={packages}
            renewalOf={order.id}
            trigger={
              <Button variant="deep">
                <RefreshCcw /> Renew next month
              </Button>
            }
          />
        )}
        {order.trainer && role !== "trainer" && (
          <Button variant="outline" asChild>
            <Link href={`${role === "admin" ? "/admin" : ""}/messages?with=${order.trainer.user_id}`}>
              <MessageCircle /> Message trainer
            </Link>
          </Button>
        )}
        {role === "trainer" && order.customer && (
          <Button variant="outline" asChild>
            <Link href={`/trainer/messages?with=${order.customer.user_id}`}>
              <MessageCircle /> Message customer
            </Link>
          </Button>
        )}
      </div>
    </div>
  );
}

/** Order detail with timeline and role-specific actions (all enforced server-side). */
export function OrderDetail({ orderId, role, backHref }: { orderId: string; role: Role; backHref: string }) {
  const order = useGetOrder(orderId);
  if (order.isLoading) return <PageSkeleton />;
  if (order.isError || !order.data) return <ErrorState error={order.error ?? "Order not found."} onRetry={() => order.refetch()} />;
  const o = order.data;
  const showPaymentForm = role === "customer" && o.status !== "cancelled" && ["pending", "rejected"].includes(o.payment_status);

  return (
    <div className="space-y-6">
      <PageHeader
        back={{ href: backHref, label: "Orders" }}
        title={`Order ${orderRef(o.order_number)}`}
        description={`${o.service_name} · placed ${formatDate(o.created_at)}`}
        actions={
          <div className="flex flex-wrap gap-2">
            <StatusBadge kind="order" status={o.status} />
            <StatusBadge kind="payment" status={o.payment_status} />
            <StatusBadge kind="assignment" status={o.assignment_status} />
          </div>
        }
      />
      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <div className="space-y-6">
          {showPaymentForm && <PaymentForm order={o} />}
          {role === "customer" && o.payment_status === "submitted" && (
            <Notice tone="info" title="Payment confirmation received">
              We&apos;re verifying your payment. You&apos;ll see the status change here.
            </Notice>
          )}
          {role === "customer" && o.status === "awaiting_trainer" && (
            <Notice tone="info" title="Payment verified">
              Waiting for {o.trainer?.full_name ?? "the trainer"} to accept. You can message them meanwhile.
            </Notice>
          )}
          <section className="surface p-5">
            <h2 className="mb-4 font-semibold">Summary</h2>
            <dl className="grid gap-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-muted-foreground">Service</dt>
                <dd className="font-semibold">{o.service_name}</dd>
                <dd className="text-muted-foreground text-xs">{SERVICE_KINDS[o.service_kind as keyof typeof SERVICE_KINDS]}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Amount</dt>
                <dd className="text-lg font-bold">{formatMoney(o.price, o.currency)}</dd>
                <dd className="text-muted-foreground text-xs">Cash · {o.duration_weeks} weeks</dd>
              </div>
              <div>
                <dt className="text-muted-foreground mb-1.5">Customer</dt>
                <dd>
                  <PersonCell name={o.customer?.full_name} path={o.customer?.avatar_path} subtitle={role === "customer" ? undefined : o.customer?.email} />
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground mb-1.5">Trainer</dt>
                <dd>
                  <PersonCell name={o.trainer?.full_name ?? "Unassigned"} path={o.trainer?.avatar_path} />
                </dd>
              </div>
              {o.period_start && (
                <div>
                  <dt className="text-muted-foreground">Service period</dt>
                  <dd className="font-semibold">
                    {formatDate(o.period_start)} – {formatDate(o.period_end)}
                  </dd>
                </div>
              )}
              {o.payment_reference && (
                <div className="sm:col-span-2">
                  <dt className="text-muted-foreground">Payment confirmation</dt>
                  <dd className="bg-muted/60 mt-1 rounded-lg p-3">{o.payment_reference}</dd>
                </div>
              )}
              {o.customer_note && (
                <div className="sm:col-span-2">
                  <dt className="text-muted-foreground">Customer note</dt>
                  <dd className="bg-muted/60 mt-1 rounded-lg p-3 whitespace-pre-line">{o.customer_note}</dd>
                </div>
              )}
            </dl>
          </section>
          <section className="surface p-5">
            <h2 className="mb-4 font-semibold">Timeline</h2>
            <ol className="space-y-4">
              {o.events.map((event) => (
                <li key={event.id} className="flex gap-3">
                  <span className="bg-accent text-primary mt-0.5 inline-flex size-8 shrink-0 items-center justify-center rounded-full">
                    <Clock className="size-4" />
                  </span>
                  <div className="text-sm">
                    <p className="font-semibold">{ORDER_EVENT_LABELS[event.event] ?? event.event}</p>
                    <p className="text-muted-foreground text-xs">
                      {formatDateTime(event.created_at)}
                      {event.actor ? ` · ${event.actor.full_name ?? "Member"} (${event.actor.role})` : ""}
                    </p>
                    {event.note && <p className="bg-muted/60 mt-1.5 rounded-lg px-3 py-2">{event.note}</p>}
                  </div>
                </li>
              ))}
            </ol>
          </section>
        </div>
        <Actions order={o} role={role} />
      </div>
    </div>
  );
}
