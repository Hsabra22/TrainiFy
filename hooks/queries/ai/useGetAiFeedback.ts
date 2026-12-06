"use client";

import { queryOptions, useQuery } from "@tanstack/react-query";
import { listAiFeedback } from "@/services/ai/ai.service";
import { queryKeys } from "../keys";

export const aiFeedbackQuery = (programId: string) =>
  queryOptions({ queryKey: queryKeys.aiFeedback(programId), queryFn: () => listAiFeedback(programId), enabled: Boolean(programId) });

export function useGetAiFeedback(programId: string | undefined) {
  return useQuery(aiFeedbackQuery(programId ?? ""));
}
