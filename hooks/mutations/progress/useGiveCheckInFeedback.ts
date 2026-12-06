"use client";

import { giveCheckInFeedback } from "@/services/progress/progress.service";
import { queryKeys } from "@/hooks/queries/keys";
import { useAppMutation } from "../useAppMutation";

export function useGiveCheckInFeedback() {
  return useAppMutation({
    mutationFn: ({ checkInId, feedback }: { checkInId: string; customerId: string; feedback: string }) => giveCheckInFeedback(checkInId, feedback),
    invalidate: (v) => [queryKeys.checkIns(v.customerId)],
    success: "Feedback sent",
  });
}
