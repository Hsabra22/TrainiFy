"use client";

import { updateTrainerProfile } from "@/services/trainer/trainer.service";
import type { TrainerProfileValues } from "@/types/trainer.types";
import { queryKeys } from "@/hooks/queries/keys";
import { useAppMutation } from "../useAppMutation";

export function useUpdateTrainerProfile() {
  return useAppMutation({
    mutationFn: ({ trainerId, input }: { trainerId: string; input: TrainerProfileValues }) => updateTrainerProfile(trainerId, input),
    invalidate: [queryKeys.trainers.all],
    success: "Trainer profile saved",
  });
}
