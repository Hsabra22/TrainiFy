"use client";

import { endCoaching } from "@/services/trainer/trainer.service";
import { queryKeys } from "@/hooks/queries/keys";
import { useAppMutation } from "../useAppMutation";

export function useEndCoaching() {
  return useAppMutation({
    mutationFn: (relationshipId: string) => endCoaching(relationshipId),
    invalidate: [["clients"], ["coach"], queryKeys.messages.all],
    success: "Coaching ended",
  });
}
