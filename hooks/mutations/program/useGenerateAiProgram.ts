"use client";

import { generateAiProgram } from "@/services/program/program.service";
import { queryKeys } from "@/hooks/queries/keys";
import { useAppMutation } from "../useAppMutation";

export function useGenerateAiProgram() {
  return useAppMutation({
    mutationFn: (input: { startDate: string; notes?: string; customerId?: string }) => generateAiProgram(input),
    invalidate: [queryKeys.programs.all],
    settledInvalidate: [queryKeys.aiCooldown("generate_program")],
  });
}
