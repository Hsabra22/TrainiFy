"use client";

import { verifyPayment } from "@/services/order/order.service";
import { queryKeys } from "@/hooks/queries/keys";
import { useAppMutation } from "../useAppMutation";

export function useVerifyPayment() {
  return useAppMutation({
    mutationFn: ({ orderId, approved, note }: { orderId: string; approved: boolean; note?: string }) => verifyPayment(orderId, approved, note),
    invalidate: [queryKeys.orders.all, queryKeys.adminStats, ["clients"]],
    success: (_r, v) => (v.approved ? "Payment marked as paid" : "Payment rejected"),
  });
}
