"use client";

import { submitPayment } from "@/services/order/order.service";
import { queryKeys } from "@/hooks/queries/keys";
import { useAppMutation } from "../useAppMutation";

export function useSubmitPayment() {
  return useAppMutation({
    mutationFn: ({ orderId, reference }: { orderId: string; reference: string }) => submitPayment(orderId, reference),
    invalidate: [queryKeys.orders.all],
    success: "Payment confirmation sent",
  });
}
