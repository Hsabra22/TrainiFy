"use client";

import { setProgramStatus } from "@/services/program/program.service";
import { queryKeys } from "@/hooks/queries/keys";
import { useAppMutation } from "../useAppMutation";

export function useSetProgramStatus() {
  return useAppMutation({
    mutationFn: ({ programId, status, note }: { programId: string; status: "published" | "pending_review" | "completed" | "archived"; note?: string }) => setProgramStatus(programId, status, note),
    invalidate: [queryKeys.programs.all],
    success: (_r, v) => ({ published: "Program published", pending_review: "Sent for review", completed: "Program completed", archived: "Program archived" })[v.status],
  });
}
