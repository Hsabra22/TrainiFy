"use client";

import { saveProgramDay } from "@/services/program/program.service";
import type { DayPayloadValues } from "@/types/program.types";
import { queryKeys } from "@/hooks/queries/keys";
import { useAppMutation } from "../useAppMutation";

export function useSaveProgramDay() {
  return useAppMutation({
    mutationFn: ({ dayId, payload }: { programId: string; dayId: string; payload: DayPayloadValues }) => saveProgramDay(dayId, payload),
    invalidate: (v) => [queryKeys.programs.tree(v.programId), queryKeys.programs.day(v.dayId)],
    success: "Day saved",
  });
}
