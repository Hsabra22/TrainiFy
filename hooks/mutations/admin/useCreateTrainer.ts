"use client";

import { createTrainer } from "@/services/admin/admin.service";
import type { CreateTrainerValues } from "@/types/trainer.types";
import { queryKeys } from "@/hooks/queries/keys";
import { useAppMutation } from "../useAppMutation";

export function useCreateTrainer() {
  return useAppMutation({
    mutationFn: (input: CreateTrainerValues) => createTrainer(input),
    invalidate: [queryKeys.trainers.all, queryKeys.adminStats],
    success: (r) => (r.needsVerification ? "Trainer created. They must confirm their email before signing in." : "Trainer created"),
  });
}
