"use client";

import { createCheckIn } from "@/services/progress/progress.service";
import type { CheckInValues } from "@/types/progress.types";
import { queryKeys } from "@/hooks/queries/keys";
import { useAppMutation } from "../useAppMutation";

export function useCreateCheckIn() {
  return useAppMutation({
    mutationFn: ({ customerId, programId, values }: { customerId: string; programId: string | null; values: CheckInValues }) => createCheckIn(customerId, programId, values),
    invalidate: (v) => [queryKeys.checkIns(v.customerId)],
    success: "Check-in saved",
  });
}
