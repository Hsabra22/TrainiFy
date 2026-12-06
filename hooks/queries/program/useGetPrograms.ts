"use client";

import { useQuery } from "@tanstack/react-query";
import { getNextProgramStart, type ProgramFilters } from "@/services/program/program.service";
import { queryKeys } from "../keys";
import { useUser } from "../auth/useUser";
import { activeProgramQuery, programDayQuery, programsQuery, programTreeQuery } from "./program.query";

/** Active (published) program of a customer; defaults to the signed-in customer. */
export function useGetActiveProgram(customerId?: string) {
  const { data: me } = useUser();
  return useQuery(activeProgramQuery(customerId ?? (me?.role === "customer" ? me.id : "")));
}

export function useGetPrograms(filters: ProgramFilters = {}, enabled = true) {
  return useQuery(programsQuery(filters, enabled));
}

export function useGetProgram(programId: string) {
  return useQuery(programTreeQuery(programId));
}

export function useGetProgramDay(dayId: string) {
  return useQuery(programDayQuery(dayId));
}

/** First date a new program for this customer can start without overlapping a live one. */
export function useGetNextProgramStart(customerId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.programs.nextStart(customerId ?? ""),
    queryFn: () => getNextProgramStart(customerId!),
    enabled: Boolean(customerId),
  });
}
