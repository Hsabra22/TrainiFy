import { supabase, type Db } from "@/lib/supabase/client";
import { unwrap } from "@/lib/supabase/helpers";
import { apiFetch } from "@/lib/http/api-client";
import type { CreateTrainerValues } from "@/types/trainer.types";

export interface AdminStats {
  customers: number;
  trainers: number;
  pendingTrainers: number;
  activeCoaching: number;
  activePrograms: number;
  programsAwaitingReview: number;
  paymentsToVerify: number;
  openOrders: number;
  revenue: { currency: string; amount: number }[];
  ordersByMonth: { month: string; orders: number; revenue: number }[];
  ordersByStatus: { status: string; count: number }[];
  goals: { goal: string; count: number }[];
}

async function count(promise: PromiseLike<{ count: number | null; error: { message: string } | null }>) {
  const result = await promise;
  if (result.error) throw new Error(result.error.message);
  return result.count ?? 0;
}

/** Aggregated platform numbers for the admin dashboard (admin RLS sees every row). */
export async function getAdminStats(db: Db = supabase): Promise<AdminStats> {
  const head = { count: "exact" as const, head: true };
  const [customers, trainers, pendingTrainers, activeCoaching, activePrograms, awaitingReview, toVerify, openOrders, orders, goals] =
    await Promise.all([
      count(db.from("profiles").select("id", head).eq("role", "customer")),
      count(db.from("trainers").select("id", head).eq("approval_status", "approved")),
      count(db.from("trainers").select("id", head).eq("approval_status", "pending")),
      count(db.from("coaching_relationships").select("id", head).eq("status", "active")),
      count(db.from("programs").select("id", head).eq("status", "published")),
      count(db.from("programs").select("id", head).eq("status", "pending_review")),
      count(db.from("orders").select("id", head).eq("payment_status", "submitted").neq("status", "cancelled")),
      count(db.from("orders").select("id", head).in("status", ["pending_payment", "awaiting_trainer"])),
      db.from("orders").select("created_at, price, currency, status, payment_status").order("created_at"),
      db.from("customer_profiles").select("goal"),
    ]);

  const orderRows = unwrap(orders);
  const revenueByCurrency = new Map<string, number>();
  const byMonth = new Map<string, { orders: number; revenue: number }>();
  const byStatus = new Map<string, number>();
  const now = new Date();
  for (let offset = 5; offset >= 0; offset--) {
    const date = new Date(now.getFullYear(), now.getMonth() - offset, 1);
    byMonth.set(`${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`, { orders: 0, revenue: 0 });
  }
  for (const order of orderRows) {
    byStatus.set(order.status, (byStatus.get(order.status) ?? 0) + 1);
    const paid = order.payment_status === "paid";
    if (paid) revenueByCurrency.set(order.currency, (revenueByCurrency.get(order.currency) ?? 0) + Number(order.price));
    const month = byMonth.get(order.created_at.slice(0, 7));
    if (month) {
      month.orders += 1;
      if (paid) month.revenue += Number(order.price);
    }
  }
  const goalCounts = new Map<string, number>();
  for (const row of unwrap(goals)) goalCounts.set(row.goal, (goalCounts.get(row.goal) ?? 0) + 1);

  return {
    customers,
    trainers,
    pendingTrainers,
    activeCoaching,
    activePrograms,
    programsAwaitingReview: awaitingReview,
    paymentsToVerify: toVerify,
    openOrders,
    revenue: [...revenueByCurrency.entries()].map(([currency, amount]) => ({ currency, amount })),
    ordersByMonth: [...byMonth.entries()].map(([month, value]) => ({ month, ...value })),
    ordersByStatus: [...byStatus.entries()].map(([status, value]) => ({ status, count: value })),
    goals: [...goalCounts.entries()].map(([goal, value]) => ({ goal, count: value })),
  };
}

/** Creates a trainer login + approved trainer profile (server route, admin only). */
export async function createTrainer(input: CreateTrainerValues): Promise<{ userId: string; needsVerification: boolean }> {
  return apiFetch("/api/admin/trainers", { method: "POST", body: input });
}
