"use client";

import { useQuery } from "@tanstack/react-query";
import { checkInsQuery, completionsQuery } from "./progress.query";

export function useGetCompletions(programId: string | undefined) {
  return useQuery(completionsQuery(programId ?? ""));
}

export function useGetCheckIns(customerId: string | undefined) {
  return useQuery(checkInsQuery(customerId ?? ""));
}
