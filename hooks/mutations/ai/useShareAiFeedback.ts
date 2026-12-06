"use client";

import { reviewAiFeedback, shareAiFeedback } from "@/services/ai/ai.service";
import { queryKeys } from "@/hooks/queries/keys";
import { useAppMutation } from "../useAppMutation";

type Vars = { feedbackId: string; programId: string; text?: string };

export function useShareAiFeedback() {
  return useAppMutation({
    mutationFn: ({ feedbackId, text }: Vars) => shareAiFeedback(feedbackId, text),
    invalidate: (v) => [queryKeys.aiFeedback(v.programId), queryKeys.messages.all],
    success: "Sent to your coach",
  });
}

export function useReviewAiFeedback() {
  return useAppMutation({
    mutationFn: ({ feedbackId, text }: Vars) => reviewAiFeedback(feedbackId, text),
    invalidate: (v) => [queryKeys.aiFeedback(v.programId), queryKeys.messages.all],
    success: "Marked as reviewed, the client was notified",
  });
}
