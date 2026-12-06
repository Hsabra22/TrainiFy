import { queryOptions } from "@tanstack/react-query";
import {
  getActiveProgram,
  getProgramDay,
  getProgramTree,
  listPrograms,
  type ProgramFilters,
} from "@/services/program/program.service";
import { queryKeys } from "../keys";

export const activeProgramQuery = (customerId: string) =>
  queryOptions({
    queryKey: queryKeys.programs.active(customerId),
    queryFn: () => getActiveProgram(customerId),
    enabled: Boolean(customerId),
  });

export const programsQuery = (filters: ProgramFilters, enabled = true) =>
  queryOptions({ queryKey: queryKeys.programs.list(filters), queryFn: () => listPrograms(filters), enabled });

export const programTreeQuery = (programId: string) =>
  queryOptions({
    queryKey: queryKeys.programs.tree(programId),
    queryFn: () => getProgramTree(programId),
    enabled: Boolean(programId),
  });

export const programDayQuery = (dayId: string) =>
  queryOptions({ queryKey: queryKeys.programs.day(dayId), queryFn: () => getProgramDay(dayId), enabled: Boolean(dayId) });
