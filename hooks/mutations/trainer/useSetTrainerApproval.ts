"use client";

import { setTrainerApproval } from "@/services/trainer/trainer.service";
import { queryKeys } from "@/hooks/queries/keys";
import { useAppMutation } from "../useAppMutation";

export function useSetTrainerApproval() {
  return useAppMutation({
    mutationFn: ({ trainerId, status }: { trainerId: string; status: "pending" | "approved" | "rejected" }) => setTrainerApproval(trainerId, status),
    invalidate: [queryKeys.trainers.all, queryKeys.adminStats],
    success: (_r, v) => `Trainer ${v.status}`,
  });
}
