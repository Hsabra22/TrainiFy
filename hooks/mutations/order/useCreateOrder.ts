"use client";

import { createOrder } from "@/services/order/order.service";
import type { CreateOrderInput } from "@/types/order.types";
import { queryKeys } from "@/hooks/queries/keys";
import { useAppMutation } from "../useAppMutation";

export function useCreateOrder() {
  return useAppMutation({
    mutationFn: (input: CreateOrderInput & { renewalOf?: string }) => createOrder(input),
    invalidate: [queryKeys.orders.all, queryKeys.messages.all],
    success: "Order placed",
  });
}
