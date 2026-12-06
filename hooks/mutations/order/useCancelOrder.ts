"use client";

import { cancelOrder } from "@/services/order/order.service";
import { queryKeys } from "@/hooks/queries/keys";
import { useAppMutation } from "../useAppMutation";

export function useCancelOrder() {
  return useAppMutation({
    mutationFn: ({ orderId, note }: { orderId: string; note?: string }) => cancelOrder(orderId, note),
    invalidate: [queryKeys.orders.all, queryKeys.adminStats],
    success: "Order cancelled",
  });
}
