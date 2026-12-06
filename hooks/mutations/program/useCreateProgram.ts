"use client";

import { createProgram } from "@/services/program/program.service";
import { queryKeys } from "@/hooks/queries/keys";
import { useAppMutation } from "../useAppMutation";

export function useCreateProgram() {
  return useAppMutation({
    mutationFn: (input: { customerId: string; title: string; startDate: string; weeks: number; orderId?: string | null }) => createProgram(input),
    invalidate: [queryKeys.programs.all],
    success: "Draft program created",
  });
}
