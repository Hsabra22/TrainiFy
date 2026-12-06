"use client";

import { completeItem, uncompleteItem } from "@/services/progress/progress.service";
import { queryKeys } from "@/hooks/queries/keys";
import { useAppMutation } from "../useAppMutation";

export function useToggleCompletion() {
  return useAppMutation({
    mutationFn: (input: { logId?: string; kind: "workout" | "meal"; itemId: string; programId: string; dayId: string; customerId: string }) => (input.logId ? uncompleteItem(input.logId) : completeItem(input)),
    invalidate: (v) => [queryKeys.completions(v.programId)],
  });
}
