"use client";

import { completeOrder } from "@/services/order/order.service";
import { queryKeys } from "@/hooks/queries/keys";
import { useAppMutation } from "../useAppMutation";

export function useCompleteOrder() {
  return useAppMutation({
    mutationFn: ({ orderId, note }: { orderId: string; note?: string }) => completeOrder(orderId, note),
    invalidate: [queryKeys.orders.all, queryKeys.adminStats],
    success: "Order completed",
  });
}
