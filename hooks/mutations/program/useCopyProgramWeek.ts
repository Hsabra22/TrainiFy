"use client";

import { copyProgramWeek } from "@/services/program/program.service";
import { queryKeys } from "@/hooks/queries/keys";
import { useAppMutation } from "../useAppMutation";

export function useCopyProgramWeek() {
  return useAppMutation({
    mutationFn: ({ programId, fromWeek, toWeek }: { programId: string; fromWeek: number; toWeek: number }) => copyProgramWeek(programId, fromWeek, toWeek),
    invalidate: (v) => [queryKeys.programs.tree(v.programId)],
    success: (_r, v) => `Week ${v.fromWeek} copied into week ${v.toWeek}`,
  });
}
