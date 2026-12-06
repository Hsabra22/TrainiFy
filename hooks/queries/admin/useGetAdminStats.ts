"use client";

import { queryOptions, useQuery } from "@tanstack/react-query";
import { getAdminStats } from "@/services/admin/admin.service";
import { queryKeys } from "../keys";

export const adminStatsQuery = () => queryOptions({ queryKey: queryKeys.adminStats, queryFn: () => getAdminStats() });

export function useGetAdminStats() {
  return useQuery(adminStatsQuery());
}
