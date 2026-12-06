"use client";

import { updateProgramWeek } from "@/services/program/program.service";
import { queryKeys } from "@/hooks/queries/keys";
import { useAppMutation } from "../useAppMutation";

export function useUpdateProgramWeek() {
  return useAppMutation({
    mutationFn: ({ programId, week, title, notes }: { programId: string; week: number; title: string; notes: string }) => updateProgramWeek(programId, week, { title, notes }),
    invalidate: (v) => [queryKeys.programs.tree(v.programId)],
    success: "Week saved",
  });
}
