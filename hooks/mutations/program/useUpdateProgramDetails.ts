"use client";

import { updateProgramDetails } from "@/services/program/program.service";
import { queryKeys } from "@/hooks/queries/keys";
import { useAppMutation } from "../useAppMutation";

export function useUpdateProgramDetails() {
  return useAppMutation({
    mutationFn: ({ programId, input }: { programId: string; input: { title: string; summary: string | null; start_date: string } }) => updateProgramDetails(programId, input),
    invalidate: [queryKeys.programs.all],
    success: "Program details saved",
  });
}
