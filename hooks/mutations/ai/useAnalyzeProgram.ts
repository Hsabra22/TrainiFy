"use client";

import { analyzeProgram } from "@/services/ai/ai.service";
import { queryKeys } from "@/hooks/queries/keys";
import { useAppMutation } from "../useAppMutation";

export function useAnalyzeProgram() {
  return useAppMutation({
    mutationFn: ({ programId, audience }: { programId: string; audience: "customer" | "trainer" }) => analyzeProgram(programId, audience),
    invalidate: (v) => [queryKeys.aiFeedback(v.programId)],
    success: "AI analysis ready",
  });
}
