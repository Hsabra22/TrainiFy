"use client";

import { assignTrainer } from "@/services/order/order.service";
import { queryKeys } from "@/hooks/queries/keys";
import { useAppMutation } from "../useAppMutation";

export function useAssignTrainer() {
  return useAppMutation({
    mutationFn: ({ orderId, trainerId, note }: { orderId: string; trainerId: string; note?: string }) => assignTrainer(orderId, trainerId, note),
    invalidate: [queryKeys.orders.all],
    success: "Trainer assigned",
  });
}
