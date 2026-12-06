"use client";

import { renewProgram } from "@/services/program/program.service";
import type { RenewMode } from "@/types/program.types";
import { queryKeys } from "@/hooks/queries/keys";
import { useAppMutation } from "../useAppMutation";

export function useRenewProgram() {
  return useAppMutation({
    mutationFn: ({ programId, mode, startDate }: { programId: string; mode: RenewMode; startDate?: string }) => renewProgram(programId, mode, startDate),
    invalidate: [queryKeys.programs.all],
    success: (_r, v) => (v.mode === "same" ? "Next month published" : "Next month created as a draft"),
  });
}
