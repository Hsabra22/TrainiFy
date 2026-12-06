import { supabase, type Db } from "@/lib/supabase/client";
import { check, PROFILE_SUMMARY, unwrap } from "@/lib/supabase/helpers";
import type { CreateOrderInput, OrderDetail, OrderWithParties } from "@/types/order.types";

const ORDER_WITH_PARTIES = `*,
  customer:profiles!orders_customer_id_fkey(${PROFILE_SUMMARY}),
  trainer:profiles!orders_trainer_id_fkey(${PROFILE_SUMMARY})`;

export interface OrderFilters {
  customerId?: string;
  trainerId?: string;
  status?: string;
  paymentStatus?: string;
}

/** Orders visible to the caller (RLS: own orders, assigned orders, or all for admins). */
export async function listOrders(filters: OrderFilters = {}, db: Db = supabase): Promise<OrderWithParties[]> {
  let query = db.from("orders").select(ORDER_WITH_PARTIES).order("created_at", { ascending: false });
  if (filters.customerId) query = query.eq("customer_id", filters.customerId);
  if (filters.trainerId) query = query.eq("trainer_id", filters.trainerId);
  if (filters.status) query = query.eq("status", filters.status);
  if (filters.paymentStatus) query = query.eq("payment_status", filters.paymentStatus);
  return unwrap(await query) as unknown as OrderWithParties[];
}

export async function getOrder(orderId: string, db: Db = supabase): Promise<OrderDetail> {
  const [order, events] = await Promise.all([
    db.from("orders").select(ORDER_WITH_PARTIES).eq("id", orderId).maybeSingle(),
    db
      .from("order_events")
      .select("*, actor:profiles!order_events_actor_id_fkey(full_name, role)")
      .eq("order_id", orderId)
      .order("created_at", { ascending: true }),
  ]);
  const row = unwrap(order, "Order not found.") as unknown as OrderWithParties;
  return { ...row, events: unwrap(events) as unknown as OrderDetail["events"] };
}

// --- customer ---------------------------------------------------------------
export async function createOrder(input: CreateOrderInput & { renewalOf?: string }, db: Db = supabase): Promise<string> {
  return unwrap(
    await db.rpc("create_order", {
      p_package_id: input.packageId,
      p_trainer_id: input.trainerId ?? undefined,
      p_note: input.note || undefined,
      p_renewal_of: input.renewalOf,
    }),
  );
}

export async function submitPayment(orderId: string, reference: string, db: Db = supabase): Promise<void> {
  check(await db.rpc("submit_order_payment", { p_order: orderId, p_reference: reference }));
}

export async function cancelOrder(orderId: string, note?: string, db: Db = supabase): Promise<void> {
  check(await db.rpc("cancel_order", { p_order: orderId, p_note: note || undefined }));
}

// --- trainer ----------------------------------------------------------------
export async function respondToOrder(orderId: string, accept: boolean, note?: string, db: Db = supabase): Promise<void> {
  check(await db.rpc("respond_to_order", { p_order: orderId, p_accept: accept, p_note: note || undefined }));
}

// --- admin ------------------------------------------------------------------
export async function verifyPayment(orderId: string, approved: boolean, note?: string, db: Db = supabase): Promise<void> {
  check(await db.rpc("verify_order_payment", { p_order: orderId, p_approved: approved, p_note: note || undefined }));
}

export async function refundOrder(orderId: string, note: string, db: Db = supabase): Promise<void> {
  check(await db.rpc("refund_order", { p_order: orderId, p_note: note }));
}

export async function assignTrainer(orderId: string, trainerId: string, note?: string, db: Db = supabase): Promise<void> {
  check(await db.rpc("admin_assign_trainer", { p_order: orderId, p_trainer: trainerId, p_note: note || undefined }));
}

export async function completeOrder(orderId: string, note?: string, db: Db = supabase): Promise<void> {
  check(await db.rpc("complete_order", { p_order: orderId, p_note: note || undefined }));
}
