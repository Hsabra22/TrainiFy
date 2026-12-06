import { queryOptions } from "@tanstack/react-query";
import { listPackages, listSpecialties } from "@/services/catalog/catalog.service";
import { queryKeys } from "../keys";

export const specialtiesQuery = () =>
  queryOptions({ queryKey: queryKeys.specialties, queryFn: () => listSpecialties(), staleTime: 10 * 60_000 });

export const packagesQuery = (includeInactive = false) =>
  queryOptions({ queryKey: queryKeys.packages(includeInactive), queryFn: () => listPackages({ includeInactive }) });
