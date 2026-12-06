"use client";

import { respondToOrder } from "@/services/order/order.service";
import { queryKeys } from "@/hooks/queries/keys";
import { useAppMutation } from "../useAppMutation";

export function useRespondToOrder() {
  return useAppMutation({
    mutationFn: ({ orderId, accept, note }: { orderId: string; accept: boolean; note?: string }) => respondToOrder(orderId, accept, note),
    invalidate: [queryKeys.orders.all, ["clients"], queryKeys.programs.all, queryKeys.messages.all],
    success: (_r, v) => (v.accept ? "Client accepted" : "Request declined"),
  });
}
