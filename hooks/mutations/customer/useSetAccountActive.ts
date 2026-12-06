"use client";

import { setAccountActive } from "@/services/customer/customer.service";
import { queryKeys } from "@/hooks/queries/keys";
import { useAppMutation } from "../useAppMutation";

export function useSetAccountActive() {
  return useAppMutation({
    mutationFn: ({ userId, active }: { userId: string; active: boolean }) => setAccountActive(userId, active),
    invalidate: [queryKeys.customers, queryKeys.trainers.all],
    success: (_r, v) => (v.active ? "Account reactivated" : "Account deactivated"),
  });
}
