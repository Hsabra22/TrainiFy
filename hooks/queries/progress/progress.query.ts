import { queryOptions } from "@tanstack/react-query";
import { listCheckIns, listCompletions } from "@/services/progress/progress.service";
import { queryKeys } from "../keys";

export const completionsQuery = (programId: string) =>
  queryOptions({ queryKey: queryKeys.completions(programId), queryFn: () => listCompletions(programId), enabled: Boolean(programId) });

export const checkInsQuery = (customerId: string) =>
  queryOptions({ queryKey: queryKeys.checkIns(customerId), queryFn: () => listCheckIns(customerId), enabled: Boolean(customerId) });
