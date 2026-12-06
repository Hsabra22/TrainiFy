"use client";

import { refundOrder } from "@/services/order/order.service";
import { queryKeys } from "@/hooks/queries/keys";
import { useAppMutation } from "../useAppMutation";

export function useRefundOrder() {
  return useAppMutation({
    mutationFn: ({ orderId, note }: { orderId: string; note: string }) => refundOrder(orderId, note),
    invalidate: [queryKeys.orders.all, queryKeys.adminStats, ["clients"]],
    success: "Order refunded",
  });
}
